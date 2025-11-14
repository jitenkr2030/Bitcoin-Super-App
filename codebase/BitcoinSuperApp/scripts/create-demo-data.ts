import { PrismaClient } from '@prisma/client'
import crypto from 'crypto'
import { generateMnemonic, btcToSatoshis } from '@/lib/bitcoin'

const prisma = new PrismaClient()

/**
 * Demo Data Seeder for Bitcoin Super App
 * Creates comprehensive test data for all platform features
 */

interface DemoUser {
  id: string
  email: string
  name: string
  role: 'USER' | 'MERCHANT' | 'ADMIN'
  wallets: DemoWallet[]
  transactions: DemoTransaction[]
  contacts: DemoContact[]
  alerts: DemoAlert[]
  merchantProfile?: DemoMerchantProfile
}

interface DemoWallet {
  type: 'PERSONAL' | 'BUSINESS' | 'SAVINGS' | 'LIGHTNING'
  balanceBtc: number
  addresses: DemoAddress[]
}

interface DemoAddress {
  address: string
  label?: string
  balance: number
  used: boolean
}

interface DemoTransaction {
  type: 'SEND' | 'RECEIVE' | 'LIGHTNING_SEND' | 'LIGHTNING_RECEIVE'
  amount: number
  fee: number
  status: 'PENDING' | 'CONFIRMED' | 'FAILED'
  description?: string
  address: string
  daysAgo: number
  confirmations?: number
}

interface DemoContact {
  name: string
  address: string
  label?: string
  favorite: boolean
}

interface DemoAlert {
  type: 'PRICE_ABOVE' | 'PRICE_BELOW' | 'PRICE_CHANGE'
  threshold: number
  currency: string
  active: boolean
  triggered: boolean
}

interface DemoMerchantProfile {
  businessName: string
  businessType: string
  description: string
  products: DemoProduct[]
  invoices: DemoInvoice[]
  orders: DemoOrder[]
}

interface DemoProduct {
  name: string
  description: string
  price: number
  currency: string
  stock: number
}

interface DemoInvoice {
  invoiceNumber: string
  amount: number
  currency: string
  status: 'PENDING' | 'PAID' | 'EXPIRED'
  description?: string
  daysAgo: number
}

interface DemoOrder {
  orderNumber: string
  subtotal: number
  tax: number
  total: number
  currency: string
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED'
  items: Array<{ productName: string; quantity: number; price: number }>
  daysAgo: number
}

/**
 * Generate Bitcoin addresses
 */
function generateBitcoinAddress(index: number = 0): string {
  // Mock Bitcoin addresses for demo
  const hashes = [
    '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
    '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy',
    'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
    'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4'
  ]
  return hashes[index % hashes.length]
}

/**
 * Generate Lightning invoices
 */
function generateLightningInvoice(): string {
  return `lnbc${crypto.randomBytes(20).toString('base64').replace(/[^a-zA-Z0-9]/g, '')}`
}

/**
 * Generate random Bitcoin amounts
 */
function randomBtcAmount(min: number = 0.001, max: number = 10): number {
  return Math.round((Math.random() * (max - min) + min) * 100000000) / 100000000 // Round to 8 decimal places
}

/**
 * Generate random BTC amounts in satoshis
 */
function randomSatoshis(min: number = 100000, max: number = 1000000000): number {
  return Math.floor(Math.random() * (max - min) + min)
}

/**
 * Create comprehensive demo data
 */
async function createDemoData(): Promise<void> {
  console.log('🌱 Starting demo data creation...')

  // Clear existing demo data (be careful in production)
  if (process.env.NODE_ENV === 'development') {
    await prisma.webhookDelivery.deleteMany()
    await prisma.webhook.deleteMany()
    await prisma.settlement.deleteMany()
    await prisma.multiSigSignature.deleteMany()
    await prisma.multiSigTransaction.deleteMany()
    await prisma.multiSigSigner.deleteMany()
    await prisma.multiSigWallet.deleteMany()
    await prisma.batchJob.deleteMany()
    await prisma.orderItem.deleteMany()
    await prisma.order.deleteMany()
    await prisma.invoice.deleteMany()
    await prisma.product.deleteMany()
    await prisma.merchantAnalytics.deleteMany()
    await prisma.merchantProfile.deleteMany()
    await prisma.priceAlert.deleteMany()
    await prisma.contact.deleteMany()
    await prisma.transaction.deleteMany()
    await prisma.address.deleteMany()
    await prisma.wallet.deleteMany()
    await prisma.user.deleteMany()
    console.log('🧹 Cleared existing demo data')
  }

  // Create demo users with comprehensive data
  const demoUsers: DemoUser[] = [
    {
      id: 'user-1',
      email: 'john.doe@example.com',
      name: 'John Doe',
      role: 'USER',
      wallets: [
        {
          type: 'PERSONAL',
          balanceBtc: 2.5,
          addresses: [
            { address: generateBitcoinAddress(0), label: 'Main Address', balance: btcToSatoshis(1.2), used: true },
            { address: generateBitcoinAddress(1), label: 'Savings Address', balance: btcToSatoshis(1.3), used: false },
            { address: generateBitcoinAddress(2), label: 'Exchange Address', balance: btcToSatoshis(0.0), used: true }
          ]
        },
        {
          type: 'SAVINGS',
          balanceBtc: 5.75,
          addresses: [
            { address: generateBitcoinAddress(3), label: 'Long Term Savings', balance: btcToSatoshis(5.75), used: false }
          ]
        }
      ],
      transactions: [
        {
          type: 'SEND',
          amount: 0.1,
          fee: 0.0001,
          status: 'CONFIRMED',
          description: 'Payment to merchant',
          address: generateBitcoinAddress(4),
          daysAgo: 1,
          confirmations: 6
        },
        {
          type: 'RECEIVE',
          amount: 0.5,
          fee: 0,
          status: 'CONFIRMED',
          description: 'Salary payment',
          address: generateBitcoinAddress(0),
          daysAgo: 3,
          confirmations: 12
        },
        {
          type: 'SEND',
          amount: 0.25,
          fee: 0.0002,
          status: 'PENDING',
          description: 'Investment payment',
          address: generateBitcoinAddress(1),
          daysAgo: 0,
          confirmations: 0
        },
        {
          type: 'RECEIVE',
          amount: 1.2,
          fee: 0,
          status: 'CONFIRMED',
          description: 'Gift from friend',
          address: generateBitcoinAddress(2),
          daysAgo: 7,
          confirmations: 18
        },
        {
          type: 'SEND',
          amount: 0.05,
          fee: 0.00005,
          status: 'CONFIRMED',
          description: 'Coffee purchase',
          address: generateBitcoinAddress(3),
          daysAgo: 2,
          confirmations: 8
        }
      ],
      contacts: [
        { name: 'Alice Smith', address: generateBitcoinAddress(5), label: 'Friend', favorite: true },
        { name: 'Bob Johnson', address: generateBitcoinAddress(6), label: 'Business Partner', favorite: false },
        { name: 'Carol White', address: generateBitcoinAddress(7), label: 'Family', favorite: true },
        { name: 'David Brown', address: generateBitcoinAddress(8), label: 'Investor', favorite: false }
      ],
      alerts: [
        { type: 'PRICE_ABOVE', threshold: 100000, currency: 'USD', active: true, triggered: false },
        { type: 'PRICE_BELOW', threshold: 40000, currency: 'USD', active: true, triggered: true },
        { type: 'PRICE_CHANGE', threshold: 10, currency: 'USD', active: false, triggered: false }
      ]
    },
    {
      id: 'user-2',
      email: 'merchant@example.com',
      name: 'Sarah Wilson',
      role: 'MERCHANT',
      wallets: [
        {
          type: 'BUSINESS',
          balanceBtc: 12.3,
          addresses: [
            { address: generateBitcoinAddress(9), label: 'Business Main', balance: btcToSatoshis(8.5), used: true },
            { address: generateBitcoinAddress(10), label: 'Business Savings', balance: btcToSatoshis(3.8), used: false }
          ]
        }
      ],
      transactions: [
        {
          type: 'RECEIVE',
          amount: 2.1,
          fee: 0,
          status: 'CONFIRMED',
          description: 'Large order payment',
          address: generateBitcoinAddress(9),
          daysAgo: 1,
          confirmations: 15
        },
        {
          type: 'RECEIVE',
          amount: 0.8,
          fee: 0,
          status: 'CONFIRMED',
          description: 'Regular customer payment',
          address: generateBitcoinAddress(9),
          daysAgo: 2,
          confirmations: 9
        },
        {
          type: 'SEND',
          amount: 5.0,
          fee: 0.005,
          status: 'CONFIRMED',
          description: 'Supplier payment',
          address: generateBitcoinAddress(11),
          daysAgo: 4,
          confirmations: 25
        },
        {
          type: 'RECEIVE',
          amount: 3.2,
          fee: 0,
          status: 'CONFIRMED',
          description: 'Wholesale order',
          address: generateBitcoinAddress(10),
          daysAgo: 5,
          confirmations: 30
        },
        {
          type: 'SEND',
          amount: 1.0,
          fee: 0.001,
          status: 'PENDING',
          description: 'Tax payment',
          address: generateBitcoinAddress(12),
          daysAgo: 0,
          confirmations: 0
        }
      ],
      contacts: [
        { name: 'Supplier Co', address: generateBitcoinAddress(13), label: 'Supplier', favorite: true },
        { name: 'Tax Office', address: generateBitcoinAddress(14), label: 'Government', favorite: false },
        { name: 'Insurance Ltd', address: generateBitcoinAddress(15), label: 'Insurance', favorite: false }
      ],
      alerts: [
        { type: 'PRICE_ABOVE', threshold: 120000, currency: 'USD', active: true, triggered: false },
        { type: 'PRICE_BELOW', threshold: 50000, currency: 'USD', active: true, triggered: false }
      ],
      merchantProfile: {
        businessName: 'Crypto Store',
        businessType: 'E-commerce',
        description: 'Online retailer accepting Bitcoin payments',
        products: [
          { name: 'Bitcoin T-Shirt', description: 'Premium Bitcoin-themed t-shirt', price: 29.99, currency: 'USD', stock: 150 },
          { name: 'Crypto Wallet', description: 'Hardware wallet for secure storage', price: 99.99, currency: 'USD', stock: 25 },
          { name: 'Mining Kit', description: 'Beginner Bitcoin mining setup', price: 599.99, currency: 'USD', stock: 10 },
          { name: 'Bitcoin Poster', description: 'Limited edition Bitcoin poster', price: 19.99, currency: 'USD', stock: 75 }
        ],
        invoices: [
          { invoiceNumber: 'INV-001', amount: 299.90, currency: 'USD', status: 'PAID', description: 'Bulk order', daysAgo: 1 },
          { invoiceNumber: 'INV-002', amount: 149.95, currency: 'USD', status: 'PENDING', description: 'Regular order', daysAgo: 0 },
          { invoiceNumber: 'INV-003', amount: 899.85, currency: 'USD', status: 'PAID', description: 'Enterprise order', daysAgo: 3 }
        ],
        orders: [
          {
            orderNumber: 'ORD-001',
            subtotal: 299.90,
            tax: 23.99,
            total: 323.89,
            currency: 'USD',
            status: 'COMPLETED',
            items: [{ productName: 'Bitcoin T-Shirt', quantity: 10, price: 29.99 }],
            daysAgo: 1
          },
          {
            orderNumber: 'ORD-002',
            subtotal: 149.95,
            tax: 12.00,
            total: 161.95,
            currency: 'USD',
            status: 'COMPLETED',
            items: [{ productName: 'Crypto Wallet', quantity: 1, price: 99.99 }, { productName: 'Bitcoin Poster', quantity: 3, price: 19.99 }],
            daysAgo: 2
          }
        ]
      }
    },
    {
      id: 'user-3',
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'ADMIN',
      wallets: [
        {
          type: 'PERSONAL',
          balanceBtc: 15.8,
          addresses: [
            { address: generateBitcoinAddress(16), label: 'Admin Wallet', balance: btcToSatoshis(15.8), used: true }
          ]
        }
      ],
      transactions: [
        {
          type: 'RECEIVE',
          amount: 5.0,
          fee: 0,
          status: 'CONFIRMED',
          description: 'System allocation',
          address: generateBitcoinAddress(16),
          daysAgo: 10,
          confirmations: 100
        },
        {
          type: 'SEND',
          amount: 2.5,
          fee: 0.0025,
          status: 'CONFIRMED',
          description: 'Test transaction',
          address: generateBitcoinAddress(17),
          daysAgo: 5,
          confirmations: 50
        }
      ],
      contacts: [],
      alerts: []
    }
  ]

  console.log('👥 Creating demo users...')

  // Create users and associated data
  for (const userData of demoUsers) {
    try {
      // Create user
      const user = await prisma.user.create({
        data: {
          id: userData.id,
          email: userData.email,
          name: userData.name,
          passwordHash: 'demo-password-hash',
          role: userData.role,
          language: 'en',
          currency: 'USD',
          notifications: true,
          emailVerified: new Date(),
          phoneVerified: userData.role === 'MERCHANT' ? new Date() : null
        }
      })

      console.log(`✅ Created user: ${user.name}`)

      // Create wallets
      for (const walletData of userData.wallets) {
        const wallet = await prisma.wallet.create({
          data: {
            id: `wallet-${crypto.randomUUID()}`,
            userId: user.id,
            name: `${walletData.type.toLowerCase()} wallet`,
            type: walletData.type,
            balanceBtc: BigInt(btcToSatoshis(walletData.balanceBtc)),
            xpub: crypto.randomBytes(32).toString('hex'),
            derivationPath: `m/84'/0'/0'`,
            addressIndex: walletData.addresses.length,
            isActive: true,
            encrypted: false
          }
        })

        console.log(`✅ Created wallet: ${wallet.name}`)

        // Create addresses
        for (const addrData of walletData.addresses) {
          await prisma.address.create({
            data: {
              id: `addr-${crypto.randomUUID()}`,
              walletId: wallet.id,
              address: addrData.address,
              label: addrData.label,
              used: addrData.used,
              balance: BigInt(addrData.balance)
            }
          })
        }
      }

      // Create transactions
      for (const txData of userData.transactions) {
        const daysAgo = txData.daysAgo
        const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
        
        await prisma.transaction.create({
          data: {
            id: `tx-${crypto.randomUUID()}`,
            userId: user.id,
            walletId: (await prisma.wallet.findFirst({ where: { userId: user.id } }))!.id,
            type: txData.type,
            amount: BigInt(btcToSatoshis(txData.amount)),
            fee: BigInt(btcToSatoshis(txData.fee)),
            status: txData.status,
            hash: crypto.randomBytes(32).toString('hex'),
            address: txData.address,
            confirmations: txData.confirmations || 0,
            description: txData.description || '',
            timestamp: createdAt,
            createdAt: createdAt,
            confirmedAt: txData.status === 'CONFIRMED' ? createdAt : null
          }
        })
      }

      // Create contacts
      for (const contactData of userData.contacts) {
        await prisma.contact.create({
          data: {
            id: `contact-${crypto.randomUUID()}`,
            userId: user.id,
            name: contactData.name,
            address: contactData.address,
            label: contactData.label,
            favorite: contactData.favorite
          }
        })
      }

      // Create alerts
      for (const alertData of userData.alerts) {
        await prisma.priceAlert.create({
          data: {
            id: `alert-${crypto.randomUUID()}`,
            userId: user.id,
            type: alertData.type,
            threshold: alertData.threshold,
            currency: alertData.currency,
            active: alertData.active,
            triggered: alertData.triggered,
            triggeredAt: alertData.triggered ? new Date() : null
          }
        })
      }

      // Create merchant profile if applicable
      if (userData.merchantProfile) {
        const merchantProfile = await prisma.merchantProfile.create({
          data: {
            id: `merchant-${crypto.randomUUID()}`,
            userId: user.id,
            businessName: userData.merchantProfile.businessName,
            businessType: userData.merchantProfile.businessType,
            description: userData.merchantProfile.description,
            currency: 'USD',
            acceptBitcoin: true,
            acceptLightning: true,
            active: true
          }
        })

        // Create products
        for (const productData of userData.merchantProfile.products) {
          await prisma.product.create({
            data: {
              id: `product-${crypto.randomUUID()}`,
              merchantId: merchantProfile.id,
              name: productData.name,
              description: productData.description,
              price: productData.price,
              currency: productData.currency,
              stock: productData.stock,
              sku: `SKU-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
            }
          })
        }

        // Create invoices
        for (const invoiceData of userData.merchantProfile.invoices) {
          const createdAt = new Date(Date.now() - invoiceData.daysAgo * 24 * 60 * 60 * 1000)
          
          await prisma.invoice.create({
            data: {
              id: `invoice-${crypto.randomUUID()}`,
              merchantId: merchantProfile.id,
              invoiceNumber: invoiceData.invoiceNumber,
              amount: invoiceData.amount,
              currency: invoiceData.currency,
              status: invoiceData.status,
              description: invoiceData.description,
              createdAt: createdAt,
              paidAt: invoiceData.status === 'PAID' ? createdAt : null
            }
          })
        }

        // Create orders
        for (const orderData of userData.merchantProfile.orders) {
          const createdAt = new Date(Date.now() - orderData.daysAgo * 24 * 60 * 60 * 1000)
          
          const order = await prisma.order.create({
            data: {
              id: `order-${crypto.randomUUID()}`,
              merchantId: merchantProfile.id,
              orderNumber: orderData.orderNumber,
              subtotal: orderData.subtotal,
              tax: orderData.tax,
              total: orderData.total,
              currency: orderData.currency,
              status: orderData.status,
              createdAt: createdAt,
              completedAt: orderData.status === 'COMPLETED' ? createdAt : null
            }
          })

          // Create order items
          for (const item of orderData.items) {
            const product = await prisma.product.findFirst({
              where: { name: item.productName }
            })
            
            if (product) {
              await prisma.orderItem.create({
                data: {
                  id: `order-item-${crypto.randomUUID()}`,
                  orderId: order.id,
                  productId: product.id,
                  quantity: item.quantity,
                  price: item.price,
                  total: item.quantity * item.price
                }
              })
            }
          }
        }
      }

      console.log(`✅ Completed data for user: ${user.name}`)

    } catch (error) {
      console.error(`❌ Error creating user ${userData.name}:`, error)
    }
  }

  console.log('\n🎉 Demo data creation completed!')
  console.log('\n📊 Created:')
  console.log('- 3 demo users (USER, MERCHANT, ADMIN)')
  console.log('- Multiple wallets with Bitcoin addresses')
  console.log('- Transaction history with various statuses')
  console.log('- Contact lists and price alerts')
  console.log('- Merchant profile with products, invoices, and orders')
}

/**
 * Create demo batch jobs
 */
async function createDemoBatchJobs(): Promise<void> {
  console.log('\n📦 Creating demo batch jobs...')

  const users = await prisma.user.findMany()
  
  for (const user of users) {
    // Create a few batch jobs
    for (let i = 0; i < 3; i++) {
      const totalOperations = Math.floor(Math.random() * 10) + 1
      const completedOperations = Math.floor(Math.random() * totalOperations)
      const failedOperations = totalOperations - completedOperations - Math.floor(Math.random() * 2)
      
      await prisma.batchJob.create({
        data: {
          id: `batch-${crypto.randomUUID()}`,
          userId: user.id,
          batchName: `Demo Batch ${i + 1} - ${user.name}`,
          totalOperations,
          completedOperations,
          failedOperations,
          status: failedOperations > 0 ? 'FAILED' : completedOperations === totalOperations ? 'COMPLETED' : 'PROCESSING',
          operations: [
            {
              type: 'send',
              to: generateBitcoinAddress(i),
              amount: randomBtcAmount(0.01, 0.1),
              description: `Demo batch send ${i + 1}`,
              priority: ['low', 'normal', 'high'][Math.floor(Math.random() * 3)],
              walletType: 'personal'
            }
          ],
          executedAt: new Date(Date.now() - i * 24 * 60 * 60 * 1000)
        }
      })
    }
  }
  
  console.log('✅ Created demo batch jobs')
}

/**
 * Create demo webhooks
 */
async function createDemoWebhooks(): Promise<void> {
  console.log('\n🔗 Creating demo webhooks...')

  const users = await prisma.user.findMany()
  const webhookEvents = [
    'TRANSACTION_CREATED',
    'TRANSACTION_CONFIRMED',
    'PAYMENT_RECEIVED',
    'INVOICE_PAID'
  ]
  
  for (const user of users) {
    for (const event of webhookEvents) {
      await prisma.webhook.create({
        data: {
          id: `webhook-${crypto.randomUUID()}`,
          userId: user.id,
          name: `Demo ${event} Webhook`,
          url: `https://hooks.example.com/demo/${event.toLowerCase()}`,
          event: event as any,
          secret: crypto.randomBytes(32).toString('hex'),
          active: Math.random() > 0.2 // 80% active
        }
      })
    }
  }
  
  console.log('✅ Created demo webhooks')
}

/**
 * Create demo settlements
 */
async function createDemoSettlements(): Promise<void> {
  console.log('\n💰 Creating demo settlements...')

  const users = await prisma.user.findMany()
  const settlementTypes = ['MANUAL', 'AUTOMATIC', 'SCHEDULED', 'THRESHOLD']
  const statuses = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']
  
  for (const user of users) {
    for (let i = 0; i < 5; i++) {
      const type = settlementTypes[Math.floor(Math.random() * settlementTypes.length)]
      const status = statuses[Math.floor(Math.random() * statuses.length)]
      
      await prisma.settlement.create({
        data: {
          id: `settlement-${crypto.randomUUID()}`,
          userId: user.id,
          type: type as any,
          status: status as any,
          amount: BigInt(randomSatoshis(1000000, 100000000)), // 0.01 - 1 BTC
          fee: BigInt(randomSatoshis(10000, 1000000)),
          destination: JSON.stringify({
            type: ['bank_account', 'exchange', 'address', 'lightning'][Math.floor(Math.random() * 4)],
            details: generateBitcoinAddress(i),
            label: `Demo destination ${i + 1}`
          }),
          scheduledAt: type === 'SCHEDULED' ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) : null,
          processedAt: status === 'COMPLETED' ? new Date(Date.now() - i * 24 * 60 * 60 * 1000) : null,
          description: `Demo settlement ${i + 1}`,
          createdAt: new Date(Date.now() - i * 24 * 60 * 60 * 1000)
        }
      })
    }
  }
  
  console.log('✅ Created demo settlements')
}

/**
 * Create demo multi-signature wallets
 */
async function createDemoMultiSigWallets(): Promise<void> {
  console.log('\n🔐 Creating demo multi-signature wallets...')

  const users = await prisma.user.findMany()
  
  for (const user of users) {
    // Create 1-2 multi-sig wallets per user
    const walletCount = Math.floor(Math.random() * 2) + 1
    
    for (let i = 0; i < walletCount; i++) {
      const totalSigners = Math.floor(Math.random() * 3) + 2 // 2-4 signers
      const threshold = Math.floor(Math.random() * (totalSigners - 1)) + 1 // 1-(total-1) threshold
      
      // Generate mock script pub key (simplified)
      const scriptPubKey = crypto.randomBytes(35).toString('hex')
      
      const multiSigWallet = await prisma.multiSigWallet.create({
        data: {
          id: `multisig-${crypto.randomUUID()}`,
          userId: user.id,
          name: `Demo Multi-Sig Wallet ${i + 1}`,
          description: `Multi-signature wallet with ${threshold}-of-${totalSigners} requirement`,
          threshold,
          totalSigners,
          network: 'mainnet',
          address: generateBitcoinAddress(20 + i),
          scriptPubKey
        }
      })
      
      // Create signers
      for (let j = 0; j < totalSigners; j++) {
        await prisma.multiSigSigner.create({
          data: {
            id: `signer-${crypto.randomUUID()}`,
            walletId: multiSigWallet.id,
            userId: user.id,
            label: `Signer ${j + 1}`,
            xpub: crypto.randomBytes(32).toString('hex'),
            derivation: `m/84'/0'/0'`,
            order: j
          }
        })
      }
      
      // Create some multi-sig transactions
      const txCount = Math.floor(Math.random() * 3) + 1
      for (let k = 0; k < txCount; k++) {
        const status = ['DRAFT', 'PENDING_SIGNATURES', 'READY_TO_BROADCAST', 'BROADCASTED'][Math.floor(Math.random() * 4)]
        
        const transaction = await prisma.multiSigTransaction.create({
          data: {
            id: `multisig-tx-${crypto.randomUUID()}`,
            walletId: multiSigWallet.id,
            status: status as any,
            amount: BigInt(randomSatoshis(1000000, 10000000)), // 0.01 - 0.1 BTC
            fee: BigInt(randomSatoshis(100000, 1000000)),
            destination: generateBitcoinAddress(25 + k),
            changeAddress: generateBitcoinAddress(30 + k),
            rawTx: crypto.randomBytes(200).toString('hex'),
            createdAt: new Date(Date.now() - k * 24 * 60 * 60 * 1000)
          }
        })
        
        // Create some signatures
        const signatureCount = Math.floor(Math.random() * threshold) + 1
        for (let m = 0; m < signatureCount; m++) {
          const signers = await prisma.multiSigSigner.findMany({
            where: { walletId: multiSigWallet.id },
            orderBy: { order: 'asc' }
          })
          
          if (signers[m]) {
            await prisma.multiSigSignature.create({
              data: {
                id: `signature-${crypto.randomUUID()}`,
                transactionId: transaction.id,
                signerId: signers[m].id,
                signature: crypto.randomBytes(70).toString('hex'),
                verified: Math.random() > 0.1 // 90% verified
              }
            })
          }
        }
      }
    }
  }
  
  console.log('✅ Created demo multi-signature wallets')
}

/**
 * Create demo merchant analytics
 */
async function createDemoMerchantAnalytics(): Promise<void> {
  console.log('\n📈 Creating demo merchant analytics...')

  const merchants = await prisma.merchantProfile.findMany()
  
  for (const merchant of merchants) {
    // Create analytics for last 30 days
    for (let i = 0; i < 30; i++) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
      
      await prisma.merchantAnalytics.create({
        data: {
          id: `analytics-${crypto.randomUUID()}`,
          merchantId: merchant.id,
          date: date,
          totalSales: Math.random() * 5000 + 1000, // $1000-6000
          totalOrders: Math.floor(Math.random() * 20) + 5,
          avgOrderValue: Math.random() * 200 + 50,
          bitcoinSales: Math.random() * 2000 + 500,
          lightningSales: Math.random() * 1000 + 200,
          uniqueCustomers: Math.floor(Math.random() * 15) + 3,
          repeatCustomers: Math.floor(Math.random() * 8) + 1
        }
      })
    }
  }
  
  console.log('✅ Created demo merchant analytics')
}

/**
 * Main function to create all demo data
 */
async function main() {
  try {
    console.log('🚀 Starting Bitcoin Super App Demo Data Creation\n')
    
    await createDemoData()
    await createDemoBatchJobs()
    await createDemoWebhooks()
    await createDemoSettlements()
    await createDemoMultiSigWallets()
    await createDemoMerchantAnalytics()
    
    console.log('\n🎊 All demo data created successfully!')
    console.log('\n📋 Demo Data Summary:')
    console.log('- 3 Users: John Doe (USER), Sarah Wilson (MERCHANT), Admin User (ADMIN)')
    console.log('- Multiple wallets and addresses')
    console.log('- Transaction history with various statuses')
    console.log('- Batch jobs for testing operations')
    console.log('- Webhooks for external integrations')
    console.log('- Settlement records for automation testing')
    console.log('- Multi-signature wallets for security features')
    console.log('- Merchant analytics for business insights')
    console.log('\n🔧 The app is now ready for comprehensive testing!')
    
  } catch (error) {
    console.error('❌ Error creating demo data:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run if called directly
if (require.main === module) {
  main().catch((error) => {
    console.error('❌ Demo data creation failed:', error)
    process.exit(1)
  })
}

export { createDemoData, createDemoBatchJobs, createDemoWebhooks, createDemoSettlements, createDemoMultiSigWallets, createDemoMerchantAnalytics }