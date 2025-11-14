import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../contexts/AuthContext';

interface SettingsScreenProps {
  navigation: any;
}

export default function SettingsScreen({ navigation }: SettingsScreenProps) {
  const { state: authState, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out');
            }
          },
        },
      ]
    );
  };

  const settingsSections = [
    {
      title: 'Security',
      items: [
        {
          title: 'Biometric Authentication',
          icon: 'fingerprint',
          onPress: () => navigation.navigate('Biometrics'),
        },
        {
          title: 'Security Settings',
          icon: 'security',
          onPress: () => navigation.navigate('Security'),
        },
      ],
    },
    {
      title: 'Wallet',
      items: [
        {
          title: 'Backup Wallet',
          icon: 'backup',
          onPress: () => {
            Alert.alert('Backup', 'Wallet backup feature coming soon');
          },
        },
        {
          title: 'Export Transactions',
          icon: 'file-download',
          onPress: () => {
            Alert.alert('Export', 'Transaction export feature coming soon');
          },
        },
        {
          title: 'Network Settings',
          icon: 'network-check',
          onPress: () => {
            Alert.alert('Network', 'Network settings feature coming soon');
          },
        },
      ],
    },
    {
      title: 'App',
      items: [
        {
          title: 'Notifications',
          icon: 'notifications',
          onPress: () => {
            Alert.alert('Notifications', 'Notification settings feature coming soon');
          },
        },
        {
          title: 'Appearance',
          icon: 'palette',
          onPress: () => {
            Alert.alert('Appearance', 'Theme customization coming soon');
          },
        },
        {
          title: 'Language',
          icon: 'language',
          onPress: () => {
            Alert.alert('Language', 'Language settings feature coming soon');
          },
        },
      ],
    },
    {
      title: 'Support',
      items: [
        {
          title: 'Help & FAQ',
          icon: 'help',
          onPress: () => {
            Alert.alert('Help', 'Help documentation coming soon');
          },
        },
        {
          title: 'Contact Support',
          icon: 'support-agent',
          onPress: () => {
            Alert.alert('Support', 'Contact support feature coming soon');
          },
        },
        {
          title: 'About',
          icon: 'info',
          onPress: () => {
            Alert.alert('About', 'Bitcoin Wallet v1.0.0\nDeveloped by MiniMax Agent');
          },
        },
      ],
    },
  ];

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#1a1a1a', '#2a2a2a']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.avatar}>
            <Icon name="person" size={32} color="#F7931A" />
          </View>
          <Text style={styles.userName}>{authState.user?.username || 'User'}</Text>
          <Text style={styles.userEmail}>{authState.user?.email || 'user@example.com'}</Text>
        </View>
      </LinearGradient>

      {/* Settings Sections */}
      <View style={styles.settingsContainer}>
        {settingsSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionContent}>
              {section.items.map((item, itemIndex) => (
                <TouchableOpacity
                  key={itemIndex}
                  style={styles.settingItem}
                  onPress={item.onPress}
                >
                  <View style={styles.settingLeft}>
                    <View style={styles.settingIcon}>
                      <Icon name={item.icon} size={20} color="#F7931A" />
                    </View>
                    <Text style={styles.settingTitle}>{item.title}</Text>
                  </View>
                  <Icon name="chevron-right" size={20} color="#666" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Logout Section */}
        <View style={styles.section}>
          <View style={styles.sectionContent}>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
            >
              <Icon name="logout" size={20} color="#E74C3C" />
              <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* App Version */}
      <View style={styles.versionContainer}>
        <Text style={styles.versionText}>Bitcoin Wallet v1.0.0</Text>
        <Text style={styles.versionSubtext}>Developed by MiniMax Agent</Text>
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
    marginBottom: 20,
  },
  headerContent: {
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  userName: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  userEmail: {
    color: '#999',
    fontSize: 16,
  },
  settingsContainer: {
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  sectionContent: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  settingTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  logoutText: {
    color: '#E74C3C',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  versionText: {
    color: '#666',
    fontSize: 14,
    marginBottom: 4,
  },
  versionSubtext: {
    color: '#666',
    fontSize: 12,
  },
});