'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowUpRight, 
  ArrowDownLeft, 
  Zap, 
  Bitcoin, 
  QrCode,
  Wallet,
  TrendingUp,
  RefreshCw
} from 'lucide-react'
import { useWalletStore } from '@/lib/store'
import { BalanceDisplay } from '@/components/wallet/BalanceDisplay'
import { TransactionListAdvanced } from '@/components/wallet/TransactionListAdvanced'
import { SendBitcoin } from '@/components/wallet/SendBitcoin'
import { ReceiveBitcoin } from '@/components/wallet/ReceiveBitcoin'
import { LightningInvoice } from '@/components/wallet/LightningInvoice'
import { WalletSwitcher } from '@/components/wallet/WalletSwitcher'

export default function WalletDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [showSendModal, setShowSendModal] = useState(false)
  const [showReceiveModal, setShowReceiveModal] = useState(false)
  const [showLightningModal, setShowLightningModal] = useState(false)

  const {
    bitcoinBalance,
    lightningBalance,
    currentWallet,
    transactions,
    isLoading,
    error,
    setLoading,
    setError
  } = useWalletStore()

  // Fetch balances and transactions on mount
  useEffect(() => {
    fetchWalletData()
  }, [currentWallet])

  const fetchWalletData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Fetch balance
      const balanceResponse = await fetch(`/api/wallet/balance?walletType=${currentWallet}`)
      if (!balanceResponse.ok) throw new Error('Failed to fetch balance')
      const balanceData = await balanceResponse.json()

      // Update store with balance data
      useWalletStore.getState().setBitcoinBalance(balanceData.bitcoin)
      useWalletStore.getState().setLightningBalance(balanceData.lightning)

      // Fetch transactions
      const transactionsResponse = await fetch(`/api/wallet/transactions?walletType=${currentWallet}`)
      if (!transactionsResponse.ok) throw new Error('Failed to fetch transactions')
      const transactionsData = await transactionsResponse.json()

      // Update store with transactions
      useWalletStore.getState().setTransactions(transactionsData.transactions)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch wallet data')
    } finally {
      setLoading(false)
    }
  }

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

  const recentTransactions = transactions.slice(0, 5)

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Bitcoin Wallet</h1>
            <p className="text-gray-600 mt-1">Manage your Bitcoin and Lightning balances</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={fetchWalletData}
              disabled={isLoading}
              className="gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-600">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Wallet Switcher */}
        <WalletSwitcher />

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="transactions">Transactions</TabsTrigger>
            <TabsTrigger value="send">Send</TabsTrigger>
            <TabsTrigger value="receive">Receive</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Balance Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-orange-700">
                    Bitcoin Balance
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
                </CardContent>
              </Card>

              <Card className="border-yellow-200 bg-gradient-to-br from-yellow-50 to-amber-50">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-yellow-700">
                    Lightning Balance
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
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common wallet operations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Button 
                    onClick={() => setShowSendModal(true)}
                    className="h-20 flex flex-col gap-2 bg-orange-600 hover:bg-orange-700"
                  >
                    <ArrowUpRight className="h-5 w-5" />
                    <span>Send Bitcoin</span>
                  </Button>
                  
                  <Button 
                    onClick={() => setShowReceiveModal(true)}
                    variant="outline"
                    className="h-20 flex flex-col gap-2 border-orange-200 text-orange-700 hover:bg-orange-50"
                  >
                    <ArrowDownLeft className="h-5 w-5" />
                    <span>Receive</span>
                  </Button>
                  
                  <Button 
                    onClick={() => setShowLightningModal(true)}
                    className="h-20 flex flex-col gap-2 bg-yellow-600 hover:bg-yellow-700"
                  >
                    <Zap className="h-5 w-5" />
                    <span>Lightning</span>
                  </Button>
                  
                  <Button 
                    variant="outline"
                    className="h-20 flex flex-col gap-2 border-yellow-200 text-yellow-700 hover:bg-yellow-50"
                  >
                    <QrCode className="h-5 w-5" />
                    <span>QR Scanner</span>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Recent Transactions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wallet className="h-5 w-5" />
                  Recent Transactions
                </CardTitle>
                <CardDescription>Latest activity on your wallets</CardDescription>
              </CardHeader>
              <CardContent>
                {recentTransactions.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Wallet className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No transactions yet</p>
                    <p className="text-sm">Start by receiving or sending Bitcoin</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentTransactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full ${
                            tx.type === 'sent' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
                          }`}>
                            {tx.type === 'sent' ? 
                              <ArrowUpRight className="h-4 w-4" /> : 
                              <ArrowDownLeft className="h-4 w-4" />
                            }
                          </div>
                          <div>
                            <p className="font-medium">
                              {tx.type === 'sent' ? 'Sent' : 'Received'} {formatAmount(tx.amount)} BTC
                            </p>
                            <p className="text-sm text-gray-600">
                              {new Date(tx.timestamp).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge 
                            variant={tx.status === 'confirmed' ? 'default' : 'secondary'}
                            className={
                              tx.status === 'confirmed' ? 'bg-green-100 text-green-800' : 
                              tx.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 
                              'bg-red-100 text-red-800'
                            }
                          >
                            {tx.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions">
            <TransactionListAdvanced />
          </TabsContent>

          {/* Send Tab */}
          <TabsContent value="send">
            <SendBitcoin onSuccess={() => {
              setShowSendModal(false)
              fetchWalletData()
            }} />
          </TabsContent>

          {/* Receive Tab */}
          <TabsContent value="receive">
            <ReceiveBitcoin />
          </TabsContent>
        </Tabs>

        {/* Modals */}
        {showSendModal && (
          <SendBitcoin 
            onClose={() => setShowSendModal(false)}
            onSuccess={() => {
              setShowSendModal(false)
              fetchWalletData()
            }}
          />
        )}

        {showReceiveModal && (
          <ReceiveBitcoin 
            onClose={() => setShowReceiveModal(false)}
          />
        )}

        {showLightningModal && (
          <LightningInvoice 
            onClose={() => setShowLightningModal(false)}
            onSuccess={() => {
              setShowLightningModal(false)
              fetchWalletData()
            }}
          />
        )}
      </div>
    </div>
  )
}