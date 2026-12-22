import type { BrowserCapabilities } from '../types/deviceTypes';

export function detectBrowserCapabilities(): BrowserCapabilities {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      webBluetooth: false,
      webBluetoothReason: 'Running outside a browser environment.',
      isSecureContext: false,
      isEmbeddedIframe: false,
      speechSynthesis: false,
      speechRecognition: false,
      vibration: false,
      notifications: false,
      notificationPermission: 'unsupported',
      indexedDb: false,
      serviceWorker: false,
      isMobile: false,
      isIOS: false,
      platformNote: 'Browser capabilities will be detected on load.',
    };
  }

  const ua = navigator.userAgent.toLowerCase();
  const isIOS = /iphone|ipad|ipod/.test(ua);
  const isMobile = /android|iphone|ipad|ipod|mobile/.test(ua);
  const isSecureContext = Boolean(window.isSecureContext);
  let isEmbeddedIframe = false;
  try {
    isEmbeddedIframe = window.self !== window.top;
  } catch {
    isEmbeddedIframe = true;
  }

  const hasBluetoothApi = 'bluetooth' in navigator && typeof (navigator as Navigator & { bluetooth?: unknown }).bluetooth === 'object';
  let webBluetooth = false;
  let webBluetoothReason = '';

  if (!isSecureContext) {
    webBluetoothReason = 'Web Bluetooth requires HTTPS or localhost.';
  } else if (isIOS) {
    webBluetoothReason =
      'iOS Safari does not support Web Bluetooth. Use Bluefy browser on iOS, or connect via Wi-Fi ESP32 WebSocket / native app.';
  } else if (!hasBluetoothApi) {
    webBluetoothReason =
      'This browser does not expose the Web Bluetooth API. Use Chrome, Edge, or Opera on Android, Windows, macOS, or Linux — or use Wi-Fi ESP32 / keyboard switch controls.';
  } else {
    webBluetooth = true;
    webBluetoothReason = isEmbeddedIframe
      ? 'Web Bluetooth is available, though some embedded frames block Bluetooth permission prompts. Open the app in a dedicated browser tab if pairing fails.'
      : 'Web Bluetooth API is available. Click Connect Device to choose a compatible BLE switch or ESP32.';
  }

  const speechSynthesis = 'speechSynthesis' in window;
  const speechRecognition =
    'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  const vibration = typeof navigator.vibrate === 'function';
  const notifications = 'Notification' in window;
  const notificationPermission = notifications ? Notification.permission : 'unsupported';
  const indexedDb = typeof indexedDB !== 'undefined';
  const serviceWorker = 'serviceWorker' in navigator;

  let platformNote =
    'Desktop browsers support Web Speech, keyboard switches, IndexedDB, and WebSocket ESP32 devices.';
  if (isIOS) {
    platformNote =
      'iOS supports PWA home-screen install, speech output, and microphone. Native background BLE and hardware haptic overrides require a native iOS app.';
  } else if (isMobile) {
    platformNote =
      'Android Chrome supports Web Bluetooth, vibration feedback, speech output, microphone, and PWA install. Background BLE persistence requires a native Android app.';
  }

  return {
    webBluetooth,
    webBluetoothReason,
    isSecureContext,
    isEmbeddedIframe,
    speechSynthesis,
    speechRecognition,
    vibration,
    notifications,
    notificationPermission,
    indexedDb,
    serviceWorker,
    isMobile,
    isIOS,
    platformNote,
  };
}
