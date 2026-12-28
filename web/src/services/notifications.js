import api from './api';

export const WARNING_VIBRATION_PATTERN = [200, 100, 200, 100, 300];

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

export function isVibrationSupported() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function triggerVibration(pattern = WARNING_VIBRATION_PATTERN) {
  if (isVibrationSupported()) {
    try {
      navigator.vibrate(pattern);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function registerServiceWorkerAndSubscribe() {
  if (!isPushSupported()) {
    return { supported: false, subscribed: false, reason: 'Web Push not supported in this browser.' };
  }

  if (Notification.permission !== 'granted') {
    return { supported: true, subscribed: false, reason: 'Notification permission not granted.' };
  }

  const registration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const res = await api.get('/notifications/vapid-public-key');
    const applicationServerKey = urlBase64ToUint8Array(res.data.publicKey);
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    });
  }

  const subJson = subscription.toJSON();
  await api.post('/notifications/subscribe', {
    endpoint: subJson.endpoint,
    keys: subJson.keys,
  });

  return { supported: true, subscribed: true };
}

export async function requestNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { granted: false, subscribed: false };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return { granted: false, subscribed: false };
  }

  try {
    const result = await registerServiceWorkerAndSubscribe();
    return { granted: true, ...result };
  } catch (err) {
    console.warn('Push subscription error:', err.message);
    return { granted: true, subscribed: false, error: err.message };
  }
}

export async function unsubscribePush() {
  if (!isPushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  if (!registration) return;
  const subscription = await registration.pushManager.getSubscription();
  if (subscription) {
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();
    await api.delete('/notifications/unsubscribe', { data: { endpoint } }).catch(() => {});
  }
}

/**
 * Fallback foreground notification + vibration when immediate feedback is needed
 * and service worker push hasn't fired or isn't subscribed.
 */
export async function sendBrowserNotification(title, body, { vibrate = false, tag } = {}) {
  if (vibrate) {
    triggerVibration();
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const options = {
    body: `${body}\n${new Date().toLocaleString()}`,
    icon: '/icon.svg',
    tag,
  };
  if (vibrate) {
    options.vibrate = WARNING_VIBRATION_PATTERN;
  }

  if ('serviceWorker' in navigator) {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    if (reg) {
      await reg.showNotification(title, options);
      return;
    }
  }
  new Notification(title, options);
}
