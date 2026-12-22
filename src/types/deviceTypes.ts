export type SupportedLanguage = 'en-IN' | 'te-IN' | 'hi-IN';

export type AppSection =
  | 'board'
  | 'blind'
  | 'handsfree'
  | 'agent'
  | 'studio'
  | 'emergency'
  | 'connect';

export type ConnectSubTab =
  | 'dashboard'
  | 'bluetooth'
  | 'wifi'
  | 'switches'
  | 'scanning'
  | 'smarthome'
  | 'emergency-hw'
  | 'settings';

export type DeviceTransport = 'ble' | 'websocket' | 'keyboard' | 'simulator';

export type ConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export type DeviceCategory =
  | 'switch'
  | 'esp32'
  | 'wearable'
  | 'emergency'
  | 'smarthome'
  | 'controller';

export type SwitchGesture = 'single' | 'double' | 'long' | 'prev' | 'next';

export type SwitchActionType =
  | 'select'
  | 'repeat'
  | 'emergency'
  | 'next'
  | 'prev'
  | 'toggle_scan'
  | 'speak_custom';

export interface SwitchActionMapping {
  single: SwitchActionType;
  double: SwitchActionType;
  long: SwitchActionType;
  prev: SwitchActionType;
  next: SwitchActionType;
  doublePressWindowMs: number;
  longPressHoldMs: number;
  twoButtonMode: boolean;
  requireEmergencyConfirmation: boolean;
}

export interface ConnectedDevice {
  id: string;
  name: string;
  transport: DeviceTransport;
  category: DeviceCategory;
  status: ConnectionState;
  batteryLevel: number | null;
  lastActivityAt: number | null;
  lastEvent: string | null;
  endpoint?: string;
  rssi?: number | null;
  isSimulated: boolean;
  autoReconnect: boolean;
  authorizedAt: number;
  firmwareVersion?: string;
  errorMessage?: string;
  supportsBattery: boolean;
  supportsNotify: boolean;
  supportsWrite: boolean;
}

export type SmartHomeDeviceType =
  | 'light'
  | 'fan'
  | 'plug'
  | 'doorbell'
  | 'alarm'
  | 'climate';

export interface SmartHomeDevice {
  id: string;
  name: Record<SupportedLanguage, string>;
  room: string;
  type: SmartHomeDeviceType;
  state: 'on' | 'off' | 'active' | 'unknown';
  controllerId: string;
  lastVerifiedAt: number | null;
  lastResponse: string | null;
  pending: boolean;
  error: string | null;
}

export interface SmartHomeCommandResult {
  ok: boolean;
  deviceId: string;
  command: 'on' | 'off' | 'toggle' | 'trigger' | 'silence';
  reportedState?: 'on' | 'off' | 'active' | 'unknown';
  message: string;
  verifiedAt: number;
  simulated: boolean;
}

export interface ScanningConfig {
  enabled: boolean;
  paused: boolean;
  speedMs: number;
  speakOnHighlight: boolean;
  vibrateOnAdvance: boolean;
  toneOnAdvance: boolean;
  autoWrap: boolean;
  activeIndex: number;
}

export interface CommunicationCard {
  id: string;
  category: 'needs' | 'health' | 'home' | 'social' | 'emergency';
  iconName:
    | 'droplets'
    | 'utensils'
    | 'bath'
    | 'life-buoy'
    | 'pill'
    | 'heart-pulse'
    | 'bed'
    | 'stethoscope'
    | 'lightbulb'
    | 'fan'
    | 'phone'
    | 'alert-triangle';
  labels: Record<SupportedLanguage, string>;
  phrases: Record<SupportedLanguage, string>;
  confirmations: Record<SupportedLanguage, string>;
  smartHomeCommand?: {
    targetType: SmartHomeDeviceType;
    action: 'on' | 'off' | 'toggle';
  };
  isEmergency?: boolean;
  custom?: boolean;
}

export interface SensorEvent {
  id: string;
  deviceId: string;
  deviceName: string;
  sensorType: 'button' | 'battery' | 'motion' | 'temperature' | 'door' | 'emergency' | 'status';
  value: string;
  timestamp: number;
  simulated: boolean;
}

export interface DeviceLogEntry {
  id: string;
  timestamp: number;
  level: 'info' | 'success' | 'warning' | 'error';
  source: 'BLE' | 'Wi-Fi' | 'Switch' | 'Scan' | 'SmartHome' | 'Emergency' | 'Simulator' | 'System';
  message: string;
}

export interface EmergencyHardwareConfig {
  hardwareAlertEnabled: boolean;
  buzzerEnabled: boolean;
  warningLightEnabled: boolean;
  requireConfirmationForExternal: boolean;
  caregiverWebhookConfigured: boolean;
  caregiverContactLabel: string;
  customEmergencyMessage: Record<SupportedLanguage, string>;
}

export interface BrowserCapabilities {
  webBluetooth: boolean;
  webBluetoothReason: string;
  isSecureContext: boolean;
  isEmbeddedIframe: boolean;
  speechSynthesis: boolean;
  speechRecognition: boolean;
  vibration: boolean;
  notifications: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  indexedDb: boolean;
  serviceWorker: boolean;
  isMobile: boolean;
  isIOS: boolean;
  platformNote: string;
}

export interface EasyTalkSettings {
  theme: 'light' | 'dark';
  language: SupportedLanguage;
  speechRate: number;
  speechPitch: number;
  vibrationEnabled: boolean;
  audioTonesEnabled: boolean;
  highContrast: boolean;
  largeText: boolean;
  autoSpeakSelection: boolean;
  blindModeAnnouncements: boolean;
  wsDefaultEndpoint: string;
  wsTimeoutMs: number;
  bleAutoReconnect: boolean;
  simulatorEnabled: boolean;
}

export interface EmergencyAlertState {
  active: boolean;
  triggeredBy: string | null;
  triggeredAt: number | null;
  message: string;
  hardwareAck: string | null;
  awaitingExternalConfirmation: boolean;
}

export interface DeviceManagerSnapshot {
  devices: ConnectedDevice[];
  smartHomeDevices: SmartHomeDevice[];
  switchMappings: SwitchActionMapping;
  scanning: ScanningConfig;
  emergencyConfig: EmergencyHardwareConfig;
  emergencyAlert: EmergencyAlertState;
  settings: EasyTalkSettings;
  capabilities: BrowserCapabilities;
  sensorEvents: SensorEvent[];
  logs: DeviceLogEntry[];
  lastSpokenPhrase: string;
  lastFeedbackMessage: string;
  bleScanning: boolean;
  wsDiagnostics: {
    endpoint: string;
    state: ConnectionState;
    rttMs: number | null;
    lastPingAt: number | null;
    lastError: string | null;
    messagesSent: number;
    messagesReceived: number;
  };
  pendingPairPrompt: boolean;
  customCards: CommunicationCard[];
  simulatorActive: boolean;
  holdProgress: number;
}
