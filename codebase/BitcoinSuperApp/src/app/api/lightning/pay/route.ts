import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { payLightningInvoice } from '@/lib/lightning'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const paymentSchema = z.object({
  paymentRequest: z.string().min(1, 'Payment request is required'),
  maxFeeRate: z.number().optional().default(1000), // sats per vByte
  walletType: z.enum(['personal', 'business', 'savings']).default('personal')
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = paymentSchema.parse(body)

    // Get user's Lightning wallet
    const wallet = await prisma.wallet.findFirst({
      where: {
        userId: session.user.id,
        type: validatedData.walletType as any,
        network: 'mainnet'
      },
      include: {
        lightningChannel: true
      }
    })

    if (!wallet || !wallet.lightningChannel) {
      return NextResponse.json(
        { error: 'Lightning wallet not found' },
        { status: 404 }
      )
    }

    // Pay Lightning invoice
    const payment = await payLightningInvoice({
      paymentRequest: validatedData.paymentRequest,
      maxFeeRate: validatedData.maxFeeRate,
      lndMacaroon: wallet.lightningChannel.macaroon
    })

    // Save payment transaction to database
    const transaction = await prisma.transaction.create({
      data: {
        userId: session.user.id,
        walletId: wallet.id,
        type: 'sent',
        amount: payment.amount,
        fee: payment.fee,
        status: payment.success ? 'confirmed' : 'failed',
        hash: payment.paymentHash,
        description: `Lightning payment: ${payment.description}`,
        timestamp: new Date()
      }
    })

    return NextResponse.json({
      success: payment.success,
      payment: {
        id: transaction.id,
        paymentHash: payment.paymentHash,
        amount: payment.amount,
        fee: payment.fee,
        status: payment.success ? 'confirmed' : 'failed',
        preimage: payment.preimage,
        timestamp: Date.now()
      },
      error: payment.error || null
    })
  } catch (error) {
    console.error('Pay Lightning invoice error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to pay Lightning invoice' },
      { status: 500 }
    )
  }
}