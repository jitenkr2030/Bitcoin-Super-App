import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useWallet } from '../contexts/WalletContext';
import { useAuth } from '../contexts/AuthContext';
import BalanceDisplay from '../components/BalanceDisplay';
import QuickActions from '../components/QuickActions';
import TransactionList from '../components/TransactionList';
import WalletSwitcher from '../components/WalletSwitcher';

interface HomeScreenProps {
  navigation: any;
}

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const { state, refreshData } = useWallet();
  const { state: authState } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    // Auto-refresh on screen focus
    const unsubscribe = navigation.addListener('focus', () => {
      if (!state.isLoading) {
        refreshData();
      }
    });

    return unsubscribe;
  }, [navigation, state.isLoading]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshData();
    } catch (error) {
      Alert.alert('Error', 'Failed to refresh wallet data');
    } finally {
      setRefreshing(false);
    }
  };

  const handleTransactionPress = (transaction: any) => {
    navigation.navigate('TransactionDetail', { transaction });
  };

  const handleSendPress = () => {
    navigation.navigate('Send');
  };

  const handleReceivePress = () => {
    navigation.navigate('Receive');
  };

  const handleLightningPress = () => {
    navigation.navigate('Lightning');
  };

  const formatBitcoinAmount = (amount: number) => {
    return (amount / 100000000).toFixed(8);
  };

  const getSelectedWallet = () => {
    switch (state.selectedWallet) {
      case 'personal':
        return 'Personal';
      case 'business':
        return 'Business';
      case 'savings':
        return 'Savings';
      case 'lightning':
        return 'Lightning';
      default:
        return 'Wallet';
    }
  };

  if (state.isLoading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <Icon name="wallet" size={60} color="#F7931A" />
        <Text style={styles.loadingText}>Loading Wallet...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#F7931A"
          colors={['#F7931A']}
        />
      }
    >
      {/* Header */}
      <LinearGradient
        colors={['#F7931A', '#E67E22']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Bitcoin Wallet</Text>
          <Text style={styles.headerSubtitle}>{getSelectedWallet()}</Text>
          <View style={styles.connectionStatus}>
            <Icon 
              name={state.isConnected ? "wifi" : "wifi-off"} 
              size={16} 
              color="#fff" 
            />
            <Text style={styles.connectionText}>
              {state.isConnected ? 'Connected' : 'Disconnected'}
            </Text>
          </View>
        </View>
      </LinearGradient>

      {/* Balance Section */}
      <View style={styles.balanceSection}>
        <BalanceDisplay
          bitcoinBalance={state.bitcoinBalance}
          lightningBalance={state.lightningBalance}
          selectedWallet={state.selectedWallet}
          onRefresh={onRefresh}
        />
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActionsSection}>
        <QuickActions
          onSendPress={handleSendPress}
          onReceivePress={handleReceivePress}
          onLightningPress={handleLightningPress}
          isLoading={state.isLoading}
        />
      </View>

      {/* Wallet Switcher */}
      <View style={styles.walletSwitcherSection}>
        <WalletSwitcher
          selectedWallet={state.selectedWallet}
          onWalletChange={(wallet) => {
            // This would be handled by the WalletSwitcher component
          }}
        />
      </View>

      {/* Recent Transactions */}
      <View style={styles.transactionsSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Transactions')}>
            <Text style={styles.seeAllText}>See All</Text>
          </TouchableOpacity>
        </View>
        
        {state.transactions.length > 0 ? (
          <TransactionList
            transactions={state.transactions.slice(0, 5)}
            onTransactionPress={handleTransactionPress}
          />
        ) : (
          <View style={styles.emptyState}>
            <Icon name="receipt-long" size={48} color="#666" />
            <Text style={styles.emptyText}>No transactions yet</Text>
            <Text style={styles.emptySubtext}>Your transaction history will appear here</Text>
          </View>
        )}
      </View>

      {/* Error Display */}
      {state.error && (
        <View style={styles.errorContainer}>
          <Icon name="error" size={20} color="#ff4444" />
          <Text style={styles.errorText}>{state.error}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 30,
  },
  headerContent: {
    alignItems: 'center',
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
    marginBottom: 8,
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  connectionText: {
    color: '#fff',
    fontSize: 12,
    marginLeft: 4,
    opacity: 0.8,
  },
  balanceSection: {
    padding: 20,
  },
  quickActionsSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  walletSwitcherSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  transactionsSection: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  seeAllText: {
    color: '#F7931A',
    fontSize: 14,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 12,
  },
  emptySubtext: {
    color: '#666',
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ff444420',
    marginHorizontal: 20,
    marginVertical: 10,
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#ff4444',
  },
  errorText: {
    color: '#ff4444',
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
});