import Link from 'next/link'
import { 
  ArrowRight, 
  Bitcoin, 
  Zap, 
  Shield, 
  Smartphone, 
  TrendingUp, 
  Users,
  Store,
  BarChart3,
  Receipt,
  Wallet,
  QrCode,
  Globe,
  Lock
} from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white dark:from-gray-900 dark:to-black">
      {/* Hero Section */}
      <header className="container mx-auto px-4 py-6">
        <nav className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bitcoin className="w-8 h-8 text-orange-500" />
            <span className="text-2xl font-bold">Bitcoin Super-App</span>
          </div>
          <div className="flex gap-4">
            <Link 
              href="/auth/login"
              className="px-4 py-2 text-gray-700 hover:text-gray-900 dark:text-gray-300"
            >
              Login
            </Link>
            <Link 
              href="/auth/register"
              className="px-6 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition"
            >
              Get Started
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-orange-500 to-yellow-500 bg-clip-text text-transparent">
            India's PhonePe for Bitcoin
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-400 mb-8 max-w-3xl mx-auto">
            The most powerful Bitcoin Super-App. Send, receive, and manage Bitcoin with Lightning-fast payments. 
            Accept payments as a merchant with zero fees.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link 
              href="/auth/register"
              className="px-8 py-4 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition flex items-center gap-2 text-lg font-semibold"
            >
              Start Free <ArrowRight className="w-5 h-5" />
            </Link>
            <Link 
              href="/merchant"
              className="px-8 py-4 border-2 border-orange-500 text-orange-500 rounded-lg hover:bg-orange-50 dark:hover:bg-gray-800 transition text-lg font-semibold"
            >
              For Merchants
            </Link>
          </div>
        </section>

        {/* Features Grid */}
        <section className="container mx-auto px-4 py-20">
          <h2 className="text-4xl font-bold text-center mb-16">Complete Bitcoin Solution</h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* User Features */}
            <FeatureCard 
              icon={<Wallet className="w-10 h-10" />}
              title="Bitcoin & Lightning Wallet"
              description="Full custody Bitcoin wallet with Lightning Network for instant, low-cost payments"
            />
            <FeatureCard 
              icon={<QrCode className="w-10 h-10" />}
              title="QR Code Payments"
              description="Scan to send or receive payments instantly. Support for NFC contactless payments"
            />
            <FeatureCard 
              icon={<BarChart3 className="w-10 h-10" />}
              title="Analytics & Insights"
              description="Track spending, view charts, categorize transactions, and generate tax reports"
            />
            <FeatureCard 
              icon={<Shield className="w-10 h-10" />}
              title="Bank-Level Security"
              description="Biometric authentication, encrypted backups, 2FA, and hardware wallet support"
            />
            <FeatureCard 
              icon={<TrendingUp className="w-10 h-10" />}
              title="Market Tracking"
              description="Real-time Bitcoin prices, custom alerts, and portfolio management"
            />
            <FeatureCard 
              icon={<Users className="w-10 h-10" />}
              title="Contacts & Addresses"
              description="Save frequent addresses, manage contacts, and send to Lightning addresses"
            />
          </div>
        </section>

        {/* Merchant Features */}
        <section className="bg-orange-50 dark:bg-gray-900 py-20">
          <div className="container mx-auto px-4">
            <h2 className="text-4xl font-bold text-center mb-4">For Merchants</h2>
            <p className="text-xl text-center text-gray-600 dark:text-gray-400 mb-16">
              Everything you need to accept Bitcoin payments
            </p>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              <MerchantFeature 
                icon={<Store className="w-8 h-8" />}
                title="Zero-Fee Payments"
                description="Self-hosted via BTCPay Server. No middlemen, no fees"
              />
              <MerchantFeature 
                icon={<Smartphone className="w-8 h-8" />}
                title="POS System"
                description="Turn your phone into a professional payment terminal"
              />
              <MerchantFeature 
                icon={<Receipt className="w-8 h-8" />}
                title="Invoicing & Billing"
                description="Generate invoices, manage orders, and track payments"
              />
              <MerchantFeature 
                icon={<BarChart3 className="w-8 h-8" />}
                title="Business Analytics"
                description="Sales reports, customer insights, and tax-ready documents"
              />
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="container mx-auto px-4 py-20">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <Stat value="100+" label="Active Users" />
            <Stat value="50+" label="Merchants" />
            <Stat value="$10K+" label="Volume Processed" />
            <Stat value="99.9%" label="Uptime" />
          </div>
        </section>

        {/* How It Works */}
        <section className="bg-gradient-to-r from-orange-500 to-yellow-500 py-20 text-white">
          <div className="container mx-auto px-4">
            <h2 className="text-4xl font-bold text-center mb-16">How It Works</h2>
            
            <div className="grid md:grid-cols-3 gap-12">
              <Step 
                number="1"
                title="Create Account"
                description="Sign up in seconds with email or phone. Set up biometric authentication for security."
              />
              <Step 
                number="2"
                title="Add Bitcoin"
                description="Receive Bitcoin from exchanges or friends. Buy Bitcoin directly within the app."
              />
              <Step 
                number="3"
                title="Start Transacting"
                description="Send, receive, and manage your Bitcoin. Use Lightning for instant payments."
              />
            </div>
          </div>
        </section>

        {/* Security */}
        <section className="container mx-auto px-4 py-20">
          <div className="max-w-4xl mx-auto text-center">
            <Lock className="w-16 h-16 mx-auto mb-6 text-orange-500" />
            <h2 className="text-4xl font-bold mb-6">Bank-Level Security</h2>
            <p className="text-xl text-gray-600 dark:text-gray-400 mb-8">
              Your keys, your Bitcoin. We use military-grade encryption, biometric authentication, 
              and secure backup solutions to keep your assets safe.
            </p>
            <div className="grid md:grid-cols-3 gap-6">
              <SecurityFeature title="AES-256 Encryption" />
              <SecurityFeature title="Biometric Auth" />
              <SecurityFeature title="2FA Protection" />
              <SecurityFeature title="Hardware Wallet Support" />
              <SecurityFeature title="Multi-Signature" />
              <SecurityFeature title="Encrypted Backups" />
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-black dark:bg-white text-white dark:text-black py-20">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Ready to Start Your Bitcoin Journey?
            </h2>
            <p className="text-xl mb-8 opacity-90">
              Join thousands of users managing their Bitcoin with the Super-App
            </p>
            <Link 
              href="/auth/register"
              className="inline-flex items-center gap-2 px-8 py-4 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition text-lg font-semibold"
            >
              Get Started Free <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t py-12">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-4 gap-8">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Bitcoin className="w-6 h-6 text-orange-500" />
                  <span className="font-bold">Bitcoin Super-App</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Making Bitcoin payments as easy as PhonePe
                </p>
              </div>
              
              <div>
                <h4 className="font-bold mb-4">Product</h4>
                <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                  <li><Link href="/wallet">Wallet</Link></li>
                  <li><Link href="/merchant">Merchant</Link></li>
                  <li><Link href="/features">Features</Link></li>
                  <li><Link href="/pricing">Pricing</Link></li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-bold mb-4">Resources</h4>
                <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                  <li><Link href="/docs">Documentation</Link></li>
                  <li><Link href="/api">API</Link></li>
                  <li><Link href="/support">Support</Link></li>
                  <li><Link href="/blog">Blog</Link></li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-bold mb-4">Company</h4>
                <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                  <li><Link href="/about">About</Link></li>
                  <li><Link href="/contact">Contact</Link></li>
                  <li><Link href="/privacy">Privacy</Link></li>
                  <li><Link href="/terms">Terms</Link></li>
                </ul>
              </div>
            </div>
            
            <div className="border-t mt-8 pt-8 text-center text-sm text-gray-600 dark:text-gray-400">
              <p>© 2025 Bitcoin Super-App. Built with ❤️ for the Bitcoin community.</p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  )
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="p-6 border rounded-xl hover:shadow-lg transition bg-white dark:bg-gray-800">
      <div className="text-orange-500 mb-4">{icon}</div>
      <h3 className="text-xl font-bold mb-2">{title}</h3>
      <p className="text-gray-600 dark:text-gray-400">{description}</p>
    </div>
  )
}

function MerchantFeature({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="text-center">
      <div className="inline-flex p-4 bg-white dark:bg-gray-800 rounded-full text-orange-500 mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-bold mb-2">{title}</h3>
      <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>
    </div>
  )
}

function Stat({ value, label }: { value: string, label: string }) {
  return (
    <div>
      <div className="text-4xl font-bold text-orange-500 mb-2">{value}</div>
      <div className="text-gray-600 dark:text-gray-400">{label}</div>
    </div>
  )
}

function Step({ number, title, description }: { number: string, title: string, description: string }) {
  return (
    <div className="text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/20 text-3xl font-bold mb-4">
        {number}
      </div>
      <h3 className="text-2xl font-bold mb-3">{title}</h3>
      <p className="text-white/90">{description}</p>
    </div>
  )
}

function SecurityFeature({ title }: { title: string }) {
  return (
    <div className="px-4 py-3 border rounded-lg bg-orange-50 dark:bg-gray-800 font-semibold">
      {title}
    </div>
  )
}
