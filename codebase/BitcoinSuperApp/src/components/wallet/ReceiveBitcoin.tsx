'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  ArrowDownLeft, 
  Copy, 
  Download, 
  QrCode, 
  CheckCircle,
  RefreshCw,
  Bitcoin
} from 'lucide-react'

interface ReceiveBitcoinProps {
  onClose?: () => void
}

export function ReceiveBitcoin({ onClose }: ReceiveBitcoinProps) {
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [receiveData, setReceiveData] = useState<{
    address: string
    bitcoinUri: string
    qrCode: string
    amount?: number
    description?: string
    transactionId: string
  } | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(type)
      setTimeout(() => setCopied(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const downloadQRCode = () => {
    if (!receiveData?.qrCode) return
    
    const link = document.createElement('a')
    link.href = receiveData.qrCode
    link.download = `bitcoin-qr-code-${Date.now()}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const generateAddress = async () => {
    try {
      setLoading(true)
      
      const response = await fetch('/api/wallet/receive', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amount ? parseFloat(amount) : undefined,
          description: description || undefined
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate address')
      }

      setReceiveData(data)
    } catch (err) {
      console.error('Generate address error:', err)
      // In a real app, you'd show an error message to the user
    } finally {
      setLoading(false)
    }
  }

  const formatBitcoinAmount = (amount: number) => {
    return amount.toFixed(8)
  }

  return (
    <Dialog open={true} onOpenChange={() => onClose?.()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowDownLeft className="h-5 w-5 text-green-600" />
            Receive Bitcoin
          </DialogTitle>
          <DialogDescription>
            Generate a Bitcoin address to receive payments
          </DialogDescription>
        </DialogHeader>

        {!receiveData ? (
          <div className="space-y-6">
            {/* Optional Amount */}
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (BTC) - Optional</Label>
              <Input
                id="amount"
                type="number"
                step="0.00000001"
                placeholder="0.00000000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <p className="text-sm text-gray-600">
                Leave blank to receive any amount
              </p>
            </div>

            {/* Optional Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description - Optional</Label>
              <Input
                id="description"
                placeholder="What's this payment for?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Info Card */}
            <Card className="border-blue-200 bg-blue-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Security Tips</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Only send Bitcoin to this address</li>
                  <li>• Transactions require 1 confirmation to complete</li>
                  <li>• This address is for one-time use only</li>
                </ul>
              </CardContent>
            </Card>

            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={onClose}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                onClick={generateAddress}
                disabled={loading}
                className="bg-green-600 hover:bg-green-700"
              >
                {loading ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <QrCode className="h-4 w-4 mr-2" />
                    Generate Address
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* QR Code and Address */}
            <Card>
              <CardHeader>
                <CardTitle className="text-center">Scan to Receive Bitcoin</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* QR Code */}
                <div className="flex justify-center">
                  <div className="p-4 bg-white border-2 border-gray-200 rounded-lg">
                    <img 
                      src={receiveData.qrCode} 
                      alt="Bitcoin QR Code" 
                      className="w-48 h-48"
                    />
                  </div>
                </div>

                {/* Amount and Description Display */}
                {(amount || description) && (
                  <div className="text-center space-y-2">
                    {amount && (
                      <div className="text-2xl font-bold text-green-600">
                        {formatBitcoinAmount(parseFloat(amount))} BTC
                      </div>
                    )}
                    {description && (
                      <div className="text-sm text-gray-600">
                        {description}
                      </div>
                    )}
                  </div>
                )}

                {/* Bitcoin Address */}
                <div className="space-y-2">
                  <Label>Bitcoin Address</Label>
                  <div className="flex gap-2">
                    <Input
                      value={receiveData.address}
                      readOnly
                      className="font-mono text-sm"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(receiveData.address, 'address')}
                    >
                      {copied === 'address' ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Bitcoin URI */}
                <div className="space-y-2">
                  <Label>Bitcoin URI</Label>
                  <div className="flex gap-2">
                    <Input
                      value={receiveData.bitcoinUri}
                      readOnly
                      className="font-mono text-xs"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(receiveData.bitcoinUri, 'uri')}
                    >
                      {copied === 'uri' ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Payment Info */}
            <Card className="border-green-200 bg-green-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Bitcoin className="h-4 w-4 text-green-600" />
                  Payment Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-green-700">Minimum Confirmation:</span>
                    <span className="text-green-800 font-medium">1 block</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Network Fee:</span>
                    <span className="text-green-800 font-medium">~0.0001 BTC</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Address Type:</span>
                    <span className="text-green-800 font-medium">P2WPKH (Bech32)</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex gap-3 justify-center">
              <Button
                variant="outline"
                onClick={downloadQRCode}
                className="flex-1"
              >
                <Download className="h-4 w-4 mr-2" />
                Download QR Code
              </Button>
              <Button
                onClick={() => {
                  copyToClipboard(receiveData.address, 'newAddress')
                }}
                variant="outline"
                className="flex-1"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Address
              </Button>
            </div>

            <div className="flex gap-3 justify-center">
              <Button
                onClick={onClose}
                className="bg-green-600 hover:bg-green-700"
              >
                Done
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setReceiveData(null)
                  setAmount('')
                  setDescription('')
                }}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                New Address
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}