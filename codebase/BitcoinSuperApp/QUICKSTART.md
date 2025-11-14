# ⚡ Quick Start Guide - Bitcoin Super-App

## 🚀 Get Running in 5 Minutes

### Prerequisites
- Docker & Docker Compose installed
- 4GB RAM minimum
- 10GB free disk space

### 1️⃣ Clone & Setup

```bash
# Clone the repository
cd /workspace/codebase/BitcoinSuperApp

# Create environment file
cp .env.example .env.local

# Generate secure keys
export BITCOIN_RPC_PASSWORD=$(openssl rand -hex 32)
export ENCRYPTION_KEY=$(openssl rand -hex 32)
export NEXTAUTH_SECRET=$(openssl rand -base64 32)

# Update .env.local with generated keys
echo "BITCOIN_RPC_PASSWORD=$BITCOIN_RPC_PASSWORD" >> .env.local
echo "ENCRYPTION_KEY=$ENCRYPTION_KEY" >> .env.local
echo "NEXTAUTH_SECRET=$NEXTAUTH_SECRET" >> .env.local
```

### 2️⃣ Start Services

```bash
# Start all services with Docker Compose
docker-compose up -d

# Watch logs
docker-compose logs -f app
```

### 3️⃣ Initialize Database

```bash
# Run database migrations
docker-compose exec app npm run db:push

# Generate Prisma client
docker-compose exec app npm run db:generate
```

### 4️⃣ Access Applications

Open your browser and visit:

- **Main App**: http://localhost:3000
- **BTCPay Server**: http://localhost:49392
- **Bitcoin RPC**: http://localhost:8332

### 5️⃣ Create First User

```bash
# Register via web interface
open http://localhost:3000/auth/register

# Or via API
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "name": "Admin User",
    "password": "SecurePassword123!"
  }'
```

## 🎯 Next Steps

### Setup Bitcoin Wallet

1. Login to your account
2. Navigate to Wallet
3. Click "Create New Wallet"
4. **IMPORTANT**: Backup your 24-word recovery phrase!
5. Confirm backup and start using

### Setup Merchant Account

1. Go to Settings > Merchant Profile
2. Fill in business details
3. Connect BTCPay Server
4. Generate API keys
5. Start accepting payments!

### Get Testnet Coins

```bash
# Visit Bitcoin testnet faucet
open https://testnet-faucet.mempool.co/

# Request testnet BTC to your wallet address
```

## 🔧 Development Mode

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:3000
```

## 📊 Useful Commands

```bash
# View all services status
docker-compose ps

# Stop all services
docker-compose down

# Restart specific service
docker-compose restart app

# View logs
docker-compose logs -f [service-name]

# Access Bitcoin CLI
docker-compose exec bitcoin bitcoin-cli \
  -rpcuser=bitcoinrpc \
  -rpcpassword=$BITCOIN_RPC_PASSWORD \
  getblockchaininfo

# Access Lightning CLI
docker-compose exec lnd lncli --network=testnet getinfo

# Database shell
docker-compose exec postgres psql -U bitcoin -d bitcoin_super_app
```

## 🐛 Troubleshooting

### Services not starting?

```bash
# Check Docker status
docker ps -a

# Check logs for errors
docker-compose logs

# Restart services
docker-compose restart
```

### Database connection failed?

```bash
# Verify PostgreSQL is running
docker-compose ps postgres

# Recreate database
docker-compose down -v
docker-compose up -d
docker-compose exec app npm run db:push
```

### Bitcoin node not syncing?

```bash
# Check Bitcoin sync status
docker-compose exec bitcoin bitcoin-cli \
  -rpcuser=bitcoinrpc \
  -rpcpassword=$BITCOIN_RPC_PASSWORD \
  getblockchaininfo

# For testnet, sync takes ~10GB and few hours
# For development, use regtest mode instead
```

## 📚 Documentation

- Full docs: [DEPLOYMENT.md](./DEPLOYMENT.md)
- Project summary: [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md)
- Main README: [README.md](./README.md)

## 🆘 Need Help?

- Check logs: `docker-compose logs`
- Review documentation files
- Check environment variables in `.env.local`
- Ensure all required ports are available

## 🎉 You're Ready!

Start building with Bitcoin! ⚡🚀

---

**Security Reminder**: Never share your recovery phrases, private keys, or API keys!
