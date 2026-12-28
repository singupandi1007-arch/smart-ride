/* SmartMoto Service Worker for Web Push Notifications */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data = { title: 'SmartMoto Alert', body: event.data.text() };
    }
  }

  const title = data.title || 'SmartMoto Alert';
  const formattedTime = data.timestamp
    ? new Date(data.timestamp).toLocaleString()
    : new Date().toLocaleString();

  const body = data.body
    ? `${data.body}\n${formattedTime}`
    : formattedTime;

  const options = {
    body,
    icon: data.icon || '/icon.svg',
    badge: data.icon || '/icon.svg',
    tag: data.tag || `smartmoto-${Date.now()}`,
    renotify: true,
    data: {
      url: data.url || '/notifications',
      category: data.category || 'general',
    },
  };

  if (Array.isArray(data.vibrate) && data.vibrate.length > 0) {
    options.vibrate = data.vibrate;
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/notifications';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
