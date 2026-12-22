import type {
  CommunicationCard,
  ConnectedDevice,
  DeviceLogEntry,
  EasyTalkSettings,
  EmergencyHardwareConfig,
  SwitchActionMapping,
} from '../types/deviceTypes';

const SETTINGS_STORAGE_KEY = 'easytalk_settings_v1';
const DB_NAME = 'easytalk_connect_db';
const DB_VERSION = 1;

const STORES = {
  DEVICES: 'authorized_devices',
  PREFERENCES: 'connect_preferences',
  CUSTOM_CARDS: 'custom_cards',
  LOGS: 'device_logs',
} as const;

export const DEFAULT_SETTINGS: EasyTalkSettings = {
  theme: 'light',
  language: 'en-IN',
  speechRate: 0.95,
  speechPitch: 1.0,
  vibrationEnabled: true,
  audioTonesEnabled: true,
  highContrast: false,
  largeText: false,
  autoSpeakSelection: true,
  blindModeAnnouncements: true,
  wsDefaultEndpoint: 'ws://192.168.4.1:81',
  wsTimeoutMs: 6000,
  bleAutoReconnect: true,
  simulatorEnabled: false,
};

export const DEFAULT_SWITCH_MAPPINGS: SwitchActionMapping = {
  single: 'select',
  double: 'repeat',
  long: 'emergency',
  prev: 'prev',
  next: 'next',
  doublePressWindowMs: 380,
  longPressHoldMs: 1200,
  twoButtonMode: true,
  requireEmergencyConfirmation: true,
};

export const DEFAULT_EMERGENCY_CONFIG: EmergencyHardwareConfig = {
  hardwareAlertEnabled: true,
  buzzerEnabled: true,
  warningLightEnabled: true,
  requireConfirmationForExternal: true,
  caregiverWebhookConfigured: false,
  caregiverContactLabel: '',
  customEmergencyMessage: {
    'en-IN': 'Emergency! I need immediate assistance.',
    'te-IN': 'అత్యవసరం! నాకు వెంటనే సహాయం కావాలి.',
    'hi-IN': 'आपातकाल! मुझे तुरंत सहायता चाहिए।',
  },
};

export function loadLocalSettings(): EasyTalkSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<EasyTalkSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveLocalSettings(settings: EasyTalkSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage quota or privacy mode fallback
  }
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORES.DEVICES)) {
          db.createObjectStore(STORES.DEVICES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.PREFERENCES)) {
          db.createObjectStore(STORES.PREFERENCES, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORES.CUSTOM_CARDS)) {
          db.createObjectStore(STORES.CUSTOM_CARDS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.LOGS)) {
          db.createObjectStore(STORES.LOGS, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openDatabase();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveSwitchMappings(mapping: SwitchActionMapping): Promise<void> {
  await idbPut(STORES.PREFERENCES, { key: 'switch_mappings', value: mapping });
}

export async function loadSwitchMappings(): Promise<SwitchActionMapping> {
  const record = await idbGet<{ key: string; value: SwitchActionMapping }>(
    STORES.PREFERENCES,
    'switch_mappings'
  );
  return record?.value ? { ...DEFAULT_SWITCH_MAPPINGS, ...record.value } : { ...DEFAULT_SWITCH_MAPPINGS };
}

export async function saveEmergencyConfig(config: EmergencyHardwareConfig): Promise<void> {
  await idbPut(STORES.PREFERENCES, { key: 'emergency_config', value: config });
}

export async function loadEmergencyConfig(): Promise<EmergencyHardwareConfig> {
  const record = await idbGet<{ key: string; value: EmergencyHardwareConfig }>(
    STORES.PREFERENCES,
    'emergency_config'
  );
  return record?.value
    ? {
        ...DEFAULT_EMERGENCY_CONFIG,
        ...record.value,
        customEmergencyMessage: {
          ...DEFAULT_EMERGENCY_CONFIG.customEmergencyMessage,
          ...(record.value.customEmergencyMessage ?? {}),
        },
      }
    : { ...DEFAULT_EMERGENCY_CONFIG };
}

export async function saveRememberedDevice(device: ConnectedDevice): Promise<void> {
  if (device.isSimulated) return;
  // Always persist remembered devices in disconnected state so we never show fake live status on reload
  const safeCopy: ConnectedDevice = {
    ...device,
    status: 'disconnected',
  };
  await idbPut(STORES.DEVICES, safeCopy);
}

export async function loadRememberedDevices(): Promise<ConnectedDevice[]> {
  const list = await idbGetAll<ConnectedDevice>(STORES.DEVICES);
  return list
    .filter((d) => !d.isSimulated)
    .map((d) => ({ ...d, status: 'disconnected' as const }));
}

export async function removeRememberedDevice(id: string): Promise<void> {
  await idbDelete(STORES.DEVICES, id);
}

export async function saveCustomCard(card: CommunicationCard): Promise<void> {
  await idbPut(STORES.CUSTOM_CARDS, card);
}

export async function loadCustomCards(): Promise<CommunicationCard[]> {
  return idbGetAll<CommunicationCard>(STORES.CUSTOM_CARDS);
}

export async function deleteCustomCard(id: string): Promise<void> {
  await idbDelete(STORES.CUSTOM_CARDS, id);
}

export async function appendLogEntry(entry: DeviceLogEntry): Promise<void> {
  await idbPut(STORES.LOGS, entry);
}

export async function loadRecentLogs(limit = 50): Promise<DeviceLogEntry[]> {
  const all = await idbGetAll<DeviceLogEntry>(STORES.LOGS);
  return all.sort((a, b) => b.timestamp - a.timestamp).slice(0, limit);
}

export async function clearAllConnectData(): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  const stores = Object.values(STORES);
  await Promise.all(
    stores.map(
      (storeName) =>
        new Promise<void>((resolve) => {
          try {
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          } catch {
            resolve();
          }
        })
    )
  );
}
