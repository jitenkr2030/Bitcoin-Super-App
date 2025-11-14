import axios from 'axios';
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

const API_BASE_URL = '/api/merchant';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('merchant_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle response errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login or refresh token
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const merchantApi = {
  // Dashboard
  async getDashboardStats(): Promise<DashboardStats> {
    const { data } = await api.get('/dashboard/stats');
    return data;
  },

  // Business Management
  async getCurrentBusiness(): Promise<Business> {
    const { data } = await api.get('/business');
    return data;
  },

  async updateBusiness(businessId: string, updates: Partial<Business>): Promise<Business> {
    const { data } = await api.put(`/business/${businessId}`, updates);
    return data;
  },

  async getStores(): Promise<Store[]> {
    const { data } = await api.get('/stores');
    return data;
  },

  async getStore(storeId: string): Promise<Store> {
    const { data } = await api.get(`/stores/${storeId}`);
    return data;
  },

  async updateStore(storeId: string, updates: Partial<Store>): Promise<Store> {
    const { data } = await api.put(`/stores/${storeId}`, updates);
    return data;
  },

  // Payment Requests
  async createPaymentRequest(data: {
    amount: number;
    currency: string;
    description: string;
    storeId: string;
    metadata?: any;
  }): Promise<PaymentRequest> {
    const response = await api.post('/payment-request', data);
    return response.data;
  },

  async getPaymentRequests(storeId?: string): Promise<PaymentRequest[]> {
    const params = storeId ? { storeId } : {};
    const { data } = await api.get('/payment-requests', { params });
    return data;
  },

  async getPaymentRequest(id: string): Promise<PaymentRequest> {
    const { data } = await api.get(`/payment-requests/${id}`);
    return data;
  },

  async cancelPaymentRequest(id: string): Promise<PaymentRequest> {
    const { data } = await api.post(`/payment-requests/${id}/cancel`);
    return data;
  },

  // Transactions
  async getTransactions(storeId?: string): Promise<Transaction[]> {
    const params = storeId ? { storeId } : {};
    const { data } = await api.get('/transactions', { params });
    return data;
  },

  async getTransaction(id: string): Promise<Transaction> {
    const { data } = await api.get(`/transactions/${id}`);
    return data;
  },

  // Products
  async getProducts(storeId: string): Promise<Product[]> {
    const { data } = await api.get(`/stores/${storeId}/products`);
    return data;
  },

  async createProduct(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    const response = await api.post('/products', data);
    return response.data;
  },

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
    const { data } = await api.put(`/products/${id}`, updates);
    return data;
  },

  async deleteProduct(id: string): Promise<void> {
    await api.delete(`/products/${id}`);
  },

  // Staff Management
  async getStaff(businessId: string): Promise<StaffMember[]> {
    const { data } = await api.get(`/business/${businessId}/staff`);
    return data;
  },

  async inviteStaff(data: {
    email: string;
    name: string;
    role: string;
    permissions: string[];
  }): Promise<StaffMember> {
    const response = await api.post('/staff/invite', data);
    return response.data;
  },

  async updateStaffRole(staffId: string, role: string, permissions: string[]): Promise<StaffMember> {
    const { data } = await api.put(`/staff/${staffId}`, { role, permissions });
    return data;
  },

  async removeStaff(staffId: string): Promise<void> {
    await api.delete(`/staff/${staffId}`);
  },

  // Analytics
  async getAnalytics(period: 'day' | 'week' | 'month' | 'year', storeId?: string): Promise<Analytics> {
    const params = { period, ...(storeId && { storeId }) };
    const { data } = await api.get('/analytics', { params });
    return data;
  },

  // Settlements
  async getSettlements(businessId: string): Promise<Settlement[]> {
    const { data } = await api.get(`/business/${businessId}/settlements`);
    return data;
  },

  async requestSettlement(data: {
    businessId: string;
    amount: number;
    address: string;
  }): Promise<Settlement> {
    const response = await api.post('/settlements/request', data);
    return response.data;
  },

  // Export
  async exportTransactions(params: {
    startDate: string;
    endDate: string;
    format: 'csv' | 'json' | 'pdf';
    storeId?: string;
  }): Promise<Blob> {
    const { data } = await api.get('/export/transactions', {
      params,
      responseType: 'blob',
    });
    return data;
  },
};

export default api;