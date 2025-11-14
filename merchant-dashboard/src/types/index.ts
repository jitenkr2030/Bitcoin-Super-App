export interface PaymentRequest {
  id: string;
  amount: number;
  currency: 'BTC' | 'USD' | 'EUR';
  amountBTC: number;
  description: string;
  merchantId: string;
  status: 'pending' | 'paid' | 'expired' | 'cancelled';
  expiresAt: number;
  createdAt: number;
  paymentRequest: string; // Lightning invoice or Bitcoin URI
  paymentHash?: string;
  metadata?: {
    customerName?: string;
    orderId?: string;
    items?: Array<{
      name: string;
      quantity: number;
      price: number;
    }>;
  };
}

export interface Transaction {
  id: string;
  paymentRequestId: string;
  hash: string;
  amount: number;
  fee: number;
  confirmations: number;
  status: 'confirmed' | 'pending' | 'failed';
  createdAt: number;
  confirmedAt?: number;
  blockHeight?: number;
  blockHash?: string;
}

export interface Business {
  id: string;
  name: string;
  description?: string;
  logo?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  currency: 'BTC' | 'USD' | 'EUR';
  settlementAddress?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Store {
  id: string;
  businessId: string;
  name: string;
  address: string;
  phone?: string;
  isActive: boolean;
  settings: {
    requireConfirmation: boolean;
    autoSettlement: boolean;
    settlementThreshold: number;
    currency: 'BTC' | 'USD' | 'EUR';
    lightningEnabled: boolean;
    bitcoinEnabled: boolean;
  };
  createdAt: number;
  updatedAt: number;
}

export interface StaffMember {
  id: string;
  businessId: string;
  name: string;
  email: string;
  role: 'owner' | 'manager' | 'cashier';
  permissions: string[];
  isActive: boolean;
  lastLoginAt?: number;
  createdAt: number;
}

export interface Analytics {
  period: 'day' | 'week' | 'month' | 'year';
  startDate: number;
  endDate: number;
  metrics: {
    totalRevenue: number;
    totalTransactions: number;
    averageTransactionValue: number;
    paymentMethodBreakdown: {
      bitcoin: number;
      lightning: number;
    };
    dailyRevenue: Array<{
      date: string;
      revenue: number;
      transactions: number;
    }>;
    topProducts: Array<{
      name: string;
      revenue: number;
      quantity: number;
    }>;
    transactionVolume: {
      confirmed: number;
      pending: number;
      failed: number;
    };
  };
}

export interface Product {
  id: string;
  storeId: string;
  name: string;
  description?: string;
  price: number;
  currency: 'BTC' | 'USD' | 'EUR';
  priceBTC: number;
  category?: string;
  image?: string;
  isActive: boolean;
  stock?: number;
  createdAt: number;
  updatedAt: number;
}

export interface Settlement {
  id: string;
  businessId: string;
  amount: number;
  currency: 'BTC';
  fee: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  txid?: string;
  createdAt: number;
  completedAt?: number;
}

export interface DashboardStats {
  todayRevenue: number;
  todayTransactions: number;
  pendingPayments: number;
  totalRevenue: number;
  totalTransactions: number;
  averageTransactionValue: number;
  currency: 'BTC' | 'USD' | 'EUR';
}