import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebSocket } from 'react-native-websocket';
import EncryptedStorage from 'react-native-encrypted-storage';
import HapticFeedback from 'react-native-haptic-feedback';

// Types
interface WalletBalance {
  confirmed: number;
  unconfirmed: number;
  total: number;
  usdValue: number;
}

interface LightningBalance {
  local: number;
  remote: number;
  pending: number;
}

interface Transaction {
  id: string;
  hash: string;
  type: 'receive' | 'send' | 'lightning_send' | 'lightning_receive';
  amount: number;
  fee: number;
  status: 'confirmed' | 'pending' | 'failed';
  confirmations: number;
  timestamp: number;
  address?: string;
  memo?: string;
  blockHash?: string;
  blockHeight?: number;
}

interface WalletState {
  selectedWallet: 'personal' | 'business' | 'savings' | 'lightning';
  bitcoinBalance: WalletBalance;
  lightningBalance: LightningBalance;
  transactions: Transaction[];
  isLoading: boolean;
  isConnected: boolean;
  webSocketUrl: string;
  error: string | null;
}

type WalletAction =
  | { type: 'SELECT_WALLET'; payload: 'personal' | 'business' | 'savings' | 'lightning' }
  | { type: 'SET_BITCOIN_BALANCE'; payload: WalletBalance }
  | { type: 'SET_LIGHTNING_BALANCE'; payload: LightningBalance }
  | { type: 'SET_TRANSACTIONS'; payload: Transaction[] }
  | { type: 'ADD_TRANSACTION'; payload: Transaction }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_CONNECTED'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'UPDATE_BALANCE'; payload: { bitcoin?: WalletBalance; lightning?: LightningBalance } };

const initialState: WalletState = {
  selectedWallet: 'personal',
  bitcoinBalance: { confirmed: 0, unconfirmed: 0, total: 0, usdValue: 0 },
  lightningBalance: { local: 0, remote: 0, pending: 0 },
  transactions: [],
  isLoading: false,
  isConnected: false,
  webSocketUrl: 'ws://localhost:3001/ws',
  error: null,
};

const walletReducer = (state: WalletState, action: WalletAction): WalletState => {
  switch (action.type) {
    case 'SELECT_WALLET':
      return { ...state, selectedWallet: action.payload };
    case 'SET_BITCOIN_BALANCE':
      return { ...state, bitcoinBalance: action.payload };
    case 'SET_LIGHTNING_BALANCE':
      return { ...state, lightningBalance: action.payload };
    case 'SET_TRANSACTIONS':
      return { ...state, transactions: action.payload };
    case 'ADD_TRANSACTION':
      return { 
        ...state, 
        transactions: [action.payload, ...state.transactions] 
      };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_CONNECTED':
      return { ...state, isConnected: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'UPDATE_BALANCE':
      return {
        ...state,
        bitcoinBalance: action.payload.bitcoin || state.bitcoinBalance,
        lightningBalance: action.payload.lightning || state.lightningBalance,
      };
    default:
      return state;
  }
};

interface WalletContextType {
  state: WalletState;
  selectWallet: (wallet: 'personal' | 'business' | 'savings' | 'lightning') => void;
  fetchBalance: () => Promise<void>;
  fetchTransactions: () => Promise<void>;
  sendBitcoin: (address: string, amount: number, fee: 'slow' | 'average' | 'fast') => Promise<void>;
  generateReceiveAddress: () => Promise<string>;
  createLightningInvoice: (amount: number, memo?: string) => Promise<string>;
  payLightningInvoice: (paymentRequest: string, amount?: number) => Promise<void>;
  refreshData: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

const API_BASE_URL = 'http://localhost:3001'; // Replace with your actual API URL

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(walletReducer, initialState);

  // WebSocket connection for real-time updates
  useEffect(() => {
    connectWebSocket();
    return () => {
      // Cleanup WebSocket connection
    };
  }, []);

  const connectWebSocket = () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      // WebSocket connection would be established here
      // For demo purposes, we'll simulate connection
      setTimeout(() => {
        dispatch({ type: 'SET_CONNECTED', payload: true });
        dispatch({ type: 'SET_LOADING', payload: false });
        
        // Simulate initial data fetch
        fetchBalance();
        fetchTransactions();
      }, 1000);
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: 'Failed to connect to wallet service' });
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const selectWallet = (wallet: 'personal' | 'business' | 'savings' | 'lightning') => {
    dispatch({ type: 'SELECT_WALLET', payload: wallet });
    HapticFeedback.trigger('impactLight');
  };

  const fetchBalance = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/wallet/balance`);
      const data = await response.json();
      
      if (data.bitcoin) {
        dispatch({ type: 'SET_BITCOIN_BALANCE', payload: data.bitcoin });
      }
      if (data.lightning) {
        dispatch({ type: 'SET_LIGHTNING_BALANCE', payload: data.lightning });
      }
    } catch (error) {
      console.error('Failed to fetch balance:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to fetch balance' });
    }
  };

  const fetchTransactions = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/wallet/transactions?limit=50`);
      const data = await response.json();
      
      if (data.transactions) {
        dispatch({ type: 'SET_TRANSACTIONS', payload: data.transactions });
      }
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to fetch transactions' });
    }
  };

  const sendBitcoin = async (address: string, amount: number, fee: 'slow' | 'average' | 'fast') => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'SET_ERROR', payload: null });
      
      const response = await fetch(`${API_BASE_URL}/api/wallet/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address,
          amount,
          fee,
          walletType: state.selectedWallet,
        }),
      });
      
      const result = await response.json();
      
      if (result.success) {
        HapticFeedback.trigger('notificationSuccess');
        // Refresh balance and transactions
        await fetchBalance();
        await fetchTransactions();
      } else {
        throw new Error(result.error || 'Transaction failed');
      }
    } catch (error) {
      console.error('Send failed:', error);
      dispatch({ type: 'SET_ERROR', payload: error.message });
      HapticFeedback.trigger('notificationError');
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const generateReceiveAddress = async (): Promise<string> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/wallet/receive`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          walletType: state.selectedWallet,
        }),
      });
      
      const data = await response.json();
      return data.address;
    } catch (error) {
      console.error('Failed to generate address:', error);
      throw new Error('Failed to generate address');
    }
  };

  const createLightningInvoice = async (amount: number, memo?: string): Promise<string> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/lightning/invoice`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount,
          memo,
          walletType: state.selectedWallet,
        }),
      });
      
      const data = await response.json();
      return data.payment_request;
    } catch (error) {
      console.error('Failed to create invoice:', error);
      throw new Error('Failed to create lightning invoice');
    }
  };

  const payLightningInvoice = async (paymentRequest: string, amount?: number): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const response = await fetch(`${API_BASE_URL}/api/lightning/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          payment_request: paymentRequest,
          amount,
        }),
      });
      
      const result = await response.json();
      
      if (result.success) {
        HapticFeedback.trigger('notificationSuccess');
        await fetchBalance();
        await fetchTransactions();
      } else {
        throw new Error(result.error || 'Payment failed');
      }
    } catch (error) {
      console.error('Lightning payment failed:', error);
      dispatch({ type: 'SET_ERROR', payload: error.message });
      HapticFeedback.trigger('notificationError');
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const refreshData = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      await Promise.all([fetchBalance(), fetchTransactions()]);
    } catch (error) {
      console.error('Failed to refresh data:', error);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const value: WalletContextType = {
    state,
    selectWallet,
    fetchBalance,
    fetchTransactions,
    sendBitcoin,
    generateReceiveAddress,
    createLightningInvoice,
    payLightningInvoice,
    refreshData,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}