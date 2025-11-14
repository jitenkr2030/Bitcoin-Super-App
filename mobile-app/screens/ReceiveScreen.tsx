import React, { useState, useEffect } from 'react';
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
import QRCode from 'react-native-qrcode-svg';
import Clipboard from 'react-native-clipboard';
import Share from 'react-native-share';
import { useWallet } from '../contexts/WalletContext';

interface ReceiveScreenProps {
  navigation: any;
}

export default function ReceiveScreen({ navigation }: ReceiveScreenProps) {
  const { state, generateReceiveAddress } = useWallet();
  const [receiveAddress, setReceiveAddress] = useState('');
  const [paymentRequest, setPaymentRequest] = useState('');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrType, setQrType] = useState<'address' | 'payment'>('address');

  const formatBitcoinAmount = (amount: number) => {
    return (amount / 100000000).toFixed(8);
  };

  const handleGenerateAddress = async () => {
    setIsGenerating(true);
    try {
      const address = await generateReceiveAddress();
      setReceiveAddress(address);
      setQrType('address');
      setShowQRModal(true);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to generate address');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyAddress = () => {
    if (receiveAddress) {
      Clipboard.setString(receiveAddress);
      Alert.alert('Copied', 'Address copied to clipboard');
    }
  };

  const handleShareAddress = async () => {
    if (receiveAddress) {
      try {
        await Share.open({
          message: `My Bitcoin address: ${receiveAddress}`,
          subject: 'Bitcoin Address',
        });
      } catch (error) {
        console.log('Share error:', error);
      }
    }
  };

  const generatePaymentRequest = () => {
    if (!receiveAddress || !amount) {
      Alert.alert('Error', 'Please enter an amount and generate an address first');
      return;
    }

    const amountSatoshis = Math.round(parseFloat(amount) * 100000000);
    const request = `bitcoin:${receiveAddress}?amount=${amountSatoshis}&message=${encodeURIComponent(memo)}`;
    setPaymentRequest(request);
    setQrType('payment');
    setShowQRModal(true);
  };

  const copyPaymentRequest = () => {
    if (paymentRequest) {
      Clipboard.setString(paymentRequest);
      Alert.alert('Copied', 'Payment request copied to clipboard');
    }
  };

  const sharePaymentRequest = async () => {
    if (paymentRequest) {
      try {
        await Share.open({
          message: `Payment Request: ${paymentRequest}`,
          subject: 'Bitcoin Payment Request',
        });
      } catch (error) {
        console.log('Share error:', error);
      }
    }
  };

  const recentAddresses = [
    // This would come from your wallet state in a real app
    { address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', amount: 0.01, timestamp: Date.now() },
    { address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', amount: 0.005, timestamp: Date.now() - 86400000 },
  ];

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString();
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#27AE60', '#229954']}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Receive Bitcoin</Text>
        <Text style={styles.headerSubtitle}>
          Current balance: {formatBitcoinAmount(state.bitcoinBalance.total)} BTC
        </Text>
      </LinearGradient>

      {/* Generate New Address */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Generate New Address</Text>
        <TouchableOpacity
          style={[styles.generateButton, isGenerating && styles.disabledButton]}
          onPress={handleGenerateAddress}
          disabled={isGenerating}
        >
          <LinearGradient
            colors={isGenerating ? ['#666', '#666'] : ['#27AE60', '#229954']}
            style={styles.gradientButton}
          >
            {isGenerating ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Icon name="add-circle-outline" size={20} color="#fff" />
                <Text style={styles.generateButtonText}>Generate New Address</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Payment Request */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Create Payment Request</Text>
        <View style={styles.paymentInput}>
          <TextInput
            style={styles.amountInput}
            placeholder="Amount (BTC)"
            placeholderTextColor="#666"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />
          <Text style={styles.inputLabel}>BTC</Text>
        </View>
        <TextInput
          style={styles.memoInput}
          placeholder="Payment description (optional)"
          placeholderTextColor="#666"
          value={memo}
          onChangeText={setMemo}
          maxLength={100}
        />
        <TouchableOpacity
          style={[styles.paymentButton, (!amount || !receiveAddress) && styles.disabledButton]}
          onPress={generatePaymentRequest}
          disabled={!amount || !receiveAddress}
        >
          <Text style={styles.paymentButtonText}>Generate Payment QR</Text>
        </TouchableOpacity>
      </View>

      {/* Current Address Actions */}
      {receiveAddress && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Address</Text>
          <View style={styles.addressContainer}>
            <Text style={styles.addressText} numberOfLines={2}>
              {receiveAddress}
            </Text>
            <View style={styles.addressActions}>
              <TouchableOpacity style={styles.actionButton} onPress={handleCopyAddress}>
                <Icon name="content-copy" size={20} color="#F7931A" />
                <Text style={styles.actionButtonText}>Copy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={handleShareAddress}>
                <Icon name="share" size={20} color="#F7931A" />
                <Text style={styles.actionButtonText}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Payment Request Actions */}
      {paymentRequest && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Request</Text>
          <View style={styles.paymentRequestContainer}>
            <Text style={styles.paymentRequestText} numberOfLines={2}>
              {paymentRequest}
            </Text>
            <View style={styles.addressActions}>
              <TouchableOpacity style={styles.actionButton} onPress={copyPaymentRequest}>
                <Icon name="content-copy" size={20} color="#F7931A" />
                <Text style={styles.actionButtonText}>Copy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={sharePaymentRequest}>
                <Icon name="share" size={20} color="#F7931A" />
                <Text style={styles.actionButtonText}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Recent Addresses */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Addresses</Text>
        {recentAddresses.map((item, index) => (
          <View key={index} style={styles.recentAddressItem}>
            <View style={styles.recentAddressInfo}>
              <Text style={styles.recentAddress} numberOfLines={1}>
                {item.address.substring(0, 20)}...{item.address.substring(item.address.length - 10)}
              </Text>
              <Text style={styles.recentAmount}>{item.amount} BTC</Text>
              <Text style={styles.recentDate}>{formatTime(item.timestamp)}</Text>
            </View>
            <TouchableOpacity
              style={styles.useAddressButton}
              onPress={() => {
                setReceiveAddress(item.address);
                setAmount(item.amount.toString());
              }}
            >
              <Text style={styles.useAddressText}>Use</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* QR Code Modal */}
      <Modal
        visible={showQRModal}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <View style={styles.modalContainer}>
          <LinearGradient
            colors={['#1a1a1a', '#2a2a2a']}
            style={styles.modalContent}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {qrType === 'address' ? 'Bitcoin Address' : 'Payment Request'}
              </Text>
              <TouchableOpacity onPress={() => setShowQRModal(false)}>
                <Icon name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <View style={styles.qrContainer}>
              <View style={styles.qrCodeContainer}>
                {qrType === 'address' ? (
                  <QRCode
                    value={receiveAddress}
                    size={250}
                    color="#F7931A"
                    backgroundColor="#fff"
                  />
                ) : (
                  <QRCode
                    value={paymentRequest}
                    size={250}
                    color="#F7931A"
                    backgroundColor="#fff"
                  />
                )}
              </View>
              
              <Text style={styles.qrDescription}>
                {qrType === 'address' 
                  ? 'Scan this QR code to get the Bitcoin address'
                  : 'Scan this QR code to make a payment'
                }
              </Text>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.secondaryButton]}
                onPress={() => {
                  if (qrType === 'address') {
                    handleCopyAddress();
                  } else {
                    copyPaymentRequest();
                  }
                }}
              >
                <Icon name="content-copy" size={20} color="#F7931A" />
                <Text style={styles.modalButtonText}>Copy</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.primaryButton]}
                onPress={() => {
                  if (qrType === 'address') {
                    handleShareAddress();
                  } else {
                    sharePaymentRequest();
                  }
                }}
              >
                <Icon name="share" size={20} color="#fff" />
                <Text style={[styles.modalButtonText, { color: '#fff' }]}>Share</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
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
  generateButton: {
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
  generateButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  paymentInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 12,
  },
  amountInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    paddingVertical: 16,
  },
  inputLabel: {
    color: '#999',
    fontSize: 16,
    fontWeight: '500',
  },
  memoInput: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 12,
  },
  paymentButton: {
    backgroundColor: '#F7931A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  paymentButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  addressContainer: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
  },
  addressText: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 12,
    fontFamily: 'monospace',
  },
  addressActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
  },
  actionButtonText: {
    color: '#F7931A',
    fontSize: 14,
    marginLeft: 4,
  },
  paymentRequestContainer: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
  },
  paymentRequestText: {
    color: '#fff',
    fontSize: 12,
    marginBottom: 12,
    fontFamily: 'monospace',
  },
  recentAddressItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  recentAddressInfo: {
    flex: 1,
  },
  recentAddress: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  recentAmount: {
    color: '#F7931A',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  recentDate: {
    color: '#999',
    fontSize: 12,
  },
  useAddressButton: {
    backgroundColor: '#F7931A',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  useAddressText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    borderRadius: 16,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  qrContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  qrCodeContainer: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  qrDescription: {
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  primaryButton: {
    backgroundColor: '#F7931A',
  },
  secondaryButton: {
    backgroundColor: '#2a2a2a',
    borderWidth: 1,
    borderColor: '#F7931A',
  },
  modalButtonText: {
    color: '#F7931A',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});