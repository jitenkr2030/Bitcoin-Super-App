/**
 * Simple Demo Data Generator for Bitcoin Super App
 * Creates minimal test data for immediate platform testing
 */

const fs = require('fs');
const path = require('path');

// ANSI colors
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logHeader(message) {
  console.log('\n' + '='.repeat(50));
  log(message, 'bright');
  console.log('='.repeat(50));
}

/**
 * Generate sample Bitcoin addresses
 */
function generateSampleAddresses() {
  return [
    '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa', // Genesis block address
    '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy', // P2SH example
    'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq', // Bech32 example
    'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', // Another bech32
    'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4'  // Legacy P2SH
  ];
}

/**
 * Generate sample data
 */
function generateSampleData() {
  const addresses = generateSampleAddresses();
  
  return {
    users: [
      {
        id: 'user-demo-1',
        email: 'demo@bitcoinsuperapp.com',
        name: 'Demo User',
        role: 'USER',
        wallets: [
          {
            id: 'wallet-demo-1',
            type: 'PERSONAL',
            balance: 1.5,
            addresses: [
              { address: addresses[0], label: 'Main Address', balance: 1.0 },
              { address: addresses[1], label: 'Savings Address', balance: 0.5 }
            ]
          }
        ],
        transactions: [
          {
            id: 'tx-demo-1',
            type: 'SEND',
            amount: 0.1,
            fee: 0.0001,
            status: 'CONFIRMED',
            address: addresses[2],
            timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
            confirmations: 6
          },
          {
            id: 'tx-demo-2',
            type: 'RECEIVE',
            amount: 0.5,
            fee: 0,
            status: 'CONFIRMED',
            address: addresses[0],
            timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            confirmations: 15
          },
          {
            id: 'tx-demo-3',
            type: 'SEND',
            amount: 0.25,
            fee: 0.0002,
            status: 'PENDING',
            address: addresses[1],
            timestamp: new Date().toISOString(),
            confirmations: 0
          }
        ]
      },
      {
        id: 'user-merchant-1',
        email: 'merchant@bitcoinsuperapp.com',
        name: 'Demo Merchant',
        role: 'MERCHANT',
        wallets: [
          {
            id: 'wallet-merchant-1',
            type: 'BUSINESS',
            balance: 5.2,
            addresses: [
              { address: addresses[3], label: 'Business Main', balance: 3.7 },
              { address: addresses[4], label: 'Business Savings', balance: 1.5 }
            ]
          }
        ],
        transactions: [
          {
            id: 'tx-merchant-1',
            type: 'RECEIVE',
            amount: 2.1,
            fee: 0,
            status: 'CONFIRMED',
            address: addresses[3],
            timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
            confirmations: 8
          },
          {
            id: 'tx-merchant-2',
            type: 'RECEIVE',
            amount: 0.8,
            fee: 0,
            status: 'CONFIRMED',
            address: addresses[3],
            timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            confirmations: 25
          }
        ],
        merchantProfile: {
          businessName: 'Demo Crypto Store',
          businessType: 'E-commerce',
          products: [
            {
              name: 'Bitcoin T-Shirt',
              price: 29.99,
              stock: 150,
              currency: 'USD'
            },
            {
              name: 'Crypto Wallet',
              price: 99.99,
              stock: 25,
              currency: 'USD'
            }
          ],
          invoices: [
            {
              invoiceNumber: 'INV-DEMO-001',
              amount: 299.90,
              currency: 'USD',
              status: 'PAID',
              timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
            },
            {
              invoiceNumber: 'INV-DEMO-002',
              amount: 149.95,
              currency: 'USD',
              status: 'PENDING',
              timestamp: new Date().toISOString()
            }
          ]
        }
      }
    ],
    batchJobs: [
      {
        id: 'batch-demo-1',
        name: 'Demo Batch Operations',
        status: 'COMPLETED',
        totalOperations: 3,
        completedOperations: 3,
        failedOperations: 0,
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'batch-demo-2',
        name: 'Demo Batch Send',
        status: 'PROCESSING',
        totalOperations: 5,
        completedOperations: 2,
        failedOperations: 0,
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString()
      }
    ],
    webhooks: [
      {
        id: 'webhook-demo-1',
        name: 'Transaction Notifications',
        url: 'https://hooks.demo.com/transactions',
        event: 'TRANSACTION_CONFIRMED',
        active: true,
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'webhook-demo-2',
        name: 'Payment Alerts',
        url: 'https://hooks.demo.com/payments',
        event: 'PAYMENT_RECEIVED',
        active: true,
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    settlements: [
      {
        id: 'settlement-demo-1',
        type: 'AUTOMATIC',
        status: 'COMPLETED',
        amount: 1.0,
        fee: 0.001,
        destination: 'bank-demo-account-12345',
        processedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'settlement-demo-2',
        type: 'MANUAL',
        status: 'PENDING',
        amount: 0.5,
        fee: 0.0005,
        destination: 'exchange-demo-account',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
      }
    ],
    multiSigWallets: [
      {
        id: 'multisig-demo-1',
        name: '2-of-3 Business Wallet',
        threshold: 2,
        totalSigners: 3,
        address: '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy',
        network: 'mainnet',
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        signers: [
          { label: 'CEO', order: 0, userId: 'user-merchant-1' },
          { label: 'CTO', order: 1, userId: 'user-merchant-1' },
          { label: 'CFO', order: 2, userId: 'user-merchant-1' }
        ],
        transactions: [
          {
            id: 'multisig-tx-demo-1',
            status: 'READY_TO_BROADCAST',
            amount: 0.2,
            destination: addresses[2],
            signatures: [
              { signer: 'CEO', verified: true },
              { signer: 'CTO', verified: true }
            ]
          }
        ]
      }
    ],
    analytics: {
      overview: {
        totalSent: 1.85,
        totalReceived: 2.9,
        transactionCount: 6,
        netFlow: 1.05
      },
      patterns: {
        frequency: 'weekly',
        averageAmount: 0.31,
        peakHours: [9, 14, 20],
        peakDays: ['Monday', 'Wednesday', 'Friday']
      },
      insights: [
        {
          category: 'shopping',
          amount: 0.35,
          percentage: 45.2,
          trend: 'increasing'
        },
        {
          category: 'investment',
          amount: 0.25,
          percentage: 32.3,
          trend: 'stable'
        }
      ]
    }
  };
}

/**
 * Generate API examples based on sample data
 */
function generateAPIExamples(sampleData) {
  return {
    batchOperations: {
      description: 'Batch transaction processing',
      example: {
        request: {
          operations: [
            {
              type: 'send',
              to: sampleData.users[0].wallets[0].addresses[0].address,
              amount: 0.01,
              description: 'Demo batch send'
            }
          ],
          batchName: 'Demo Batch',
          maxConcurrency: 2
        },
        response: {
          success: true,
          batch: {
            batchId: sampleData.batchJobs[0].id,
            status: 'pending',
            totalOperations: 1,
            completedOperations: 0
          }
        }
      }
    },
    webhooks: {
      description: 'External notification system',
      example: {
        register: {
          request: {
            name: 'Demo Webhook',
            url: 'https://hooks.demo.com/test',
            event: 'TRANSACTION_CONFIRMED'
          },
          response: {
            success: true,
            webhook: {
              id: sampleData.webhooks[0].id,
              name: 'Demo Webhook',
              secret: 'demo-secret-key'
            }
          }
        }
      }
    },
    analytics: {
      description: 'Advanced analytics and insights',
      example: {
        request: {
          timeframe: '30d',
          granularity: 'day'
        },
        response: {
          summary: sampleData.analytics.overview,
          patterns: sampleData.analytics.patterns,
          insights: sampleData.analytics.insights
        }
      }
    },
    settlement: {
      description: 'Automated settlement management',
      example: {
        request: {
          type: 'MANUAL',
          amount: 0.5,
          destination: { type: 'bank_account', details: 'demo-account' }
        },
        response: {
          success: true,
          settlement: {
            id: sampleData.settlements[1].id,
            status: 'pending',
            amount: 0.5,
            estimatedCompletion: new Date(Date.now() + 3600000).toISOString()
          }
        }
      }
    },
    multisig: {
      description: 'Multi-signature wallet support',
      example: {
        createWallet: {
          request: {
            name: 'Demo Multi-Sig Wallet',
            threshold: 2,
            signers: [
              { label: 'Signer 1', xpub: 'demo-xpub-1', order: 0 },
              { label: 'Signer 2', xpub: 'demo-xpub-2', order: 1 }
            ]
          },
          response: {
            success: true,
            wallet: {
              id: sampleData.multiSigWallets[0].id,
              address: sampleData.multiSigWallets[0].address,
              threshold: 2,
              totalSigners: 2
            }
          }
        }
      }
    }
  };
}

/**
 * Create demo data files
 */
function createDemoFiles() {
  logHeader('CREATING DEMO DATA FILES', 'bright');
  
  const sampleData = generateSampleData();
  const apiExamples = generateAPIExamples(sampleData);
  
  // Create demo data JSON
  const demoDataPath = path.join(__dirname, '..', 'data', 'demo-data.json');
  fs.writeFileSync(demoDataPath, JSON.stringify(sampleData, null, 2));
  log(`✅ Created demo data: ${demoDataPath}`, 'green');
  
  // Create API examples
  const apiExamplesPath = path.join(__dirname, '..', 'data', 'api-examples.json');
  fs.writeFileSync(apiExamplesPath, JSON.stringify(apiExamples, null, 2));
  log(`✅ Created API examples: ${apiExamplesPath}`, 'green');
  
  // Create test scenarios
  const testScenarios = {
    completeWorkflow: {
      name: 'Complete User Workflow',
      steps: [
        '1. User registration and wallet creation',
        '2. Receive Bitcoin payment',
        '3. Send Bitcoin to merchant',
        '4. Generate invoice for customer',
        '5. Process payment confirmation',
        '6. Automatic settlement setup',
        '7. Analytics insights review'
      ]
    },
    merchantWorkflow: {
      name: 'Merchant Business Workflow',
      steps: [
        '1. Merchant profile setup',
        '2. Product catalog creation',
        '3. Customer payment processing',
        '4. Invoice generation',
        '5. Order fulfillment',
        '6. Settlement to bank account',
        '7. Business analytics review'
      ]
    },
    enterpriseWorkflow: {
      name: 'Enterprise Multi-Sig Workflow',
      steps: [
        '1. Multi-signature wallet creation (3-of-5)',
        '2. Team member signer configuration',
        '3. Collaborative transaction creation',
        '4. Multi-party signature collection',
        '5. Transaction broadcasting',
        '6. Confirmation tracking',
        '7. Settlement to exchange'
      ]
    }
  };
  
  const scenariosPath = path.join(__dirname, '..', 'data', 'test-scenarios.json');
  fs.writeFileSync(scenariosPath, JSON.stringify(testScenarios, null, 2));
  log(`✅ Created test scenarios: ${scenariosPath}`, 'green');
  
  return {
    demoDataPath,
    apiExamplesPath,
    scenariosPath
  };
}

/**
 * Generate test report
 */
function generateTestReport() {
  logHeader('DEMO DATA GENERATION REPORT', 'bright');
  
  const sampleData = generateSampleData();
  const addresses = generateSampleAddresses();
  
  // Count statistics
  const stats = {
    users: sampleData.users.length,
    wallets: sampleData.users.reduce((sum, user) => sum + user.wallets.length, 0),
    addresses: sampleData.users.reduce((sum, user) => 
      sum + user.wallets.reduce((addrSum, wallet) => addrSum + wallet.addresses.length, 0), 0),
    transactions: sampleData.users.reduce((sum, user) => sum + user.transactions.length, 0),
    batchJobs: sampleData.batchJobs.length,
    webhooks: sampleData.webhooks.length,
    settlements: sampleData.settlements.length,
    multiSigWallets: sampleData.multiSigWallets.length,
    merchantProfiles: sampleData.users.filter(u => u.merchantProfile).length,
    products: sampleData.users.reduce((sum, user) => 
      sum + (user.merchantProfile?.products.length || 0), 0),
    invoices: sampleData.users.reduce((sum, user) => 
      sum + (user.merchantProfile?.invoices.length || 0), 0)
  };
  
  // Display statistics
  log('📊 Demo Data Statistics:', 'cyan');
  console.log(`   Users: ${stats.users}`);
  console.log(`   Wallets: ${stats.wallets}`);
  console.log(`   Addresses: ${stats.addresses}`);
  console.log(`   Transactions: ${stats.transactions}`);
  console.log(`   Batch Jobs: ${stats.batchJobs}`);
  console.log(`   Webhooks: ${stats.webhooks}`);
  console.log(`   Settlements: ${stats.settlements}`);
  console.log(`   Multi-Sig Wallets: ${stats.multiSigWallets}`);
  console.log(`   Merchant Profiles: ${stats.merchantProfiles}`);
  console.log(`   Products: ${stats.products}`);
  console.log(`   Invoices: ${stats.invoices}`);
  
  // Display sample addresses
  log('\n📍 Sample Bitcoin Addresses:', 'cyan');
  addresses.forEach((addr, index) => {
    console.log(`   ${index + 1}. ${addr}`);
  });
  
  // Feature demonstrations
  log('\n🎯 Feature Demonstrations:', 'cyan');
  log('   ✅ Batch Operations: Concurrent transaction processing', 'green');
  log('   ✅ Webhooks: Real-time external notifications', 'green');
  log('   ✅ Analytics: Transaction patterns and insights', 'green');
  log('   ✅ Settlement: Automated Bitcoin settlement', 'green');
  log('   ✅ Multi-Sig: N-of-M signature wallet support', 'green');
  log('   ✅ Merchant Tools: Invoice and order management', 'green');
  log('   ✅ Lightning: Lightning Network integration ready', 'green');
  
  return stats;
}

/**
 * Main function
 */
function main() {
  log('🚀 Bitcoin Super App - Demo Data Generator', 'bright');
  log('Creating comprehensive test data for platform validation...\n', 'cyan');
  
  try {
    // Create demo data files
    const filePaths = createDemoFiles();
    
    // Generate test report
    const stats = generateTestReport();
    
    // Summary
    logHeader('DEMO DATA GENERATION COMPLETE', 'green');
    log('✅ Demo data files created successfully!', 'green');
    log(`📁 Files created in: data/ directory`, 'cyan');
    log(`📊 Total records: ${Object.values(stats).reduce((a, b) => a + b, 0)}`, 'cyan');
    
    log('\n🎯 Next Steps:', 'yellow');
    log('1. Configure environment variables', 'cyan');
    log('2. Set up database connection', 'cyan');
    log('3. Run platform validator: node scripts/validate-platform.js', 'cyan');
    log('4. Import demo data into your database', 'cyan');
    log('5. Test API endpoints with provided examples', 'cyan');
    
    log('\n📖 Documentation:', 'cyan');
    log('• PHASE_4_IMPLEMENTATION.md - Complete API documentation', 'cyan');
    log('• PLATFORM_TESTING_AND_DEPLOYMENT.md - Testing procedures', 'cyan');
    log('• FINAL_DEPLOYMENT_REPORT.md - Deployment checklist', 'cyan');
    
    return true;
    
  } catch (error) {
    log(`❌ Demo data generation failed: ${error.message}`, 'red');
    return false;
  }
}

// Run if called directly
if (require.main === module) {
  const success = main();
  process.exit(success ? 0 : 1);
}

module.exports = { 
  generateSampleData, 
  generateAPIExamples, 
  createDemoFiles, 
  generateTestReport 
};