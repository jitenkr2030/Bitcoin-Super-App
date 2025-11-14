'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Bitcoin, Zap } from 'lucide-react'
import { useWalletStore } from '@/lib/store'

interface BalanceDisplayProps {
  showLabels?: boolean
  compact?: boolean
}

export function BalanceDisplay({ showLabels = true, compact = false }: BalanceDisplayProps) {
  const { bitcoinBalance, lightningBalance } = useWalletStore()

  const formatAmount = (amount: number) => {
    return (amount / 100000000).toFixed(8) // Convert satoshis to BTC
  }

  const formatFiatAmount = (amount: number) => {
    // Assuming BTC price of $43,000 for conversion
    const btcPrice = 43000
    const fiatValue = (amount / 100000000) * btcPrice
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(fiatValue)
  }

  if (compact) {
    return (
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <Bitcoin className="h-5 w-5 text-orange-600" />
          <div>
            <p className="text-sm font-medium text-gray-700">BTC</p>
            <p className="text-lg font-bold text-gray-900">
              {formatAmount(bitcoinBalance.total)}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-yellow-600" />
          <div>
            <p className="text-sm font-medium text-gray-700">Lightning</p>
            <p className="text-lg font-bold text-gray-900">
              {formatAmount(lightningBalance.total)}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card className="border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-orange-700">
            {showLabels ? 'Bitcoin Balance' : 'Bitcoin'}
          </CardTitle>
          <Bitcoin className="h-5 w-5 text-orange-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-900">
            {formatAmount(bitcoinBalance.total)} BTC
          </div>
          <p className="text-xs text-orange-600 mt-1">
            {formatFiatAmount(bitcoinBalance.total)}
          </p>
          {showLabels && (
            <div className="mt-3 space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-orange-600">Confirmed:</span>
                <span className="text-orange-700 font-medium">
                  {formatAmount(bitcoinBalance.confirmed)} BTC
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-orange-600">Unconfirmed:</span>
                <span className="text-orange-700 font-medium">
                  {formatAmount(bitcoinBalance.unconfirmed)} BTC
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-yellow-200 bg-gradient-to-br from-yellow-50 to-amber-50">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-yellow-700">
            {showLabels ? 'Lightning Balance' : 'Lightning'}
          </CardTitle>
          <Zap className="h-5 w-5 text-yellow-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-yellow-900">
            {formatAmount(lightningBalance.total)} BTC
          </div>
          <p className="text-xs text-yellow-600 mt-1">
            {formatFiatAmount(lightningBalance.total)}
          </p>
          {showLabels && (
            <div className="mt-3 space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-yellow-600">Available:</span>
                <span className="text-yellow-700 font-medium">
                  {formatAmount(lightningBalance.available)} BTC
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-yellow-600">Pending:</span>
                <span className="text-yellow-700 font-medium">
                  {formatAmount(lightningBalance.pending)} BTC
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}