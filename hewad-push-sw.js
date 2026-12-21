/* HEWAD COIN web-push worker. Handles only notification display and safe same-origin navigation. */
'use strict';

self.addEventListener('push', event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    payload = { body: event.data ? event.data.text() : '' };
  }

  const title = typeof payload.title === 'string' && payload.title.trim()
    ? payload.title.trim().slice(0, 120)
    : 'HEWAD COIN';
  const body = typeof payload.body === 'string' ? payload.body.slice(0, 500) : '';
  const icon = new URL('../1797065831978.png', self.registration.scope).href;

  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon,
    badge: icon,
    tag: typeof payload.tag === 'string' ? payload.tag.slice(0, 80) : 'hewad-notification',
    renotify: false,
    data: { url: '../' }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const fallback = new URL('../', self.registration.scope);
  let target = fallback;
  const supplied = event.notification.data && event.notification.data.url;
  if (typeof supplied === 'string') {
    try {
      const candidate = new URL(supplied, self.registration.scope);
      if (candidate.origin === self.location.origin) target = candidate;
    } catch (_) {
      target = fallback;
    }
  }

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin && 'focus' in client) {
        if ('navigate' in client) await client.navigate(target.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});
