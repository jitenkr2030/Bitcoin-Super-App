// Service Worker for Bitcoin Super App Push Notifications
// This handles push notifications and background sync

const CACHE_NAME = 'bitcoin-super-app-v1'
const urlsToCache = [
  '/',
  '/dashboard',
  '/dashboard/wallet',
  '/manifest.json',
  '/favicon.ico'
]

// Install event - cache resources
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(urlsToCache)
      })
  )
})

// Fetch event - serve from cache when offline
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Return cached version or fetch from network
        return response || fetch(event.request)
      }
    )
  )
})

// Push event - handle push notifications
self.addEventListener('push', (event) => {
  const options = {
    body: event.data ? event.data.text() : 'New notification',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'view',
        title: 'View',
        icon: '/favicon.ico'
      },
      {
        action: 'close',
        title: 'Close',
        icon: '/favicon.ico'
      }
    ]
  }

  event.waitUntil(
    self.registration.showNotification('Bitcoin Super App', options)
  )
})

// Notification click event
self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  if (event.action === 'view') {
    // Open the app to relevant page
    event.waitUntil(
      clients.openWindow('/dashboard')
    )
  }
})

// Background sync for transaction updates
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync-transactions') {
    event.waitUntil(
      syncTransactions()
    )
  }
})

// Sync transaction data in background
async function syncTransactions() {
  try {
    // This would typically make API calls to sync transaction data
    // For now, we'll just log that sync occurred
    console.log('Background sync: transaction data updated')
    
    // You could send a message to the main app here
    const clients = await self.clients.matchAll()
    clients.forEach(client => {
      client.postMessage({
        type: 'TRANSACTION_SYNC_COMPLETE',
        timestamp: Date.now()
      })
    })
  } catch (error) {
    console.error('Background sync failed:', error)
  }
}

// Message event for communication with main app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})