self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Required fetch handler for PWA installability
self.addEventListener('fetch', () => {
  // Pass-through to network
});

// Handle incoming Web Push notifications (even when browser tab is closed)
self.addEventListener('push', (event) => {
  let data = {
    title: 'Tempora — Nhắc lịch',
    body: 'Bạn có lịch sắp diễn ra!',
    tag: 'tempora-reminder',
    url: '/',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch {
      data.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/tempora-icon.jpg',
      badge: '/tempora-icon.jpg',
      tag: data.tag,
      vibrate: [150, 80, 150],
      data: { url: data.url || '/' },
    }),
  );
});

// Focus existing tab or open app when user taps the notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      }),
  );
});
