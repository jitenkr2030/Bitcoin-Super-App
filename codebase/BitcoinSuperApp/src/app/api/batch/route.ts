import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { z } from 'zod'
import crypto from 'crypto'

/**
 * Batch Transaction Operations API
 * Handles multiple transaction operations in a single request
 */

// Schema for individual batch operation
const batchOperationSchema = z.object({
  type: z.enum(['send', 'receive', 'swap']),
  to: z.string().optional(),
  amount: z.number().positive().optional(),
  fromAddress: z.string().optional(),
  description: z.string().optional(),
  feeRate: z.number().optional().default(1),
  priority: z.enum(['low', 'normal', 'high']).default('normal'),
  walletType: z.enum(['personal', 'business', 'savings']).default('personal')
})

// Schema for batch request
const batchRequestSchema = z.object({
  operations: z.array(batchOperationSchema).min(1).max(100),
  batchName: z.string().min(1).max(100).optional(),
  executeImmediately: z.boolean().default(false),
  scheduleAt: z.date().optional(),
  maxConcurrency: z.number().min(1).max(10).default(3),
  rollbackOnFailure: z.boolean().default(true)
})

// Type definitions
type BatchOperationType = z.infer<typeof batchOperationSchema>
type BatchRequest = z.infer<typeof batchRequestSchema>

interface BatchOperationResult {
  operationId: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  result?: any
  error?: string
  estimatedTime?: number
}

interface BatchJobResult {
  batchId: string
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
  totalOperations: number
  completedOperations: number
  failedOperations: number
  results: BatchOperationResult[]
  estimatedCompletion?: Date
  actualCompletion?: Date
}

/**
 * Process batch operations with proper error handling and rollback support
 */
async function processBatchOperations(
  userId: string,
  batchRequest: BatchRequest
): Promise<BatchJobResult> {
  const batchId = crypto.randomUUID()
  const startTime = Date.now()
  
  const results: BatchOperationResult[] = []
  let completedOperations = 0
  let failedOperations = 0
  
  // Initialize results
  for (let i = 0; i < batchRequest.operations.length; i++) {
    results.push({
      operationId: crypto.randomUUID(),
      status: 'pending'
    })
  }
  
  try {
    // Process operations based on priority and concurrency
    const prioritizedOperations = batchRequest.operations
      .map((op, index) => ({ ...op, index }))
      .sort((a, b) => {
        const priorityOrder = { high: 3, normal: 2, low: 1 }
        return priorityOrder[b.priority] - priorityOrder[a.priority]
      })
    
    // Process in batches based on concurrency limit
    const batches = []
    for (let i = 0; i < prioritizedOperations.length; i += batchRequest.maxConcurrency) {
      batches.push(prioritizedOperations.slice(i, i + batchRequest.maxConcurrency))
    }
    
    for (const batch of batches) {
      // Process batch concurrently
      const batchPromises = batch.map(async (operation, batchIndex) => {
        const originalIndex = operation.index
        const result = results[originalIndex]
        
        try {
          result.status = 'processing'
          
          let operationResult: any
          
          switch (operation.type) {
            case 'send':
              operationResult = await processSendOperation(userId, operation)
              break
            case 'receive':
              operationResult = await processReceiveOperation(userId, operation)
              break
            case 'swap':
              operationResult = await processSwapOperation(userId, operation)
              break
            default:
              throw new Error(`Unknown operation type: ${operation.type}`)
          }
          
          result.status = 'completed'
          result.result = operationResult
          completedOperations++
          
        } catch (error) {
          result.status = 'failed'
          result.error = error instanceof Error ? error.message : 'Unknown error'
          failedOperations++
          
          // Handle rollback if enabled
          if (batchRequest.rollbackOnFailure && completedOperations > 0) {
            await rollbackCompletedOperations(userId, results, originalIndex)
            completedOperations = 0
          }
        }
        
        return result
      })
      
      await Promise.all(batchPromises)
    }
    
    const endTime = Date.now()
    const duration = endTime - startTime
    
    // Save batch job to database
    await prisma.$transaction(async (tx) => {
      await tx.batchJob.create({
        data: {
          id: batchId,
          userId,
          batchName: batchRequest.batchName || `Batch-${new Date().toISOString()}`,
          totalOperations: batchRequest.operations.length,
          completedOperations,
          failedOperations,
          status: failedOperations === 0 ? 'COMPLETED' : 'FAILED',
          duration,
          executedAt: new Date(),
          operations: batchRequest.operations
        }
      })
    })
    
    return {
      batchId,
      status: failedOperations === 0 ? 'completed' : 'failed',
      totalOperations: batchRequest.operations.length,
      completedOperations,
      failedOperations,
      results,
      actualCompletion: new Date()
    }
    
  } catch (error) {
    console.error('Batch processing error:', error)
    return {
      batchId,
      status: 'failed',
      totalOperations: batchRequest.operations.length,
      completedOperations,
      failedOperations: batchRequest.operations.length,
      results,
      actualCompletion: new Date()
    }
  }
}

/**
 * Process individual send operation
 */
async function processSendOperation(
  userId: string,
  operation: BatchOperationType
): Promise<any> {
  if (!operation.to || !operation.amount) {
    throw new Error('Send operation requires to address and amount')
  }
  
  // Get user's wallet
  const wallet = await prisma.wallet.findFirst({
    where: {
      userId,
      type: operation.walletType.toUpperCase() as any,
      network: 'mainnet'
    },
    include: { accounts: true }
  })
  
  if (!wallet) {
    throw new Error(`Wallet not found: ${operation.walletType}`)
  }
  
  // Create transaction (simplified - would integrate with actual bitcoin service)
  const transactionHash = crypto.randomBytes(32).toString('hex')
  
  // Save to database
  const transaction = await prisma.transaction.create({
    data: {
      userId,
      walletId: wallet.id,
      type: 'SEND',
      amount: BigInt(Math.floor(operation.amount * 100000000)), // Convert to satoshis
      fee: BigInt(Math.floor(operation.amount * 100000000 * 0.001)), // Estimated fee
      status: 'PENDING',
      hash: transactionHash,
      address: operation.to,
      description: operation.description || '',
      timestamp: new Date()
    }
  })
  
  return {
    transactionId: transaction.id,
    txid: transactionHash,
    status: 'pending',
    amount: operation.amount,
    to: operation.to
  }
}

/**
 * Process individual receive operation
 */
async function processReceiveOperation(
  userId: string,
  operation: BatchOperationType
): Promise<any> {
  // Get user's wallet
  const wallet = await prisma.wallet.findFirst({
    where: {
      userId,
      type: operation.walletType.toUpperCase() as any,
      network: 'mainnet'
    },
    include: { addresses: true }
  })
  
  if (!wallet) {
    throw new Error(`Wallet not found: ${operation.walletType}`)
  }
  
  // Generate new receive address
  const nextIndex = wallet.addresses.length
  const receiveAddress = `bc1q${crypto.randomBytes(20).toString('hex')}` // Simplified
  
  // Save address to database
  const address = await prisma.address.create({
    data: {
      walletId: wallet.id,
      address: receiveAddress,
      derivation: `m/84'/0'/0'/${nextIndex}/0`,
      used: false,
      balance: BigInt(0)
    }
  })
  
  return {
    addressId: address.id,
    address: receiveAddress,
    derivation: address.derivation,
    label: operation.description || ''
  }
}

/**
 * Process individual swap operation
 */
async function processSwapOperation(
  userId: string,
  operation: BatchOperationType
): Promise<any> {
  // Placeholder for future swap functionality
  // This would integrate with swap services for BTC <> stablecoins, etc.
  
  return {
    status: 'pending',
    message: 'Swap operation queued for processing',
    type: 'btc_to_usd',
    estimatedTime: 300 // 5 minutes
  }
}

/**
 * Rollback completed operations in case of failure
 */
async function rollbackCompletedOperations(
  userId: string,
  results: BatchOperationResult[],
  failedIndex: number
): Promise<void> {
  const rollbackPromises = results.slice(0, failedIndex).map(async (result) => {
    if (result.status === 'completed' && result.result?.transactionId) {
      // Cancel the transaction
      await prisma.transaction.update({
        where: { id: result.result.transactionId },
        data: { status: 'CANCELLED' }
      })
    }
  })
  
  await Promise.all(rollbackPromises)
}

/**
 * GET: Retrieve batch job status and results
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { searchParams } = new URL(request.url)
    const batchId = searchParams.get('batchId')
    const userId = session.user.id
    
    if (batchId) {
      // Get specific batch job
      const batchJob = await prisma.batchJob.findUnique({
        where: { id: batchId },
        include: {
          user: { select: { id: true, email: true } }
        }
      })
      
      if (!batchJob || batchJob.userId !== userId) {
        return NextResponse.json({ error: 'Batch job not found' }, { status: 404 })
      }
      
      return NextResponse.json({
        batchId: batchJob.id,
        batchName: batchJob.batchName,
        status: batchJob.status.toLowerCase(),
        totalOperations: batchJob.totalOperations,
        completedOperations: batchJob.completedOperations,
        failedOperations: batchJob.failedOperations,
        duration: batchJob.duration,
        executedAt: batchJob.executedAt,
        operations: batchJob.operations
      })
    } else {
      // Get user's batch jobs
      const batchJobs = await prisma.batchJob.findMany({
        where: { userId },
        orderBy: { executedAt: 'desc' },
        take: 50,
        select: {
          id: true,
          batchName: true,
          status: true,
          totalOperations: true,
          completedOperations: true,
          failedOperations: true,
          executedAt: true,
          duration: true
        }
      })
      
      return NextResponse.json({
        batchJobs,
        count: batchJobs.length
      })
    }
  } catch (error) {
    console.error('Batch GET error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve batch jobs' },
      { status: 500 }
    )
  }
}

/**
 * POST: Create and execute batch operations
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const validatedData = batchRequestSchema.parse(body)
    const userId = session.user.id
    
    // Validate user has sufficient balance for all send operations
    const sendOperations = validatedData.operations.filter(op => op.type === 'send')
    let totalSendAmount = 0
    
    for (const sendOp of sendOperations) {
      if (sendOp.amount) {
        totalSendAmount += sendOp.amount
      }
    }
    
    // Check user's total balance across all wallets
    const userWallets = await prisma.wallet.findMany({
      where: {
        userId,
        isActive: true,
        type: { in: ['PERSONAL', 'BUSINESS', 'SAVINGS'] }
      },
      select: { balanceBtc: true, type: true }
    })
    
    const totalBalance = userWallets.reduce((sum, wallet) => {
      return sum + Number(wallet.balanceBtc) / 100000000 // Convert from satoshis
    }, 0)
    
    if (totalBalance < totalSendAmount) {
      return NextResponse.json(
        { error: 'Insufficient balance for batch operations' },
        { status: 400 }
      )
    }
    
    // Process the batch
    const batchResult = await processBatchOperations(userId, validatedData)
    
    return NextResponse.json({
      success: true,
      batch: batchResult
    })
    
  } catch (error) {
    console.error('Batch POST error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to process batch operations' },
      { status: 500 }
    )
  }
}

/**
 * DELETE: Cancel pending batch job
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { searchParams } = new URL(request.url)
    const batchId = searchParams.get('batchId')
    const userId = session.user.id
    
    if (!batchId) {
      return NextResponse.json({ error: 'Batch ID required' }, { status: 400 })
    }
    
    // Get batch job
    const batchJob = await prisma.batchJob.findUnique({
      where: { id: batchId }
    })
    
    if (!batchJob || batchJob.userId !== userId) {
      return NextResponse.json({ error: 'Batch job not found' }, { status: 404 })
    }
    
    if (batchJob.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Cannot cancel non-pending batch job' },
        { status: 400 }
      )
    }
    
    // Cancel the batch job
    await prisma.batchJob.update({
      where: { id: batchId },
      data: { status: 'CANCELLED' }
    })
    
    return NextResponse.json({
      success: true,
      message: 'Batch job cancelled successfully'
    })
    
  } catch (error) {
    console.error('Batch DELETE error:', error)
    return NextResponse.json(
      { error: 'Failed to cancel batch job' },
      { status: 500 }
    )
  }
}