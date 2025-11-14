'use client'

import React, { useState, useMemo } from 'react'
import { 
  Search, 
  Filter, 
  Download, 
  Calendar, 
  ArrowUpDown, 
  RefreshCw,
  ChevronDown,
  X,
  FileText,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useWalletStore } from '@/lib/store'
import { TransactionDetail } from '@/components/wallet/TransactionDetail'
import { useNotificationManagement } from '@/components/ui/notification-panel'
import { cn } from '@/lib/utils'

// Advanced filtering options
export interface TransactionFilters {
  search: string
  type: 'all' | 'sent' | 'received' | 'lightning'
  status: 'all' | 'pending' | 'confirmed' | 'failed'
  dateRange: 'all' | 'today' | 'week' | 'month' | 'custom'
  minAmount: string
  maxAmount: string
  walletType: 'all' | 'bitcoin' | 'lightning'
  sortBy: 'date' | 'amount' | 'type' | 'status'
  sortOrder: 'asc' | 'desc'
}

export interface ExportOptions {
  format: 'csv' | 'pdf' | 'json'
  dateRange: TransactionFilters['dateRange']
  includeFields: string[]
}

// Default filters
const defaultFilters: TransactionFilters = {
  search: '',
  type: 'all',
  status: 'all',
  dateRange: 'all',
  minAmount: '',
  maxAmount: '',
  walletType: 'all',
  sortBy: 'date',
  sortOrder: 'desc'
}

export function TransactionList() {
  const { transactions, isLoading } = useWalletStore()
  const { showSuccess, showError } = useNotificationManagement()
  const [filters, setFilters] = useState<TransactionFilters>(defaultFilters)
  const [showFilters, setShowFilters] = useState(false)
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null)
  const [showExportDialog, setShowExportDialog] = useState(false)
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'csv',
    dateRange: 'all',
    includeFields: ['id', 'type', 'amount', 'status', 'timestamp', 'address']
  })

  // Filter and sort transactions
  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions]

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      filtered = filtered.filter(tx => 
        tx.id.toLowerCase().includes(searchLower) ||
        tx.address.toLowerCase().includes(searchLower) ||
        tx.description?.toLowerCase().includes(searchLower)
      )
    }

    // Type filter
    if (filters.type !== 'all') {
      filtered = filtered.filter(tx => tx.type === filters.type)
    }

    // Status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(tx => tx.status === filters.status)
    }

    // Wallet type filter
    if (filters.walletType !== 'all') {
      filtered = filtered.filter(tx => tx.walletType === filters.walletType)
    }

    // Amount range filter
    if (filters.minAmount) {
      const minAmount = parseFloat(filters.minAmount) * 100000000 // Convert BTC to satoshis
      filtered = filtered.filter(tx => tx.amount >= minAmount)
    }

    if (filters.maxAmount) {
      const maxAmount = parseFloat(filters.maxAmount) * 100000000 // Convert BTC to satoshis
      filtered = filtered.filter(tx => tx.amount <= maxAmount)
    }

    // Date range filter
    if (filters.dateRange !== 'all') {
      const now = new Date()
      let startDate = new Date()

      switch (filters.dateRange) {
        case 'today':
          startDate.setHours(0, 0, 0, 0)
          break
        case 'week':
          startDate.setDate(now.getDate() - 7)
          break
        case 'month':
          startDate.setMonth(now.getMonth() - 1)
          break
        case 'custom':
          // For custom date range, you'd need to add date pickers
          break
      }

      filtered = filtered.filter(tx => new Date(tx.timestamp) >= startDate)
    }

    // Sort
    filtered.sort((a, b) => {
      let aValue: any
      let bValue: any

      switch (filters.sortBy) {
        case 'date':
          aValue = new Date(a.timestamp).getTime()
          bValue = new Date(b.timestamp).getTime()
          break
        case 'amount':
          aValue = a.amount
          bValue = b.amount
          break
        case 'type':
          aValue = a.type
          bValue = b.type
          break
        case 'status':
          aValue = a.status
          bValue = b.status
          break
        default:
          return 0
      }

      if (filters.sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1
      } else {
        return aValue < bValue ? 1 : -1
      }
    })

    return filtered
  }, [transactions, filters])

  const clearFilters = () => {
    setFilters(defaultFilters)
  }

  const hasActiveFilters = Object.entries(filters).some(([key, value]) => {
    if (key === 'sortBy' || key === 'sortOrder') return false
    return value !== defaultFilters[key as keyof TransactionFilters]
  })

  const formatAmount = (amount: number) => {
    return (amount / 100000000).toFixed(8) // Convert satoshis to BTC
  }

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))

    if (days === 0) {
      return 'Today'
    } else if (days === 1) {
      return 'Yesterday'
    } else if (days < 7) {
      return `${days} days ago`
    } else {
      return date.toLocaleDateString()
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-600" />
      default:
        return <Clock className="h-4 w-4 text-gray-600" />
    }
  }

  const getStatusBadge = (status: string) => {
    const variants = {
      confirmed: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      failed: 'bg-red-100 text-red-800'
    } as const

    return (
      <Badge className={variants[status as keyof typeof variants] || 'bg-gray-100 text-gray-800'}>
        {status}
      </Badge>
    )
  }

  const exportTransactions = async () => {
    try {
      const exportData = filteredTransactions.map(tx => ({
        ID: tx.id,
        Type: tx.type,
        Amount: formatAmount(tx.amount),
        Status: tx.status,
        Date: new Date(tx.timestamp).toISOString(),
        Address: tx.address,
        Fee: formatAmount(tx.fee || 0),
        Description: tx.description || ''
      }))

      let content = ''
      let filename = ''
      let mimeType = ''

      switch (exportOptions.format) {
        case 'csv':
          content = Object.keys(exportData[0]).join(',') + '\n' +
                   exportData.map(row => Object.values(row).join(',')).join('\n')
          filename = `transactions-${new Date().toISOString().split('T')[0]}.csv`
          mimeType = 'text/csv'
          break
        
        case 'json':
          content = JSON.stringify(exportData, null, 2)
          filename = `transactions-${new Date().toISOString().split('T')[0]}.json`
          mimeType = 'application/json'
          break

        case 'pdf':
          // For PDF export, you'd typically use a library like jsPDF
          showError('PDF Export', 'PDF export feature coming soon')
          return
      }

      const blob = new Blob([content], { type: mimeType })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)

      showSuccess('Export Complete', `${filteredTransactions.length} transactions exported successfully`)
      setShowExportDialog(false)
    } catch (error) {
      showError('Export Failed', 'Failed to export transactions')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header with search and actions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Transaction History
              </CardTitle>
              <CardDescription>
                View and manage all your Bitcoin and Lightning transactions
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className={cn(hasActiveFilters && "bg-orange-50 border-orange-200")}
              >
                <Filter className="h-4 w-4 mr-2" />
                Filters
                {hasActiveFilters && (
                  <Badge variant="secondary" className="ml-2">
                    Active
                  </Badge>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowExportDialog(true)}
                disabled={filteredTransactions.length === 0}
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* Search bar */}
        <CardContent className="pt-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search transactions by ID, address, or description..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Advanced filters */}
      {showFilters && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Advanced Filters</CardTitle>
            <CardDescription>
              Refine your transaction search with detailed filters
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Transaction type */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Transaction Type
                </label>
                <Select value={filters.type} onValueChange={(value: any) => 
                  setFilters(prev => ({ ...prev, type: value }))
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="sent">Sent</SelectItem>
                    <SelectItem value="received">Received</SelectItem>
                    <SelectItem value="lightning">Lightning</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Status */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Status
                </label>
                <Select value={filters.status} onValueChange={(value: any) => 
                  setFilters(prev => ({ ...prev, status: value }))
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Wallet type */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Wallet Type
                </label>
                <Select value={filters.walletType} onValueChange={(value: any) => 
                  setFilters(prev => ({ ...prev, walletType: value }))
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Wallets</SelectItem>
                    <SelectItem value="bitcoin">Bitcoin</SelectItem>
                    <SelectItem value="lightning">Lightning</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Amount range */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Min Amount (BTC)
                </label>
                <Input
                  type="number"
                  placeholder="0.0"
                  value={filters.minAmount}
                  onChange={(e) => setFilters(prev => ({ ...prev, minAmount: e.target.value }))}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Max Amount (BTC)
                </label>
                <Input
                  type="number"
                  placeholder="No limit"
                  value={filters.maxAmount}
                  onChange={(e) => setFilters(prev => ({ ...prev, maxAmount: e.target.value }))}
                />
              </div>

              {/* Date range */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Date Range
                </label>
                <Select value={filters.dateRange} onValueChange={(value: any) => 
                  setFilters(prev => ({ ...prev, dateRange: value }))
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="week">Last 7 Days</SelectItem>
                    <SelectItem value="month">Last Month</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Sort options */}
            <div className="flex items-center gap-4 pt-4 border-t">
              <span className="text-sm font-medium text-gray-700">Sort by:</span>
              <Select value={filters.sortBy} onValueChange={(value: any) => 
                setFilters(prev => ({ ...prev, sortBy: value }))
              }>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Date</SelectItem>
                  <SelectItem value="amount">Amount</SelectItem>
                  <SelectItem value="type">Type</SelectItem>
                  <SelectItem value="status">Status</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFilters(prev => ({ 
                  ...prev, 
                  sortOrder: prev.sortOrder === 'asc' ? 'desc' : 'asc' 
                }))}
              >
                <ArrowUpDown className="h-4 w-4" />
                {filters.sortOrder === 'asc' ? 'Ascending' : 'Descending'}
              </Button>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results summary */}
      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>
          Showing {filteredTransactions.length} of {transactions.length} transactions
        </span>
        {hasActiveFilters && (
          <Badge variant="secondary" className="flex items-center gap-1">
            <Filter className="h-3 w-3" />
            Filtered Results
          </Badge>
        )}
      </div>

      {/* Transactions list */}
      <div className="space-y-2">
        {isLoading ? (
          <Card>
            <CardContent className="py-8">
              <div className="flex items-center justify-center">
                <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
                <span className="ml-2 text-gray-600">Loading transactions...</span>
              </div>
            </CardContent>
          </Card>
        ) : filteredTransactions.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions found</h3>
              <p className="text-gray-600 mb-4">
                {hasActiveFilters 
                  ? 'Try adjusting your filters to see more results'
                  : 'You haven\'t made any transactions yet'
                }
              </p>
              {hasActiveFilters && (
                <Button variant="outline" onClick={clearFilters}>
                  Clear Filters
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {filteredTransactions.map((transaction) => (
              <Card 
                key={transaction.id} 
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedTransaction(transaction)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={cn(
                        "p-2 rounded-full",
                        transaction.type === 'sent' ? 'bg-red-100 text-red-600' : 
                        transaction.type === 'received' ? 'bg-green-100 text-green-600' : 
                        'bg-yellow-100 text-yellow-600'
                      )}>
                        {transaction.type === 'sent' ? '↗' : 
                         transaction.type === 'received' ? '↙' : '⚡'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900">
                            {transaction.type === 'sent' ? 'Sent' : 
                             transaction.type === 'received' ? 'Received' : 'Lightning'}
                          </span>
                          {getStatusIcon(transaction.status)}
                        </div>
                        <div className="text-sm text-gray-600">
                          {formatDate(transaction.timestamp)}
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="font-medium text-gray-900">
                        {transaction.type === 'sent' ? '-' : '+'}
                        {formatAmount(transaction.amount)} BTC
                      </div>
                      {getStatusBadge(transaction.status)}
                    </div>
                  </div>
                  
                  {transaction.description && (
                    <div className="mt-2 text-sm text-gray-600">
                      {transaction.description}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Export dialog */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Export Transactions</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Export Format
              </label>
              <Select value={exportOptions.format} onValueChange={(value: any) => 
                setExportOptions(prev => ({ ...prev, format: value }))
              }>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                  <SelectItem value="pdf">PDF (Coming Soon)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowExportDialog(false)}>
                Cancel
              </Button>
              <Button onClick={exportTransactions}>
                Export {filteredTransactions.length} Transactions
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transaction detail modal */}
      {selectedTransaction && (
        <TransactionDetail 
          transaction={selectedTransaction}
          open={!!selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
        />
      )}
    </div>
  )
}