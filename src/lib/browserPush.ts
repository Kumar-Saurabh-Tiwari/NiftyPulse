import { api } from './api';

interface PushSubscriptionSettings {
  enabled: boolean;
  configured: boolean;
  subscriptions: number;
}

function decodeVapidKey(value: string): ArrayBuffer {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) {
    bytes[index] = raw.charCodeAt(index);
  }
  return bytes.buffer;
}

export function browserPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

export async function getBrowserPushSettings(): Promise<PushSubscriptionSettings> {
  return api<PushSubscriptionSettings>('/api/notifications/push');
}

export async function enableBrowserPush(): Promise<void> {
  if (!browserPushSupported()) {
    throw new Error('This browser does not support background notifications.');
  }
  if (!window.isSecureContext) {
    throw new Error('Background notifications require HTTPS, except on localhost.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Notifications are blocked for this site. Allow them in your browser settings, then try again.'
        : 'Allow notifications in the browser prompt to enable price alerts.'
    );
  }

  const { publicKey } = await api<{ publicKey: string }>('/api/notifications/push/public-key');
  const registration = await navigator.serviceWorker.register('/sw.js');
  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeVapidKey(publicKey),
    }));

  await api('/api/notifications/push/subscriptions', {
    method: 'POST',
    body: JSON.stringify(subscription.toJSON()),
  });
}

export async function disableBrowserPush(): Promise<void> {
  await api('/api/notifications/push/subscriptions', { method: 'DELETE' });
  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) await subscription.unsubscribe();
}

export async function removeCurrentBrowserPush(): Promise<void> {
  if (!browserPushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;

  try {
    await api('/api/notifications/push/subscriptions/current', {
      method: 'DELETE',
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    });
  } finally {
    await subscription.unsubscribe();
  }
}
