# Bitcoin Merchant Dashboard

A comprehensive web-based merchant dashboard for accepting Bitcoin payments, managing transactions, and analyzing business performance.

## 🚀 Features

### Core Payment Processing
- **Point of Sale (POS) Terminal**: Create payment requests with QR codes
- **Real-time Payment Tracking**: Monitor payment status in real-time
- **Multi-currency Support**: Display amounts in USD, EUR, and BTC
- **Lightning Network Support**: Fast, low-fee Lightning payments
- **Payment Status Management**: Track pending, paid, expired, and cancelled payments

### Business Management
- **Transaction History**: Comprehensive view of all payments
- **Product Catalog**: Manage items and pricing
- **Staff Management**: Add team members with role-based permissions
- **Multi-store Support**: Manage multiple business locations
- **Business Profile**: Store information and settings

### Analytics & Reporting
- **Sales Dashboard**: Real-time revenue and transaction metrics
- **Payment Method Breakdown**: Bitcoin vs Lightning usage
- **Revenue Charts**: Visual representation of sales trends
- **Export Functionality**: Download transaction reports (CSV, JSON, PDF)
- **Performance Metrics**: Average transaction value, volume tracking

### Professional Interface
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Modern UI**: Clean, professional Bitcoin-themed design
- **Real-time Updates**: Live payment notifications and status updates
- **Intuitive Navigation**: Easy-to-use interface for staff

## 🛠️ Technology Stack

### Frontend
- **Next.js 15**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **Chart.js**: Data visualization
- **Framer Motion**: Smooth animations
- **React Query**: Data fetching and caching

### State Management
- **Zustand**: Lightweight state management
- **Local Storage**: Persistent data storage

### UI Components
- **Headless UI**: Unstyled, accessible components
- **Heroicons**: Beautiful SVG icons
- **React Hot Toast**: Toast notifications

## 📁 Project Structure

```
merchant-dashboard/
├── src/
│   ├── components/          # Reusable components
│   │   ├── DashboardLayout.tsx
│   │   ├── POS.tsx
│   │   └── ...
│   ├── pages/              # Next.js pages
│   │   ├── index.tsx       # Dashboard
│   │   ├── pos.tsx         # POS Terminal
│   │   ├── transactions.tsx
│   │   └── ...
│   ├── store/              # State management
│   │   └── index.ts
│   ├── services/           # API services
│   │   └── api.ts
│   ├── types/              # TypeScript types
│   │   └── index.ts
│   └── ...
├── package.json
├── tailwind.config.js
├── next.config.js
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Backend API running on port 3001

### Installation

1. **Clone and install dependencies:**
```bash
cd merchant-dashboard
npm install
```

2. **Set up environment variables:**
Create `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=ws://localhost:3001
```

3. **Start the development server:**
```bash
npm run dev
```

4. **Open in browser:**
Navigate to `http://localhost:3000`

### Building for Production

```bash
npm run build
npm run start
```

## 🔧 Configuration

### Backend API Integration

The dashboard integrates with these backend endpoints:

```
GET  /api/merchant/dashboard/stats          # Dashboard statistics
GET  /api/merchant/payment-requests         # List payment requests
POST /api/merchant/payment-request          # Create payment request
GET  /api/merchant/transactions             # Transaction history
GET  /api/merchant/analytics                # Analytics data
GET  /api/merchant/business                 # Business profile
GET  /api/merchant/stores                   # Store management
```

### Authentication

- JWT token-based authentication
- Automatic token refresh
- Role-based access control

## 💳 POS Terminal Usage

### Creating Payment Requests

1. **Enter Amount**: Use the amount input or quick amount buttons
2. **Add Description**: Optional payment description
3. **Select Items**: Choose from pre-defined products or add custom items
4. **Generate QR**: Click "Create Payment Request"
5. **Display QR**: Show the QR code to the customer for scanning

### Payment Flow

1. Customer scans QR code with their Bitcoin wallet
2. Payment is sent to the merchant's address
3. Real-time status updates show payment confirmation
4. Transaction is recorded in the system

### Quick Actions

- **Quick Amounts**: Pre-set common payment amounts
- **Product Catalog**: Add frequently purchased items
- **Currency Toggle**: Switch between USD and BTC display

## 📊 Analytics Dashboard

### Key Metrics
- **Today's Revenue**: Daily sales performance
- **Transaction Count**: Number of payments processed
- **Pending Payments**: Outstanding payment requests
- **Average Transaction Value**: Customer spending patterns

### Charts & Visualizations
- **Revenue Trend**: Line chart showing daily/weekly/monthly trends
- **Payment Methods**: Doughnut chart comparing Bitcoin vs Lightning
- **Transaction Volume**: Bar chart of payment activity

### Export & Reporting
- **CSV Export**: Download transaction data
- **Date Range Filtering**: Analyze specific time periods
- **Store Filtering**: View data by location

## 👥 Staff Management

### Roles & Permissions
- **Owner**: Full access to all features
- **Manager**: Can view analytics, manage transactions
- **Cashier**: Limited to POS terminal access

### Features
- **Invite Staff**: Send email invitations
- **Role Assignment**: Assign appropriate permissions
- **Activity Tracking**: Monitor staff login activity
- **Access Control**: Revoke access as needed

## 🔒 Security Features

### Payment Security
- **Secure Payment Requests**: Cryptographically signed requests
- **Real-time Verification**: Instant payment confirmation
- **Fraud Detection**: Monitor suspicious activity

### Access Control
- **Multi-factor Authentication**: Additional security layer
- **Session Management**: Automatic logout on inactivity
- **Audit Logging**: Track all administrative actions

### Data Protection
- **Encrypted Communication**: All API calls use HTTPS
- **Secure Token Storage**: JWT tokens with proper expiration
- **Input Validation**: Sanitize all user inputs

## 🎨 Customization

### Branding
- **Logo Upload**: Add your business logo
- **Color Scheme**: Customize Bitcoin orange theme
- **Store Settings**: Configure per-location settings

### Payment Settings
- **Currency Display**: Choose default currency
- **Fee Configuration**: Set transaction fees
- **Confirmation Requirements**: Adjust security settings

## 📱 Mobile Support

### Responsive Design
- **Mobile-first**: Optimized for smartphones and tablets
- **Touch Interface**: Large buttons and intuitive gestures
- **Offline Support**: Core functionality works without internet

### PWA Features
- **Install Prompt**: Add to home screen
- **Offline Caching**: Store frequently accessed data
- **Push Notifications**: Payment confirmations and alerts

## 🔧 Troubleshooting

### Common Issues

1. **API Connection Failed**
   - Check backend server is running
   - Verify API URL in environment variables
   - Check network connectivity

2. **Payment Not Appearing**
   - Refresh the page
   - Check payment status in transactions
   - Verify blockchain confirmations

3. **QR Code Not Scanning**
   - Ensure good lighting
   - Check QR code generation
   - Verify wallet compatibility

### Debug Mode
```bash
# Enable debug logging
DEBUG=merchant:* npm run dev
```

## 📈 Performance Optimization

### Caching Strategy
- **React Query**: Automatic data caching
- **Service Worker**: Offline functionality
- **CDN Integration**: Fast asset delivery

### Bundle Optimization
- **Code Splitting**: Load components on demand
- **Tree Shaking**: Remove unused code
- **Image Optimization**: Next.js image optimization

## 🚀 Deployment

### Environment Setup
```bash
# Production environment variables
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_WS_URL=wss://api.yourdomain.com
```

### Build & Deploy
```bash
# Build for production
npm run build

# Start production server
npm run start
```

### Docker Support
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

This merchant dashboard is designed to work seamlessly with the Bitcoin Super-App ecosystem. For customizations and enhancements:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

Developed by MiniMax Agent for the Bitcoin Super-App project.

## 📞 Support

For technical support and questions:
- Check the troubleshooting section
- Review the API documentation
- Consult the Next.js documentation

---

**Note**: This is a production-ready merchant dashboard. Ensure proper security measures and compliance with local regulations when handling payments.