import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

interface BalanceDisplayProps {
  bitcoinBalance: {
    confirmed: number;
    unconfirmed: number;
    total: number;
    usdValue: number;
  };
  lightningBalance: {
    local: number;
    remote: number;
    pending: number;
  };
  selectedWallet: 'personal' | 'business' | 'savings' | 'lightning';
  onRefresh: () => void;
}

export default function BalanceDisplay({
  bitcoinBalance,
  lightningBalance,
  selectedWallet,
  onRefresh,
}: BalanceDisplayProps) {
  const formatBitcoinAmount = (amount: number) => {
    if (amount === 0) return '0.00';
    const btc = (amount / 100000000).toFixed(8);
    return parseFloat(btc).toString();
  };

  const formatUSD = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getMainBalance = () => {
    switch (selectedWallet) {
      case 'lightning':
        return {
          amount: lightningBalance.local / 100000000,
          type: 'Lightning',
          icon: 'bolt',
        };
      default:
        return {
          amount: bitcoinBalance.total / 100000000,
          type: 'Bitcoin',
          icon: '₿',
        };
    }
  };

  const mainBalance = getMainBalance();
  const showLightning = selectedWallet !== 'lightning' && lightningBalance.local > 0;

  return (
    <View style={styles.container}>
      {/* Main Balance */}
      <View style={styles.balanceCard}>
        <View style={styles.balanceHeader}>
          <View style={styles.balanceType}>
            <Text style={styles.balanceIcon}>{mainBalance.icon}</Text>
            <Text style={styles.balanceTypeText}>{mainBalance.type}</Text>
          </View>
          <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
            <Icon name="refresh" size={20} color="#F7931A" />
          </TouchableOpacity>
        </View>
        
        <Text style={styles.mainBalance}>{formatBitcoinAmount(mainBalance.amount)} BTC</Text>
        <Text style={styles.usdValue}>{formatUSD(bitcoinBalance.usdValue)}</Text>
        
        {/* Confirmed/Unconfirmed breakdown */}
        {bitcoinBalance.unconfirmed > 0 && selectedWallet !== 'lightning' && (
          <View style={styles.breakdown}>
            <Text style={styles.breakdownText}>
              {formatBitcoinAmount(bitcoinBalance.confirmed)} BTC confirmed
            </Text>
            {bitcoinBalance.unconfirmed > 0 && (
              <Text style={styles.breakdownUnconfirmed}>
                {formatBitcoinAmount(bitcoinBalance.unconfirmed)} BTC pending
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Lightning Balance (if available) */}
      {showLightning && (
        <View style={[styles.balanceCard, styles.lightningCard]}>
          <View style={styles.balanceHeader}>
            <View style={styles.balanceType}>
              <Icon name="bolt" size={16} color="#F7931A" />
              <Text style={styles.lightningTypeText}>Lightning</Text>
            </View>
          </View>
          
          <Text style={styles.lightningBalance}>
            {formatBitcoinAmount(lightningBalance.local)} BTC
          </Text>
          
          {lightningBalance.pending > 0 && (
            <Text style={styles.breakdownText}>
              {formatBitcoinAmount(lightningBalance.pending)} BTC pending
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  balanceCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 24,
    marginBottom: 12,
  },
  lightningCard: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#F7931A20',
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  balanceType: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceIcon: {
    fontSize: 20,
    color: '#F7931A',
    fontWeight: 'bold',
    marginRight: 8,
  },
  balanceTypeText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  lightningTypeText: {
    color: '#F7931A',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  refreshButton: {
    padding: 4,
  },
  mainBalance: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  usdValue: {
    color: '#999',
    fontSize: 16,
    marginBottom: 12,
  },
  lightningBalance: {
    color: '#F7931A',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  breakdown: {
    borderTopWidth: 1,
    borderTopColor: '#333',
    paddingTop: 12,
  },
  breakdownText: {
    color: '#999',
    fontSize: 14,
    marginBottom: 2,
  },
  breakdownUnconfirmed: {
    color: '#F7931A',
    fontSize: 14,
    fontStyle: 'italic',
  },
});