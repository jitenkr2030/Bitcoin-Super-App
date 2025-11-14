'use client'

import React, { useState } from 'react'
import { Download, FileText, Calendar, DollarSign, TrendingUp, Users, Store } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useNotificationManagement } from '@/components/ui/notification-panel'
import { useWalletStore } from '@/lib/store'
import { cn } from '@/lib/utils'

export interface ReportOptions {
  type: 'transactions' | 'analytics' | 'merchant' | 'tax'
  format: 'pdf' | 'csv' | 'json'
  dateRange: {
    start: string
    end: string
  }
  includeCharts: boolean
  includeSummary: boolean
  customFields: string[]
  template: 'standard' | 'detailed' | 'minimal'
}

export interface CustomExportData {
  transactions: any[]
  balances: any
  analytics: any
  summary: {
    totalSent: number
    totalReceived: number
    totalFees: number
    netAmount: number
    transactionCount: number
    averageAmount: number
  }
}

// Export service class
export class ExportService {
  static async exportTransactions(
    transactions: any[], 
    options: Partial<ReportOptions> = {}
  ): Promise<void> {
    const {
      format = 'csv',
      dateRange,
      template = 'standard'
    } = options

    try {
      // Filter transactions by date range if provided
      let filteredTransactions = transactions
      if (dateRange?.start && dateRange?.end) {
        const start = new Date(dateRange.start)
        const end = new Date(dateRange.end)
        filteredTransactions = transactions.filter(tx => {
          const txDate = new Date(tx.timestamp)
          return txDate >= start && txDate <= end
        })
      }

      const exportData = filteredTransactions.map(tx => {
        const baseData = {
          ID: tx.id,
          'Transaction Hash': tx.hash,
          Type: tx.type,
          'Amount (BTC)': (tx.amount / 100000000).toFixed(8),
          'Amount (USD)': ((tx.amount / 100000000) * 43000).toFixed(2), // Assuming $43k BTC price
          Status: tx.status,
          'Date/Time': new Date(tx.timestamp).toISOString(),
          Address: tx.address,
          'Wallet Type': tx.walletType || 'bitcoin',
          Fee: tx.fee ? (tx.fee / 100000000).toFixed(8) : '0.00000000',
          Confirmations: tx.confirmations || 0
        }

        if (template === 'detailed') {
          return {
            ...baseData,
            Description: tx.description || '',
            'Block Height': tx.blockHeight || '',
            'Transaction Fee (USD)': tx.fee ? ((tx.fee / 100000000) * 43000).toFixed(2) : '0.00',
            'Balance After': tx.balanceAfter ? (tx.balanceAfter / 100000000).toFixed(8) : ''
          }
        }

        if (template === 'minimal') {
          return {
            Date: new Date(tx.timestamp).toLocaleDateString(),
            Type: tx.type,
            Amount: (tx.amount / 100000000).toFixed(8),
            Status: tx.status
          }
        }

        return baseData
      })

      let content = ''
      let filename = ''
      let mimeType = ''
      const timestamp = new Date().toISOString().split('T')[0]

      switch (format) {
        case 'csv':
          if (exportData.length === 0) {
            throw new Error('No data to export')
          }
          const headers = Object.keys(exportData[0]).join(',')
          const rows = exportData.map(row => 
            Object.values(row).map(value => 
              typeof value === 'string' && value.includes(',') ? `"${value}"` : value
            ).join(',')
          ).join('\n')
          content = `${headers}\n${rows}`
          filename = `bitcoin-transactions-${timestamp}.csv`
          mimeType = 'text/csv'
          break

        case 'json':
          content = JSON.stringify(exportData, null, 2)
          filename = `bitcoin-transactions-${timestamp}.json`
          mimeType = 'application/json'
          break

        case 'pdf':
          await this.generatePDFReport(exportData, options)
          return
      }

      await this.downloadFile(content, filename, mimeType)
    } catch (error) {
      console.error('Export failed:', error)
      throw error
    }
  }

  static async exportAnalyticsReport(
    transactions: any[],
    balances: any,
    options: Partial<ReportOptions> = {}
  ): Promise<void> {
    const { format = 'pdf', template = 'detailed' } = options

    const analytics = this.calculateAnalytics(transactions)
    
    if (format === 'pdf') {
      await this.generateAnalyticsPDF(analytics, balances, options)
    } else {
      const exportData = {
        summary: analytics,
        balances,
        generatedAt: new Date().toISOString(),
        period: options.dateRange
      }

      const content = JSON.stringify(exportData, null, 2)
      const filename = `bitcoin-analytics-${new Date().toISOString().split('T')[0]}.json`
      await this.downloadFile(content, filename, 'application/json')
    }
  }

  static async exportTaxReport(
    transactions: any[],
    options: Partial<ReportOptions> = {}
  ): Promise<void> {
    const taxData = this.calculateTaxData(transactions)
    
    if (options.format === 'pdf') {
      await this.generateTaxPDF(taxData, options)
    } else {
      const content = JSON.stringify(taxData, null, 2)
      const filename = `bitcoin-tax-report-${new Date().toISOString().split('T')[0]}.json`
      await this.downloadFile(content, filename, 'application/json')
    }
  }

  private static calculateAnalytics(transactions: any[]) {
    const sent = transactions.filter(tx => tx.type === 'sent')
    const received = transactions.filter(tx => tx.type === 'received')
    const lightning = transactions.filter(tx => tx.walletType === 'lightning')

    return {
      summary: {
        totalTransactions: transactions.length,
        totalSent: sent.reduce((sum, tx) => sum + tx.amount, 0),
        totalReceived: received.reduce((sum, tx) => sum + tx.amount, 0),
        totalFees: transactions.reduce((sum, tx) => sum + (tx.fee || 0), 0),
        lightningTransactions: lightning.length
      },
      monthlyBreakdown: this.groupByMonth(transactions),
      dailyAverage: {
        transactions: transactions.length / 30,
        volume: transactions.reduce((sum, tx) => sum + tx.amount, 0) / 30
      },
      topAddresses: this.getTopAddresses(transactions)
    }
  }

  private static calculateTaxData(transactions: any[]) {
    const btcPrice = 43000 // You might want to fetch this from an API
    
    return {
      year: new Date().getFullYear(),
      totalGains: transactions
        .filter(tx => tx.type === 'received')
        .reduce((sum, tx) => sum + (tx.amount * btcPrice), 0),
      totalLosses: transactions
        .filter(tx => tx.type === 'sent')
        .reduce((sum, tx) => sum + (tx.amount * btcPrice), 0),
      taxableEvents: transactions
        .filter(tx => tx.type === 'received')
        .map(tx => ({
          date: new Date(tx.timestamp).toISOString(),
          type: 'Income',
          amount: tx.amount,
          valueUSD: tx.amount * btcPrice,
          transactionHash: tx.hash
        })),
      capitalGains: {
        shortTerm: 0, // Would need more complex calculation
        longTerm: 0
      }
    }
  }

  private static groupByMonth(transactions: any[]) {
    const monthly: { [key: string]: { sent: number; received: number; count: number } } = {}
    
    transactions.forEach(tx => {
      const month = new Date(tx.timestamp).toISOString().slice(0, 7) // YYYY-MM
      if (!monthly[month]) {
        monthly[month] = { sent: 0, received: 0, count: 0 }
      }
      monthly[month].count++
      if (tx.type === 'sent') {
        monthly[month].sent += tx.amount
      } else {
        monthly[month].received += tx.amount
      }
    })
    
    return monthly
  }

  private static getTopAddresses(transactions: any[]) {
    const addressMap: { [key: string]: { amount: number; count: number; type: string } } = {}
    
    transactions.forEach(tx => {
      const address = tx.address
      if (!addressMap[address]) {
        addressMap[address] = { amount: 0, count: 0, type: tx.type }
      }
      addressMap[address].amount += tx.amount
      addressMap[address].count++
    })
    
    return Object.entries(addressMap)
      .map(([address, data]) => ({ address, ...data }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10)
  }

  private static async downloadFile(content: string, filename: string, mimeType: string) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  private static async generatePDFReport(data: any[], options: Partial<ReportOptions>) {
    // This would typically use a PDF library like jsPDF or Puppeteer
    // For now, we'll show a placeholder
    throw new Error('PDF generation not implemented. Please use CSV or JSON format.')
  }

  private static async generateAnalyticsPDF(analytics: any, balances: any, options: Partial<ReportOptions>) {
    throw new Error('PDF generation not implemented. Please use JSON format for analytics.')
  }

  private static async generateTaxPDF(taxData: any, options: Partial<ReportOptions>) {
    throw new Error('PDF generation not implemented. Please use JSON format for tax reports.')
  }
}

// Export dialog component
export function ExportDialog({ 
  open, 
  onOpenChange,
  transactions,
  balances
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  transactions: any[]
  balances: any
}) {
  const { showSuccess, showError } = useNotificationManagement()
  const [options, setOptions] = useState<ReportOptions>({
    type: 'transactions',
    format: 'csv',
    dateRange: {
      start: '',
      end: ''
    },
    includeCharts: true,
    includeSummary: true,
    customFields: [],
    template: 'standard'
  })

  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async () => {
    setIsExporting(true)
    try {
      switch (options.type) {
        case 'transactions':
          await ExportService.exportTransactions(transactions, options)
          showSuccess('Export Complete', 'Transaction data exported successfully')
          break
        case 'analytics':
          await ExportService.exportAnalyticsReport(transactions, balances, options)
          showSuccess('Export Complete', 'Analytics report generated successfully')
          break
        case 'tax':
          await ExportService.exportTaxReport(transactions, options)
          showSuccess('Export Complete', 'Tax report generated successfully')
          break
      }
      onOpenChange(false)
    } catch (error) {
      showError('Export Failed', error instanceof Error ? error.message : 'Export failed')
    } finally {
      setIsExporting(false)
    }
  }

  const getTypeDescription = () => {
    switch (options.type) {
      case 'transactions':
        return 'Export all transaction data with detailed information'
      case 'analytics':
        return 'Generate comprehensive analytics and performance reports'
      case 'tax':
        return 'Create tax-ready reports for capital gains and income'
      default:
        return ''
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Export Data</h3>
        <p className="text-sm text-gray-600">{getTypeDescription()}</p>
      </div>

      <Tabs value={options.type} onValueChange={(value: any) => 
        setOptions(prev => ({ ...prev, type: value }))
      }>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="transactions" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Transactions
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Analytics
          </TabsTrigger>
          <TabsTrigger value="tax" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            Tax Report
          </TabsTrigger>
        </TabsList>

        <div className="mt-6 space-y-4">
          {/* Format selection */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-2 block">
              Export Format
            </Label>
            <Select value={options.format} onValueChange={(value: any) => 
              setOptions(prev => ({ ...prev, format: value }))
            }>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV Spreadsheet</SelectItem>
                <SelectItem value="json">JSON Data</SelectItem>
                <SelectItem value="pdf">PDF Report (Coming Soon)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Template selection for transactions */}
          {options.type === 'transactions' && (
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-2 block">
                Template
              </Label>
              <Select value={options.template} onValueChange={(value: any) => 
                setOptions(prev => ({ ...prev, template: value }))
              }>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">Standard</SelectItem>
                  <SelectItem value="detailed">Detailed</SelectItem>
                  <SelectItem value="minimal">Minimal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Date range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-2 block">
                Start Date
              </Label>
              <Input
                type="date"
                value={options.dateRange.start}
                onChange={(e) => setOptions(prev => ({
                  ...prev,
                  dateRange: { ...prev.dateRange, start: e.target.value }
                }))}
              />
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-2 block">
                End Date
              </Label>
              <Input
                type="date"
                value={options.dateRange.end}
                onChange={(e) => setOptions(prev => ({
                  ...prev,
                  dateRange: { ...prev.dateRange, end: e.target.value }
                }))}
              />
            </div>
          </div>

          {/* Additional options */}
          {options.type === 'analytics' && (
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="includeCharts"
                  checked={options.includeCharts}
                  onChange={(e) => setOptions(prev => ({
                    ...prev,
                    includeCharts: e.target.checked
                  }))}
                  className="rounded"
                />
                <Label htmlFor="includeCharts">Include Charts and Visualizations</Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="includeSummary"
                  checked={options.includeSummary}
                  onChange={(e) => setOptions(prev => ({
                    ...prev,
                    includeSummary: e.target.checked
                  }))}
                  className="rounded"
                />
                <Label htmlFor="includeSummary">Include Executive Summary</Label>
              </div>
            </div>
          )}
        </div>
      </Tabs>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button 
          onClick={handleExport} 
          disabled={isExporting}
          className="flex items-center gap-2"
        >
          {isExporting ? (
            <>
              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
              Exporting...
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              Export Data
            </>
          )}
        </Button>
      </div>
    </div>
  )
}