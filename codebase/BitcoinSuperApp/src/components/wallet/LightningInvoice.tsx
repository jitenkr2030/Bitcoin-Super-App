'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Zap, 
  Copy, 
  Download, 
  QrCode, 
  CheckCircle,
  Clock,
  Send,
  ArrowUpRight,
  RefreshCw,
  ExternalLink
} from 'lucide-react'

interface LightningInvoiceProps {
  onClose?: () => void
  onSuccess?: () => void
}

export function LightningInvoice({ onClose, onSuccess }: LightningInvoiceProps) {
  const [activeTab, setActiveTab] = useState('create')
  
  // Create Invoice State
  const [createForm, setCreateForm] = useState({
    amount: '',
    description: '',
    expiry: '3600' // 1 hour in seconds
  })
  
  const [createdInvoice, setCreatedInvoice] = useState<{
    id: string
    paymentRequest: string
    paymentHash: string
    amount: number
    description: string
    expiry: number
    status: string
    timestamp: number
  } | null>(null)

  // Pay Invoice State
  const [payForm, setPayForm] = useState({
    paymentRequest: '',
    maxFeeRate: '1000'
  })
  const [paying, setPaying] = useState(false)
  const [paymentResult, setPaymentResult] = useState<any>(null)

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
    if (!createdInvoice) return
    
    // Generate QR code for payment request
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(createdInvoice.paymentRequest)}`
    const link = document.createElement('a')
    link.href = qrCodeUrl
    link.download = `lightning-invoice-${Date.now()}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const createInvoice = async () => {
    try {
      setLoading(true)

      if (!createForm.amount || !createForm.description) {
        throw new Error('Amount and description are required')
      }

      const response = await fetch('/api/lightning/invoice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.floor(parseFloat(createForm.amount) * 100000000), // Convert to satoshis
          description: createForm.description,
          expiry: parseInt(createForm.expiry)
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create invoice')
      }

      setCreatedInvoice(data.invoice)
    } catch (err) {
      console.error('Create invoice error:', err)
      // In a real app, you'd show an error message to the user
    } finally {
      setLoading(false)
    }
  }

  const payInvoice = async () => {
    try {
      setPaying(true)
      setPaymentResult(null)

      if (!payForm.paymentRequest) {
        throw new Error('Payment request is required')
      }

      const response = await fetch('/api/lightning/pay', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentRequest: payForm.paymentRequest,
          maxFeeRate: parseInt(payForm.maxFeeRate)
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to pay invoice')
      }

      setPaymentResult(data)

      if (data.success) {
        // Call success callback
        setTimeout(() => {
          onSuccess?.()
        }, 2000)
      }
    } catch (err) {
      console.error('Pay invoice error:', err)
      setPaymentResult({ success: false, error: err instanceof Error ? err.message : 'Payment failed' })
    } finally {
      setPaying(false)
    }
  }

  const formatAmount = (amount: number) => {
    return (amount / 100000000).toFixed(8) // Convert satoshis to BTC
  }

  const formatExpiry = (expiry: number) => {
    const minutes = Math.floor(expiry / 60)
    return minutes > 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`
  }

  return (
    <Dialog open={true} onOpenChange={() => onClose?.()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-yellow-600" />
            Lightning Network
          </DialogTitle>
          <DialogDescription>
            Send and receive instant Bitcoin payments
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="create">Create Invoice</TabsTrigger>
            <TabsTrigger value="pay">Pay Invoice</TabsTrigger>
          </TabsList>

          {/* Create Invoice Tab */}
          <TabsContent value="create" className="space-y-6">
            {!createdInvoice ? (
              <div className="space-y-6">
                {/* Create Form */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount (BTC) *</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.00000001"
                      placeholder="0.00000000"
                      value={createForm.amount}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, amount: e.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description *</Label>
                    <Textarea
                      id="description"
                      placeholder="What is this payment for?"
                      value={createForm.description}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expiry">Expiry Time</Label>
                    <select
                      id="expiry"
                      className="w-full p-2 border rounded-md"
                      value={createForm.expiry}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, expiry: e.target.value }))}
                    >
                      <option value="3600">1 hour</option>
                      <option value="86400">24 hours</option>
                      <option value="604800">7 days</option>
                    </select>
                  </div>
                </div>

                {/* Lightning Benefits */}
                <Card className="border-yellow-200 bg-yellow-50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Lightning Benefits</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div className="text-center">
                        <Zap className="h-6 w-6 mx-auto mb-1 text-yellow-600" />
                        <p className="font-medium">Instant</p>
                        <p className="text-yellow-700">Payments in seconds</p>
                      </div>
                      <div className="text-center">
                        <ArrowUpRight className="h-6 w-6 mx-auto mb-1 text-yellow-600" />
                        <p className="font-medium">Low Fees</p>
                        <p className="text-yellow-700">Cents instead of dollars</p>
                      </div>
                      <div className="text-center">
                        <CheckCircle className="h-6 w-6 mx-auto mb-1 text-yellow-600" />
                        <p className="font-medium">Private</p>
                        <p className="text-yellow-700">No blockchain tracking</p>
                      </div>
                    </div>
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
                    onClick={createInvoice}
                    disabled={loading || !createForm.amount || !createForm.description}
                    className="bg-yellow-600 hover:bg-yellow-700"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <QrCode className="h-4 w-4 mr-2" />
                        Create Invoice
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              /* Created Invoice Display */
              <div className="space-y-6">
                {/* Invoice QR and Details */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-center">Lightning Invoice</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* QR Code */}
                    <div className="flex justify-center">
                      <div className="p-4 bg-white border-2 border-gray-200 rounded-lg">
                        <img 
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(createdInvoice.paymentRequest)}`}
                          alt="Lightning QR Code" 
                          className="w-48 h-48"
                        />
                      </div>
                    </div>

                    {/* Amount and Description */}
                    <div className="text-center space-y-2">
                      <div className="text-3xl font-bold text-yellow-600">
                        {formatAmount(createdInvoice.amount)} BTC
                      </div>
                      <div className="text-lg text-gray-600">
                        {createdInvoice.description}
                      </div>
                      <div className="flex justify-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          Expires in {formatExpiry(createdInvoice.expiry)}
                        </span>
                      </div>
                    </div>

                    {/* Payment Request */}
                    <div className="space-y-2">
                      <Label>Payment Request</Label>
                      <div className="flex gap-2">
                        <Input
                          value={createdInvoice.paymentRequest}
                          readOnly
                          className="font-mono text-xs"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copyToClipboard(createdInvoice.paymentRequest, 'paymentRequest')}
                        >
                          {copied === 'paymentRequest' ? (
                            <CheckCircle className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Actions */}
                <div className="flex gap-3 justify-center">
                  <Button
                    variant="outline"
                    onClick={downloadQRCode}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download QR
                  </Button>
                  <Button
                    onClick={onClose}
                    className="bg-yellow-600 hover:bg-yellow-700"
                  >
                    Done
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCreatedInvoice(null)
                      setCreateForm({ amount: '', description: '', expiry: '3600' })
                    }}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    New Invoice
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Pay Invoice Tab */}
          <TabsContent value="pay" className="space-y-6">
            <div className="space-y-6">
              {/* Pay Form */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="paymentRequest">Payment Request *</Label>
                  <Textarea
                    id="paymentRequest"
                    placeholder="lnbc..."
                    value={payForm.paymentRequest}
                    onChange={(e) => setPayForm(prev => ({ ...prev, paymentRequest: e.target.value }))}
                    rows={4}
                    className="font-mono text-xs"
                  />
                  <p className="text-sm text-gray-600">
                    Paste a Lightning invoice (starts with lnbc)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxFeeRate">Maximum Fee Rate (sats/vByte)</Label>
                  <Input
                    id="maxFeeRate"
                    type="number"
                    placeholder="1000"
                    value={payForm.maxFeeRate}
                    onChange={(e) => setPayForm(prev => ({ ...prev, maxFeeRate: e.target.value }))}
                  />
                </div>
              </div>

              {/* Payment Result */}
              {paymentResult && (
                <Card className={paymentResult.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      {paymentResult.success ? (
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      ) : (
                        <Zap className="h-6 w-6 text-red-600" />
                      )}
                      <div>
                        <p className={`font-medium ${paymentResult.success ? 'text-green-800' : 'text-red-800'}`}>
                          {paymentResult.success ? 'Payment Successful!' : 'Payment Failed'}
                        </p>
                        {paymentResult.success && (
                          <div className="text-sm text-green-700 mt-1">
                            <p>Payment Hash: {paymentResult.payment.paymentHash}</p>
                            <p>Amount: {formatAmount(paymentResult.payment.amount)} BTC</p>
                            <p>Fee: {formatAmount(paymentResult.payment.fee)} BTC</p>
                          </div>
                        )}
                        {paymentResult.error && (
                          <p className="text-sm text-red-700 mt-1">{paymentResult.error}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Lightning Benefits */}
              <Card className="border-blue-200 bg-blue-50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Lightning Advantages</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-blue-600" />
                      <span>Instant confirmation</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ArrowUpRight className="h-4 w-4 text-blue-600" />
                      <span>Lower fees</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ExternalLink className="h-4 w-4 text-blue-600" />
                      <span>Better privacy</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-blue-600" />
                      <span>Scalable</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex gap-3 justify-end">
                <Button
                  variant="outline"
                  onClick={onClose}
                  disabled={paying}
                >
                  Cancel
                </Button>
                <Button
                  onClick={payInvoice}
                  disabled={paying || !payForm.paymentRequest}
                  className="bg-yellow-600 hover:bg-yellow-700"
                >
                  {paying ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Paying...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Pay Invoice
                    </>
                  )}
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}