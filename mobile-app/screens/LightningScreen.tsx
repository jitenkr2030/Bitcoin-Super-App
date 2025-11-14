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
import QRCode from 'react-native-qrcode-svg';
import Clipboard from 'react-native-clipboard';
import Share from 'react-native-share';
import { useWallet } from '../contexts/WalletContext';

interface LightningScreenProps {
  navigation: any;
}

export default function LightningScreen({ navigation }: LightningScreenProps) {
  const { state, createLightningInvoice, payLightningInvoice } = useWallet();
  const [activeTab, setActiveTab] = useState<'create' | 'pay'>('create');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [paymentRequest, setPaymentRequest] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);

  const formatBitcoinAmount = (amount: number) => {
    return (amount / 100000000).toFixed(8);
  };

  const handleCreateInvoice = async () => {
    if (!amount) {
      Alert.alert('Error', 'Please enter an amount');
      return;
    }

    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setIsProcessing(true);
    try {
      const invoice = await createLightningInvoice(
        Math.round(amountNum * 100000000),
        memo
      );
      setPaymentRequest(invoice);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create invoice');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePayInvoice = async () => {
    if (!paymentRequest) {
      Alert.alert('Error', 'Please enter a payment request');
      return;
    }

    setIsProcessing(true);
    try {
      await payLightningInvoice(paymentRequest);
      Alert.alert('Success', 'Lightning payment completed successfully!');
      setPaymentRequest('');
      setAmount('');
      setMemo('');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Payment failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopyInvoice = () => {
    if (paymentRequest) {
      Clipboard.setString(paymentRequest);
      Alert.alert('Copied', 'Payment request copied to clipboard');
    }
  };

  const handleShareInvoice = async () => {
    if (paymentRequest) {
      try {
        await Share.open({
          message: `Lightning Invoice: ${paymentRequest}`,
          subject: 'Lightning Payment Request',
        });
      } catch (error) {
        console.log('Share error:', error);
      }
    }
  };

  const quickAmounts = [0.001, 0.005, 0.01, 0.05];

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#F7931A', '#E67E22']}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Lightning Network</Text>
        <Text style={styles.headerSubtitle}>
          Balance: {formatBitcoinAmount(state.lightningBalance.local)} BTC
        </Text>
      </LinearGradient>

      {/* Tab Switcher */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'create' && styles.activeTab]}
          onPress={() => setActiveTab('create')}
        >
          <Icon name="add-circle" size={20} color={activeTab === 'create' ? '#F7931A' : '#999'} />
          <Text style={[styles.tabText, activeTab === 'create' && styles.activeTabText]}>
            Create Invoice
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'pay' && styles.activeTab]}
          onPress={() => setActiveTab('pay')}
        >
          <Icon name="payment" size={20} color={activeTab === 'pay' ? '#F7931A' : '#999'} />
          <Text style={[styles.tabText, activeTab === 'pay' && styles.activeTabText]}>
            Pay Invoice
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {activeTab === 'create' ? (
          <CreateInvoiceTab
            amount={amount}
            setAmount={setAmount}
            memo={memo}
            setMemo={setMemo}
            quickAmounts={quickAmounts}
            onCreateInvoice={handleCreateInvoice}
            isProcessing={isProcessing}
            onShowQR={() => setShowQRModal(true)}
            paymentRequest={paymentRequest}
          />
        ) : (
          <PayInvoiceTab
            paymentRequest={paymentRequest}
            setPaymentRequest={setPaymentRequest}
            onPayInvoice={handlePayInvoice}
            isProcessing={isProcessing}
          />
        )}
      </View>

      {/* Lightning Info */}
      <View style={styles.infoSection}>
        <View style={styles.infoCard}>
          <Icon name="bolt" size={24} color="#F7931A" />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Lightning Network</Text>
            <Text style={styles.infoDescription}>
              Fast and cheap Bitcoin transactions for small payments
            </Text>
          </View>
        </View>
        
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatBitcoinAmount(state.lightningBalance.local)} BTC</Text>
            <Text style={styles.statLabel}>Available</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatBitcoinAmount(state.lightningBalance.pending)} BTC</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
        </View>
      </View>

      {/* QR Modal */}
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
              <Text style={styles.modalTitle}>Lightning Invoice</Text>
              <TouchableOpacity onPress={() => setShowQRModal(false)}>
                <Icon name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <View style={styles.qrContainer}>
              {paymentRequest ? (
                <View style={styles.qrCodeContainer}>
                  <QRCode
                    value={paymentRequest}
                    size={250}
                    color="#F7931A"
                    backgroundColor="#fff"
                  />
                </View>
              ) : (
                <View style={styles.placeholderContainer}>
                  <Icon name="qr-code" size={100} color="#333" />
                  <Text style={styles.placeholderText}>
                    Generate an invoice to display QR code
                  </Text>
                </View>
              )}
            </View>

            {paymentRequest && (
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.secondaryButton]}
                  onPress={handleCopyInvoice}
                >
                  <Icon name="content-copy" size={20} color="#F7931A" />
                  <Text style={styles.modalButtonText}>Copy</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButton, styles.primaryButton]}
                  onPress={handleShareInvoice}
                >
                  <Icon name="share" size={20} color="#fff" />
                  <Text style={[styles.modalButtonText, { color: '#fff' }]}>Share</Text>
                </TouchableOpacity>
              </View>
            )}
          </LinearGradient>
        </View>
      </Modal>
    </ScrollView>
  );
}

interface CreateInvoiceTabProps {
  amount: string;
  setAmount: (amount: string) => void;
  memo: string;
  setMemo: (memo: string) => void;
  quickAmounts: number[];
  onCreateInvoice: () => void;
  isProcessing: boolean;
  onShowQR: () => void;
  paymentRequest: string;
}

function CreateInvoiceTab({
  amount,
  setAmount,
  memo,
  setMemo,
  quickAmounts,
  onCreateInvoice,
  isProcessing,
  onShowQR,
  paymentRequest,
}: CreateInvoiceTabProps) {
  return (
    <>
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
        </View>
        
        {/* Quick Amount Buttons */}
        <View style={styles.quickAmountsContainer}>
          {quickAmounts.map((quickAmount) => (
            <TouchableOpacity
              key={quickAmount}
              style={styles.quickAmountButton}
              onPress={() => setAmount(quickAmount.toString())}
            >
              <Text style={styles.quickAmountText}>{quickAmount} BTC</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Memo Input */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Memo (Optional)</Text>
        <TextInput
          style={styles.memoInput}
          placeholder="Description for this payment"
          placeholderTextColor="#666"
          value={memo}
          onChangeText={setMemo}
          maxLength={100}
        />
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[
            styles.primaryActionButton,
            (!amount || isProcessing) && styles.disabledButton
          ]}
          onPress={onCreateInvoice}
          disabled={!amount || isProcessing}
        >
          <LinearGradient
            colors={isProcessing ? ['#666', '#666'] : ['#F7931A', '#E67E22']}
            style={styles.gradientButton}
          >
            {isProcessing ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Icon name="add-circle-outline" size={20} color="#fff" />
                <Text style={styles.actionButtonText}>Create Invoice</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {paymentRequest && (
          <TouchableOpacity
            style={[styles.secondaryActionButton]}
            onPress={onShowQR}
          >
            <Text style={styles.secondaryActionButtonText}>Show QR Code</Text>
          </TouchableOpacity>
        )}
      </View>
    </>
  );
}

interface PayInvoiceTabProps {
  paymentRequest: string;
  setPaymentRequest: (request: string) => void;
  onPayInvoice: () => void;
  isProcessing: boolean;
}

function PayInvoiceTab({
  paymentRequest,
  setPaymentRequest,
  onPayInvoice,
  isProcessing,
}: PayInvoiceTabProps) {
  return (
    <>
      {/* Payment Request Input */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Lightning Invoice</Text>
        <TextInput
          style={styles.paymentRequestInput}
          placeholder="Paste lightning invoice here (lnbc1...)"
          placeholderTextColor="#666"
          value={paymentRequest}
          onChangeText={setPaymentRequest}
          multiline
          numberOfLines={3}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      {/* Pay Button */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[
            styles.primaryActionButton,
            (!paymentRequest || isProcessing) && styles.disabledButton
          ]}
          onPress={onPayInvoice}
          disabled={!paymentRequest || isProcessing}
        >
          <LinearGradient
            colors={isProcessing ? ['#666', '#666'] : ['#E74C3C', '#C0392B']}
            style={styles.gradientButton}
          >
            {isProcessing ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Icon name="payment" size={20} color="#fff" />
                <Text style={styles.actionButtonText}>Pay Invoice</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </>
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#2a2a2a',
    margin: 20,
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#F7931A20',
  },
  tabText: {
    color: '#999',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  activeTabText: {
    color: '#F7931A',
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  amountContainer: {
    marginBottom: 16,
  },
  amountInputContainer: {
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
  quickAmountsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickAmountButton: {
    flex: 1,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  quickAmountText: {
    color: '#F7931A',
    fontSize: 14,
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
    minHeight: 60,
    textAlignVertical: 'top',
  },
  paymentRequestInput: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#333',
    minHeight: 100,
    textAlignVertical: 'top',
    fontFamily: 'monospace',
  },
  actionButtons: {
    gap: 12,
  },
  primaryActionButton: {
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
  actionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  secondaryActionButton: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F7931A',
  },
  secondaryActionButtonText: {
    color: '#F7931A',
    fontSize: 16,
    fontWeight: '600',
  },
  infoSection: {
    margin: 20,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  infoContent: {
    flex: 1,
    marginLeft: 16,
  },
  infoTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  infoDescription: {
    color: '#999',
    fontSize: 14,
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    flex: 1,
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    color: '#F7931A',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    color: '#999',
    fontSize: 14,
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
  placeholderContainer: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
  },
  placeholderText: {
    color: '#666',
    fontSize: 16,
    marginTop: 16,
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