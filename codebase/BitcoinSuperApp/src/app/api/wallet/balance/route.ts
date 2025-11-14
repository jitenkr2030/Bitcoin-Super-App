import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { getBitcoinBalance } from '@/lib/bitcoin'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(request.url)
    const walletType = url.searchParams.get('walletType') || 'personal'
    
    // Get user's wallets from database
    const wallets = await prisma.wallet.findMany({
      where: {
        userId: session.user.id,
        type: walletType as any
      },
      include: {
        accounts: true
      }
    })

    if (wallets.length === 0) {
      return NextResponse.json({
        bitcoin: { confirmed: 0, unconfirmed: 0, total: 0 },
        lightning: { available: 0, pending: 0, total: 0 }
      })
    }

    // Get Bitcoin balance from first wallet
    const bitcoinWallet = wallets.find(w => w.network === 'mainnet')
    const bitcoinBalance = bitcoinWallet 
      ? await getBitcoinBalance(bitcoinWallet.xpub)
      : { confirmed: 0, unconfirmed: 0, total: 0 }

    // Get Lightning balance from database (simplified)
    const lightningBalance = {
      available: 0,
      pending: 0,
      total: 0
    }

    return NextResponse.json({
      bitcoin: bitcoinBalance,
      lightning: lightningBalance
    })
  } catch (error) {
    console.error('Balance fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch balance' },
      { status: 500 }
    )
  }
}