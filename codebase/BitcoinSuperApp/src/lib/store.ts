import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { io, Socket } from 'socket.io-client'

export interface BitcoinBalance {
  confirmed: number
  unconfirmed: number
  total: number
}

export interface LightningBalance {
  available: number
  pending: number
  total: number
}

export interface Transaction {
  id: string
  hash: string
  type: 'sent' | 'received'
  amount: number
  fee: number
  status: 'pending' | 'confirmed' | 'failed'
  timestamp: number
  address: string
  confirmations: number
  description?: string
}

export interface LightningInvoice {
  id: string
  payment_request: string
  amount: number
  description: string
  expiry: number
  status: 'pending' | 'paid' | 'expired'
  timestamp: number
}

export interface WalletState {
  // Balance state
  bitcoinBalance: BitcoinBalance
  lightningBalance: LightningBalance
  currentWallet: 'personal' | 'business' | 'savings'
  
  // Transaction state
  transactions: Transaction[]
  lightningInvoices: LightningInvoice[]
  isLoadingTransactions: boolean
  
  // UI state
  isLoading: boolean
  error: string | null
  selectedTransaction: Transaction | null
  
  // Socket connection
  socket: Socket | null
  isConnected: boolean
  
  // Actions
  setBitcoinBalance: (balance: BitcoinBalance) => void
  setLightningBalance: (balance: LightningBalance) => void
  setCurrentWallet: (wallet: 'personal' | 'business' | 'savings') => void
  setTransactions: (transactions: Transaction[]) => void
  setLightningInvoices: (invoices: LightningInvoice[]) => void
  addTransaction: (transaction: Transaction) => void
  addLightningInvoice: (invoice: LightningInvoice) => void
  setSelectedTransaction: (transaction: Transaction | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  connectSocket: () => void
  disconnectSocket: () => void
  updateTransactionStatus: (hash: string, status: Transaction['status']) => void
}

export const useWalletStore = create<WalletState>()(
  devtools(
    (set, get) => ({
      // Initial state
      bitcoinBalance: {
        confirmed: 0,
        unconfirmed: 0,
        total: 0
      },
      lightningBalance: {
        available: 0,
        pending: 0,
        total: 0
      },
      currentWallet: 'personal',
      transactions: [],
      lightningInvoices: [],
      isLoadingTransactions: false,
      isLoading: false,
      error: null,
      selectedTransaction: null,
      socket: null,
      isConnected: false,

      // Actions
      setBitcoinBalance: (balance) => 
        set({ bitcoinBalance: balance }, false, 'setBitcoinBalance'),
      
      setLightningBalance: (balance) => 
        set({ lightningBalance: balance }, false, 'setLightningBalance'),
      
      setCurrentWallet: (wallet) => 
        set({ currentWallet: wallet }, false, 'setCurrentWallet'),
      
      setTransactions: (transactions) => 
        set({ transactions }, false, 'setTransactions'),
      
      setLightningInvoices: (invoices) => 
        set({ lightningInvoices: invoices }, false, 'setLightningInvoices'),
      
      addTransaction: (transaction) => 
        set(
          (state) => ({ 
            transactions: [transaction, ...state.transactions] 
          }), 
          false, 
          'addTransaction'
        ),
      
      addLightningInvoice: (invoice) => 
        set(
          (state) => ({ 
            lightningInvoices: [invoice, ...state.lightningInvoices] 
          }), 
          false, 
          'addLightningInvoice'
        ),
      
      setSelectedTransaction: (transaction) => 
        set({ selectedTransaction: transaction }, false, 'setSelectedTransaction'),
      
      setLoading: (loading) => 
        set({ isLoading: loading }, false, 'setLoading'),
      
      setError: (error) => 
        set({ error }, false, 'setError'),
      
      connectSocket: () => {
        const { socket, isConnected } = get()
        
        if (isConnected || socket) return
        
        const newSocket = io(process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001', {
          autoConnect: false
        })
        
        newSocket.on('connect', () => {
          set({ isConnected: true }, false, 'socketConnected')
          console.log('🔌 WebSocket connected')
        })
        
        newSocket.on('disconnect', () => {
          set({ isConnected: false }, false, 'socketDisconnected')
          console.log('🔌 WebSocket disconnected')
        })
        
        newSocket.on('balance-update', (data: { bitcoin?: BitcoinBalance, lightning?: LightningBalance }) => {
          if (data.bitcoin) {
            set({ bitcoinBalance: data.bitcoin }, false, 'balanceUpdateBitcoin')
          }
          if (data.lightning) {
            set({ lightningBalance: data.lightning }, false, 'balanceUpdateLightning')
          }
        })
        
        newSocket.on('transaction-update', (data: { type: 'new' | 'update', transaction: Transaction }) => {
          if (data.type === 'new') {
            get().addTransaction(data.transaction)
          } else {
            get().updateTransactionStatus(data.transaction.hash, data.transaction.status)
          }
        })
        
        newSocket.on('lightning-update', (data: { type: 'new' | 'update', invoice: LightningInvoice }) => {
          if (data.type === 'new') {
            get().addLightningInvoice(data.invoice)
          } else {
            // Update lightning invoice status
            set((state) => ({
              lightningInvoices: state.lightningInvoices.map(invoice =>
                invoice.id === data.invoice.id ? data.invoice : invoice
              )
            }), false, 'lightningUpdate')
          }
        })
        
        newSocket.connect()
        set({ socket: newSocket }, false, 'socketCreated')
      },
      
      disconnectSocket: () => {
        const { socket } = get()
        if (socket) {
          socket.disconnect()
          set({ socket: null, isConnected: false }, false, 'socketDisconnected')
        }
      },
      
      updateTransactionStatus: (hash, status) => 
        set(
          (state) => ({
            transactions: state.transactions.map(tx =>
              tx.hash === hash ? { ...tx, status } : tx
            )
          }), 
          false, 
          'updateTransactionStatus'
        ),
    }),
    {
      name: 'wallet-store'
    }
  )
)

// Initialize socket connection on store creation
if (typeof window !== 'undefined') {
  setTimeout(() => {
    useWalletStore.getState().connectSocket()
  }, 1000)
}

// Cleanup socket on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    useWalletStore.getState().disconnectSocket()
  })
}