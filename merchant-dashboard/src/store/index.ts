import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { 
  PaymentRequest, 
  Transaction, 
  Business, 
  Store, 
  StaffMember, 
  Analytics, 
  Product,
  Settlement,
  DashboardStats 
} from '../types';

interface MerchantStore {
  // Current business and store
  currentBusiness: Business | null;
  currentStore: Store | null;
  
  // Data
  paymentRequests: PaymentRequest[];
  transactions: Transaction[];
  products: Product[];
  staff: StaffMember[];
  analytics: Analytics | null;
  settlements: Settlement[];
  dashboardStats: DashboardStats | null;
  
  // UI State
  isLoading: boolean;
  error: string | null;
  selectedPaymentRequest: PaymentRequest | null;
  
  // Actions
  setCurrentBusiness: (business: Business) => void;
  setCurrentStore: (store: Store) => void;
  setPaymentRequests: (requests: PaymentRequest[]) => void;
  addPaymentRequest: (request: PaymentRequest) => void;
  updatePaymentRequest: (id: string, updates: Partial<PaymentRequest>) => void;
  setTransactions: (transactions: Transaction[]) => void;
  addTransaction: (transaction: Transaction) => void;
  setProducts: (products: Product[]) => void;
  addProduct: (product: Product) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  setStaff: (staff: StaffMember[]) => void;
  setAnalytics: (analytics: Analytics) => void;
  setSettlements: (settlements: Settlement[]) => void;
  setDashboardStats: (stats: DashboardStats) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSelectedPaymentRequest: (request: PaymentRequest | null) => void;
  clearError: () => void;
}

export const useMerchantStore = create<MerchantStore>()(
  devtools(
    (set, get) => ({
      // Initial state
      currentBusiness: null,
      currentStore: null,
      paymentRequests: [],
      transactions: [],
      products: [],
      staff: [],
      analytics: null,
      settlements: [],
      dashboardStats: null,
      isLoading: false,
      error: null,
      selectedPaymentRequest: null,
      
      // Actions
      setCurrentBusiness: (business) => set({ currentBusiness: business }),
      setCurrentStore: (store) => set({ currentStore: store }),
      
      setPaymentRequests: (requests) => set({ paymentRequests: requests }),
      addPaymentRequest: (request) => 
        set((state) => ({ 
          paymentRequests: [request, ...state.paymentRequests] 
        })),
      updatePaymentRequest: (id, updates) =>
        set((state) => ({
          paymentRequests: state.paymentRequests.map((req) =>
            req.id === id ? { ...req, ...updates } : req
          ),
        })),
      
      setTransactions: (transactions) => set({ transactions }),
      addTransaction: (transaction) =>
        set((state) => ({
          transactions: [transaction, ...state.transactions],
        })),
      
      setProducts: (products) => set({ products }),
      addProduct: (product) =>
        set((state) => ({
          products: [product, ...state.products],
        })),
      updateProduct: (id, updates) =>
        set((state) => ({
          products: state.products.map((product) =>
            product.id === id ? { ...product, ...updates } : product
          ),
        })),
      deleteProduct: (id) =>
        set((state) => ({
          products: state.products.filter((product) => product.id !== id),
        })),
      
      setStaff: (staff) => set({ staff }),
      setAnalytics: (analytics) => set({ analytics }),
      setSettlements: (settlements) => set({ settlements }),
      setDashboardStats: (stats) => set({ dashboardStats: stats }),
      
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
      setSelectedPaymentRequest: (request) => set({ selectedPaymentRequest: request }),
      
      clearError: () => set({ error: null }),
    }),
    {
      name: 'merchant-store',
    }
  )
);

// Selector hooks for common use cases
export const useCurrentBusiness = () => useMerchantStore((state) => state.currentBusiness);
export const useCurrentStore = () => useMerchantStore((state) => state.currentStore);
export const usePaymentRequests = () => useMerchantStore((state) => state.paymentRequests);
export const useTransactions = () => useMerchantStore((state) => state.transactions);
export const useProducts = () => useMerchantStore((state) => state.products);
export const useAnalytics = () => useMerchantStore((state) => state.analytics);
export const useDashboardStats = () => useMerchantStore((state) => state.dashboardStats);
export const useStoreLoading = () => useMerchantStore((state) => state.isLoading);
export const useStoreError = () => useMerchantStore((state) => state.error);