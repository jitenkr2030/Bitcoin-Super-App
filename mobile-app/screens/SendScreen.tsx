import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import QRCodeScanner from 'react-native-qrcode-scanner';
import { useWallet } from '../contexts/WalletContext';
import HapticFeedback from 'react-native-haptic-feedback';

interface SendScreenProps {
  navigation: any;
}

export default function SendScreen({ navigation }: SendScreenProps) {
  const { state, sendBitcoin } = useWallet();
  const [address, setAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [fee, setFee] = useState<'slow' | 'average' | 'fast'>('average');
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const formatBitcoinAmount = (amount: number) => {
    return (amount / 100000000).toFixed(8);
  };

  const validateAddress = (addr: string): boolean => {
    // Basic Bitcoin address validation (simplified)
    const bech32Regex = /^bc1[a-z0-9]{39,59}$/;
    const legacyRegex = /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/;
    const p2shRegex = /^3[a-km-zA-HJ-NP-Z1-9]{25,34}$/;
    
    return bech32Regex.test(addr) || legacyRegex.test(addr) || p2shRegex.test(addr);
  };

  const getFeeRate = () => {
    switch (fee) {
      case 'slow':
        return '5-15 minutes';
      case 'average':
        return '1-5 minutes';
      case 'fast':
        return '10-60 seconds';
      default:
        return '1-5 minutes';
    }
  };

  const handleScanQR = (e: any) => {
    const scannedAddress = e.data;
    if (validateAddress(scannedAddress)) {
      setAddress(scannedAddress);
      setShowQRScanner(false);
      HapticFeedback.trigger('notificationSuccess');
    } else {
      Alert.alert('Invalid QR Code', 'This QR code does not contain a valid Bitcoin address');
      setShowQRScanner(false);
    }
  };

  const handleMaxAmount = () => {
    const maxAmount = state.bitcoinBalance.confirmed / 100000000; // Convert to BTC
    setAmount(maxAmount.toFixed(8));
  };

  const handleSendPress = () => {
    if (!address.trim()) {
      Alert.alert('Error', 'Please enter a Bitcoin address');
      return;
    }

    if (!validateAddress(address.trim())) {
      Alert.alert('Error', 'Please enter a valid Bitcoin address');
      return;
    }

    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    if (amountNum > state.bitcoinBalance.confirmed / 100000000) {
      Alert.alert('Error', 'Insufficient balance');
      return;
    }

    setShowConfirmation(true);
  };

  const confirmSend = async () => {
    setShowConfirmation(false);
    setIsSending(true);

    try {
      const amountSatoshis = Math.round(parseFloat(amount) * 100000000);
      await sendBitcoin(address.trim(), amountSatoshis, fee);
      
      Alert.alert(
        'Transaction Sent',
        'Your Bitcoin transaction has been sent successfully!',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Transaction Failed', error.message || 'Failed to send transaction');
    } finally {
      setIsSending(false);
    }
  };

  const feeOptions = [
    { value: 'slow' as const, label: 'Low Fee', desc: getFeeRate(), time: getFeeRate() },
    { value: 'average' as const, label: 'Standard', desc: getFeeRate(), time: getFeeRate() },
    { value: 'fast' as const, label: 'Priority', desc: getFeeRate(), time: getFeeRate() },
  ];

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#F7931A', '#E67E22']}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Send Bitcoin</Text>
        <Text style={styles.headerSubtitle}>
          Balance: {formatBitcoinAmount(state.bitcoinBalance.total)} BTC
        </Text>
      </LinearGradient>

      {/* Address Input */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recipient Address</Text>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Enter Bitcoin address"
            placeholderTextColor="#666"
            value={address}
            onChangeText={setAddress}
            autoCapitalize="none"
            autoCorrect={false}
            multiline
            numberOfLines={2}
          />
          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => setShowQRScanner(true)}
          >
            <Icon name="qr-code-scanner" size={20} color="#F7931A" />
          </TouchableOpacity>
        </View>
        {address && !validateAddress(address) && (
          <Text style={styles.errorText}>Invalid Bitcoin address format</Text>
        )}
      </View>

      {/* Amount Input */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Amount</Text>
        <View style={styles.amountContainer}>
          <View style={styles.amountInputContainer}>
            <TextInput
              style={styles.amountInput}
              placeholder="0.00000000"
              placeholderTextColor="#666"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              returnKeyType="done"
            />
            <Text style={styles.amountUnit}>BTC</Text>
          </View>
          <TouchableOpacity style={styles.maxButton} onPress={handleMaxAmount}>
            <Text style={styles.maxButtonText}>MAX</Text>
          </TouchableOpacity>
        </View>
        {amount && (
          <Text style={styles.usdValue}>
            ≈ ${(parseFloat(amount) * state.bitcoinBalance.usdValue / (state.bitcoinBalance.total / 100000000)).toFixed(2)} USD
          </Text>
        )}
      </View>

      {/* Fee Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Transaction Fee</Text>
        {feeOptions.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[styles.feeOption, fee === option.value && styles.selectedFeeOption]}
            onPress={() => setFee(option.value)}
          >
            <View style={styles.feeInfo}>
              <Text style={[styles.feeLabel, fee === option.value && styles.selectedFeeText]}>
                {option.label}
              </Text>
              <Text style={[styles.feeDesc, fee === option.value && styles.selectedFeeText]}>
                {option.time}
              </Text>
            </View>
            {fee === option.value && (
              <Icon name="check-circle" size={20} color="#F7931A" />
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Memo (Optional) */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Memo (Optional)</Text>
        <TextInput
          style={styles.memoInput}
          placeholder="Add a note for this transaction"
          placeholderTextColor="#666"
          value={memo}
          onChangeText={setMemo}
          maxLength={100}
        />
      </View>

      {/* Send Button */}
      <TouchableOpacity
        style={[styles.sendButton, (!address || !amount || isSending) && styles.disabledButton]}
        onPress={handleSendPress}
        disabled={!address || !amount || isSending}
      >
        <LinearGradient
          colors={isSending ? ['#666', '#666'] : ['#F7931A', '#E67E22']}
          style={styles.gradientButton}
        >
          {isSending ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Icon name="send" size={20} color="#fff" />
              <Text style={styles.sendButtonText}>Send Bitcoin</Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>

      {/* QR Scanner Modal */}
      <Modal
        visible={showQRScanner}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <QRCodeScanner
          onRead={handleScanQR}
          showMarker={true}
          markerStyle={{ borderColor: '#F7931A' }}
          cameraStyle={styles.camera}
          topViewStyle={styles.scannerHeader}
          topContent={
            <View style={styles.scannerHeaderContent}>
              <Text style={styles.scannerTitle}>Scan Bitcoin Address</Text>
              <TouchableOpacity onPress={() => setShowQRScanner(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          }
        />
      </Modal>

      {/* Confirmation Modal */}
      <Modal
        visible={showConfirmation}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirm Transaction</Text>
            <View style={styles.confirmationDetails}>
              <View style={styles.confirmationRow}>
                <Text style={styles.confirmationLabel}>To:</Text>
                <Text style={styles.confirmationValue} numberOfLines={1}>
                  {address}
                </Text>
              </View>
              <View style={styles.confirmationRow}>
                <Text style={styles.confirmationLabel}>Amount:</Text>
                <Text style={styles.confirmationValue}>
                  {amount} BTC
                </Text>
              </View>
              <View style={styles.confirmationRow}>
                <Text style={styles.confirmationLabel}>Fee:</Text>
                <Text style={styles.confirmationValue}>
                  {fee} priority
                </Text>
              </View>
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowConfirmation(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmButton}
                onPress={confirmSend}
              >
                <Text style={styles.confirmButtonText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    padding: 20,
    paddingTop: 60,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    color: '#fff',
    fontSize: 16,
    opacity: 0.9,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  scanButton: {
    marginLeft: 12,
    padding: 12,
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
  },
  errorText: {
    color: '#E74C3C',
    fontSize: 14,
    marginTop: 8,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  amountInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  amountInput: {
    flex: 1,
    color: '#fff',
    fontSize: 18,
    paddingVertical: 16,
  },
  amountUnit: {
    color: '#999',
    fontSize: 16,
    fontWeight: '500',
  },
  maxButton: {
    marginLeft: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#F7931A',
    borderRadius: 12,
  },
  maxButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  usdValue: {
    color: '#999',
    fontSize: 14,
    marginTop: 8,
  },
  feeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedFeeOption: {
    borderColor: '#F7931A',
    backgroundColor: '#F7931A20',
  },
  feeInfo: {
    flex: 1,
  },
  feeLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  selectedFeeText: {
    color: '#F7931A',
  },
  feeDesc: {
    color: '#999',
    fontSize: 14,
  },
  memoInput: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#333',
    minHeight: 60,
    textAlignVertical: 'top',
  },
  sendButton: {
    margin: 20,
    borderRadius: 16,
    overflow: 'hidden',
  },
  disabledButton: {
    opacity: 0.6,
  },
  gradientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  sendButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  camera: {
    height: 400,
  },
  scannerHeader: {
    backgroundColor: '#1a1a1a',
  },
  scannerHeaderContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  scannerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  cancelText: {
    color: '#F7931A',
    fontSize: 16,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 24,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
  confirmationDetails: {
    marginBottom: 24,
  },
  confirmationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  confirmationLabel: {
    color: '#999',
    fontSize: 16,
    flex: 1,
  },
  confirmationValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#333',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#F7931A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});