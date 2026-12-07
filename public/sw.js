self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data?.text() || 'A saved NiftyPulse price alert was triggered.' };
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || 'NiftyPulse price alert', {
      body: payload.body || 'A saved price alert was triggered.',
      icon: '/niftypulse-icon.svg',
      badge: '/niftypulse-icon.svg',
      tag: payload.tag || 'niftypulse-price-alert',
      data: { url: payload.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const requestedUrl = new URL(event.notification.data?.url || '/', self.location.origin);
  const targetUrl = requestedUrl.origin === self.location.origin
    ? requestedUrl.href
    : `${self.location.origin}/`;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => new URL(client.url).origin === self.location.origin);
      if (existing) {
        return existing.navigate(targetUrl).then(() => existing.focus());
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
