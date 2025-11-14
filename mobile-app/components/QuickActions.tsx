import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

interface QuickActionsProps {
  onSendPress: () => void;
  onReceivePress: () => void;
  onLightningPress: () => void;
  isLoading: boolean;
}

export default function QuickActions({
  onSendPress,
  onReceivePress,
  onLightningPress,
  isLoading,
}: QuickActionsProps) {
  const actions = [
    {
      id: 'send',
      title: 'Send',
      icon: 'send',
      color: '#E74C3C',
      description: 'Send Bitcoin',
      onPress: onSendPress,
    },
    {
      id: 'receive',
      title: 'Receive',
      icon: 'download',
      color: '#27AE60',
      description: 'Get Address',
      onPress: onReceivePress,
    },
    {
      id: 'lightning',
      title: 'Lightning',
      icon: 'bolt',
      color: '#F7931A',
      description: 'Lightning Network',
      onPress: onLightningPress,
    },
  ];

  return (
    <View style={styles.container}>
      {actions.map((action) => (
        <TouchableOpacity
          key={action.id}
          style={[styles.actionButton, isLoading && styles.disabledButton]}
          onPress={action.onPress}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          <View style={[styles.iconContainer, { backgroundColor: action.color + '20' }]}>
            <Icon name={action.icon} size={24} color={action.color} />
          </View>
          <Text style={styles.actionTitle}>{action.title}</Text>
          <Text style={styles.actionDescription}>{action.description}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    minHeight: 100,
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  actionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  actionDescription: {
    color: '#999',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
});