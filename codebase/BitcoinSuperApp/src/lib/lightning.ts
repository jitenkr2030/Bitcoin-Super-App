/**
 * Lightning Network Service
 * Handles Lightning Network operations for instant Bitcoin payments
 */

import axios from 'axios'
import fs from 'fs'
import * as crypto from 'crypto'

interface LightningNode {
  host: string
  macaroon: string
  cert?: string
}

/**
 * Initialize Lightning Node connection
 */
export function initLightningNode(): LightningNode {
  const macaroonPath = process.env.LND_MACAROON_PATH
  const certPath = process.env.LND_CERT_PATH
  
  if (!macaroonPath) {
    throw new Error('LND_MACAROON_PATH not configured')
  }
  
  const macaroon = fs.readFileSync(macaroonPath).toString('hex')
  const cert = certPath ? fs.readFileSync(certPath).toString('hex') : undefined
  
  return {
    host: process.env.LND_HOST || 'localhost:10009',
    macaroon,
    cert,
  }
}

/**
 * Get Lightning node info
 */
export async function getNodeInfo() {
  try {
    const response = await lndRequest('/v1/getinfo')
    return {
      identity_pubkey: response.identity_pubkey,
      alias: response.alias,
      num_active_channels: response.num_active_channels,
      num_peers: response.num_peers,
      block_height: response.block_height,
      synced_to_chain: response.synced_to_chain,
      version: response.version,
    }
  } catch (error) {
    console.error('Error getting node info:', error)
    throw error
  }
}

/**
 * Get Lightning wallet balance
 */
export async function getLightningBalance() {
  try {
    const response = await lndRequest('/v1/balance/channels')
    return {
      balance: parseInt(response.balance || '0'),
      pending_open_balance: parseInt(response.pending_open_balance || '0'),
      local_balance: parseInt(response.local_balance?.sat || '0'),
      remote_balance: parseInt(response.remote_balance?.sat || '0'),
    }
  } catch (error) {
    console.error('Error getting Lightning balance:', error)
    return { balance: 0, pending_open_balance: 0, local_balance: 0, remote_balance: 0 }
  }
}

/**
 * Create Lightning invoice
 */
export interface CreateInvoiceParams {
  amount: number // in satoshis
  memo?: string
  expiry?: number // in seconds, default 3600
}

export async function createInvoice(params: CreateInvoiceParams) {
  const { amount, memo = '', expiry = 3600 } = params
  
  try {
    const response = await lndRequest('/v1/invoices', 'POST', {
      value: amount.toString(),
      memo,
      expiry: expiry.toString(),
    })
    
    return {
      payment_request: response.payment_request,
      payment_hash: response.r_hash,
      add_index: response.add_index,
      expiry,
    }
  } catch (error) {
    console.error('Error creating invoice:', error)
    throw error
  }
}

/**
 * Decode Lightning invoice
 */
export async function decodeInvoice(paymentRequest: string) {
  try {
    const response = await lndRequest(`/v1/payreq/${paymentRequest}`)
    return {
      destination: response.destination,
      payment_hash: response.payment_hash,
      num_satoshis: parseInt(response.num_satoshis || '0'),
      timestamp: parseInt(response.timestamp),
      expiry: parseInt(response.expiry),
      description: response.description,
      cltv_expiry: response.cltv_expiry,
    }
  } catch (error) {
    console.error('Error decoding invoice:', error)
    throw error
  }
}

/**
 * Pay Lightning invoice
 */
export interface PayInvoiceParams {
  payment_request: string
  amount?: number // Optional for zero-amount invoices
  timeout_seconds?: number
}

export async function payInvoice(params: PayInvoiceParams) {
  const { payment_request, amount, timeout_seconds = 60 } = params
  
  try {
    const data: any = {
      payment_request,
      timeout_seconds,
    }
    
    if (amount) {
      data.amt = amount.toString()
    }
    
    const response = await lndRequest('/v1/channels/transactions', 'POST', data)
    
    return {
      payment_hash: response.payment_hash,
      payment_preimage: response.payment_preimage,
      payment_route: response.payment_route,
      payment_error: response.payment_error,
    }
  } catch (error) {
    console.error('Error paying invoice:', error)
    throw error
  }
}

/**
 * Get invoice status
 */
export async function getInvoice(paymentHash: string) {
  try {
    const response = await lndRequest(`/v1/invoice/${paymentHash}`)
    return {
      memo: response.memo,
      value: parseInt(response.value),
      settled: response.settled,
      creation_date: parseInt(response.creation_date),
      settle_date: response.settle_date ? parseInt(response.settle_date) : null,
      payment_request: response.payment_request,
      expiry: parseInt(response.expiry),
      state: response.state,
    }
  } catch (error) {
    console.error('Error getting invoice:', error)
    throw error
  }
}

/**
 * List invoices
 */
export async function listInvoices(limit: number = 100, offset: number = 0) {
  try {
    const response = await lndRequest('/v1/invoices', 'GET', {
      num_max_invoices: limit,
      index_offset: offset,
    })
    
    return response.invoices.map((invoice: any) => ({
      payment_request: invoice.payment_request,
      payment_hash: invoice.r_hash,
      value: parseInt(invoice.value),
      settled: invoice.settled,
      creation_date: parseInt(invoice.creation_date),
      settle_date: invoice.settle_date ? parseInt(invoice.settle_date) : null,
      memo: invoice.memo,
      expiry: parseInt(invoice.expiry),
    }))
  } catch (error) {
    console.error('Error listing invoices:', error)
    return []
  }
}

/**
 * List payments
 */
export async function listPayments(limit: number = 100) {
  try {
    const response = await lndRequest('/v1/payments', 'GET', {
      max_payments: limit,
    })
    
    return response.payments.map((payment: any) => ({
      payment_hash: payment.payment_hash,
      value: parseInt(payment.value_sat),
      creation_date: parseInt(payment.creation_time_ns) / 1000000000,
      fee: parseInt(payment.fee_sat),
      payment_preimage: payment.payment_preimage,
      status: payment.status,
    }))
  } catch (error) {
    console.error('Error listing payments:', error)
    return []
  }
}

/**
 * Open Lightning channel
 */
export interface OpenChannelParams {
  node_pubkey: string
  local_funding_amount: number // in satoshis
  push_sat?: number
  private?: boolean
}

export async function openChannel(params: OpenChannelParams) {
  const { node_pubkey, local_funding_amount, push_sat = 0, private: isPrivate = false } = params
  
  try {
    const response = await lndRequest('/v1/channels', 'POST', {
      node_pubkey,
      local_funding_amount: local_funding_amount.toString(),
      push_sat: push_sat.toString(),
      private: isPrivate,
    })
    
    return {
      funding_txid: response.funding_txid_str,
      output_index: response.output_index,
    }
  } catch (error) {
    console.error('Error opening channel:', error)
    throw error
  }
}

/**
 * Close Lightning channel
 */
export async function closeChannel(channelPoint: string, force: boolean = false) {
  const [funding_txid, output_index] = channelPoint.split(':')
  
  try {
    const endpoint = force ? '/v1/channels/force' : '/v1/channels'
    const response = await lndRequest(`${endpoint}/${funding_txid}/${output_index}`, 'DELETE')
    
    return {
      closing_txid: response.closing_txid,
    }
  } catch (error) {
    console.error('Error closing channel:', error)
    throw error
  }
}

/**
 * List channels
 */
export async function listChannels() {
  try {
    const response = await lndRequest('/v1/channels')
    
    return response.channels.map((channel: any) => ({
      active: channel.active,
      remote_pubkey: channel.remote_pubkey,
      channel_point: channel.channel_point,
      capacity: parseInt(channel.capacity),
      local_balance: parseInt(channel.local_balance),
      remote_balance: parseInt(channel.remote_balance),
      commit_fee: parseInt(channel.commit_fee),
      private: channel.private,
    }))
  } catch (error) {
    console.error('Error listing channels:', error)
    return []
  }
}

/**
 * Get channel balance
 */
export async function getChannelBalance() {
  try {
    const response = await lndRequest('/v1/balance/channels')
    return {
      balance: parseInt(response.balance || '0'),
      pending_open_balance: parseInt(response.pending_open_balance || '0'),
    }
  } catch (error) {
    console.error('Error getting channel balance:', error)
    return { balance: 0, pending_open_balance: 0 }
  }
}

/**
 * Subscribe to invoices (webhook/event)
 */
export function subscribeToInvoices(callback: (invoice: any) => void) {
  // This would typically use gRPC streaming or WebSocket
  // Simplified version using polling
  setInterval(async () => {
    try {
      const invoices = await listInvoices(10)
      invoices.forEach(callback)
    } catch (error) {
      console.error('Error in invoice subscription:', error)
    }
  }, 5000)
}

/**
 * Generate Lightning address (LNURL)
 */
export function generateLightningAddress(username: string, domain: string): string {
  return `${username}@${domain}`
}

/**
 * Parse Lightning address
 */
export function parseLightningAddress(address: string): { username: string; domain: string } | null {
  const match = address.match(/^(.+)@(.+)$/)
  if (!match) return null
  
  return {
    username: match[1],
    domain: match[2],
  }
}

/**
 * Make LND REST API request
 */
async function lndRequest(endpoint: string, method: 'GET' | 'POST' | 'DELETE' = 'GET', data?: any) {
  const node = initLightningNode()
  const url = `https://${node.host}${endpoint}`
  
  try {
    const config: any = {
      method,
      url,
      headers: {
        'Grpc-Metadata-macaroon': node.macaroon,
        'Content-Type': 'application/json',
      },
    }
    
    if (node.cert) {
      config.httpsAgent = new (require('https').Agent)({
        ca: Buffer.from(node.cert, 'hex'),
      })
    } else {
      config.httpsAgent = new (require('https').Agent)({
        rejectUnauthorized: false,
      })
    }
    
    if (data && method === 'POST') {
      config.data = data
    } else if (data && method === 'GET') {
      config.params = data
    }
    
    const response = await axios(config)
    return response.data
  } catch (error: any) {
    console.error('LND API Error:', error.response?.data || error.message)
    throw new Error(error.response?.data?.message || error.message)
  }
}

/**
 * Convert millisatoshi to satoshi
 */
export function msatToSat(msat: number): number {
  return Math.floor(msat / 1000)
}

/**
 * Convert satoshi to millisatoshi
 */
export function satToMsat(sat: number): number {
  return sat * 1000
}

/**
 * Validate Lightning invoice
 */
export function isValidLightningInvoice(invoice: string): boolean {
  return invoice.toLowerCase().startsWith('lnbc') || invoice.toLowerCase().startsWith('lntb')
}
