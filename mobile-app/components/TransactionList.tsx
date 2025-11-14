import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

interface Transaction {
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
}

interface TransactionListProps {
  transactions: Transaction[];
  onTransactionPress: (transaction: Transaction) => void;
}

export default function TransactionList({ transactions, onTransactionPress }: TransactionListProps) {
  const formatBitcoinAmount = (amount: number) => {
    const btc = (Math.abs(amount) / 100000000).toFixed(8);
    return parseFloat(btc).toString();
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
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

  const getTransactionColor = (type: string, status: string) => {
    if (status === 'failed') return '#E74C3C';
    if (status === 'pending') return '#F39C12';
    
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'check-circle';
      case 'pending':
        return 'schedule';
      case 'failed':
        return 'error';
      default:
        return 'help';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return '#27AE60';
      case 'pending':
        return '#F39C12';
      case 'failed':
        return '#E74C3C';
      default:
        return '#999';
    }
  };

  if (transactions.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {transactions.map((transaction) => (
        <TouchableOpacity
          key={transaction.id}
          style={styles.transactionItem}
          onPress={() => onTransactionPress(transaction)}
          activeOpacity={0.7}
        >
          <View style={styles.transactionLeft}>
            <View style={[
              styles.iconContainer,
              { backgroundColor: getTransactionColor(transaction.type, transaction.status) + '20' }
            ]}>
              <Icon 
                name={getTransactionIcon(transaction.type)} 
                size={20} 
                color={getTransactionColor(transaction.type, transaction.status)} 
              />
            </View>
            
            <View style={styles.transactionDetails}>
              <Text style={styles.transactionType}>
                {transaction.type === 'receive' && 'Bitcoin Received'}
                {transaction.type === 'send' && 'Bitcoin Sent'}
                {transaction.type === 'lightning_receive' && 'Lightning Payment'}
                {transaction.type === 'lightning_send' && 'Lightning Sent'}
              </Text>
              
              {transaction.memo && (
                <Text style={styles.transactionMemo} numberOfLines={1}>
                  {transaction.memo}
                </Text>
              )}
              
              <Text style={styles.transactionAddress} numberOfLines={1}>
                {transaction.address ? 
                  `${transaction.address.substring(0, 20)}...${transaction.address.substring(transaction.address.length - 10)}` :
                  'Lightning Network'
                }
              </Text>
            </View>
          </View>

          <View style={styles.transactionRight}>
            <Text style={[
              styles.transactionAmount,
              { color: getTransactionColor(transaction.type, transaction.status) }
            ]}>
              {transaction.type === 'send' || transaction.type === 'lightning_send' ? '-' : '+'}
              {formatBitcoinAmount(transaction.amount)} BTC
            </Text>
            
            <View style={styles.statusContainer}>
              <Icon 
                name={getStatusIcon(transaction.status)} 
                size={12} 
                color={getStatusColor(transaction.status)} 
              />
              <Text style={[
                styles.statusText,
                { color: getStatusColor(transaction.status) }
              ]}>
                {transaction.status}
              </Text>
            </View>
            
            <Text style={styles.transactionTime}>
              {formatTime(transaction.timestamp)}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    overflow: 'hidden',
  },
  transactionItem: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    alignItems: 'center',
  },
  transactionLeft: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionType: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  transactionMemo: {
    color: '#F7931A',
    fontSize: 14,
    marginBottom: 2,
  },
  transactionAddress: {
    color: '#999',
    fontSize: 12,
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  statusText: {
    fontSize: 12,
    marginLeft: 4,
    textTransform: 'capitalize',
  },
  transactionTime: {
    color: '#666',
    fontSize: 12,
  },
});