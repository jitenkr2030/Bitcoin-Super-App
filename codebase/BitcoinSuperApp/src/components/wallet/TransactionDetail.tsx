'use client'

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { 
  ArrowUpRight, 
  ArrowDownLeft, 
  ExternalLink, 
  Copy,
  CheckCircle, 
  Clock, 
  XCircle,
  Hash,
  MapPin,
  Clock as ClockIcon,
  DollarSign
} from 'lucide-react'
import { useWalletStore } from '@/lib/store'
import { useState } from 'react'

export function TransactionDetail() {
  const { selectedTransaction, setSelectedTransaction } = useWalletStore()
  const [copied, setCopied] = useState<string | null>(null)

  if (!selectedTransaction) return null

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

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(type)
      setTimeout(() => setCopied(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const getStatusInfo = () => {
    switch (selectedTransaction.status) {
      case 'confirmed':
        return {
          icon: <CheckCircle className="h-5 w-5 text-green-600" />,
          text: 'Confirmed',
          color: 'bg-green-100 text-green-800'
        }
      case 'pending':
        return {
          icon: <Clock className="h-5 w-5 text-yellow-600" />,
          text: 'Pending',
          color: 'bg-yellow-100 text-yellow-800'
        }
      case 'failed':
        return {
          icon: <XCircle className="h-5 w-5 text-red-600" />,
          text: 'Failed',
          color: 'bg-red-100 text-red-800'
        }
    }
  }

  const statusInfo = getStatusInfo()

  return (
    <Dialog open={!!selectedTransaction} onOpenChange={() => setSelectedTransaction(null)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className={`p-2 rounded-full ${
              selectedTransaction.type === 'sent' 
                ? 'bg-red-100 text-red-600' 
                : 'bg-green-100 text-green-600'
            }`}>
              {selectedTransaction.type === 'sent' ? 
                <ArrowUpRight className="h-5 w-5" /> : 
                <ArrowDownLeft className="h-5 w-5" />
              }
            </div>
            Transaction Details
          </DialogTitle>
          <DialogDescription>
            {selectedTransaction.type === 'sent' ? 'Sent' : 'Received'} Bitcoin
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Amount */}
          <div className="text-center p-6 bg-gray-50 rounded-lg">
            <div className="text-3xl font-bold text-gray-900 mb-2">
              {selectedTransaction.type === 'sent' ? '-' : '+'}{formatAmount(selectedTransaction.amount)} BTC
            </div>
            <div className="text-lg text-gray-600">
              {formatFiatAmount(selectedTransaction.amount)}
            </div>
            {selectedTransaction.fee > 0 && (
              <div className="text-sm text-gray-500 mt-2">
                Fee: {formatAmount(selectedTransaction.fee)} BTC
              </div>
            )}
          </div>

          {/* Status */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              {statusInfo.icon}
              <div>
                <p className="font-medium">Status</p>
                <p className="text-sm text-gray-600">
                  {selectedTransaction.status === 'confirmed' 
                    ? 'Transaction confirmed' 
                    : selectedTransaction.status === 'pending'
                    ? 'Waiting for confirmations'
                    : 'Transaction failed'
                  }
                </p>
              </div>
            </div>
            <Badge className={statusInfo.color}>
              {statusInfo.text}
            </Badge>
          </div>

          <Separator />

          {/* Transaction Details */}
          <div className="space-y-4">
            {/* Transaction Hash */}
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <Hash className="h-4 w-4 text-gray-600" />
                <div>
                  <p className="font-medium">Transaction Hash</p>
                  <p className="text-sm text-gray-600 font-mono">
                    {selectedTransaction.hash}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(selectedTransaction.hash, 'hash')}
                >
                  {copied === 'hash' ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`https://mempool.space/tx/${selectedTransaction.hash}`, '_blank')}
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Address */}
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-gray-600" />
                <div>
                  <p className="font-medium">
                    {selectedTransaction.type === 'sent' ? 'Sent to' : 'Received from'}
                  </p>
                  <p className="text-sm text-gray-600 font-mono">
                    {selectedTransaction.address}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(selectedTransaction.address, 'address')}
              >
                {copied === 'address' ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>

            {/* Timestamp */}
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <ClockIcon className="h-4 w-4 text-gray-600" />
              <div>
                <p className="font-medium">Date & Time</p>
                <p className="text-sm text-gray-600">
                  {new Date(selectedTransaction.timestamp).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Confirmations */}
            {selectedTransaction.type === 'received' && (
              <div className="flex items-center gap-3 p-3 border rounded-lg">
                <DollarSign className="h-4 w-4 text-gray-600" />
                <div>
                  <p className="font-medium">Confirmations</p>
                  <p className="text-sm text-gray-600">
                    {selectedTransaction.confirmations} confirmations
                  </p>
                </div>
              </div>
            )}

            {/* Description */}
            {selectedTransaction.description && (
              <div className="p-3 border rounded-lg">
                <p className="font-medium mb-2">Description</p>
                <p className="text-sm text-gray-600">{selectedTransaction.description}</p>
              </div>
            )}
          </div>

          <Separator />

          {/* Actions */}
          <div className="flex gap-3 justify-end">
            <Button
              variant="outline"
              onClick={() => setSelectedTransaction(null)}
            >
              Close
            </Button>
            <Button
              onClick={() => window.open(`https://mempool.space/tx/${selectedTransaction.hash}`, '_blank')}
              className="bg-orange-600 hover:bg-orange-700"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              View on Mempool
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}