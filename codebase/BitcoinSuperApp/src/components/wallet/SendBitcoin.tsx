'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowUpRight, 
  Send, 
  Calculator, 
  AlertTriangle,
  CheckCircle,
  Loader2,
  QrCode,
  Zap
} from 'lucide-react'
import { useWalletStore } from '@/lib/store'

interface SendBitcoinProps {
  onClose?: () => void
  onSuccess?: () => void
}

export function SendBitcoin({ onClose, onSuccess }: SendBitcoinProps) {
  const { bitcoinBalance, lightningBalance, currentWallet } = useWalletStore()
  
  const [formData, setFormData] = useState({
    to: '',
    amount: '',
    feeRate: 'average',
    description: ''
  })
  
  const [estimatedFee, setEstimatedFee] = useState(0)
  const [isValidating, setIsValidating] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const formatAmount = (amount: number) => {
    return (amount / 100000000).toFixed(8) // Convert satoshis to BTC
  }

  const validateAddress = async (address: string) => {
    // Basic Bitcoin address validation
    const bitcoinAddressRegex = /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$|^bc1[a-z0-9]{39,59}$/
    return bitcoinAddressRegex.test(address)
  }

  const estimateFee = (amount: number, feeRate: string) => {
    // Simplified fee estimation (in real implementation, this would use actual fee calculation)
    const baseFee = 1000 // Base fee in satoshis
    const sizeFactor = Math.ceil(amount / 100000000) * 200 // Rough size estimation
    
    let feeMultiplier = 1
    switch (feeRate) {
      case 'slow': feeMultiplier = 0.8; break
      case 'average': feeMultiplier = 1; break
      case 'fast': feeMultiplier = 1.5; break
    }
    
    return Math.floor((baseFee + sizeFactor) * feeMultiplier)
  }

  const handleInputChange = async (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setError('')
    setSuccess('')

    // Estimate fee when amount changes
    if (field === 'amount' || field === 'feeRate') {
      const amount = parseFloat(value) || 0
      const fee = estimateFee(amount, field === 'feeRate' ? value : formData.feeRate)
      setEstimatedFee(fee)
    }

    // Validate address when it changes
    if (field === 'to' && value.length > 20) {
      setIsValidating(true)
      const isValid = await validateAddress(value)
      if (!isValid) {
        setError('Invalid Bitcoin address')
      }
      setIsValidating(false)
    }
  }

  const handleSend = async () => {
    try {
      setIsSending(true)
      setError('')

      // Validation
      if (!formData.to || !formData.amount) {
        setError('Please fill in all required fields')
        return
      }

      const amount = parseFloat(formData.amount)
      if (amount <= 0) {
        setError('Amount must be greater than 0')
        return
      }

      const totalAmount = amount + (estimatedFee / 100000000)
      if (totalAmount > formatAmount(bitcoinBalance.confirmed)) {
        setError('Insufficient balance')
        return
      }

      const isValid = await validateAddress(formData.to)
      if (!isValid) {
        setError('Invalid Bitcoin address')
        return
      }

      // Send transaction
      const response = await fetch('/api/wallet/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: formData.to,
          amount: Math.floor(amount * 100000000), // Convert to satoshis
          feeRate: formData.feeRate,
          description: formData.description,
          walletType: currentWallet
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send transaction')
      }

      setSuccess('Transaction sent successfully!')
      
      // Reset form
      setFormData({ to: '', amount: '', feeRate: 'average', description: '' })
      setEstimatedFee(0)

      // Call success callback after a delay
      setTimeout(() => {
        onSuccess?.()
      }, 2000)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send transaction')
    } finally {
      setIsSending(false)
    }
  }

  const maxAmount = parseFloat(formatAmount(bitcoinBalance.confirmed))
  const totalAmount = (parseFloat(formData.amount) || 0) + (estimatedFee / 100000000)

  return (
    <Dialog open={true} onOpenChange={() => onClose?.()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5 text-red-600" />
            Send Bitcoin
          </DialogTitle>
          <DialogDescription>
            Send Bitcoin to another wallet address
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Balance Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Available Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold">
                  {formatAmount(bitcoinBalance.confirmed)} BTC
                </span>
                <Badge variant="outline" className="text-green-700 border-green-200">
                  Confirmed
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Error/Success Messages */}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
              <AlertTriangle className="h-4 w-4" />
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700">
              <CheckCircle className="h-4 w-4" />
              {success}
            </div>
          )}

          {/* Send Form */}
          <div className="space-y-4">
            {/* Recipient Address */}
            <div className="space-y-2">
              <Label htmlFor="to">Recipient Address *</Label>
              <div className="flex gap-2">
                <Input
                  id="to"
                  placeholder="1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa or bc1..."
                  value={formData.to}
                  onChange={(e) => handleInputChange('to', e.target.value)}
                  className="flex-1"
                />
                <Button variant="outline" size="sm">
                  <QrCode className="h-4 w-4" />
                </Button>
              </div>
              {isValidating && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Validating address...
                </div>
              )}
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (BTC) *</Label>
              <div className="relative">
                <Input
                  id="amount"
                  type="number"
                  step="0.00000001"
                  placeholder="0.00000000"
                  value={formData.amount}
                  onChange={(e) => handleInputChange('amount', e.target.value)}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="absolute right-2 top-1/2 -translate-y-1/2"
                  onClick={() => {
                    const amount = maxAmount.toFixed(8)
                    handleInputChange('amount', amount)
                  }}
                >
                  MAX
                </Button>
              </div>
              <div className="text-sm text-gray-600">
                Available: {maxAmount.toFixed(8)} BTC
              </div>
            </div>

            {/* Fee Rate */}
            <div className="space-y-2">
              <Label htmlFor="feeRate">Fee Rate</Label>
              <Select 
                value={formData.feeRate} 
                onValueChange={(value) => handleInputChange('feeRate', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="slow">Slow (~$0.10)</SelectItem>
                  <SelectItem value="average">Average (~$0.20)</SelectItem>
                  <SelectItem value="fast">Fast (~$0.50)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                placeholder="Add a note for this transaction..."
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                rows={3}
              />
            </div>
          </div>

          {/* Fee Estimation */}
          {estimatedFee > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Calculator className="h-4 w-4" />
                  Transaction Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span>Amount:</span>
                  <span>{parseFloat(formData.amount || '0').toFixed(8)} BTC</span>
                </div>
                <div className="flex justify-between">
                  <span>Fee:</span>
                  <span>{(estimatedFee / 100000000).toFixed(8)} BTC</span>
                </div>
                <div className="flex justify-between font-bold border-t pt-2">
                  <span>Total:</span>
                  <span>{totalAmount.toFixed(8)} BTC</span>
                </div>
                {totalAmount > maxAmount && (
                  <div className="flex items-center gap-2 text-red-600 text-sm">
                    <AlertTriangle className="h-4 w-4" />
                    Insufficient balance
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Lightning Option */}
          <Card className="border-yellow-200 bg-yellow-50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Zap className="h-4 w-4 text-yellow-600" />
                Want to use Lightning?
              </CardTitle>
              <CardDescription>
                Lightning payments are instant and have lower fees
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                variant="outline" 
                className="w-full border-yellow-200 text-yellow-700 hover:bg-yellow-100"
                onClick={() => {
                  // Switch to Lightning payment
                  onClose?.()
                }}
              >
                Send via Lightning Network
              </Button>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex gap-3 justify-end">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isSending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSend}
              disabled={isSending || !formData.to || !formData.amount || totalAmount > maxAmount}
              className="bg-red-600 hover:bg-red-700"
            >
              {isSending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <ArrowUpRight className="h-4 w-4 mr-2" />
                  Send Bitcoin
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}