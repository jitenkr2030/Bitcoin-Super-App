/**
 * Bitcoin Wallet Service
 * Handles Bitcoin wallet operations, address generation, and transaction management
 */

import * as bitcoin from 'bitcoinjs-lib'
import * as bip39 from 'bip39'
import axios from 'axios'
import crypto from 'crypto'

// Bitcoin network configurations
export const networks = {
  mainnet: bitcoin.networks.bitcoin,
  testnet: bitcoin.networks.testnet,
  regtest: bitcoin.networks.regtest,
}

export const currentNetwork = networks[process.env.BITCOIN_NETWORK as keyof typeof networks] || networks.testnet

/**
 * Generate a new BIP39 mnemonic
 */
export function generateMnemonic(strength: 128 | 256 = 256): string {
  return bip39.generateMnemonic(strength)
}

/**
 * Validate a BIP39 mnemonic
 */
export function validateMnemonic(mnemonic: string): boolean {
  return bip39.validateMnemonic(mnemonic)
}

/**
 * Derive master key from mnemonic
 */
export function mnemonicToSeed(mnemonic: string, passphrase: string = ''): Buffer {
  return bip39.mnemonicToSeedSync(mnemonic, passphrase)
}

/**
 * Generate HD Wallet from seed
 */
export function createHDWallet(seed: Buffer) {
  const root = bitcoin.bip32.fromSeed(seed, currentNetwork)
  
  // BIP84 (Native SegWit) derivation path: m/84'/0'/0'
  const accountPath = "m/84'/0'/0'"
  const account = root.derivePath(accountPath)
  
  return {
    root,
    account,
    xpub: account.neutered().toBase58(),
    derivationPath: accountPath,
  }
}

/**
 * Generate address from xpub at specific index
 */
export function deriveAddress(xpub: string, index: number, isChange: boolean = false): string {
  const node = bitcoin.bip32.fromBase58(xpub, currentNetwork)
  const child = node.derive(isChange ? 1 : 0).derive(index)
  
  const { address } = bitcoin.payments.p2wpkh({
    pubkey: child.publicKey,
    network: currentNetwork,
  })
  
  if (!address) {
    throw new Error('Failed to generate address')
  }
  
  return address
}

/**
 * Get address balance from Bitcoin Core RPC
 */
export async function getAddressBalance(address: string): Promise<number> {
  try {
    const response = await rpcCall('scantxoutset', ['start', [`addr(${address})`]])
    return response.total_amount * 100000000 // Convert to satoshis
  } catch (error) {
    console.error('Error fetching address balance:', error)
    return 0
  }
}

/**
 * Get transaction details
 */
export async function getTransaction(txid: string) {
  try {
    return await rpcCall('gettransaction', [txid])
  } catch (error) {
    console.error('Error fetching transaction:', error)
    return null
  }
}

/**
 * Estimate transaction fee
 */
export async function estimateFee(blocks: number = 6): Promise<number> {
  try {
    const response = await rpcCall('estimatesmartfee', [blocks])
    if (response.feerate) {
      return Math.ceil(response.feerate * 100000000 / 1000) // Convert to sat/vB
    }
    return 1 // Fallback to 1 sat/vB
  } catch (error) {
    console.error('Error estimating fee:', error)
    return 1
  }
}

/**
 * Create and sign transaction
 */
export interface CreateTransactionParams {
  fromAddress: string
  toAddress: string
  amount: number // in satoshis
  privateKey: string
  feeRate?: number // sat/vB
}

export async function createTransaction(params: CreateTransactionParams) {
  const { fromAddress, toAddress, amount, privateKey, feeRate = 1 } = params
  
  try {
    // Get UTXOs for the address
    const utxos = await getUTXOs(fromAddress)
    
    if (utxos.length === 0) {
      throw new Error('No UTXOs available')
    }
    
    // Create transaction builder
    const psbt = new bitcoin.Psbt({ network: currentNetwork })
    
    // Add inputs
    let totalInput = 0
    for (const utxo of utxos) {
      psbt.addInput({
        hash: utxo.txid,
        index: utxo.vout,
        witnessUtxo: {
          script: Buffer.from(utxo.scriptPubKey, 'hex'),
          value: utxo.value,
        },
      })
      totalInput += utxo.value
      
      if (totalInput >= amount + 1000) break // Reserve some for fees
    }
    
    // Calculate fee
    const estimatedSize = 150 + (utxos.length * 68) + (2 * 31) // Rough estimate
    const fee = estimatedSize * feeRate
    
    // Check if we have enough
    if (totalInput < amount + fee) {
      throw new Error('Insufficient balance')
    }
    
    // Add output
    psbt.addOutput({
      address: toAddress,
      value: amount,
    })
    
    // Add change output if needed
    const change = totalInput - amount - fee
    if (change > 546) { // Dust limit
      psbt.addOutput({
        address: fromAddress,
        value: change,
      })
    }
    
    // Sign transaction
    const keyPair = bitcoin.ECPair.fromWIF(privateKey, currentNetwork)
    psbt.signAllInputs(keyPair)
    psbt.finalizeAllInputs()
    
    const tx = psbt.extractTransaction()
    
    return {
      hex: tx.toHex(),
      txid: tx.getId(),
      fee,
      size: tx.virtualSize(),
    }
  } catch (error) {
    console.error('Error creating transaction:', error)
    throw error
  }
}

/**
 * Broadcast transaction to network
 */
export async function broadcastTransaction(txHex: string): Promise<string> {
  try {
    const txid = await rpcCall('sendrawtransaction', [txHex])
    return txid
  } catch (error) {
    console.error('Error broadcasting transaction:', error)
    throw error
  }
}

/**
 * Get UTXOs for an address
 */
async function getUTXOs(address: string) {
  try {
    const response = await rpcCall('scantxoutset', ['start', [`addr(${address})`]])
    return response.unspents.map((utxo: any) => ({
      txid: utxo.txid,
      vout: utxo.vout,
      value: Math.floor(utxo.amount * 100000000),
      scriptPubKey: utxo.scriptPubKey,
    }))
  } catch (error) {
    console.error('Error fetching UTXOs:', error)
    return []
  }
}

/**
 * Bitcoin Core RPC call
 */
async function rpcCall(method: string, params: any[] = []) {
  const auth = Buffer.from(
    `${process.env.BITCOIN_RPC_USER}:${process.env.BITCOIN_RPC_PASSWORD}`
  ).toString('base64')
  
  try {
    const response = await axios.post(
      process.env.BITCOIN_RPC_URL!,
      {
        jsonrpc: '1.0',
        id: Date.now(),
        method,
        params,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${auth}`,
        },
      }
    )
    
    if (response.data.error) {
      throw new Error(response.data.error.message)
    }
    
    return response.data.result
  } catch (error: any) {
    console.error(`RPC call ${method} failed:`, error.message)
    throw error
  }
}

/**
 * Encrypt sensitive data
 */
export function encryptData(data: string, key: string = process.env.ENCRYPTION_KEY!): string {
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv)
  
  let encrypted = cipher.update(data, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  const authTag = cipher.getAuthTag()
  
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
}

/**
 * Decrypt sensitive data
 */
export function decryptData(encryptedData: string, key: string = process.env.ENCRYPTION_KEY!): string {
  const [ivHex, authTagHex, encrypted] = encryptedData.split(':')
  
  const iv = Buffer.from(ivHex, 'hex')
  const authTag = Buffer.from(authTagHex, 'hex')
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv)
  
  decipher.setAuthTag(authTag)
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  
  return decrypted
}

/**
 * Validate Bitcoin address
 */
export function isValidAddress(address: string): boolean {
  try {
    bitcoin.address.toOutputScript(address, currentNetwork)
    return true
  } catch {
    return false
  }
}

/**
 * Convert satoshis to BTC
 */
export function satoshisToBTC(satoshis: number): number {
  return satoshis / 100000000
}

/**
 * Convert BTC to satoshis
 */
export function btcToSatoshis(btc: number): number {
  return Math.floor(btc * 100000000)
}
