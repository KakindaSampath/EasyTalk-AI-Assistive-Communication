import type { ConnectedDevice, DeviceCategory } from '../types/deviceTypes';

// Standard & EasyTalk ESP32 GATT UUIDs (must match esp32/easytalk_esp32_ble_wifi.ino)
export const EASYTALK_BLE_SERVICE_UUID = '12345678-1234-5678-1234-56789abcdef0';
export const EASYTALK_BUTTON_CHAR_UUID = '12345678-1234-5678-1234-56789abcdef1';
export const EASYTALK_COMMAND_CHAR_UUID = '12345678-1234-5678-1234-56789abcdef2';
export const BATTERY_SERVICE_UUID = 0x180f;
export const BATTERY_LEVEL_CHAR_UUID = 0x2a19;

interface BluetoothRemoteGATTCharacteristicLike extends EventTarget {
  value?: DataView;
  readValue(): Promise<DataView>;
  writeValue(value: BufferSource): Promise<void>;
  startNotifications(): Promise<BluetoothRemoteGATTCharacteristicLike>;
  stopNotifications(): Promise<BluetoothRemoteGATTCharacteristicLike>;
}

interface BluetoothRemoteGATTServiceLike {
  getCharacteristic(
    uuid: string | number
  ): Promise<BluetoothRemoteGATTCharacteristicLike>;
}

interface BluetoothRemoteGATTServerLike {
  connected: boolean;
  connect(): Promise<BluetoothRemoteGATTServerLike>;
  disconnect(): void;
  getPrimaryService(
    uuid: string | number
  ): Promise<BluetoothRemoteGATTServiceLike>;
}

interface BluetoothDeviceLike extends EventTarget {
  id: string;
  name?: string;
  gatt?: BluetoothRemoteGATTServerLike;
}

interface NavigatorBluetoothLike {
  requestDevice(options: {
    filters?: Array<{ services?: Array<string | number>; namePrefix?: string }>;
    optionalServices?: Array<string | number>;
    acceptAllDevices?: boolean;
  }): Promise<BluetoothDeviceLike>;
  getAvailability?(): Promise<boolean>;
}

export interface BLECallbacks {
  onDeviceUpdated: (device: ConnectedDevice) => void;
  onButtonEvent: (deviceId: string, deviceName: string, rawCode: string) => void;
  onBatteryLevel: (deviceId: string, deviceName: string, level: number) => void;
  onLog: (level: 'info' | 'success' | 'warning' | 'error', message: string) => void;
}

interface ActiveBLEHandle {
  btDevice: BluetoothDeviceLike;
  meta: ConnectedDevice;
  commandChar: BluetoothRemoteGATTCharacteristicLike | null;
  buttonChar: BluetoothRemoteGATTCharacteristicLike | null;
  batteryChar: BluetoothRemoteGATTCharacteristicLike | null;
  manualDisconnect: boolean;
  reconnectAttempts: number;
  reconnectTimer: number | null;
}

function inferCategory(name: string): DeviceCategory {
  const lower = name.toLowerCase();
  if (lower.includes('esp32') || lower.includes('easytalk')) return 'esp32';
  if (lower.includes('sos') || lower.includes('emerg')) return 'emergency';
  if (lower.includes('watch') || lower.includes('band') || lower.includes('wear')) return 'wearable';
  if (lower.includes('switch') || lower.includes('button') || lower.includes('key')) return 'switch';
  return 'controller';
}

export class BluetoothService {
  private handles = new Map<string, ActiveBLEHandle>();
  private callbacks: BLECallbacks;
  private autoReconnect = true;

  constructor(callbacks: BLECallbacks) {
    this.callbacks = callbacks;
  }

  public setAutoReconnect(enabled: boolean): void {
    this.autoReconnect = enabled;
    for (const handle of this.handles.values()) {
      handle.meta.autoReconnect = enabled;
    }
  }

  private getBluetoothApi(): NavigatorBluetoothLike | null {
    if (typeof navigator === 'undefined') return null;
    const api = (navigator as Navigator & { bluetooth?: NavigatorBluetoothLike }).bluetooth;
    return api && typeof api.requestDevice === 'function' ? api : null;
  }

  public isSupported(): boolean {
    return Boolean(this.getBluetoothApi()) && typeof window !== 'undefined' && window.isSecureContext;
  }

  public async checkAvailability(): Promise<boolean> {
    const api = this.getBluetoothApi();
    if (!api) return false;
    if (typeof api.getAvailability !== 'function') return true;
    try {
      return await api.getAvailability();
    } catch {
      return true;
    }
  }

  public async requestAndConnect(options?: {
    acceptAllDevices?: boolean;
  }): Promise<ConnectedDevice> {
    const api = this.getBluetoothApi();
    if (!api) {
      throw new Error(
        'Web Bluetooth API is not supported in this browser. Use Chrome or Edge on desktop/Android over HTTPS or localhost.'
      );
    }

    this.callbacks.onLog('info', 'Opening browser Bluetooth pairing dialog (user permission required)...');

    const requestOptions = options?.acceptAllDevices
      ? {
          acceptAllDevices: true,
          optionalServices: [EASYTALK_BLE_SERVICE_UUID, BATTERY_SERVICE_UUID],
        }
      : {
          filters: [
            { services: [EASYTALK_BLE_SERVICE_UUID] },
            { namePrefix: 'EasyTalk' },
            { namePrefix: 'ESP32' },
            { namePrefix: 'BLE' },
          ],
          optionalServices: [EASYTALK_BLE_SERVICE_UUID, BATTERY_SERVICE_UUID],
        };

    const btDevice = await api.requestDevice(requestOptions);
    const deviceId = btDevice.id || `ble-${Date.now()}`;
    const name = btDevice.name?.trim() || 'Unnamed BLE Device';

    const meta: ConnectedDevice = {
      id: deviceId,
      name,
      transport: 'ble',
      category: inferCategory(name),
      status: 'connecting',
      batteryLevel: null,
      lastActivityAt: Date.now(),
      lastEvent: 'Pairing authorized by user',
      isSimulated: false,
      autoReconnect: this.autoReconnect,
      authorizedAt: Date.now(),
      supportsBattery: false,
      supportsNotify: false,
      supportsWrite: false,
    };

    const existing = this.handles.get(deviceId);
    if (existing?.reconnectTimer) {
      window.clearTimeout(existing.reconnectTimer);
    }

    const handle: ActiveBLEHandle = {
      btDevice,
      meta,
      commandChar: null,
      buttonChar: null,
      batteryChar: null,
      manualDisconnect: false,
      reconnectAttempts: 0,
      reconnectTimer: null,
    };
    this.handles.set(deviceId, handle);
    this.callbacks.onDeviceUpdated({ ...meta });

    btDevice.addEventListener('gattserverdisconnected', () => {
      this.handleUnexpectedDisconnect(deviceId);
    });

    await this.establishGattSession(handle);
    return { ...handle.meta };
  }

  private async establishGattSession(handle: ActiveBLEHandle): Promise<void> {
    if (!handle.btDevice.gatt) {
      handle.meta.status = 'error';
      handle.meta.errorMessage = 'Selected Bluetooth device does not expose a GATT server.';
      this.callbacks.onDeviceUpdated({ ...handle.meta });
      throw new Error(handle.meta.errorMessage);
    }

    try {
      const server = await handle.btDevice.gatt.connect();
      handle.meta.status = 'connected';
      handle.meta.errorMessage = undefined;
      handle.meta.lastActivityAt = Date.now();
      handle.meta.lastEvent = 'GATT connected';
      handle.reconnectAttempts = 0;

      // Optional Battery Service (0x180F)
      try {
        const batteryService = await server.getPrimaryService(BATTERY_SERVICE_UUID);
        const batteryChar = await batteryService.getCharacteristic(BATTERY_LEVEL_CHAR_UUID);
        handle.batteryChar = batteryChar;
        handle.meta.supportsBattery = true;

        const val = await batteryChar.readValue();
        const level = val.getUint8(0);
        if (level >= 0 && level <= 100) {
          handle.meta.batteryLevel = level;
          this.callbacks.onBatteryLevel(handle.meta.id, handle.meta.name, level);
        }

        try {
          await batteryChar.startNotifications();
          batteryChar.addEventListener('characteristicvaluechanged', (ev: Event) => {
            const target = ev.target as BluetoothRemoteGATTCharacteristicLike | null;
            const lv = target?.value?.getUint8(0);
            if (typeof lv === 'number' && lv >= 0 && lv <= 100) {
              handle.meta.batteryLevel = lv;
              handle.meta.lastActivityAt = Date.now();
              this.callbacks.onBatteryLevel(handle.meta.id, handle.meta.name, lv);
              this.callbacks.onDeviceUpdated({ ...handle.meta });
            }
          });
        } catch {
          // Battery notifications optional on some firmware
        }
      } catch {
        handle.meta.supportsBattery = false;
      }

      // Optional EasyTalk Custom GATT Service
      try {
        const etService = await server.getPrimaryService(EASYTALK_BLE_SERVICE_UUID);
        try {
          const btnChar = await etService.getCharacteristic(EASYTALK_BUTTON_CHAR_UUID);
          handle.buttonChar = btnChar;
          handle.meta.supportsNotify = true;
          await btnChar.startNotifications();
          btnChar.addEventListener('characteristicvaluechanged', (ev: Event) => {
            const target = ev.target as BluetoothRemoteGATTCharacteristicLike | null;
            if (!target?.value) return;
            const decoder = new TextDecoder('utf-8');
            const raw = decoder.decode(target.value).trim();
            if (raw.length > 0 && raw.length <= 64) {
              handle.meta.lastActivityAt = Date.now();
              handle.meta.lastEvent = `Button event: ${raw}`;
              this.callbacks.onButtonEvent(handle.meta.id, handle.meta.name, raw);
              this.callbacks.onDeviceUpdated({ ...handle.meta });
            }
          });
        } catch {
          handle.meta.supportsNotify = false;
        }

        try {
          handle.commandChar = await etService.getCharacteristic(EASYTALK_COMMAND_CHAR_UUID);
          handle.meta.supportsWrite = true;
        } catch {
          handle.meta.supportsWrite = false;
        }
      } catch {
        handle.meta.lastEvent =
          'Connected (standard BLE profile; EasyTalk custom service not found on this device).';
      }

      this.callbacks.onLog('success', `Connected to BLE device "${handle.meta.name}".`);
      this.callbacks.onDeviceUpdated({ ...handle.meta });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'GATT connection failed.';
      handle.meta.status = 'error';
      handle.meta.errorMessage = msg;
      this.callbacks.onLog('error', `BLE connection failed for "${handle.meta.name}": ${msg}`);
      this.callbacks.onDeviceUpdated({ ...handle.meta });
      throw err;
    }
  }

  private handleUnexpectedDisconnect(deviceId: string): void {
    const handle = this.handles.get(deviceId);
    if (!handle) return;

    if (handle.manualDisconnect) {
      handle.meta.status = 'disconnected';
      handle.meta.lastEvent = 'Disconnected safely by user';
      handle.meta.lastActivityAt = Date.now();
      this.callbacks.onDeviceUpdated({ ...handle.meta });
      return;
    }

    handle.meta.status = 'disconnected';
    handle.meta.lastEvent = 'Unexpected disconnection';
    handle.meta.lastActivityAt = Date.now();
    this.callbacks.onLog('warning', `BLE device "${handle.meta.name}" disconnected unexpectedly.`);
    this.callbacks.onDeviceUpdated({ ...handle.meta });

    if (this.autoReconnect && handle.reconnectAttempts < 3) {
      handle.reconnectAttempts += 1;
      const delayMs = 1500 * Math.pow(2, handle.reconnectAttempts - 1);
      handle.meta.status = 'reconnecting';
      handle.meta.lastEvent = `Reconnect attempt ${handle.reconnectAttempts}/3 in ${Math.round(delayMs / 1000)}s`;
      this.callbacks.onDeviceUpdated({ ...handle.meta });

      handle.reconnectTimer = window.setTimeout(async () => {
        if (handle.manualDisconnect) return;
        try {
          await this.establishGattSession(handle);
        } catch {
          if (handle.reconnectAttempts >= 3) {
            handle.meta.status = 'disconnected';
            handle.meta.errorMessage = 'Automatic reconnection failed after 3 attempts. Click Reconnect to try again.';
            this.callbacks.onDeviceUpdated({ ...handle.meta });
          }
        }
      }, delayMs);
    }
  }

  public async reconnect(deviceId: string): Promise<void> {
    const handle = this.handles.get(deviceId);
    if (!handle) {
      throw new Error('Device handle is no longer in this browser session. Please pair it again.');
    }
    handle.manualDisconnect = false;
    handle.reconnectAttempts = 0;
    handle.meta.status = 'connecting';
    handle.meta.errorMessage = undefined;
    this.callbacks.onDeviceUpdated({ ...handle.meta });
    await this.establishGattSession(handle);
  }

  public async sendCommand(deviceId: string, command: string): Promise<boolean> {
    const sanitized = command.trim();
    if (!sanitized || sanitized.length > 64 || !/^[A-Za-z0-9:_-]+$/.test(sanitized)) {
      throw new Error('Invalid BLE command format.');
    }
    const handle = this.handles.get(deviceId);
    if (!handle || handle.meta.status !== 'connected') {
      throw new Error('BLE device is not connected.');
    }
    if (!handle.commandChar) {
      throw new Error('This BLE device does not expose a writable EasyTalk command characteristic.');
    }
    const encoder = new TextEncoder();
    await handle.commandChar.writeValue(encoder.encode(sanitized));
    handle.meta.lastActivityAt = Date.now();
    handle.meta.lastEvent = `Command sent: ${sanitized}`;
    this.callbacks.onLog('info', `Sent BLE command "${sanitized}" to "${handle.meta.name}".`);
    this.callbacks.onDeviceUpdated({ ...handle.meta });
    return true;
  }

  public async refreshBattery(deviceId: string): Promise<number | null> {
    const handle = this.handles.get(deviceId);
    if (!handle?.batteryChar || handle.meta.status !== 'connected') return null;
    try {
      const view = await handle.batteryChar.readValue();
      const level = view.getUint8(0);
      if (level >= 0 && level <= 100) {
        handle.meta.batteryLevel = level;
        handle.meta.lastActivityAt = Date.now();
        this.callbacks.onBatteryLevel(handle.meta.id, handle.meta.name, level);
        this.callbacks.onDeviceUpdated({ ...handle.meta });
        return level;
      }
      return null;
    } catch {
      return null;
    }
  }

  public disconnect(deviceId: string): void {
    const handle = this.handles.get(deviceId);
    if (!handle) return;
    handle.manualDisconnect = true;
    if (handle.reconnectTimer) {
      window.clearTimeout(handle.reconnectTimer);
      handle.reconnectTimer = null;
    }
    try {
      if (handle.btDevice.gatt?.connected) {
        handle.btDevice.gatt.disconnect();
      }
    } catch {
      // Ignore already disconnected error
    }
    handle.meta.status = 'disconnected';
    handle.meta.lastEvent = 'Disconnected safely';
    handle.meta.lastActivityAt = Date.now();
    this.callbacks.onLog('info', `Disconnected BLE device "${handle.meta.name}".`);
    this.callbacks.onDeviceUpdated({ ...handle.meta });
  }

  public disconnectAll(): void {
    for (const id of this.handles.keys()) {
      this.disconnect(id);
    }
  }

  public hasSessionHandle(deviceId: string): boolean {
    return this.handles.has(deviceId);
  }
}
