/**
 * BTCPay Server Integration Service
 * Handles merchant payment processing, invoices, and store management
 */

import axios, { AxiosInstance } from 'axios'

interface BTCPayConfig {
  url: string
  apiKey: string
  storeId: string
}

class BTCPayServerClient {
  private client: AxiosInstance
  private storeId: string
  
  constructor(config: BTCPayConfig) {
    this.storeId = config.storeId
    this.client = axios.create({
      baseURL: config.url,
      headers: {
        'Authorization': `token ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
    })
  }
  
  // ==================== STORE MANAGEMENT ====================
  
  /**
   * Get store information
   */
  async getStore() {
    try {
      const response = await this.client.get(`/api/v1/stores/${this.storeId}`)
      return response.data
    } catch (error) {
      console.error('Error fetching store:', error)
      throw error
    }
  }
  
  /**
   * Update store settings
   */
  async updateStore(data: any) {
    try {
      const response = await this.client.put(`/api/v1/stores/${this.storeId}`, data)
      return response.data
    } catch (error) {
      console.error('Error updating store:', error)
      throw error
    }
  }
  
  // ==================== INVOICE MANAGEMENT ====================
  
  /**
   * Create invoice
   */
  async createInvoice(params: {
    amount: number
    currency: string
    orderId?: string
    metadata?: any
    checkout?: {
      redirectURL?: string
      redirectAutomatically?: boolean
      speedPolicy?: 'HighSpeed' | 'MediumSpeed' | 'LowSpeed'
      paymentMethods?: string[]
      expirationMinutes?: number
      monitoringMinutes?: number
    }
  }) {
    try {
      const response = await this.client.post(`/api/v1/stores/${this.storeId}/invoices`, {
        amount: params.amount.toString(),
        currency: params.currency,
        orderId: params.orderId,
        metadata: params.metadata,
        checkout: params.checkout,
      })
      return response.data
    } catch (error) {
      console.error('Error creating invoice:', error)
      throw error
    }
  }
  
  /**
   * Get invoice by ID
   */
  async getInvoice(invoiceId: string) {
    try {
      const response = await this.client.get(`/api/v1/stores/${this.storeId}/invoices/${invoiceId}`)
      return response.data
    } catch (error) {
      console.error('Error fetching invoice:', error)
      throw error
    }
  }
  
  /**
   * List invoices
   */
  async listInvoices(params?: {
    skip?: number
    take?: number
    orderId?: string
    status?: string[]
    textSearch?: string
  }) {
    try {
      const response = await this.client.get(`/api/v1/stores/${this.storeId}/invoices`, {
        params,
      })
      return response.data
    } catch (error) {
      console.error('Error listing invoices:', error)
      throw error
    }
  }
  
  /**
   * Update invoice
   */
  async updateInvoice(invoiceId: string, data: any) {
    try {
      const response = await this.client.put(
        `/api/v1/stores/${this.storeId}/invoices/${invoiceId}`,
        data
      )
      return response.data
    } catch (error) {
      console.error('Error updating invoice:', error)
      throw error
    }
  }
  
  /**
   * Archive invoice
   */
  async archiveInvoice(invoiceId: string) {
    try {
      await this.client.delete(`/api/v1/stores/${this.storeId}/invoices/${invoiceId}`)
    } catch (error) {
      console.error('Error archiving invoice:', error)
      throw error
    }
  }
  
  /**
   * Mark invoice as invalid
   */
  async markInvoiceInvalid(invoiceId: string) {
    try {
      const response = await this.client.post(
        `/api/v1/stores/${this.storeId}/invoices/${invoiceId}/status`,
        { status: 'Invalid' }
      )
      return response.data
    } catch (error) {
      console.error('Error marking invoice invalid:', error)
      throw error
    }
  }
  
  /**
   * Mark invoice as settled
   */
  async markInvoiceSettled(invoiceId: string) {
    try {
      const response = await this.client.post(
        `/api/v1/stores/${this.storeId}/invoices/${invoiceId}/status`,
        { status: 'Settled' }
      )
      return response.data
    } catch (error) {
      console.error('Error marking invoice settled:', error)
      throw error
    }
  }
  
  // ==================== PAYMENT METHODS ====================
  
  /**
   * Get payment methods
   */
  async getPaymentMethods() {
    try {
      const response = await this.client.get(`/api/v1/stores/${this.storeId}/payment-methods`)
      return response.data
    } catch (error) {
      console.error('Error fetching payment methods:', error)
      throw error
    }
  }
  
  /**
   * Update payment method
   */
  async updatePaymentMethod(cryptoCode: string, data: any) {
    try {
      const response = await this.client.put(
        `/api/v1/stores/${this.storeId}/payment-methods/${cryptoCode}`,
        data
      )
      return response.data
    } catch (error) {
      console.error('Error updating payment method:', error)
      throw error
    }
  }
  
  // ==================== PAYOUTS ====================
  
  /**
   * Create payout
   */
  async createPayout(params: {
    destination: string
    amount: number
    paymentMethod: string
    description?: string
  }) {
    try {
      const response = await this.client.post(`/api/v1/stores/${this.storeId}/payouts`, params)
      return response.data
    } catch (error) {
      console.error('Error creating payout:', error)
      throw error
    }
  }
  
  /**
   * Get payout
   */
  async getPayout(payoutId: string) {
    try {
      const response = await this.client.get(`/api/v1/stores/${this.storeId}/payouts/${payoutId}`)
      return response.data
    } catch (error) {
      console.error('Error fetching payout:', error)
      throw error
    }
  }
  
  /**
   * List payouts
   */
  async listPayouts(params?: { skip?: number; take?: number; state?: string[] }) {
    try {
      const response = await this.client.get(`/api/v1/stores/${this.storeId}/payouts`, {
        params,
      })
      return response.data
    } catch (error) {
      console.error('Error listing payouts:', error)
      throw error
    }
  }
  
  // ==================== WEBHOOKS ====================
  
  /**
   * Create webhook
   */
  async createWebhook(params: {
    url: string
    secret?: string
    enabled?: boolean
    automaticRedelivery?: boolean
    events?: string[]
  }) {
    try {
      const response = await this.client.post(`/api/v1/stores/${this.storeId}/webhooks`, {
        url: params.url,
        secret: params.secret,
        enabled: params.enabled !== false,
        automaticRedelivery: params.automaticRedelivery !== false,
        authorizedEvents: params.events || [
          'InvoiceCreated',
          'InvoiceReceivedPayment',
          'InvoiceProcessing',
          'InvoiceExpired',
          'InvoiceSettled',
          'InvoiceInvalid',
        ],
      })
      return response.data
    } catch (error) {
      console.error('Error creating webhook:', error)
      throw error
    }
  }
  
  /**
   * List webhooks
   */
  async listWebhooks() {
    try {
      const response = await this.client.get(`/api/v1/stores/${this.storeId}/webhooks`)
      return response.data
    } catch (error) {
      console.error('Error listing webhooks:', error)
      throw error
    }
  }
  
  /**
   * Delete webhook
   */
  async deleteWebhook(webhookId: string) {
    try {
      await this.client.delete(`/api/v1/stores/${this.storeId}/webhooks/${webhookId}`)
    } catch (error) {
      console.error('Error deleting webhook:', error)
      throw error
    }
  }
  
  // ==================== LIGHTNING ====================
  
  /**
   * Get Lightning network information
   */
  async getLightningInfo(cryptoCode: string = 'BTC') {
    try {
      const response = await this.client.get(
        `/api/v1/stores/${this.storeId}/lightning/${cryptoCode}/info`
      )
      return response.data
    } catch (error) {
      console.error('Error fetching Lightning info:', error)
      throw error
    }
  }
  
  /**
   * Create Lightning invoice
   */
  async createLightningInvoice(params: {
    amount: number
    description?: string
    expiry?: number
    cryptoCode?: string
  }) {
    const { amount, description, expiry = 3600, cryptoCode = 'BTC' } = params
    
    try {
      const response = await this.client.post(
        `/api/v1/stores/${this.storeId}/lightning/${cryptoCode}/invoices`,
        {
          amount,
          description,
          expiry,
        }
      )
      return response.data
    } catch (error) {
      console.error('Error creating Lightning invoice:', error)
      throw error
    }
  }
  
  /**
   * Pay Lightning invoice
   */
  async payLightningInvoice(params: {
    bolt11: string
    cryptoCode?: string
  }) {
    const { bolt11, cryptoCode = 'BTC' } = params
    
    try {
      const response = await this.client.post(
        `/api/v1/stores/${this.storeId}/lightning/${cryptoCode}/invoices/pay`,
        { bolt11 }
      )
      return response.data
    } catch (error) {
      console.error('Error paying Lightning invoice:', error)
      throw error
    }
  }
  
  // ==================== POINT OF SALE ====================
  
  /**
   * Create Point of Sale app
   */
  async createPOSApp(params: {
    appName: string
    title?: string
    currency?: string
    defaultView?: string
    items?: any[]
  }) {
    try {
      const response = await this.client.post(`/api/v1/stores/${this.storeId}/apps/pos`, {
        appName: params.appName,
        title: params.title,
        currency: params.currency || 'USD',
        defaultView: params.defaultView || 'Static',
        template: params.items || [],
      })
      return response.data
    } catch (error) {
      console.error('Error creating POS app:', error)
      throw error
    }
  }
}

// Singleton instance
let btcpayClient: BTCPayServerClient | null = null

export function getBTCPayClient(): BTCPayServerClient {
  if (!btcpayClient) {
    const config = {
      url: process.env.BTCPAY_SERVER_URL!,
      apiKey: process.env.BTCPAY_API_KEY!,
      storeId: process.env.BTCPAY_STORE_ID!,
    }
    
    if (!config.url || !config.apiKey || !config.storeId) {
      throw new Error('BTCPay Server configuration is incomplete')
    }
    
    btcpayClient = new BTCPayServerClient(config)
  }
  
  return btcpayClient
}

export default BTCPayServerClient
