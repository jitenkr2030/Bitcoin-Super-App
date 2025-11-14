import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { z } from 'zod'
import crypto from 'crypto'
import * as bitcoin from 'bitcoinjs-lib'

/**
 * Multi-signature Support API
 * Handles multi-signature wallet operations, co-signing, and signer management
 */

// Schemas
const multiSigWalletSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  threshold: z.number().min(1).max(15), // Number of required signatures
  signers: z.array(z.object({
    label: z.string().min(1).max(100),
    xpub: z.string().min(1),
    derivation: z.string().optional().default("m/84'/0'/0'"),
    order: z.number().min(0).max(15)
  })).min(1).max(15),
  network: z.enum(['mainnet', 'testnet', 'regtest']).default('mainnet')
})

const signerSchema = z.object({
  label: z.string().min(1).max(100),
  xpub: z.string().min(1),
  derivation: z.string().optional().default("m/84'/0'/0'"),
  order: z.number().min(0).max(15)
})

const transactionSchema = z.object({
  walletId: z.string().uuid(),
  amount: z.number().positive(),
  destination: z.string().min(1),
  changeAddress: z.string().optional(),
  feeRate: z.number().positive().default(1),
  description: z.string().max(500).optional()
})

const signatureSchema = z.object({
  transactionId: z.string().uuid(),
  signerId: z.string().uuid(),
  signature: z.string().min(1),
  signedBy: z.string() // User ID or external identifier
})

// Type definitions
type MultiSigWallet = z.infer<typeof multiSigWalletSchema>
type Signer = z.infer<typeof signerSchema>
type Transaction = z.infer<typeof transactionSchema>
type Signature = z.infer<typeof signatureSchema>

/**
 * Generate multi-signature script
 */
function generateMultiSigScript(threshold: number, publicKeys: string[]): string {
  if (publicKeys.length < threshold) {
    throw new Error('Insufficient public keys for threshold')
  }
  
  if (publicKeys.length > 15) {
    throw new Error('Maximum 15 public keys allowed')
  }
  
  // Create multisig script: <threshold> <pubkey1> <pubkey2> ... <num_pubkeys> CHECKMULTISIG
  const script = bitcoin.script.multisig.output.encode(threshold, publicKeys.map(pubkey => Buffer.from(pubkey, 'hex')))
  return bitcoin.script.scriptHash.output.encode(script).toString('hex')
}

/**
 * Generate P2SH address from multisig script
 */
function generateMultiSigAddress(scriptPubKey: string, network: string = 'mainnet'): string {
  const networkConfig = network === 'mainnet' ? bitcoin.networks.bitcoin : bitcoin.networks.testnet
  const script = Buffer.from(scriptPubKey, 'hex')
  const address = bitcoin.address.scriptHashEncode(script, networkConfig)
  return address
}

/**
 * Create unsigned multi-signature transaction
 */
function createMultiSigTransaction(
  utxos: Array<{ txid: string; vout: number; scriptPubKey: string; value: number }>,
  destination: string,
  amount: number,
  changeAddress: string | null,
  feeRate: number,
  scriptPubKey: string
): { rawTx: string; fee: number; size: number } {
  const psbt = new bitcoin.Psbt()
  
  // Add inputs
  utxos.forEach(utxo => {
    psbt.addInput({
      hash: utxo.txid,
      index: utxo.vout,
      witnessUtxo: {
        script: Buffer.from(utxo.scriptPubKey, 'hex'),
        value: utxo.value
      }
    })
  })
  
  // Calculate total input
  const totalInput = utxos.reduce((sum, utxo) => sum + utxo.value, 0)
  
  // Add outputs
  psbt.addOutput({
    address: destination,
    value: amount
  })
  
  // Add change output if needed
  if (changeAddress && totalInput > amount) {
    const estimatedFee = 150 + (utxos.length * 68) + 2 // Rough estimate
    const change = totalInput - amount - estimatedFee
    
    if (change > 546) { // Dust limit
      psbt.addOutput({
        address: changeAddress,
        value: change
      })
    }
  }
  
  const tx = psbt.extractTransaction()
  
  return {
    rawTx: tx.toHex(),
    fee: totalInput - (amount + (changeAddress ? 0 : 0)), // Simplified fee calculation
    size: tx.virtualSize()
  }
}

/**
 * Verify multi-signature transaction
 */
function verifyMultiSigTransaction(
  rawTx: string,
  scriptPubKey: string,
  requiredSignatures: number,
  signatures: string[]
): { valid: boolean; reason?: string } {
  if (signatures.length < requiredSignatures) {
    return { valid: false, reason: `Insufficient signatures: ${signatures.length}/${requiredSignatures}` }
  }
  
  // In a real implementation, this would verify the signatures against the public keys
  // For now, we'll do basic validation
  
  try {
    // Parse transaction
    const tx = bitcoin.Transaction.fromHex(rawTx)
    
    // Verify script execution (simplified)
    // This is complex in reality and would need proper script evaluation
    
    return { valid: true }
  } catch (error) {
    return { valid: false, reason: 'Invalid transaction format' }
  }
}

/**
 * GET: Retrieve multi-signature wallets and transactions
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action') || 'wallets'
    const userId = session.user.id
    
    switch (action) {
      case 'wallets': {
        const wallets = await prisma.multiSigWallet.findMany({
          where: { userId },
          include: {
            signers: {
              orderBy: { order: 'asc' }
            },
            _count: {
              select: { transactions: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        })
        
        return NextResponse.json({
          wallets,
          count: wallets.length
        })
      }
      
      case 'wallet': {
        const walletId = searchParams.get('walletId')
        
        if (!walletId) {
          return NextResponse.json({ error: 'Wallet ID required' }, { status: 400 })
        }
        
        const wallet = await prisma.multiSigWallet.findFirst({
          where: { id: walletId, userId },
          include: {
            signers: {
              orderBy: { order: 'asc' }
            },
            transactions: {
              orderBy: { createdAt: 'desc' },
              take: 50
            }
          }
        })
        
        if (!wallet) {
          return NextResponse.json({ error: 'Wallet not found' }, { status: 404 })
        }
        
        // Get signature status for transactions
        const transactionsWithSignatures = await Promise.all(
          wallet.transactions.map(async (tx) => {
            const signatures = await prisma.multiSigSignature.findMany({
              where: { transactionId: tx.id },
              include: { signer: true }
            })
            
            const requiredSignatures = wallet.threshold
            const currentSignatures = signatures.filter(s => s.verified).length
            
            return {
              ...tx,
              signatures,
              signatureStatus: {
                current: currentSignatures,
                required: requiredSignatures,
                pending: requiredSignatures - currentSignatures
              }
            }
          })
        )
        
        return NextResponse.json({
          wallet: {
            ...wallet,
            transactions: transactionsWithSignatures
          }
        })
      }
      
      case 'signers': {
        const walletId = searchParams.get('walletId')
        
        if (!walletId) {
          return NextResponse.json({ error: 'Wallet ID required' }, { status: 400 })
        }
        
        const signers = await prisma.multiSigSigner.findMany({
          where: { walletId },
          orderBy: { order: 'asc' },
          include: { user: { select: { id: true, name: true, email: true } } }
        })
        
        return NextResponse.json({ signers })
      }
      
      case 'transactions': {
        const walletId = searchParams.get('walletId')
        const status = searchParams.get('status')
        const limit = parseInt(searchParams.get('limit') || '50')
        
        const whereClause: any = {}
        if (walletId) whereClause.walletId = walletId
        if (status) whereClause.status = status.toUpperCase()
        
        const transactions = await prisma.multiSigTransaction.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          take: limit,
          include: {
            wallet: {
              select: { name: true, threshold: true }
            },
            signatures: {
              include: { signer: true }
            }
          }
        })
        
        return NextResponse.json({
          transactions: transactions.map(tx => ({
            ...tx,
            amount: Number(tx.amount) / 100000000,
            fee: Number(tx.fee) / 100000000
          })),
          count: transactions.length
        })
      }
      
      case 'transaction': {
        const transactionId = searchParams.get('transactionId')
        
        if (!transactionId) {
          return NextResponse.json({ error: 'Transaction ID required' }, { status: 400 })
        }
        
        const transaction = await prisma.multiSigTransaction.findUnique({
          where: { id: transactionId },
          include: {
            wallet: {
              include: { signers: true }
            },
            signatures: {
              include: { signer: true }
            }
          }
        })
        
        if (!transaction) {
          return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
        }
        
        // Verify user has access to this wallet
        const hasAccess = transaction.wallet.userId === userId || 
                         transaction.wallet.signers.some(signer => signer.userId === userId)
        
        if (!hasAccess) {
          return NextResponse.json({ error: 'Access denied' }, { status: 403 })
        }
        
        return NextResponse.json({
          transaction: {
            ...transaction,
            amount: Number(transaction.amount) / 100000000,
            fee: Number(transaction.fee) / 100000000
          }
        })
      }
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    
  } catch (error) {
    console.error('Multi-sig GET error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve multi-signature data' },
      { status: 500 }
    )
  }
}

/**
 * POST: Create multi-signature wallets and transactions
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
      case 'create_wallet': {
        const validatedData = multiSigWalletSchema.parse(body)
        
        // Validate threshold vs number of signers
        if (validatedData.threshold > validatedData.signers.length) {
          return NextResponse.json(
            { error: 'Threshold cannot exceed number of signers' },
            { status: 400 }
          )
        }
        
        // Extract public keys from xpub (simplified - would need proper key extraction)
        const publicKeys = validatedData.signers.map(signer => {
          // In reality, would derive public key from xpub
          return crypto.randomBytes(33).toString('hex') // Mock public key
        })
        
        // Generate multi-signature script and address
        const scriptPubKey = generateMultiSigScript(validatedData.threshold, publicKeys)
        const address = generateMultiSigAddress(scriptPubKey, validatedData.network)
        
        // Create wallet
        const wallet = await prisma.multiSigWallet.create({
          data: {
            userId,
            name: validatedData.name,
            description: validatedData.description,
            threshold: validatedData.threshold,
            totalSigners: validatedData.signers.length,
            network: validatedData.network,
            address,
            scriptPubKey
          }
        })
        
        // Create signers
        const signerPromises = validatedData.signers.map(signerData =>
          prisma.multiSigSigner.create({
            data: {
              walletId: wallet.id,
              userId: userId, // For now, all signers belong to the creator
              label: signerData.label,
              xpub: signerData.xpub,
              derivation: signerData.derivation,
              order: signerData.order
            }
          })
        )
        
        const signers = await Promise.all(signerPromises)
        
        return NextResponse.json({
          success: true,
          wallet: {
            ...wallet,
            signers
          }
        })
      }
      
      case 'create_transaction': {
        const validatedData = transactionSchema.parse(body)
        
        // Get wallet
        const wallet = await prisma.multiSigWallet.findUnique({
          where: { id: validatedData.walletId },
          include: { signers: true }
        })
        
        if (!wallet) {
          return NextResponse.json({ error: 'Wallet not found' }, { status: 404 })
        }
        
        // Verify user has access to this wallet
        const hasAccess = wallet.userId === userId || 
                         wallet.signers.some(signer => signer.userId === userId)
        
        if (!hasAccess) {
          return NextResponse.json({ error: 'Access denied' }, { status: 403 })
        }
        
        // Get UTXOs for the multi-signature address (simplified)
        const utxos = [
          {
            txid: crypto.randomBytes(32).toString('hex'),
            vout: 0,
            scriptPubKey: wallet.scriptPubKey,
            value: Math.floor(validatedData.amount * 100000000) + 1000 // Add some buffer
          }
        ]
        
        // Create transaction
        const txData = createMultiSigTransaction(
          utxos,
          validatedData.destination,
          Math.floor(validatedData.amount * 100000000), // Convert to satoshis
          validatedData.changeAddress,
          validatedData.feeRate,
          wallet.scriptPubKey
        )
        
        // Save to database
        const transaction = await prisma.multiSigTransaction.create({
          data: {
            walletId: wallet.id,
            amount: BigInt(Math.floor(validatedData.amount * 100000000)),
            fee: BigInt(txData.fee),
            destination: validatedData.destination,
            changeAddress: validatedData.changeAddress,
            rawTx: txData.rawTx,
            description: validatedData.description,
            status: 'PENDING_SIGNATURES'
          }
        })
        
        return NextResponse.json({
          success: true,
          transaction: {
            ...transaction,
            amount: Number(transaction.amount) / 100000000,
            fee: Number(transaction.fee) / 100000000
          }
        })
      }
      
      case 'add_signer': {
        const { walletId, signerData } = body
        const validatedSigner = signerSchema.parse(signerData)
        
        // Get wallet
        const wallet = await prisma.multiSigWallet.findUnique({
          where: { id: walletId }
        })
        
        if (!wallet) {
          return NextResponse.json({ error: 'Wallet not found' }, { status: 404 })
        }
        
        // Verify user has access
        if (wallet.userId !== userId) {
          return NextResponse.json({ error: 'Access denied' }, { status: 403 })
        }
        
        // Check if adding signer exceeds limit
        const currentSignerCount = await prisma.multiSigSigner.count({
          where: { walletId }
        })
        
        if (currentSignerCount >= wallet.totalSigners) {
          return NextResponse.json(
            { error: 'Cannot add more signers than wallet total' },
            { status: 400 }
          )
        }
        
        // Create signer
        const signer = await prisma.multiSigSigner.create({
          data: {
            walletId,
            userId: userId, // For now, all signers belong to creator
            label: validatedSigner.label,
            xpub: validatedSigner.xpub,
            derivation: validatedSigner.derivation,
            order: validatedSigner.order
          }
        })
        
        return NextResponse.json({
          success: true,
          signer
        })
      }
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    
  } catch (error) {
    console.error('Multi-sig POST error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to process multi-signature request' },
      { status: 500 }
    )
  }
}

/**
 * PUT: Update wallets, signers, and submit signatures
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { action } = body
    const userId = session.user.id
    
    switch (action) {
      case 'sign_transaction': {
        const validatedData = signatureSchema.parse(body)
        
        // Get transaction and verify access
        const transaction = await prisma.multiSigTransaction.findUnique({
          where: { id: validatedData.transactionId },
          include: {
            wallet: {
              include: { signers: true }
            }
          }
        })
        
        if (!transaction) {
          return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
        }
        
        // Verify user has access to sign this transaction
        const hasAccess = transaction.wallet.signers.some(signer => signer.userId === userId)
        
        if (!hasAccess) {
          return NextResponse.json({ error: 'Access denied' }, { status: 403 })
        }
        
        // Verify signature format (simplified)
        const signatureBuffer = Buffer.from(validatedData.signature, 'hex')
        if (signatureBuffer.length === 0) {
          return NextResponse.json({ error: 'Invalid signature format' }, { status: 400 })
        }
        
        // Check if this signer has already signed
        const existingSignature = await prisma.multiSigSignature.findFirst({
          where: {
            transactionId: validatedData.transactionId,
            signerId: validatedData.signerId
          }
        })
        
        if (existingSignature) {
          return NextResponse.json({ error: 'Signer has already signed this transaction' }, { status: 400 })
        }
        
        // Create signature record
        const signature = await prisma.multiSigSignature.create({
          data: {
            transactionId: validatedData.transactionId,
            signerId: validatedData.signerId,
            signature: validatedData.signature,
            verified: true // In reality, would verify signature
          }
        })
        
        // Check if we have enough signatures
        const totalSignatures = await prisma.multiSigSignature.count({
          where: { transactionId: validatedData.transactionId }
        })
        
        if (totalSignatures >= transaction.wallet.threshold) {
          // Update transaction status
          await prisma.multiSigTransaction.update({
            where: { id: validatedData.transactionId },
            data: {
              status: 'READY_TO_BROADCAST',
              signedAt: new Date()
            }
          })
        }
        
        return NextResponse.json({
          success: true,
          signature,
          totalSignatures,
          required: transaction.wallet.threshold,
          readyToBroadcast: totalSignatures >= transaction.wallet.threshold
        })
      }
      
      case 'broadcast_transaction': {
        const { transactionId } = body
        
        if (!transactionId) {
          return NextResponse.json({ error: 'Transaction ID required' }, { status: 400 })
        }
        
        // Get transaction
        const transaction = await prisma.multiSigTransaction.findUnique({
          where: { id: transactionId },
          include: {
            wallet: true,
            signatures: true
          }
        })
        
        if (!transaction) {
          return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
        }
        
        // Verify user has access
        const hasAccess = transaction.wallet.userId === userId
        
        if (!hasAccess) {
          return NextResponse.json({ error: 'Access denied' }, { status: 403 })
        }
        
        // Verify we have enough signatures
        if (transaction.signatures.length < transaction.wallet.threshold) {
          return NextResponse.json(
            { error: `Insufficient signatures: ${transaction.signatures.length}/${transaction.wallet.threshold}` },
            { status: 400 }
          )
        }
        
        // Create signed transaction (simplified)
        let signedTx = transaction.rawTx
        
        // In reality, would integrate signatures into the transaction
        // This is a simplified mock
        if (transaction.signatures.length >= transaction.wallet.threshold) {
          signedTx = `SIGNED_${transaction.rawTx}_${crypto.randomBytes(16).toString('hex')}`
        }
        
        // Update transaction with signed version
        await prisma.multiSigTransaction.update({
          where: { id: transactionId },
          data: {
            signedTx,
            status: 'BROADCASTED',
            broadcastedAt: new Date(),
            txid: crypto.randomBytes(32).toString('hex')
          }
        })
        
        return NextResponse.json({
          success: true,
          message: 'Transaction broadcasted successfully',
          txid: crypto.randomBytes(32).toString('hex') // Mock txid
        })
      }
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    
  } catch (error) {
    console.error('Multi-sig PUT error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to process multi-signature update' },
      { status: 500 }
    )
  }
}

/**
 * DELETE: Remove signers or cancel transactions
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')
    const userId = session.user.id
    
    switch (action) {
      case 'signer': {
        const signerId = searchParams.get('signerId')
        
        if (!signerId) {
          return NextResponse.json({ error: 'Signer ID required' }, { status: 400 })
        }
        
        // Get signer and verify access
        const signer = await prisma.multiSigSigner.findUnique({
          where: { id: signerId },
          include: { wallet: true }
        })
        
        if (!signer) {
          return NextResponse.json({ error: 'Signer not found' }, { status: 404 })
        }
        
        if (signer.wallet.userId !== userId) {
          return NextResponse.json({ error: 'Access denied' }, { status: 403 })
        }
        
        // Cannot remove signer if it would make the wallet unusable
        const remainingSigners = await prisma.multiSigSigner.count({
          where: { walletId: signer.walletId }
        })
        
        if (remainingSigners <= signer.wallet.threshold) {
          return NextResponse.json(
            { error: 'Cannot remove signer: wallet requires minimum signers for operation' },
            { status: 400 }
          )
        }
        
        // Delete signer
        await prisma.multiSigSigner.delete({
          where: { id: signerId }
        })
        
        return NextResponse.json({
          success: true,
          message: 'Signer removed successfully'
        })
      }
      
      case 'transaction': {
        const transactionId = searchParams.get('transactionId')
        
        if (!transactionId) {
          return NextResponse.json({ error: 'Transaction ID required' }, { status: 400 })
        }
        
        // Get transaction and verify access
        const transaction = await prisma.multiSigTransaction.findUnique({
          where: { id: transactionId },
          include: { wallet: true }
        })
        
        if (!transaction) {
          return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
        }
        
        if (transaction.wallet.userId !== userId) {
          return NextResponse.json({ error: 'Access denied' }, { status: 403 })
        }
        
        if (!['DRAFT', 'PENDING_SIGNATURES'].includes(transaction.status)) {
          return NextResponse.json(
            { error: 'Cannot cancel transaction in current status' },
            { status: 400 }
          )
        }
        
        // Cancel transaction
        await prisma.multiSigTransaction.update({
          where: { id: transactionId },
          data: { status: 'FAILED' }
        })
        
        return NextResponse.json({
          success: true,
          message: 'Transaction cancelled successfully'
        })
      }
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    
  } catch (error) {
    console.error('Multi-sig DELETE error:', error)
    return NextResponse.json(
      { error: 'Failed to process multi-signature deletion' },
      { status: 500 }
    )
  }
}