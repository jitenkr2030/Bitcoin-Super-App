import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import { useWallet } from '../contexts/WalletContext';

interface WalletSwitcherProps {
  selectedWallet: 'personal' | 'business' | 'savings' | 'lightning';
  onWalletChange: (wallet: 'personal' | 'business' | 'savings' | 'lightning') => void;
}

export default function WalletSwitcher({ selectedWallet, onWalletChange }: WalletSwitcherProps) {
  const { selectWallet } = useWallet();

  const wallets = [
    {
      id: 'personal' as const,
      title: 'Personal',
      icon: 'person',
      description: 'Regular spending',
      color: '#3498DB',
    },
    {
      id: 'business' as const,
      title: 'Business',
      icon: 'business',
      description: 'Business payments',
      color: '#2ECC71',
    },
    {
      id: 'savings' as const,
      title: 'Savings',
      icon: 'savings',
      description: 'Long-term storage',
      color: '#9B59B6',
    },
    {
      id: 'lightning' as const,
      title: 'Lightning',
      icon: 'bolt',
      description: 'Fast transactions',
      color: '#F7931A',
    },
  ];

  const handleWalletChange = (wallet: 'personal' | 'business' | 'savings' | 'lightning') => {
    selectWallet(wallet);
    onWalletChange(wallet);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Select Wallet</Text>
      <View style={styles.walletsContainer}>
        {wallets.map((wallet) => (
          <TouchableOpacity
            key={wallet.id}
            style={[
              styles.walletItem,
              selectedWallet === wallet.id && styles.selectedWallet,
            ]}
            onPress={() => handleWalletChange(wallet.id)}
            activeOpacity={0.8}
          >
            {selectedWallet === wallet.id ? (
              <LinearGradient
                colors={[wallet.color + '40', wallet.color + '20']}
                style={styles.gradientBackground}
              >
                <View style={[styles.walletIcon, { backgroundColor: wallet.color + '40' }]}>
                  <Icon name={wallet.icon} size={24} color={wallet.color} />
                </View>
                <View style={styles.walletInfo}>
                  <Text style={[styles.walletTitle, { color: wallet.color }]}>{wallet.title}</Text>
                  <Text style={styles.walletDescription}>{wallet.description}</Text>
                </View>
                {selectedWallet === wallet.id && (
                  <View style={styles.checkMark}>
                    <Icon name="check-circle" size={20} color={wallet.color} />
                  </View>
                )}
              </LinearGradient>
            ) : (
              <View style={styles.unselectedContent}>
                <View style={styles.walletIcon}>
                  <Icon name={wallet.icon} size={24} color="#999" />
                </View>
                <View style={styles.walletInfo}>
                  <Text style={styles.walletTitle}>{wallet.title}</Text>
                  <Text style={styles.walletDescription}>{wallet.description}</Text>
                </View>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 20,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  walletsContainer: {
    gap: 12,
  },
  walletItem: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  selectedWallet: {
    borderWidth: 2,
    borderColor: '#F7931A',
  },
  gradientBackground: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  unselectedContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1a1a1a',
  },
  walletIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  walletInfo: {
    flex: 1,
  },
  walletTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  walletDescription: {
    fontSize: 14,
    color: '#999',
  },
  checkMark: {
    marginLeft: 8,
  },
});