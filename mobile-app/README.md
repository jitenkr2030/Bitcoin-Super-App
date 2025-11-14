# Bitcoin Wallet Mobile App

A comprehensive React Native mobile application for Bitcoin and Lightning Network operations, featuring secure wallet management, biometric authentication, and real-time updates.

## 🚀 Features

### Core Wallet Functionality
- **Multi-Wallet Support**: Personal, Business, Savings, and Lightning wallets
- **Bitcoin Transactions**: Send/receive Bitcoin with address validation
- **Lightning Network**: Create and pay Lightning invoices
- **QR Code Support**: Generate QR codes for addresses and invoices
- **Real-time Updates**: WebSocket integration for live balance updates
- **Transaction History**: Comprehensive transaction tracking with filtering

### Security Features
- **Biometric Authentication**: Touch ID, Face ID, and Fingerprint support
- **Secure Storage**: Encrypted storage for sensitive data
- **Authentication Guards**: Require auth for sending transactions
- **Auto-lock**: Automatic wallet locking when inactive
- **Security Monitoring**: Suspicious activity alerts

### Mobile Optimizations
- **Native UI**: Custom-designed mobile interface
- **Camera Integration**: QR code scanning for addresses
- **Haptic Feedback**: Tactile feedback for user interactions
- **Push Notifications**: Transaction and security alerts
- **Offline Support**: Core functionality works without internet

## 📱 Screens & Components

### Main Screens
1. **HomeScreen** - Main wallet dashboard with balance and recent transactions
2. **SendScreen** - Send Bitcoin with QR scanning and fee estimation
3. **ReceiveScreen** - Generate Bitcoin addresses and payment requests
4. **LightningScreen** - Lightning Network operations (create/pay invoices)
5. **TransactionDetailScreen** - Detailed transaction information
6. **SettingsScreen** - App settings and preferences
7. **SecurityScreen** - Security configuration and status
8. **BiometricsScreen** - Biometric authentication setup
9. **LoginScreen** - Authentication with biometric support

### Key Components
- **BalanceDisplay** - Multi-wallet balance visualization
- **QuickActions** - Main action buttons (Send, Receive, Lightning)
- **TransactionList** - Transaction history with filtering
- **WalletSwitcher** - Switch between wallet types
- **QR Code Components** - Generate and scan QR codes

### Context Providers
- **WalletContext** - Global wallet state management
- **AuthContext** - Authentication and user management

## 🏗️ Architecture

### State Management
- **Zustand** for lightweight state management
- **WebSocket integration** for real-time updates
- **AsyncStorage** for persistent storage
- **EncryptedStorage** for sensitive data

### Navigation
- **React Navigation** with bottom tabs and stack navigation
- **Screen guards** for authentication
- **Deep linking** support

### Security Stack
- **Biometric authentication** (React Native Biometrics)
- **Encrypted storage** for private keys and sensitive data
- **JWT token management** with automatic refresh
- **Input validation** and sanitization

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 18+
- React Native CLI
- Android Studio / Xcode
- Android SDK / iOS SDK

### Installation
```bash
# Navigate to mobile app directory
cd mobile-app

# Install dependencies
npm install

# For iOS (if developing for iOS)
cd ios && pod install && cd ..

# Link native dependencies (if needed)
npx react-native link
```

### Running the App
```bash
# Run on Android
npm run android

# Run on iOS
npm run ios

# Start Metro bundler
npm start
```

### Environment Configuration
Create a `.env` file in the project root:
```env
API_BASE_URL=http://localhost:3001
WEBSOCKET_URL=ws://localhost:3001/ws
```

## 🔧 Configuration

### Android Setup
1. Update `android/app/build.gradle`:
   ```gradle
   defaultConfig {
       applicationId "com.bitcoinwallet"
       minSdkVersion 21
       targetSdkVersion 33
   }
   ```

2. Add permissions in `android/app/src/main/AndroidManifest.xml`:
   ```xml
   <uses-permission android:name="android.permission.CAMERA" />
   <uses-permission android:name="android.permission.USE_FINGERPRINT" />
   <uses-permission android:name="android.permission.USE_BIOMETRIC" />
   ```

### iOS Setup
1. Update `ios/BitcoinWallet/Info.plist`:
   ```xml
   <key>NSFaceIDUsageDescription</key>
   <string>This app uses Face ID for secure authentication</string>
   ```

2. Add camera permissions in `ios/BitcoinWallet/Info.plist`:
   ```xml
   <key>NSCameraUsageDescription</key>
   <string>This app needs camera access for QR code scanning</string>
   ```

## 🔒 Security Features

### Biometric Authentication
- Supports Touch ID, Face ID, and Fingerprint
- Automatic fallback to PIN/password
- Secure credential storage

### Data Protection
- AES-256 encryption for sensitive data
- Keychain storage for credentials
- Secure random number generation

### Transaction Security
- Address validation before sending
- Fee estimation and confirmation
- Transaction signing on device
- No private keys leave the device

## 📊 API Integration

### Backend Requirements
The mobile app integrates with the following API endpoints:
- `GET /api/wallet/balance` - Wallet balance
- `GET /api/wallet/transactions` - Transaction history
- `POST /api/wallet/send` - Send Bitcoin
- `POST /api/wallet/receive` - Generate addresses
- `POST /api/lightning/invoice` - Create Lightning invoices
- `POST /api/lightning/pay` - Pay Lightning invoices

### WebSocket Events
- `balance_update` - Real-time balance changes
- `transaction_update` - New transaction notifications
- `connection_status` - Connection state changes

## 🧪 Testing

### Unit Tests
```bash
npm test
```

### E2E Testing
```bash
# Install Detox
npm install -g detox-cli

# Build and test
detox build --configuration ios.sim.debug
detox test --configuration ios.sim.debug
```

## 📦 Building for Production

### Android APK
```bash
# Generate signed APK
cd android
./gradlew assembleRelease

# Location: android/app/build/outputs/apk/release/
```

### iOS IPA
```bash
# Archive and export
cd ios
xcodebuild -workspace BitcoinWallet.xcworkspace -scheme BitcoinWallet archive
```

## 🔍 Troubleshooting

### Common Issues
1. **Metro bundler issues**: Clear cache with `npx react-native start --reset-cache`
2. **Biometric authentication**: Ensure device supports biometric auth
3. **Camera permissions**: Grant camera permissions in device settings
4. **Network connectivity**: Check API endpoints and WebSocket connections

### Debug Mode
```bash
# Enable debug mode
adb shell setprop debug.firebase.analytics.app com.bitcoinwallet
```

## 📄 License

This project is developed by MiniMax Agent for educational and demonstration purposes.

## 🤝 Contributing

This is a demonstration project. For contributions, please follow standard React Native development practices.

## 📞 Support

For issues and questions:
- Check the troubleshooting section
- Review React Native documentation
- Consult platform-specific guides

---

**Note**: This is a demonstration application. For production use, implement proper key management, security audits, and compliance with financial regulations.