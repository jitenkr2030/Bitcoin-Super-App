import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { z } from 'zod'
import crypto from 'crypto'
import axios from 'axios'

/**
 * Settlement Management API
 * Handles automated Bitcoin settlement, auto-conversion, and settlement reports
 */

// Schemas
const settlementRequestSchema = z.object({
  type: z.enum(['MANUAL', 'AUTOMATIC', 'SCHEDULED', 'THRESHOLD']),
  amount: z.number().positive().optional(), // Required for MANUAL
  destination: z.object({
    type: z.enum(['bank_account', 'exchange', 'lightning', 'address']),
    details: z.string().min(1),
    label: z.string().optional()
  }).optional(),
  scheduleAt: z.date().optional(),
  description: z.string().max(500).optional()
})

const settlementSettingsSchema = z.object({
  autoSettlement: z.boolean().default(false),
  autoConvert: z.boolean().default(false),
  settlementThreshold: z.number().positive().default(10000000), // 0.1 BTC in satoshis
  settlementFrequency: z.enum(['daily', 'weekly', 'monthly']).default('weekly'),
  preferredDestination: z.object({
    type: z.enum(['bank_account', 'exchange', 'lightning', 'address']),
    details: z.string().min(1),
    label: z.string().optional()
  }).optional(),
  minimumSettlement: z.number().positive().default(1000000) // 0.01 BTC in satoshis
})

const thresholdSchema = z.object({
  type: z.enum(['amount', 'percentage', 'time']),
  value: z.number().positive(),
  action: z.enum(['settle_immediately', 'settle_scheduled', 'notify_only']),
  destination: z.object({
    type: z.enum(['bank_account', 'exchange', 'lightning', 'address']),
    details: z.string().min(1),
    label: z.string().optional()
  }).optional()
})

// Type definitions
type SettlementRequest = z.infer<typeof settlementRequestSchema>
type SettlementSettings = z.infer<typeof settlementSettingsSchema>
type ThresholdConfig = z.infer<typeof thresholdSchema>

interface SettlementResult {
  settlementId: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  amount: number
  fee: number
  destination: string
  txid?: string
  estimatedCompletion?: Date
  error?: string
}

/**
 * Check and process automatic settlements based on user settings
 */
async function processAutomaticSettlements(): Promise<void> {
  // Get users with auto-settlement enabled
  const users = await prisma.user.findMany({
    where: {
      // This would be more complex in reality, checking settlement settings
      // For now, we'll get all users
    },
    include: {
      wallets: {
        where: {
          isActive: true,
          type: { in: ['PERSONAL', 'BUSINESS', 'SAVINGS'] }
        }
      }
    }
  })
  
  for (const user of users) {
    try {
      // Check if user meets settlement criteria
      const totalBalance = user.wallets.reduce((sum, wallet) => 
        sum + Number(wallet.balanceBtc), 0
      )
      
      // Process threshold-based settlements
      await processThresholdSettlements(user.id, totalBalance)
      
      // Process scheduled settlements
      await processScheduledSettlements(user.id)
      
    } catch (error) {
      console.error(`Error processing settlements for user ${user.id}:`, error)
    }
  }
}

/**
 * Process threshold-based settlements
 */
async function processThresholdSettlements(userId: string, currentBalance: number): Promise<void> {
  // Get user's settlement settings
  const settings = await getSettlementSettings(userId)
  
  if (!settings.autoSettlement || currentBalance < settings.settlementThreshold) {
    return
  }
  
  // Check if we've already settled recently (avoid frequent settlements)
  const recentSettlement = await prisma.settlement.findFirst({
    where: {
      userId,
      status: { in: ['PENDING', 'PROCESSING', 'COMPLETED'] },
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
    }
  })
  
  if (recentSettlement) {
    return
  }
  
  // Create automatic settlement
  const settlementRequest: SettlementRequest = {
    type: 'THRESHOLD',
    destination: settings.preferredDestination || {
      type: 'address',
      details: process.env.SETTLEMENT_DEFAULT_ADDRESS || '',
      label: 'Default Settlement Address'
    },
    description: 'Automatic threshold settlement'
  }
  
  await createSettlement(userId, settlementRequest, currentBalance)
}

/**
 * Process scheduled settlements
 */
async function processScheduledSettlements(userId: string): Promise<void> {
  const settings = await getSettlementSettings(userId)
  
  if (!settings.autoSettlement) {
    return
  }
  
  // Check if it's time for a scheduled settlement
  const frequencyDays = {
    daily: 1,
    weekly: 7,
    monthly: 30
  }[settings.settlementFrequency]
  
  const lastSettlement = await prisma.settlement.findFirst({
    where: {
      userId,
      type: 'AUTOMATIC',
      createdAt: { gte: new Date(Date.now() - frequencyDays * 24 * 60 * 60 * 1000) }
    }
  })
  
  if (lastSettlement) {
    return
  }
  
  // Check if balance meets minimum requirement
  const userWallets = await prisma.wallet.findMany({
    where: {
      userId,
      isActive: true,
      type: { in: ['PERSONAL', 'BUSINESS', 'SAVINGS'] }
    }
  })
  
  const totalBalance = userWallets.reduce((sum, wallet) => 
    sum + Number(wallet.balanceBtc), 0
  )
  
  if (totalBalance >= settings.minimumSettlement) {
    const settlementRequest: SettlementRequest = {
      type: 'AUTOMATIC',
      destination: settings.preferredDestination || {
        type: 'address',
        details: process.env.SETTLEMENT_DEFAULT_ADDRESS || '',
        label: 'Default Settlement Address'
      },
      description: `Automatic ${settings.settlementFrequency} settlement`
    }
    
    await createSettlement(userId, settlementRequest, totalBalance)
  }
}

/**
 * Create a new settlement
 */
async function createSettlement(
  userId: string,
  request: SettlementRequest,
  currentBalance?: number
): Promise<SettlementResult> {
  const settlementId = crypto.randomUUID()
  
  try {
    // Determine settlement amount
    let amount: number
    if (request.type === 'MANUAL' && request.amount) {
      amount = request.amount * 100000000 // Convert BTC to satoshis
    } else if (currentBalance) {
      // Settle 80% of available balance, leaving some for fees and operations
      amount = Math.floor(currentBalance * 0.8)
    } else {
      throw new Error('Amount not specified and current balance not available')
    }
    
    // Get user's wallets to check available balance
    const userWallets = await prisma.wallet.findMany({
      where: {
        userId,
        isActive: true,
        type: { in: ['PERSONAL', 'BUSINESS', 'SAVINGS'] }
      }
    })
    
    const totalBalance = userWallets.reduce((sum, wallet) => 
      sum + Number(wallet.balanceBtc), 0
    )
    
    if (totalBalance < amount) {
      throw new Error('Insufficient balance for settlement')
    }
    
    // Calculate estimated fee (simplified)
    const estimatedFee = Math.floor(amount * 0.001) // 0.1% fee
    
    // Create settlement record
    const settlement = await prisma.settlement.create({
      data: {
        id: settlementId,
        userId,
        type: request.type as any,
        amount: BigInt(amount),
        fee: BigInt(estimatedFee),
        destination: JSON.stringify(request.destination),
        scheduledAt: request.scheduleAt,
        description: request.description || `${request.type} settlement`,
        status: request.scheduleAt ? 'PENDING' : 'PROCESSING'
      }
    })
    
    // If not scheduled, process immediately
    if (!request.scheduleAt) {
      const result = await processSettlement(settlement.id)
      return result
    }
    
    return {
      settlementId,
      status: 'pending',
      amount: amount / 100000000,
      fee: estimatedFee / 100000000,
      destination: request.destination?.details || 'Unknown',
      estimatedCompletion: request.scheduleAt
    }
    
  } catch (error) {
    console.error('Settlement creation error:', error)
    return {
      settlementId,
      status: 'failed',
      amount: 0,
      fee: 0,
      destination: request.destination?.details || 'Unknown',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

/**
 * Process a settlement transaction
 */
async function processSettlement(settlementId: string): Promise<SettlementResult> {
  const settlement = await prisma.settlement.findUnique({
    where: { id: settlementId },
    include: { user: true }
  })
  
  if (!settlement) {
    throw new Error('Settlement not found')
  }
  
  try {
    // Update status to processing
    await prisma.settlement.update({
      where: { id: settlementId },
      data: { status: 'PROCESSING' }
    })
    
    const destination = JSON.parse(settlement.destination)
    
    let result: any
    
    switch (destination.type) {
      case 'bank_account':
        result = await settleToBankAccount(settlement, destination)
        break
      case 'exchange':
        result = await settleToExchange(settlement, destination)
        break
      case 'lightning':
        result = await settleToLightning(settlement, destination)
        break
      case 'address':
        result = await settleToAddress(settlement, destination)
        break
      default:
        throw new Error(`Unknown settlement destination: ${destination.type}`)
    }
    
    // Update settlement with result
    await prisma.settlement.update({
      where: { id: settlementId },
      data: {
        status: 'COMPLETED',
        processedAt: new Date(),
        reference: result.reference,
        description: settlement.description + ` - Completed: ${result.reference}`
      }
    })
    
    return {
      settlementId,
      status: 'completed',
      amount: Number(settlement.amount) / 100000000,
      fee: Number(settlement.fee) / 100000000,
      destination: destination.details,
      txid: result.txid,
      estimatedCompletion: new Date()
    }
    
  } catch (error) {
    // Update settlement as failed
    await prisma.settlement.update({
      where: { id: settlementId },
      data: {
        status: 'FAILED',
        description: settlement.description + ` - Failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    })
    
    return {
      settlementId,
      status: 'failed',
      amount: Number(settlement.amount) / 100000000,
      fee: Number(settlement.fee) / 100000000,
      destination: 'Unknown',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

/**
 * Settle to bank account (would integrate with banking APIs)
 */
async function settleToBankAccount(settlement: any, destination: any): Promise<any> {
  // Mock implementation - in reality would integrate with banking APIs
  const reference = `BANK_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  return {
    reference,
    txid: `bank_${reference}`,
    status: 'completed'
  }
}

/**
 * Settle to exchange (would integrate with exchange APIs)
 */
async function settleToExchange(settlement: any, destination: any): Promise<any> {
  // Mock implementation - in reality would integrate with exchange APIs like Coinbase, Kraken, etc.
  const reference = `EXCHANGE_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 2000))
  
  return {
    reference,
    txid: `exchange_${reference}`,
    status: 'completed'
  }
}

/**
 * Settle to Lightning Network
 */
async function settleToLightning(settlement: any, destination: any): Promise<any> {
  // Mock implementation - in reality would create Lightning invoice/payment
  const reference = `LN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 500))
  
  return {
    reference,
    txid: `ln_${reference}`,
    status: 'completed'
  }
}

/**
 * Settle to Bitcoin address
 */
async function settleToAddress(settlement: any, destination: any): Promise<any> {
  // Mock implementation - in reality would create Bitcoin transaction
  const reference = `BTC_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 1500))
  
  return {
    reference,
    txid: `bitcoin_${reference}`,
    status: 'completed'
  }
}

/**
 * Get settlement settings for user
 */
async function getSettlementSettings(userId: string): Promise<SettlementSettings> {
  // In a real implementation, this would fetch from a settings table
  // For now, returning defaults
  return {
    autoSettlement: false,
    autoConvert: false,
    settlementThreshold: 10000000, // 0.1 BTC
    settlementFrequency: 'weekly',
    minimumSettlement: 1000000 // 0.01 BTC
  }
}

/**
 * GET: Retrieve settlements and settings
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action') || 'settlements'
    const userId = session.user.id
    
    switch (action) {
      case 'settlements': {
        const limit = parseInt(searchParams.get('limit') || '50')
        const offset = parseInt(searchParams.get('offset') || '0')
        const status = searchParams.get('status')
        
        const whereClause: any = { userId }
        if (status) {
          whereClause.status = status.toUpperCase()
        }
        
        const settlements = await prisma.settlement.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset
        })
        
        return NextResponse.json({
          settlements: settlements.map(settlement => ({
            ...settlement,
            amount: Number(settlement.amount) / 100000000,
            fee: Number(settlement.fee) / 100000000,
            destination: JSON.parse(settlement.destination || '{}')
          })),
          count: settlements.length,
          hasMore: settlements.length === limit
        })
      }
      
      case 'settings': {
        const settings = await getSettlementSettings(userId)
        return NextResponse.json({ settings })
      }
      
      case 'reports': {
        const timeframe = searchParams.get('timeframe') || '30d'
        const days = timeframe === '7d' ? 7 : timeframe === '30d' ? 30 : 90
        const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
        
        const settlements = await prisma.settlement.findMany({
          where: {
            userId,
            status: 'COMPLETED',
            processedAt: { gte: startDate }
          }
        })
        
        const totalSettled = settlements.reduce((sum, s) => sum + Number(s.amount), 0)
        const totalFees = settlements.reduce((sum, s) => sum + Number(s.fee), 0)
        const settlementCount = settlements.length
        
        return NextResponse.json({
          summary: {
            totalSettled: totalSettled / 100000000,
            totalFees: totalFees / 100000000,
            settlementCount,
            averageSettlement: settlementCount > 0 ? (totalSettled / settlementCount) / 100000000 : 0
          },
          settlements: settlements.map(s => ({
            ...s,
            amount: Number(s.amount) / 100000000,
            fee: Number(s.fee) / 100000000
          })),
          timeframe
        })
      }
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    
  } catch (error) {
    console.error('Settlement GET error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve settlement data' },
      { status: 500 }
    )
  }
}

/**
 * POST: Create settlements and update settings
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { action } = body
    const userId = session.user.id
    
    switch (action) {
      case 'settle': {
        const validatedData = settlementRequestSchema.parse(body)
        
        // Get current balance for automatic calculations
        const userWallets = await prisma.wallet.findMany({
          where: {
            userId,
            isActive: true,
            type: { in: ['PERSONAL', 'BUSINESS', 'SAVINGS'] }
          }
        })
        
        const currentBalance = userWallets.reduce((sum, wallet) => 
          sum + Number(wallet.balanceBtc), 0
        )
        
        const result = await createSettlement(userId, validatedData, currentBalance)
        
        return NextResponse.json({
          success: true,
          settlement: result
        })
      }
      
      case 'settings': {
        const validatedData = settlementSettingsSchema.parse(body)
        
        // In a real implementation, save to user settings table
        // For now, just return the settings
        return NextResponse.json({
          success: true,
          settings: validatedData
        })
      }
      
      case 'threshold': {
        const validatedData = thresholdSchema.parse(body)
        
        // Process threshold-based settlement
        const userWallets = await prisma.wallet.findMany({
          where: {
            userId,
            isActive: true,
            type: { in: ['PERSONAL', 'BUSINESS', 'SAVINGS'] }
          }
        })
        
        const totalBalance = userWallets.reduce((sum, wallet) => 
          sum + Number(wallet.balanceBtc), 0
        )
        
        let shouldSettle = false
        
        switch (validatedData.type) {
          case 'amount':
            shouldSettle = totalBalance >= validatedData.value * 100000000 // Convert BTC to satoshis
            break
          case 'percentage':
            shouldSettle = totalBalance >= (totalBalance * validatedData.value / 100)
            break
          case 'time':
            // This would check time-based thresholds
            shouldSettle = false
            break
        }
        
        if (shouldSettle) {
          const settlementRequest: SettlementRequest = {
            type: 'THRESHOLD',
            destination: validatedData.destination,
            description: 'Threshold-based settlement'
          }
          
          const result = await createSettlement(userId, settlementRequest, totalBalance)
          
          return NextResponse.json({
            success: true,
            triggered: true,
            settlement: result
          })
        }
        
        return NextResponse.json({
          success: true,
          triggered: false,
          reason: 'Threshold not met'
        })
      }
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    
  } catch (error) {
    console.error('Settlement POST error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to process settlement request' },
      { status: 500 }
    )
  }
}

/**
 * PUT: Update settlement or settings
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { settlementId, ...updateData } = body
    const userId = session.user.id
    
    if (!settlementId) {
      return NextResponse.json({ error: 'Settlement ID required' }, { status: 400 })
    }
    
    // Verify settlement ownership
    const settlement = await prisma.settlement.findFirst({
      where: { id: settlementId, userId }
    })
    
    if (!settlement) {
      return NextResponse.json({ error: 'Settlement not found' }, { status: 404 })
    }
    
    if (settlement.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Cannot update non-pending settlement' },
        { status: 400 }
      )
    }
    
    // Update settlement
    const allowedFields = ['scheduleAt', 'description', 'destination']
    const updates: any = {}
    
    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        updates[field] = field === 'destination' ? JSON.stringify(updateData[field]) : updateData[field]
      }
    }
    
    const updatedSettlement = await prisma.settlement.update({
      where: { id: settlementId },
      data: updates
    })
    
    return NextResponse.json({
      success: true,
      settlement: {
        ...updatedSettlement,
        amount: Number(updatedSettlement.amount) / 100000000,
        fee: Number(updatedSettlement.fee) / 100000000,
        destination: JSON.parse(updatedSettlement.destination || '{}')
      }
    })
    
  } catch (error) {
    console.error('Settlement PUT error:', error)
    return NextResponse.json(
      { error: 'Failed to update settlement' },
      { status: 500 }
    )
  }
}

/**
 * DELETE: Cancel pending settlement
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { searchParams } = new URL(request.url)
    const settlementId = searchParams.get('settlementId')
    const userId = session.user.id
    
    if (!settlementId) {
      return NextResponse.json({ error: 'Settlement ID required' }, { status: 400 })
    }
    
    // Verify settlement ownership
    const settlement = await prisma.settlement.findFirst({
      where: { id: settlementId, userId }
    })
    
    if (!settlement) {
      return NextResponse.json({ error: 'Settlement not found' }, { status: 404 })
    }
    
    if (settlement.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Cannot cancel non-pending settlement' },
        { status: 400 }
      )
    }
    
    // Cancel settlement
    await prisma.settlement.update({
      where: { id: settlementId },
      data: { 
        status: 'CANCELLED',
        description: settlement.description + ' - Cancelled by user'
      }
    })
    
    return NextResponse.json({
      success: true,
      message: 'Settlement cancelled successfully'
    })
    
  } catch (error) {
    console.error('Settlement DELETE error:', error)
    return NextResponse.json(
      { error: 'Failed to cancel settlement' },
      { status: 500 }
    )
  }
}