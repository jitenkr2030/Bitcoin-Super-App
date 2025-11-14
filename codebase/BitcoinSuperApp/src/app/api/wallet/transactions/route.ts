import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(request.url)
    const walletType = url.searchParams.get('walletType') || 'personal'
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const type = url.searchParams.get('type') // sent, received
    const status = url.searchParams.get('status') // pending, confirmed, failed

    const where: any = {
      userId: session.user.id
    }

    if (walletType && walletType !== 'all') {
      where.wallet = {
        type: walletType as any
      }
    }

    if (type) {
      where.type = type
    }

    if (status) {
      where.status = status
    }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        include: {
          wallet: true,
          lightningInvoice: true
        },
        orderBy: {
          timestamp: 'desc'
        },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.transaction.count({ where })
    ])

    const formattedTransactions = transactions.map(tx => ({
      id: tx.id,
      hash: tx.hash || tx.txId || '',
      type: tx.type,
      amount: tx.amount,
      fee: tx.fee || 0,
      status: tx.status,
      timestamp: new Date(tx.timestamp).getTime(),
      address: tx.address || '',
      confirmations: tx.confirmations || 0,
      description: tx.description || '',
      walletType: tx.wallet.type
    }))

    return NextResponse.json({
      transactions: formattedTransactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Transactions fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    )
  }
}