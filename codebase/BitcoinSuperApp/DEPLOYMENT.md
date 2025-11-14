# 🚀 Bitcoin Super-App - Deployment & Architecture Guide

## 📋 Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Prerequisites](#prerequisites)
3. [Quick Start](#quick-start)
4. [Development Setup](#development-setup)
5. [Production Deployment](#production-deployment)
6. [BTCPay Server Integration](#btcpay-server-integration)
7. [Wallet Setup](#wallet-setup)
8. [Security Configuration](#security-configuration)
9. [Monitoring & Maintenance](#monitoring--maintenance)
10. [Troubleshooting](#troubleshooting)

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Bitcoin Super-App                        │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Next.js    │  │  React Native│  │     PWA      │      │
│  │   Web App    │  │  Mobile App  │  │  Mobile Web  │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │              │
│         └──────────────────┴──────────────────┘              │
│                            │                                 │
│                  ┌─────────▼──────────┐                     │
│                  │   API Gateway      │                     │
│                  │   (Next.js API)    │                     │
│                  └─────────┬──────────┘                     │
│                            │                                 │
│      ┌────────────────────┼────────────────────┐           │
│      │                    │                    │           │
│  ┌───▼────┐     ┌─────────▼──────┐    ┌──────▼──────┐    │
│  │ Wallet │     │    Merchant    │    │  Analytics  │    │
│  │Service │     │    Service     │    │   Service   │    │
│  └───┬────┘     └────────┬───────┘    └─────┬───────┘    │
│      │                   │                   │             │
│      │                   │                   │             │
├──────┼───────────────────┼───────────────────┼────────────┤
│      │                   │                   │             │
│  ┌───▼────┐     ┌────────▼───────┐   ┌──────▼──────┐    │
│  │Bitcoin │     │  BTCPay Server │   │ PostgreSQL  │    │
│  │  Core  │     │   + NBXplorer  │   │   Database  │    │
│  └───┬────┘     └────────────────┘   └─────────────┘    │
│      │                                                     │
│  ┌───▼────┐                                               │
│  │  LND   │                                               │
│  │Lightning│                                              │
│  └────────┘                                               │
└─────────────────────────────────────────────────────────────┘
```

## 🛠️ Prerequisites

### System Requirements

- **Operating System**: Linux (Ubuntu 20.04+), macOS, or Windows with WSL2
- **CPU**: 4+ cores recommended
- **RAM**: 8GB minimum, 16GB+ recommended
- **Storage**: 500GB+ SSD (for Bitcoin full node)
- **Network**: Stable internet connection with open ports

### Required Software

```bash
# Node.js and npm
node --version  # v18.0.0 or higher
npm --version   # v9.0.0 or higher

# Docker and Docker Compose
docker --version         # v20.10.0 or higher
docker-compose --version # v2.0.0 or higher

# Git
git --version
```

## 🚀 Quick Start

### 1. Clone Repository

```bash
git clone https://github.com/bitcoin-super-app/super-app.git
cd super-app
```

### 2. Environment Setup

```bash
# Copy environment template
cp .env.example .env.local

# Generate encryption key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy output to ENCRYPTION_KEY in .env.local

# Generate NextAuth secret
openssl rand -base64 32
# Copy output to NEXTAUTH_SECRET in .env.local
```

### 3. Start with Docker

```bash
# Generate Bitcoin RPC password
export BITCOIN_RPC_PASSWORD=$(openssl rand -hex 32)

# Start all services
docker-compose up -d

# Check service status
docker-compose ps

# View logs
docker-compose logs -f app
```

### 4. Initialize Database

```bash
# Run database migrations
docker-compose exec app npm run db:push

# Seed initial data (optional)
docker-compose exec app npm run db:seed
```

### 5. Access Applications

- **Main App**: http://localhost:3000
- **BTCPay Server**: http://localhost:49392
- **Bitcoin RPC**: http://localhost:8332
- **LND REST API**: http://localhost:8080

## 💻 Development Setup

### Without Docker (Local Development)

```bash
# Install dependencies
npm install

# Setup PostgreSQL
# Option 1: Use Docker for PostgreSQL only
docker run -d \
  --name postgres \
  -e POSTGRES_USER=bitcoin \
  -e POSTGRES_PASSWORD=bitcoin \
  -e POSTGRES_DB=bitcoin_super_app \
  -p 5432:5432 \
  postgres:15-alpine

# Option 2: Install PostgreSQL locally
# Follow: https://www.postgresql.org/download/

# Setup Redis
docker run -d \
  --name redis \
  -p 6379:6379 \
  redis:7-alpine

# Initialize database
npm run db:push
npm run db:generate

# Start development server
npm run dev

# Open http://localhost:3000
```

### Bitcoin Testnet Setup

```bash
# For development, use Bitcoin testnet
export BITCOIN_NETWORK=testnet

# Get testnet coins from faucet
# https://testnet-faucet.mempool.co/
# https://bitcoinfaucet.uo1.net/
```

## 🏭 Production Deployment

### 1. Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Create app directory
sudo mkdir -p /opt/bitcoin-super-app
cd /opt/bitcoin-super-app
```

### 2. Clone and Configure

```bash
# Clone repository
git clone https://github.com/bitcoin-super-app/super-app.git .

# Setup environment
cp .env.example .env.production

# Edit with production values
nano .env.production

# Set secure passwords
export BITCOIN_RPC_PASSWORD=$(openssl rand -hex 32)
export POSTGRES_PASSWORD=$(openssl rand -hex 32)
export ENCRYPTION_KEY=$(openssl rand -hex 32)
export NEXTAUTH_SECRET=$(openssl rand -base64 32)
```

### 3. SSL/TLS Setup

```bash
# Install certbot
sudo apt install certbot

# Get SSL certificate
sudo certbot certonly --standalone -d your-domain.com -d www.your-domain.com

# Copy certificates
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem ./nginx/ssl/
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem ./nginx/ssl/
```

### 4. Deploy

```bash
# Build and start
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

### 5. Setup Monitoring

```bash
# Install Prometheus and Grafana
docker-compose -f docker-compose.monitoring.yml up -d

# Access Grafana: http://your-domain.com:3001
# Default credentials: admin/admin
```

## 🔗 BTCPay Server Integration

### 1. Initial Setup

```bash
# Access BTCPay Server
open http://localhost:49392

# Create account
# Email: admin@example.com
# Password: [secure password]

# Create store
# Name: Bitcoin Super-App Store
# Currency: USD
```

### 2. Configure Wallet

```bash
# Import wallet to BTCPay
# Settings > Wallet > Setup

# Option 1: Import from seed
# Enter your 12 or 24-word mnemonic

# Option 2: Import xpub
# Enter extended public key (xpub)

# Option 3: Connect hardware wallet
# Follow BTCPay guide for Ledger/Trezor
```

### 3. Enable Lightning

```bash
# Settings > Lightning > Setup

# Connect to internal LND
# Connection string: type=lnd-rest;server=https://lnd:8080/...

# Or use external node
# Enter connection details
```

### 4. Generate API Key

```bash
# Settings > Access Tokens > Create New Token

# Permissions required:
# - Store Management
# - Create Invoice
# - View Invoices
# - Modify Invoices
# - Webhooks

# Copy API key to .env:
# BTCPAY_API_KEY=your-api-key
# BTCPAY_STORE_ID=your-store-id
```

### 5. Configure Webhooks

```bash
# Settings > Webhooks > Create Webhook

# Payload URL: https://your-domain.com/api/webhooks/btcpay
# Secret: [generate secure secret]

# Events:
# ☑ Invoice created
# ☑ Invoice received payment
# ☑ Invoice processing
# ☑ Invoice expired
# ☑ Invoice settled
# ☑ Invoice invalid
```

## 💼 Wallet Setup

### Create New Wallet

```bash
# Via API
curl -X POST http://localhost:3000/api/wallet/create \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Bitcoin Wallet",
    "type": "PERSONAL"
  }'

# Response includes encrypted mnemonic
# IMPORTANT: Backup mnemonic securely!
```

### Import Existing Wallet

```bash
curl -X POST http://localhost:3000/api/wallet/import \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "mnemonic": "your twelve or twentyfour word mnemonic phrase here",
    "name": "Imported Wallet",
    "type": "PERSONAL"
  }'
```

### Lightning Wallet Setup

```bash
# Create Lightning wallet
# This connects to your LND node

curl -X POST http://localhost:3000/api/lightning/wallet/create \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Lightning Wallet",
    "capacity": 1000000
  }'

# Open first channel
curl -X POST http://localhost:3000/api/lightning/channel/open \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "node_pubkey": "remote_node_pubkey",
    "local_funding_amount": 1000000,
    "push_sat": 0
  }'
```

## 🔐 Security Configuration

### 1. Firewall Setup

```bash
# UFW Firewall
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Allow SSH
sudo ufw allow 22/tcp

# Allow HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Allow Bitcoin (if running public node)
sudo ufw allow 8333/tcp

# Enable firewall
sudo ufw enable
```

### 2. Secure Environment Variables

```bash
# Use secrets management
# Option 1: Docker secrets
echo "your-secret" | docker secret create db_password -

# Option 2: HashiCorp Vault
vault kv put secret/bitcoin-super-app/db password=your-password

# Option 3: AWS Secrets Manager
aws secretsmanager create-secret \
  --name bitcoin-super-app/db-password \
  --secret-string "your-password"
```

### 3. Enable 2FA

```bash
# All accounts should have 2FA enabled
# Configure TOTP in user settings
```

### 4. Regular Backups

```bash
# Database backup script
cat > backup.sh << 'EOF'
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
docker-compose exec -T postgres pg_dump -U bitcoin bitcoin_super_app | gzip > backup_$DATE.sql.gz
aws s3 cp backup_$DATE.sql.gz s3://your-backup-bucket/
EOF

chmod +x backup.sh

# Add to crontab (daily at 2 AM)
echo "0 2 * * * /opt/bitcoin-super-app/backup.sh" | crontab -
```

## 📊 Monitoring & Maintenance

### Health Checks

```bash
# App health
curl http://localhost:3000/api/health

# Bitcoin node
bitcoin-cli -rpcuser=bitcoinrpc -rpcpassword=$BITCOIN_RPC_PASSWORD getblockchaininfo

# LND
lncli --network=testnet getinfo

# BTCPay
curl http://localhost:49392/api/v1/health
```

### Logs

```bash
# View all logs
docker-compose logs -f

# Specific service
docker-compose logs -f app
docker-compose logs -f bitcoin
docker-compose logs -f lnd

# Export logs
docker-compose logs > logs_$(date +%Y%m%d).txt
```

### Updates

```bash
# Pull latest code
git pull origin main

# Rebuild images
docker-compose build --no-cache

# Restart services
docker-compose down
docker-compose up -d

# Run migrations
docker-compose exec app npm run db:migrate
```

## 🐛 Troubleshooting

### Common Issues

#### Bitcoin node not syncing

```bash
# Check Bitcoin logs
docker-compose logs bitcoin

# Restart Bitcoin service
docker-compose restart bitcoin

# Verify network connectivity
docker-compose exec bitcoin bitcoin-cli getpeerinfo
```

#### LND not connecting

```bash
# Check LND logs
docker-compose logs lnd

# Verify Bitcoin RPC connection
docker-compose exec lnd lncli --network=testnet getinfo

# Unlock wallet if locked
docker-compose exec lnd lncli --network=testnet unlock
```

#### Database connection errors

```bash
# Check PostgreSQL status
docker-compose ps postgres

# Restart database
docker-compose restart postgres

# Check connection
docker-compose exec postgres psql -U bitcoin -d bitcoin_super_app -c "SELECT 1"
```

#### BTCPay Server errors

```bash
# Check BTCPay logs
docker-compose logs btcpayserver

# Restart BTCPay
docker-compose restart btcpayserver nbxplorer

# Reset BTCPay database (WARNING: destructive)
docker-compose down
docker volume rm bitcoinsuperapp_btcpay_postgres_data
docker-compose up -d
```

### Performance Optimization

```bash
# Database optimization
docker-compose exec postgres psql -U bitcoin -d bitcoin_super_app << EOF
VACUUM ANALYZE;
REINDEX DATABASE bitcoin_super_app;
EOF

# Clear Redis cache
docker-compose exec redis redis-cli FLUSHALL

# Optimize Bitcoin database
docker-compose exec bitcoin bitcoin-cli -rpcuser=bitcoinrpc -rpcpassword=$BITCOIN_RPC_PASSWORD stop
# Wait for shutdown
docker-compose start bitcoin
```

### Getting Help

- **Documentation**: https://docs.bitcoinsuperapp.com
- **Issues**: https://github.com/bitcoin-super-app/super-app/issues
- **Discord**: https://discord.gg/bitcoin-super-app
- **Email**: support@bitcoinsuperapp.com

---

**Remember**: Always keep your mnemonics and private keys secure. Never share them with anyone!

*Happy Bitcoin payments! ⚡🚀*
