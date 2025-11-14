import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { createTransaction } from '@/lib/bitcoin'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const sendSchema = z.object({
  to: z.string().min(1, 'Address is required'),
  amount: z.number().positive('Amount must be positive'),
  feeRate: z.number().optional().default('average'),
  description: z.string().optional(),
  walletType: z.enum(['personal', 'business', 'savings']).default('personal')
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = sendSchema.parse(body)

    // Get user's wallet
    const wallet = await prisma.wallet.findFirst({
      where: {
        userId: session.user.id,
        type: validatedData.walletType as any,
        network: 'mainnet'
      },
      include: {
        accounts: true
      }
    })

    if (!wallet) {
      return NextResponse.json(
        { error: 'Wallet not found' },
        { status: 404 }
      )
    }

    // Create and send transaction
    const transaction = await createTransaction({
      toAddress: validatedData.to,
      amount: validatedData.amount,
      feeRate: validatedData.feeRate,
      walletXpub: wallet.xpub
    })

    // Save transaction to database
    const savedTx = await prisma.transaction.create({
      data: {
        userId: session.user.id,
        walletId: wallet.id,
        type: 'sent',
        amount: validatedData.amount,
        fee: transaction.fee,
        status: 'pending',
        hash: transaction.txHash,
        address: validatedData.to,
        confirmations: 0,
        description: validatedData.description || '',
        timestamp: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      transaction: {
        id: savedTx.id,
        hash: transaction.txHash,
        amount: validatedData.amount,
        fee: transaction.fee,
        status: 'pending',
        timestamp: Date.now()
      }
    })
  } catch (error) {
    console.error('Send transaction error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to send transaction' },
      { status: 500 }
    )
  }
}