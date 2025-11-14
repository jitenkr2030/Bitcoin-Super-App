import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { createLightningInvoice } from '@/lib/lightning'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const invoiceSchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  description: z.string().min(1, 'Description is required'),
  expiry: z.number().optional().default(3600), // 1 hour
  walletType: z.enum(['personal', 'business', 'savings']).default('personal')
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = invoiceSchema.parse(body)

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

    // Create Lightning invoice
    const invoice = await createLightningInvoice({
      amount: validatedData.amount,
      description: validatedData.description,
      expiry: validatedData.expiry,
      lndMacaroon: wallet.lightningChannel.macaroon
    })

    // Save invoice to database
    const savedInvoice = await prisma.lightningInvoice.create({
      data: {
        userId: session.user.id,
        walletId: wallet.id,
        paymentRequest: invoice.paymentRequest,
        paymentHash: invoice.paymentHash,
        amount: validatedData.amount,
        description: validatedData.description,
        status: 'pending',
        expiry: new Date(Date.now() + validatedData.expiry * 1000),
        timestamp: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      invoice: {
        id: savedInvoice.id,
        paymentRequest: invoice.paymentRequest,
        paymentHash: invoice.paymentHash,
        amount: validatedData.amount,
        description: validatedData.description,
        expiry: validatedData.expiry,
        status: 'pending',
        timestamp: Date.now()
      }
    })
  } catch (error) {
    console.error('Create Lightning invoice error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create Lightning invoice' },
      { status: 500 }
    )
  }
}