'use client'

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { X, CheckCircle, AlertCircle, Info, AlertTriangle, Bell } from 'lucide-react'
import { cn } from '@/lib/utils'

// Notification types and interfaces
export type NotificationType = 'success' | 'error' | 'warning' | 'info'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  message?: string
  duration?: number
  persistent?: boolean
  actions?: NotificationAction[]
  timestamp: number
  read?: boolean
}

export interface NotificationAction {
  label: string
  action: () => void
  style?: 'primary' | 'secondary'
}

interface NotificationContextType {
  notifications: Notification[]
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => string
  removeNotification: (id: string) => void
  markAsRead: (id: string) => void
  clearAll: () => void
  unreadCount: number
}

// Create context
const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

// Notification Provider Component
export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([])

  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'timestamp'>) => {
    const id = Math.random().toString(36).substr(2, 9)
    const newNotification: Notification = {
      ...notification,
      id,
      timestamp: Date.now(),
      read: false,
      duration: notification.duration ?? 5000
    }

    setNotifications(prev => [newNotification, ...prev])

    // Auto-remove notification after duration (if not persistent)
    if (!notification.persistent && newNotification.duration && newNotification.duration > 0) {
      setTimeout(() => {
        removeNotification(id)
      }, newNotification.duration)
    }

    return id
  }, [])

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id))
  }, [])

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, read: true }
          : notification
      )
    )
  }, [])

  const clearAll = useCallback(() => {
    setNotifications([])
  }, [])

  const unreadCount = notifications.filter(n => !n.read).length

  // Request notification permission on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission()
      }
    }
  }, [])

  // Service worker registration for push notifications
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(console.error)
    }
  }, [])

  const value: NotificationContextType = {
    notifications,
    addNotification,
    removeNotification,
    markAsRead,
    clearAll,
    unreadCount
  }

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <NotificationContainer />
    </NotificationContext.Provider>
  )
}

// Hook to use notifications
export function useNotifications() {
  const context = useContext(NotificationContext)
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}

// Notification container for toasts
function NotificationContainer() {
  const { notifications } = useNotifications()

  if (notifications.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {notifications.slice(0, 5).map(notification => (
        <NotificationToast key={notification.id} notification={notification} />
      ))}
    </div>
  )
}

// Individual notification toast
function NotificationToast({ notification }: { notification: Notification }) {
  const { removeNotification, markAsRead } = useNotifications()

  const icons = {
    success: CheckCircle,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info
  }

  const colors = {
    success: 'bg-green-50 border-green-200 text-green-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800'
  }

  const Icon = icons[notification.type]

  const handleClick = () => {
    markAsRead(notification.id)
    if (!notification.persistent) {
      setTimeout(() => removeNotification(notification.id), 100)
    }
  }

  return (
    <div
      className={cn(
        'border rounded-lg p-4 shadow-lg cursor-pointer transition-all duration-300 transform hover:scale-105',
        colors[notification.type],
        notification.read && 'opacity-60'
      )}
      onClick={handleClick}
    >
      <div className="flex items-start space-x-3">
        <Icon className="h-5 w-5 mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium">{notification.title}</h4>
          {notification.message && (
            <p className="text-sm opacity-90 mt-1">{notification.message}</p>
          )}
          {notification.actions && notification.actions.length > 0 && (
            <div className="flex space-x-2 mt-3">
              {notification.actions.map((action, index) => (
                <button
                  key={index}
                  onClick={(e) => {
                    e.stopPropagation()
                    action.action()
                  }}
                  className={cn(
                    'px-3 py-1 text-xs rounded-full transition-colors',
                    action.style === 'primary'
                      ? 'bg-black text-white hover:bg-gray-800'
                      : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                  )}
                >
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            removeNotification(notification.id)
          }}
          className="flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

// Notification bell component for unread count
export function NotificationBell() {
  const { notifications, unreadCount } = useNotifications()

  return (
    <div className="relative">
      <Bell className="h-6 w-6 text-gray-600" />
      {unreadCount > 0 && (
        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </div>
  )
}

// Push notification utility
export class PushNotificationManager {
  private static instance: PushNotificationManager
  private permission: NotificationPermission = 'default'

  private constructor() {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      this.permission = Notification.permission
    }
  }

  static getInstance(): PushNotificationManager {
    if (!PushNotificationManager.instance) {
      PushNotificationManager.instance = new PushNotificationManager()
    }
    return PushNotificationManager.instance
  }

  async requestPermission(): Promise<NotificationPermission> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'denied'
    }

    const permission = await Notification.requestPermission()
    this.permission = permission
    return permission
  }

  showNotification(title: string, options?: NotificationOptions): void {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return
    }

    if (this.permission === 'granted') {
      const notification = new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        ...options
      })

      notification.onclick = () => {
        window.focus()
        notification.close()
      }

      // Auto close after 10 seconds
      setTimeout(() => {
        notification.close()
      }, 10000)
    }
  }

  showBitcoinTransactionNotification(txHash: string, amount: number, type: 'received' | 'sent') {
    const title = type === 'received' ? 'Bitcoin Received' : 'Bitcoin Sent'
    const message = type === 'received' 
      ? `You received ${amount} BTC`
      : `You sent ${amount} BTC`

    this.showNotification(title, {
      body: message,
      tag: `btc-tx-${txHash}`,
      requireInteraction: true
    })
  }

  showLightningInvoiceNotification(invoiceHash: string, amount: number, paid: boolean) {
    const title = paid ? 'Lightning Payment Received' : 'Lightning Invoice Created'
    const message = paid 
      ? `Lightning payment of ${amount} BTC received`
      : `Lightning invoice for ${amount} BTC created`

    this.showNotification(title, {
      body: message,
      tag: `lightning-${invoiceHash}`,
      requireInteraction: true
    })
  }

  showSecurityAlert(type: 'login' | 'backup' | 'settings') {
    const alerts = {
      login: { title: 'Security Alert', body: 'New login from unrecognized device' },
      backup: { title: 'Backup Reminder', body: 'Don\'t forget to backup your wallet' },
      settings: { title: 'Security Settings', body: 'Your security settings have been updated' }
    }

    const alert = alerts[type]
    this.showNotification(alert.title, {
      body: alert.body,
      tag: `security-${type}`,
      requireInteraction: true
    })
  }
}