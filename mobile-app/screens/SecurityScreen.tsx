import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../contexts/AuthContext';

interface SecurityScreenProps {
  navigation: any;
}

export default function SecurityScreen({ navigation }: SecurityScreenProps) {
  const { state: authState } = useAuth();
  const [securitySettings, setSecuritySettings] = useState({
    autoLock: true,
    requireAuthForSend: true,
    hideBalances: false,
    suspiciousActivityAlerts: true,
  });

  const handleSettingToggle = (key: keyof typeof securitySettings) => {
    setSecuritySettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleChangePassword = () => {
    Alert.alert(
      'Change Password',
      'This feature will redirect you to a secure password change flow',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Continue',
          onPress: () => {
            Alert.alert('Coming Soon', 'Password change feature coming soon');
          },
        },
      ]
    );
  };

  const handleTwoFactorAuth = () => {
    Alert.alert(
      'Two-Factor Authentication',
      'Enable 2FA for an extra layer of security',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Enable',
          onPress: () => {
            Alert.alert('Coming Soon', '2FA setup coming soon');
          },
        },
      ]
    );
  };

  const handleBackupPhrase = () => {
    Alert.alert(
      'Backup Recovery Phrase',
      'Your 12-word recovery phrase can restore your wallet if you lose access',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'View Phrase',
          onPress: () => {
            Alert.alert('Coming Soon', 'Recovery phrase view coming soon');
          },
        },
      ]
    );
  };

  const securityFeatures = [
    {
      title: 'Biometric Authentication',
      description: 'Use fingerprint or Face ID for quick access',
      icon: 'fingerprint',
      enabled: authState.biometricEnabled,
      onPress: () => navigation.navigate('Biometrics'),
    },
    {
      title: 'Auto-Lock',
      description: 'Automatically lock wallet when inactive',
      icon: 'lock',
      enabled: securitySettings.autoLock,
      onPress: () => handleSettingToggle('autoLock'),
      toggle: true,
    },
    {
      title: 'Require Authentication for Send',
      description: 'Always require biometric auth for transactions',
      icon: 'send',
      enabled: securitySettings.requireAuthForSend,
      onPress: () => handleSettingToggle('requireAuthForSend'),
      toggle: true,
    },
    {
      title: 'Hide Balances',
      description: 'Hide wallet balances on home screen',
      icon: 'visibility-off',
      enabled: securitySettings.hideBalances,
      onPress: () => handleSettingToggle('hideBalances'),
      toggle: true,
    },
    {
      title: 'Suspicious Activity Alerts',
      description: 'Get notified of unusual wallet activity',
      icon: 'warning',
      enabled: securitySettings.suspiciousActivityAlerts,
      onPress: () => handleSettingToggle('suspiciousActivityAlerts'),
      toggle: true,
    },
  ];

  const actionItems = [
    {
      title: 'Change Password',
      description: 'Update your account password',
      icon: 'password',
      onPress: handleChangePassword,
    },
    {
      title: 'Two-Factor Authentication',
      description: 'Enable 2FA for added security',
      icon: 'verified-user',
      onPress: handleTwoFactorAuth,
    },
    {
      title: 'Backup Recovery Phrase',
      description: 'View your 12-word recovery phrase',
      icon: 'backup',
      onPress: handleBackupPhrase,
    },
    {
      title: 'Security Log',
      description: 'View recent security activities',
      icon: 'history',
      onPress: () => {
        Alert.alert('Coming Soon', 'Security log feature coming soon');
      },
    },
  ];

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#F7931A', '#E67E22']}
        style={styles.header}
      >
        <View style={styles.headerIcon}>
          <Icon name="security" size={32} color="#fff" />
        </View>
        <Text style={styles.headerTitle}>Security Settings</Text>
        <Text style={styles.headerSubtitle}>Protect your wallet and assets</Text>
      </LinearGradient>

      {/* Security Status */}
      <View style={styles.statusCard}>
        <Text style={styles.statusTitle}>Security Status</Text>
        <View style={styles.statusRow}>
          <Icon name="check-circle" size={20} color="#27AE60" />
          <Text style={styles.statusGood}>Your wallet is secure</Text>
        </View>
        <Text style={styles.statusText}>
          {authState.biometricEnabled ? '✓' : '○'} Biometric authentication
        </Text>
        <Text style={styles.statusText}>
          {securitySettings.autoLock ? '✓' : '○'} Auto-lock enabled
        </Text>
        <Text style={styles.statusText}>
          {securitySettings.requireAuthForSend ? '✓' : '○'} Send confirmation required
        </Text>
      </View>

      {/* Security Features */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Security Features</Text>
        <View style={styles.featuresList}>
          {securityFeatures.map((feature, index) => (
            <TouchableOpacity
              key={index}
              style={styles.featureItem}
              onPress={feature.onPress}
            >
              <View style={styles.featureLeft}>
                <View style={styles.featureIcon}>
                  <Icon name={feature.icon} size={20} color="#F7931A" />
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureDescription}>{feature.description}</Text>
                </View>
              </View>
              {feature.toggle && (
                <View style={[
                  styles.toggle,
                  feature.enabled && styles.toggleEnabled
                ]}>
                  <View style={[
                    styles.toggleThumb,
                    feature.enabled && styles.toggleThumbEnabled
                  ]} />
                </View>
              )}
              {!feature.toggle && (
                <Icon name="chevron-right" size={20} color="#666" />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Security Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Security Actions</Text>
        <View style={styles.actionsList}>
          {actionItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.actionItem}
              onPress={item.onPress}
            >
              <View style={styles.actionLeft}>
                <View style={styles.actionIcon}>
                  <Icon name={item.icon} size={20} color="#F7931A" />
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>{item.title}</Text>
                  <Text style={styles.actionDescription}>{item.description}</Text>
                </View>
              </View>
              <Icon name="chevron-right" size={20} color="#666" />
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Security Tips */}
      <View style={styles.tipsCard}>
        <View style={styles.tipsHeader}>
          <Icon name="lightbulb" size={20} color="#F39C12" />
          <Text style={styles.tipsTitle}>Security Tips</Text>
        </View>
        <View style={styles.tipsContent}>
          <Text style={styles.tipText}>• Never share your recovery phrase with anyone</Text>
          <Text style={styles.tipText}>• Keep your device's OS and app updated</Text>
          <Text style={styles.tipText}>• Use strong, unique passwords</Text>
          <Text style={styles.tipText}>• Enable all available security features</Text>
          <Text style={styles.tipText}>• Regularly backup your wallet</Text>
        </View>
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
  headerIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ffffff20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  headerSubtitle: {
    color: '#fff',
    fontSize: 16,
    opacity: 0.9,
    textAlign: 'center',
  },
  statusCard: {
    margin: 20,
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#27AE60',
  },
  statusTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusGood: {
    color: '#27AE60',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  statusText: {
    color: '#999',
    fontSize: 14,
    marginBottom: 4,
  },
  section: {
    margin: 20,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  featuresList: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    overflow: 'hidden',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  featureLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  featureDescription: {
    color: '#999',
    fontSize: 14,
  },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#666',
    paddingHorizontal: 2,
    justifyContent: 'center',
  },
  toggleEnabled: {
    backgroundColor: '#F7931A',
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
  },
  toggleThumbEnabled: {
    alignSelf: 'flex-end',
  },
  actionsList: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    overflow: 'hidden',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  actionDescription: {
    color: '#999',
    fontSize: 14,
  },
  tipsCard: {
    margin: 20,
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 20,
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  tipsTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  tipsContent: {
    paddingLeft: 28,
  },
  tipText: {
    color: '#999',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
});