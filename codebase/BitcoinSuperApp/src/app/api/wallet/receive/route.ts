import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { generateNewAddress } from '@/lib/bitcoin'
import { prisma } from '@/lib/db'
import QRCode from 'qrcode'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { amount, description, walletType = 'personal' } = body

    // Get user's wallet
    const wallet = await prisma.wallet.findFirst({
      where: {
        userId: session.user.id,
        type: walletType as any,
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

    // Generate new receive address
    const address = await generateNewAddress(wallet.xpub, 0)

    // Generate Bitcoin URI
    const bitcoinUri = amount 
      ? `bitcoin:${address}?amount=${amount}${description ? `&message=${encodeURIComponent(description)}` : ''}`
      : `bitcoin:${address}`

    // Generate QR code
    const qrCodeDataUrl = await QRCode.toDataURL(bitcoinUri, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      quality: 0.92,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      },
      width: 256
    })

    // Create transaction record for tracking
    const transaction = await prisma.transaction.create({
      data: {
        userId: session.user.id,
        walletId: wallet.id,
        type: 'received',
        amount: amount || 0,
        status: 'pending',
        address: address,
        description: description || '',
        timestamp: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      address: address,
      bitcoinUri: bitcoinUri,
      qrCode: qrCodeDataUrl,
      amount: amount || null,
      description: description || null,
      transactionId: transaction.id
    })
  } catch (error) {
    console.error('Generate address error:', error)
    return NextResponse.json(
      { error: 'Failed to generate address' },
      { status: 500 }
    )
  }
}