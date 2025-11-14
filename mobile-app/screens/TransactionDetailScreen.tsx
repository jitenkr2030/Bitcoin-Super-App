import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';

interface TransactionDetailScreenProps {
  navigation: any;
  route: {
    params: {
      transaction: {
        id: string;
        hash: string;
        type: 'receive' | 'send' | 'lightning_send' | 'lightning_receive';
        amount: number;
        fee: number;
        status: 'confirmed' | 'pending' | 'failed';
        confirmations: number;
        timestamp: number;
        address?: string;
        memo?: string;
        blockHash?: string;
        blockHeight?: number;
      };
    };
  };
}

export default function TransactionDetailScreen({ navigation, route }: TransactionDetailScreenProps) {
  const { transaction } = route.params;

  const formatBitcoinAmount = (amount: number) => {
    return (amount / 100000000).toFixed(8);
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString(),
    };
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'receive':
      case 'lightning_receive':
        return 'arrow-downward';
      case 'send':
      case 'lightning_send':
        return 'arrow-upward';
      default:
        return 'swap-horiz';
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'receive':
      case 'lightning_receive':
        return '#27AE60';
      case 'send':
      case 'lightning_send':
        return '#E74C3C';
      default:
        return '#F7931A';
    }
  };

  const openBlockchainExplorer = () => {
    if (transaction.blockHash) {
      const url = `https://blockstream.info/tx/${transaction.hash}`;
      Linking.openURL(url);
    }
  };

  const timeInfo = formatTime(transaction.timestamp);

  const detailItems = [
    {
      label: 'Transaction ID',
      value: transaction.hash,
      icon: 'fingerprint',
      action: () => {
        // Copy to clipboard would go here
      },
    },
    {
      label: 'Amount',
      value: `${formatBitcoinAmount(transaction.amount)} BTC`,
      icon: 'account-balance-wallet',
    },
    {
      label: 'Fee',
      value: transaction.fee > 0 ? `${formatBitcoinAmount(transaction.fee)} BTC` : 'N/A',
      icon: 'receipt',
    },
    {
      label: 'Status',
      value: transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1),
      icon: 'check-circle',
    },
    {
      label: 'Confirmations',
      value: transaction.confirmations.toString(),
      icon: 'verified',
    },
    {
      label: 'Date',
      value: timeInfo.date,
      icon: 'calendar-today',
    },
    {
      label: 'Time',
      value: timeInfo.time,
      icon: 'access-time',
    },
  ];

  if (transaction.address) {
    detailItems.splice(1, 0, {
      label: 'Address',
      value: transaction.address,
      icon: 'location-on',
      action: () => {
        // Copy to clipboard would go here
      },
    });
  }

  if (transaction.memo) {
    detailItems.splice(2, 0, {
      label: 'Memo',
      value: transaction.memo,
      icon: 'note',
    });
  }

  if (transaction.blockHash) {
    detailItems.push({
      label: 'Block Hash',
      value: transaction.blockHash,
      icon: 'block',
      action: openBlockchainExplorer,
    });
  }

  if (transaction.blockHeight) {
    detailItems.push({
      label: 'Block Height',
      value: transaction.blockHeight.toString(),
      icon: 'format-list-numbered',
    });
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={getTransactionColor(transaction.type) + '40', getTransactionColor(transaction.type) + '20']}
        style={styles.header}
      >
        <View style={styles.transactionIcon}>
          <Icon 
            name={getTransactionIcon(transaction.type)} 
            size={40} 
            color={getTransactionColor(transaction.type)} 
          />
        </View>
        <Text style={styles.transactionType}>
          {transaction.type === 'receive' && 'Bitcoin Received'}
          {transaction.type === 'send' && 'Bitcoin Sent'}
          {transaction.type === 'lightning_receive' && 'Lightning Payment'}
          {transaction.type === 'lightning_send' && 'Lightning Sent'}
        </Text>
        <Text style={[
          styles.transactionAmount,
          { color: getTransactionColor(transaction.type) }
        ]}>
          {transaction.type === 'send' || transaction.type === 'lightning_send' ? '-' : '+'}
          {formatBitcoinAmount(transaction.amount)} BTC
        </Text>
      </LinearGradient>

      {/* Status Card */}
      <View style={styles.statusCard}>
        <View style={styles.statusRow}>
          <Icon 
            name={transaction.status === 'confirmed' ? 'check-circle' : 
                  transaction.status === 'pending' ? 'schedule' : 'error'} 
            size={24} 
            color={transaction.status === 'confirmed' ? '#27AE60' : 
                   transaction.status === 'pending' ? '#F39C12' : '#E74C3C'} 
          />
          <View style={styles.statusInfo}>
            <Text style={styles.statusTitle}>
              {transaction.status === 'confirmed' ? 'Confirmed' :
               transaction.status === 'pending' ? 'Pending' : 'Failed'}
            </Text>
            <Text style={styles.statusSubtitle}>
              {transaction.status === 'confirmed' ? 'Transaction confirmed on blockchain' :
               transaction.status === 'pending' ? 'Waiting for confirmations' : 'Transaction failed'}
            </Text>
          </View>
        </View>
        
        {transaction.status === 'pending' && (
          <View style={styles.confirmationBar}>
            <View style={styles.confirmationFill} />
          </View>
        )}
      </View>

      {/* Transaction Details */}
      <View style={styles.detailsSection}>
        <Text style={styles.sectionTitle}>Transaction Details</Text>
        <View style={styles.detailsList}>
          {detailItems.map((item, index) => (
            <View key={index} style={styles.detailItem}>
              <View style={styles.detailLeft}>
                <Icon name={item.icon} size={20} color="#666" />
                <Text style={styles.detailLabel}>{item.label}</Text>
              </View>
              <View style={styles.detailRight}>
                <Text style={styles.detailValue} numberOfLines={item.action ? 1 : 2}>
                  {item.value}
                </Text>
                {item.action && (
                  <TouchableOpacity 
                    style={styles.actionButton}
                    onPress={item.action}
                  >
                    <Icon name="content-copy" size={16} color="#F7931A" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actionsSection}>
        <TouchableOpacity style={styles.actionButton} onPress={openBlockchainExplorer}>
          <LinearGradient
            colors={['#F7931A', '#E67E22']}
            style={styles.gradientButton}
          >
            <Icon name="open-in-new" size={20} color="#fff" />
            <Text style={styles.actionButtonText}>View on Blockchain</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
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
    alignItems: 'center',
  },
  transactionIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  transactionType: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  transactionAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  statusCard: {
    margin: 20,
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 20,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusInfo: {
    flex: 1,
    marginLeft: 16,
  },
  statusTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  statusSubtitle: {
    color: '#999',
    fontSize: 14,
  },
  confirmationBar: {
    height: 4,
    backgroundColor: '#333',
    borderRadius: 2,
    overflow: 'hidden',
  },
  confirmationFill: {
    height: '100%',
    backgroundColor: '#F7931A',
    borderRadius: 2,
  },
  detailsSection: {
    margin: 20,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  detailsList: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    overflow: 'hidden',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailLabel: {
    color: '#999',
    fontSize: 14,
    marginLeft: 12,
    flex: 1,
  },
  detailRight: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '60%',
  },
  detailValue: {
    color: '#fff',
    fontSize: 14,
    marginRight: 8,
    fontFamily: 'monospace',
  },
  actionButton: {
    padding: 4,
  },
  actionsSection: {
    margin: 20,
    marginTop: 0,
  },
  actionButton: {
    borderRadius: 16,
    overflow: 'hidden',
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
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});