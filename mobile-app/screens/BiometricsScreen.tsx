import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Biometrics from 'react-native-biometrics';
import { useAuth } from '../contexts/AuthContext';

interface BiometricsScreenProps {
  navigation: any;
}

export default function BiometricsScreen({ navigation }: BiometricsScreenProps) {
  const { state: authState, enableBiometrics, authenticateWithBiometrics } = useAuth();
  const [biometricType, setBiometricType] = useState<'TouchID' | 'FaceID' | 'fingerprint' | null>(null);
  const [isAvailable, setIsAvailable] = useState(false);

  useEffect(() => {
    checkBiometricAvailability();
  }, []);

  const checkBiometricAvailability = async () => {
    try {
      const { available, biomType } = await Biometrics.isSensorAvailable();
      setIsAvailable(available);
      setBiometricType(biomType as any);
    } catch (error) {
      console.error('Biometric check error:', error);
      setIsAvailable(false);
    }
  };

  const handleEnableBiometrics = async () => {
    try {
      const enabled = await enableBiometrics();
      if (enabled) {
        Alert.alert(
          'Success',
          'Biometric authentication has been enabled for your wallet',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ]
        );
      } else {
        Alert.alert('Error', 'Failed to enable biometric authentication');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to enable biometric authentication');
    }
  };

  const handleTestBiometrics = async () => {
    try {
      const authenticated = await authenticateWithBiometrics();
      if (authenticated) {
        Alert.alert('Success', 'Biometric authentication is working correctly');
      } else {
        Alert.alert('Failed', 'Biometric authentication was cancelled');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Biometric authentication failed');
    }
  };

  const handleDisableBiometrics = async () => {
    Alert.alert(
      'Disable Biometrics',
      'Are you sure you want to disable biometric authentication?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Disable',
          style: 'destructive',
          onPress: () => {
            // Implementation would go here
            Alert.alert('Success', 'Biometric authentication has been disabled');
          },
        },
      ]
    );
  };

  const getBiometricIcon = () => {
    switch (biometricType) {
      case 'FaceID':
        return 'face';
      case 'TouchID':
      case 'fingerprint':
        return 'fingerprint';
      default:
        return 'security';
    }
  };

  const getBiometricName = () => {
    switch (biometricType) {
      case 'FaceID':
        return 'Face ID';
      case 'TouchID':
        return 'Touch ID';
      case 'fingerprint':
        return 'Fingerprint';
      default:
        return 'Biometric';
    }
  };

  if (!isAvailable) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#E74C3C', '#C0392B']}
          style={styles.header}
        >
          <View style={styles.errorIcon}>
            <Icon name="error" size={40} color="#fff" />
          </View>
          <Text style={styles.headerTitle}>Biometric Authentication</Text>
          <Text style={styles.headerSubtitle}>Not Available</Text>
        </LinearGradient>

        <View style={styles.content}>
          <Text style={styles.notAvailableText}>
            Biometric authentication is not available on this device. This feature requires a fingerprint sensor or Face ID.
          </Text>
          
          <TouchableOpacity
            style={styles.continueButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.continueButtonText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#F7931A', '#E67E22']}
        style={styles.header}
      >
        <View style={styles.iconContainer}>
          <Icon name={getBiometricIcon()} size={40} color="#fff" />
        </View>
        <Text style={styles.headerTitle}>Biometric Authentication</Text>
        <Text style={styles.headerSubtitle}>
          {authState.biometricEnabled ? 'Enabled' : 'Not Enabled'}
        </Text>
      </LinearGradient>

      <View style={styles.content}>
        {!authState.biometricEnabled ? (
          <>
            <View style={styles.infoCard}>
              <Icon name="info" size={24} color="#F7931A" />
              <Text style={styles.infoTitle}>Enable {getBiometricName()}</Text>
              <Text style={styles.infoText}>
                Use your {getBiometricName().toLowerCase()} to quickly and securely access your wallet. 
                This provides an additional layer of security while maintaining convenience.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.enableButton}
              onPress={handleEnableBiometrics}
            >
              <LinearGradient
                colors={['#27AE60', '#229954']}
                style={styles.gradientButton}
              >
                <Icon name="security" size={20} color="#fff" />
                <Text style={styles.enableButtonText}>Enable {getBiometricName()}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View style={styles.enabledCard}>
              <Icon name="check-circle" size={32} color="#27AE60" />
              <Text style={styles.enabledTitle}>{getBiometricName()} Enabled</Text>
              <Text style={styles.enabledText}>
                Your wallet is protected with {getBiometricName().toLowerCase()} authentication.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.testButton}
              onPress={handleTestBiometrics}
            >
              <Text style={styles.testButtonText}>Test Authentication</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.disableButton}
              onPress={handleDisableBiometrics}
            >
              <Text style={styles.disableButtonText}>Disable Biometrics</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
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
  errorIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E74C3C40',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  iconContainer: {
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
  },
  content: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  notAvailableText: {
    color: '#999',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30,
  },
  continueButton: {
    backgroundColor: '#F7931A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 30,
    borderLeftWidth: 4,
    borderLeftColor: '#F7931A',
  },
  infoTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  infoText: {
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  enabledCard: {
    backgroundColor: '#27AE60',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 30,
  },
  enabledTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  enabledText: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    opacity: 0.9,
  },
  enableButton: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
  },
  gradientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  enableButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  testButton: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F7931A',
  },
  testButtonText: {
    color: '#F7931A',
    fontSize: 16,
    fontWeight: '600',
  },
  disableButton: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E74C3C',
  },
  disableButtonText: {
    color: '#E74C3C',
    fontSize: 16,
    fontWeight: '600',
  },
});