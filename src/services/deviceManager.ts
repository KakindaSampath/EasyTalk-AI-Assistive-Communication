import type {
  CommunicationCard,
  ConnectedDevice,
  DeviceLogEntry,
  DeviceManagerSnapshot,
  EasyTalkSettings,
  EmergencyHardwareConfig,
  SensorEvent,
  SmartHomeCommandResult,
  SmartHomeDevice,
  SmartHomeDeviceType,
  SupportedLanguage,
  SwitchActionMapping,
  SwitchActionType,
  SwitchGesture,
} from '../types/deviceTypes';
import { BluetoothService } from './bluetoothService';
import { detectBrowserCapabilities } from './capabilities';
import { deviceFeedback } from './deviceFeedback';
import {
  DEFAULT_COMMUNICATION_CARDS,
  DEFAULT_SMART_HOME_DEVICES,
  FEEDBACK_MESSAGES,
} from './i18n';
import { SmartScanner } from './smartScanning';
import {
  appendLogEntry,
  clearAllConnectData,
  DEFAULT_EMERGENCY_CONFIG,
  DEFAULT_SETTINGS,
  DEFAULT_SWITCH_MAPPINGS,
  deleteCustomCard,
  loadCustomCards,
  loadEmergencyConfig,
  loadLocalSettings,
  loadRecentLogs,
  loadRememberedDevices,
  loadSwitchMappings,
  removeRememberedDevice,
  saveCustomCard,
  saveEmergencyConfig,
  saveLocalSettings,
  saveRememberedDevice,
  saveSwitchMappings,
} from './storageService';
import { SwitchController } from './switchController';
import { WebSocketService } from './websocketService';

type SnapshotListener = (snapshot: DeviceManagerSnapshot) => void;

const SIMULATOR_DEVICE_ID = 'sim-esp32-dev';
const WS_GATEWAY_ID = 'esp32-gateway';

export class DeviceManager {
  private listeners = new Set<SnapshotListener>();
  private state: DeviceManagerSnapshot;
  private bleService: BluetoothService;
  private wsService: WebSocketService;
  private switchController: SwitchController;
  private scanner: SmartScanner;
  private initialized = false;
  private emergencyTriggerHandler: (() => void) | null = null;
  private idCounter = 0;

  constructor() {
    const settings = loadLocalSettings();
    const capabilities = detectBrowserCapabilities();

    this.state = {
      devices: [],
      smartHomeDevices: DEFAULT_SMART_HOME_DEVICES.map((d) => ({ ...d })),
      switchMappings: { ...DEFAULT_SWITCH_MAPPINGS },
      scanning: {
        enabled: false,
        paused: false,
        speedMs: 1800,
        speakOnHighlight: true,
        vibrateOnAdvance: true,
        toneOnAdvance: true,
        autoWrap: true,
        activeIndex: 0,
      },
      emergencyConfig: { ...DEFAULT_EMERGENCY_CONFIG },
      emergencyAlert: {
        active: false,
        triggeredBy: null,
        triggeredAt: null,
        message: '',
        hardwareAck: null,
        awaitingExternalConfirmation: false,
      },
      settings,
      capabilities,
      sensorEvents: [],
      logs: [],
      lastSpokenPhrase: '',
      lastFeedbackMessage: '',
      bleScanning: false,
      wsDiagnostics: {
        endpoint: settings.wsDefaultEndpoint,
        state: 'disconnected',
        rttMs: null,
        lastPingAt: null,
        lastError: null,
        messagesSent: 0,
        messagesReceived: 0,
      },
      pendingPairPrompt: false,
      customCards: [],
      simulatorActive: false,
      holdProgress: 0,
    };

    deviceFeedback.configure({
      rate: settings.speechRate,
      pitch: settings.speechPitch,
      vibrationEnabled: settings.vibrationEnabled,
      tonesEnabled: settings.audioTonesEnabled,
    });

    this.bleService = new BluetoothService({
      onDeviceUpdated: (device) => this.upsertDevice(device),
      onButtonEvent: (deviceId, deviceName, rawCode) => {
        this.recordSensorEvent(deviceId, deviceName, 'button', rawCode, false);
        this.switchController.handleRawHardwareCode(rawCode, deviceName);
      },
      onBatteryLevel: (deviceId, deviceName, level) => {
        this.recordSensorEvent(deviceId, deviceName, 'battery', `${level}%`, false);
      },
      onLog: (level, message) => this.addLog(level, 'BLE', message),
    });

    this.wsService = new WebSocketService({
      onStateChange: (status, info) => {
        const diag = this.wsService.getDiagnostics();
        this.state.wsDiagnostics = {
          endpoint: diag.endpoint || this.state.settings.wsDefaultEndpoint,
          state: status,
          rttMs: info?.rttMs ?? diag.rttMs,
          lastPingAt: diag.lastPingAt,
          lastError: info?.error ?? diag.lastError,
          messagesSent: diag.messagesSent,
          messagesReceived: diag.messagesReceived,
        };
        if (status === 'connected' || status === 'connecting' || status === 'error' || status === 'disconnected') {
          const existing = this.state.devices.find((d) => d.id === WS_GATEWAY_ID);
          if (existing || status === 'connected' || status === 'connecting') {
            this.upsertDevice({
              id: WS_GATEWAY_ID,
              name: existing?.name || 'ESP32 Wi-Fi Gateway',
              transport: 'websocket',
              category: 'esp32',
              status,
              batteryLevel: existing?.batteryLevel ?? null,
              lastActivityAt: Date.now(),
              lastEvent: info?.error || (status === 'connected' ? 'WebSocket online' : status),
              endpoint: this.state.wsDiagnostics.endpoint,
              isSimulated: false,
              autoReconnect: false,
              authorizedAt: existing?.authorizedAt ?? Date.now(),
              supportsBattery: false,
              supportsNotify: true,
              supportsWrite: true,
              errorMessage: info?.error,
            });
          }
        }
        this.emit();
      },
      onSensorEvent: ({ sensorType, value }) => {
        this.recordSensorEvent(WS_GATEWAY_ID, 'ESP32 Wi-Fi Gateway', sensorType, value, false);
        if (sensorType === 'button') {
          this.switchController.handleRawHardwareCode(value, 'ESP32 Wi-Fi');
        } else if (sensorType === 'emergency') {
          this.activateEmergency('ESP32 Emergency Hardware', true);
        }
      },
      onCommandAck: (result) => {
        this.applySmartHomeResult(result);
      },
      onLog: (level, message) => this.addLog(level, 'Wi-Fi', message),
    });

    this.switchController = new SwitchController(this.state.switchMappings, {
      onAction: (action, gesture, sourceLabel) =>
        this.executeSwitchAction(action, gesture, sourceLabel),
      onHoldProgress: (progress) => {
        if (this.state.holdProgress !== progress) {
          this.state.holdProgress = progress;
          this.emit();
        }
      },
    });

    this.scanner = new SmartScanner(this.state.scanning, {
      onChange: (cfg) => {
        this.state.scanning = cfg;
        this.emit();
      },
      onHighlight: (index) => {
        const cards = this.getAllCards();
        const card = cards[index];
        if (!card) return;
        if (this.state.scanning.vibrateOnAdvance) deviceFeedback.vibrate('scan');
        if (this.state.scanning.toneOnAdvance) deviceFeedback.playTone('scan');
        if (this.state.scanning.speakOnHighlight || this.state.settings.blindModeAnnouncements) {
          deviceFeedback.speak(card.labels[this.state.settings.language], this.state.settings.language);
        }
      },
    });
  }

  private nextId(prefix: string): string {
    return `${prefix}-${Date.now()}-${++this.idCounter}`;
  }

  public async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    this.applyThemeToDom(this.state.settings.theme);

    const [mappings, emergencyConfig, rememberedDevices, customCards, logs] =
      await Promise.all([
        loadSwitchMappings(),
        loadEmergencyConfig(),
        loadRememberedDevices(),
        loadCustomCards(),
        loadRecentLogs(40),
      ]);

    this.state.switchMappings = mappings;
    this.switchController.updateMapping(mappings);
    this.state.emergencyConfig = emergencyConfig;
    this.state.customCards = customCards;
    this.scanner.setItemCount(this.getAllCards().length);
    this.state.logs = logs;

    if (rememberedDevices.length > 0) {
      this.state.devices = rememberedDevices;
    }

    this.addLog(
      'info',
      'System',
      `EasyTalk Connect initialized. Web Bluetooth: ${this.state.capabilities.webBluetooth ? 'available' : 'unavailable'}.`
    );
    this.emit();
  }

  public setEmergencyNavigationCallback(cb: () => void): void {
    this.emergencyTriggerHandler = cb;
  }

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): DeviceManagerSnapshot {
    return {
      ...this.state,
      devices: [...this.state.devices],
      smartHomeDevices: this.state.smartHomeDevices.map((d) => ({ ...d })),
      switchMappings: { ...this.state.switchMappings },
      scanning: { ...this.state.scanning },
      emergencyConfig: {
        ...this.state.emergencyConfig,
        customEmergencyMessage: { ...this.state.emergencyConfig.customEmergencyMessage },
      },
      emergencyAlert: { ...this.state.emergencyAlert },
      settings: { ...this.state.settings },
      sensorEvents: [...this.state.sensorEvents],
      logs: [...this.state.logs],
      wsDiagnostics: { ...this.state.wsDiagnostics },
      customCards: [...this.state.customCards],
    };
  }

  public getAllCards(): CommunicationCard[] {
    return [...DEFAULT_COMMUNICATION_CARDS, ...this.state.customCards];
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  private addLog(
    level: DeviceLogEntry['level'],
    source: DeviceLogEntry['source'],
    message: string
  ): void {
    const entry: DeviceLogEntry = {
      id: this.nextId('log'),
      timestamp: Date.now(),
      level,
      source,
      message,
    };
    this.state.logs = [entry, ...this.state.logs].slice(0, 60);
    void appendLogEntry(entry);
    this.emit();
  }

  private recordSensorEvent(
    deviceId: string,
    deviceName: string,
    sensorType: SensorEvent['sensorType'],
    value: string,
    simulated: boolean
  ): void {
    const ev: SensorEvent = {
      id: this.nextId('ev'),
      deviceId,
      deviceName,
      sensorType,
      value,
      timestamp: Date.now(),
      simulated,
    };
    this.state.sensorEvents = [ev, ...this.state.sensorEvents].slice(0, 40);
    this.emit();
  }

  private upsertDevice(device: ConnectedDevice): void {
    const idx = this.state.devices.findIndex((d) => d.id === device.id);
    const prevStatus = idx >= 0 ? this.state.devices[idx].status : 'disconnected';
    if (idx >= 0) {
      this.state.devices[idx] = { ...device };
    } else {
      this.state.devices = [device, ...this.state.devices];
    }

    if (!device.isSimulated) {
      void saveRememberedDevice(device);
    }

    const lang = this.state.settings.language;
    if (prevStatus !== 'connected' && device.status === 'connected') {
      const msg = FEEDBACK_MESSAGES[lang].deviceConnected(device.name);
      this.state.lastFeedbackMessage = msg;
      deviceFeedback.feedbackAction('connect', msg, lang);
    } else if (prevStatus === 'connected' && device.status === 'disconnected') {
      const msg = FEEDBACK_MESSAGES[lang].deviceDisconnected(device.name);
      this.state.lastFeedbackMessage = msg;
      deviceFeedback.feedbackAction('error', undefined, lang);
    }
    this.emit();
  }

  private applyThemeToDom(theme: 'light' | 'dark'): void {
    if (typeof document === 'undefined') return;
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  public updateSettings(partial: Partial<EasyTalkSettings>): void {
    this.state.settings = { ...this.state.settings, ...partial };
    saveLocalSettings(this.state.settings);
    if (partial.theme) this.applyThemeToDom(partial.theme);
    deviceFeedback.configure({
      rate: this.state.settings.speechRate,
      pitch: this.state.settings.speechPitch,
      vibrationEnabled: this.state.settings.vibrationEnabled,
      tonesEnabled: this.state.settings.audioTonesEnabled,
    });
    if (typeof partial.bleAutoReconnect === 'boolean') {
      this.bleService.setAutoReconnect(partial.bleAutoReconnect);
    }
    this.emit();
  }

  public async setLanguage(language: SupportedLanguage): Promise<void> {
    this.updateSettings({ language });
    const label =
      language === 'en-IN'
        ? 'Language set to English.'
        : language === 'te-IN'
          ? 'భాష తెలుగులోకి మార్చబడింది.'
          : 'भाषा हिन्दी में बदल दी गई है।';
    this.state.lastFeedbackMessage = label;
    deviceFeedback.feedbackAction('select', label, language);
    this.emit();
  }

  public speakCard(card: CommunicationCard, sourceLabel = 'Touch'): void {
    const lang = this.state.settings.language;
    const phrase = card.phrases[lang];
    const confirmation = card.confirmations[lang];
    this.state.lastSpokenPhrase = phrase;
    this.state.lastFeedbackMessage = confirmation;

    this.addLog('info', sourceLabel === 'Touch' ? 'System' : 'Switch', `${sourceLabel}: "${card.labels[lang]}"`);

    if (card.isEmergency) {
      this.activateEmergency(sourceLabel, false);
      return;
    }

    if (card.smartHomeCommand) {
      const target = this.state.smartHomeDevices.find(
        (d) => d.type === card.smartHomeCommand?.targetType
      );
      if (target) {
        void this.sendSmartHomeCommand(target.id, card.smartHomeCommand.action);
      }
    }

    if (this.state.settings.autoSpeakSelection) {
      deviceFeedback.feedbackAction('select', `${confirmation} ${phrase}`, lang);
    } else {
      deviceFeedback.feedbackAction('select', confirmation, lang);
    }

    this.emit();
  }

  public speakPhrase(text: string, sourceLabel = 'Speech Studio'): void {
    const clean = text.trim();
    if (!clean) return;
    const lang = this.state.settings.language;
    this.state.lastSpokenPhrase = clean;
    this.state.lastFeedbackMessage = `${sourceLabel}: spoken.`;
    deviceFeedback.feedbackAction('select', clean, lang);
    this.emit();
  }

  public repeatLastPhrase(): void {
    const lang = this.state.settings.language;
    if (!this.state.lastSpokenPhrase) {
      const msg = FEEDBACK_MESSAGES[lang].repeatedPhrase;
      this.state.lastFeedbackMessage = msg;
      deviceFeedback.speak(msg, lang);
      this.emit();
      return;
    }
    this.state.lastFeedbackMessage = FEEDBACK_MESSAGES[lang].repeatedPhrase;
    deviceFeedback.feedbackAction('double', this.state.lastSpokenPhrase, lang);
    this.emit();
  }

  public stopSpeech(): void {
    deviceFeedback.stopSpeech();
  }

  // Bluetooth Actions
  public async connectBLE(acceptAllDevices = false): Promise<ConnectedDevice> {
    this.state.bleScanning = true;
    this.emit();
    try {
      const device = await this.bleService.requestAndConnect({ acceptAllDevices });
      return device;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bluetooth pairing cancelled or failed.';
      this.addLog('warning', 'BLE', msg);
      throw err;
    } finally {
      this.state.bleScanning = false;
      this.emit();
    }
  }

  public async reconnectDevice(deviceId: string): Promise<void> {
    const dev = this.state.devices.find((d) => d.id === deviceId);
    if (!dev) return;
    if (dev.transport === 'ble') {
      if (this.bleService.hasSessionHandle(deviceId)) {
        await this.bleService.reconnect(deviceId);
      } else {
        await this.connectBLE(false);
      }
    } else if (dev.transport === 'websocket' && dev.endpoint) {
      await this.connectWebSocket(dev.endpoint);
    } else if (dev.transport === 'simulator') {
      this.enableSimulator();
    }
  }

  public disconnectDevice(deviceId: string): void {
    const dev = this.state.devices.find((d) => d.id === deviceId);
    if (!dev) return;
    if (dev.transport === 'ble') {
      this.bleService.disconnect(deviceId);
    } else if (dev.transport === 'websocket') {
      this.wsService.disconnect();
    } else if (dev.transport === 'simulator') {
      this.disableSimulator();
    }
  }

  public async forgetDevice(deviceId: string): Promise<void> {
    this.disconnectDevice(deviceId);
    this.state.devices = this.state.devices.filter((d) => d.id !== deviceId);
    await removeRememberedDevice(deviceId);
    this.addLog('info', 'System', 'Removed remembered device authorization.');
    this.emit();
  }

  public async sendBLECommand(deviceId: string, command: string): Promise<boolean> {
    const dev = this.state.devices.find((d) => d.id === deviceId);
    if (dev?.isSimulated) {
      this.addLog('info', 'Simulator', `[SIMULATED] BLE command "${command}" sent to mock ESP32.`);
      dev.lastActivityAt = Date.now();
      dev.lastEvent = `Simulated command: ${command}`;
      this.emit();
      return true;
    }
    return this.bleService.sendCommand(deviceId, command);
  }

  public async refreshBLEBattery(deviceId: string): Promise<number | null> {
    return this.bleService.refreshBattery(deviceId);
  }

  // WebSocket Actions
  public async connectWebSocket(endpoint: string): Promise<void> {
    this.updateSettings({ wsDefaultEndpoint: endpoint.trim() });
    await this.wsService.connect(endpoint, this.state.settings.wsTimeoutMs);
  }

  public pingWebSocket(): void {
    this.wsService.sendPing();
  }

  public disconnectWebSocket(): void {
    this.wsService.disconnect();
  }

  // Physical Switch & Keyboard Controls
  public updateSwitchMappings(partial: Partial<SwitchActionMapping>): void {
    this.state.switchMappings = { ...this.state.switchMappings, ...partial };
    this.switchController.updateMapping(this.state.switchMappings);
    void saveSwitchMappings(this.state.switchMappings);
    this.addLog('info', 'Switch', 'Updated physical switch action mappings.');
    this.emit();
  }

  public handleSwitchDown(sourceLabel = 'Keyboard Switch'): void {
    this.switchController.handlePressDown(sourceLabel);
  }

  public handleSwitchUp(sourceLabel = 'Keyboard Switch'): void {
    this.switchController.handlePressUp(sourceLabel);
  }

  public triggerSwitchGesture(gesture: SwitchGesture, sourceLabel = 'Manual Test'): void {
    this.switchController.triggerDirectGesture(gesture, sourceLabel);
  }

  private executeSwitchAction(
    action: SwitchActionType,
    gesture: SwitchGesture,
    sourceLabel: string
  ): void {
    const lang = this.state.settings.language;
    this.addLog('info', 'Switch', `${sourceLabel} (${gesture}) → ${action}`);

    switch (action) {
      case 'select': {
        const cards = this.getAllCards();
        const card = cards[this.state.scanning.activeIndex] ?? cards[0];
        if (card) this.speakCard(card, sourceLabel);
        break;
      }
      case 'repeat':
        this.repeatLastPhrase();
        break;
      case 'next':
        this.scanner.step(1);
        break;
      case 'prev':
        this.scanner.step(-1);
        break;
      case 'toggle_scan': {
        const paused = this.scanner.togglePause();
        const msg = paused
          ? FEEDBACK_MESSAGES[lang].scanPaused
          : FEEDBACK_MESSAGES[lang].scanResumed;
        this.state.lastFeedbackMessage = msg;
        deviceFeedback.speak(msg, lang);
        break;
      }
      case 'emergency':
        this.activateEmergency(`${sourceLabel} (${gesture})`, true);
        break;
      case 'speak_custom':
        this.speakPhrase(this.state.lastSpokenPhrase || 'Please come here.', sourceLabel);
        break;
    }
    this.emit();
  }

  // Smart Scanning Actions
  public startScanning(): void {
    const lang = this.state.settings.language;
    this.scanner.setItemCount(this.getAllCards().length);
    this.scanner.start();
    const msg = FEEDBACK_MESSAGES[lang].scanStarted;
    this.state.lastFeedbackMessage = msg;
    deviceFeedback.speak(msg, lang);
    this.addLog('info', 'Scan', `Started smart scanning at ${this.state.scanning.speedMs}ms interval.`);
    this.emit();
  }

  public stopScanning(): void {
    this.scanner.stop();
    this.addLog('info', 'Scan', 'Stopped smart scanning.');
    this.emit();
  }

  public togglePauseScanning(): void {
    const lang = this.state.settings.language;
    const paused = this.scanner.togglePause();
    const msg = paused
      ? FEEDBACK_MESSAGES[lang].scanPaused
      : FEEDBACK_MESSAGES[lang].scanResumed;
    this.state.lastFeedbackMessage = msg;
    deviceFeedback.speak(msg, lang);
    this.emit();
  }

  public setScanningSpeed(speedMs: number): void {
    this.scanner.setSpeed(speedMs);
  }

  public updateScanningOptions(
    partial: Partial<Pick<DeviceManagerSnapshot['scanning'], 'speakOnHighlight' | 'vibrateOnAdvance' | 'toneOnAdvance' | 'autoWrap'>>
  ): void {
    this.scanner.updateOptions(partial);
  }

  public stepScanning(delta: number): void {
    this.scanner.setItemCount(this.getAllCards().length);
    this.scanner.step(delta);
  }

  public jumpScanningTo(index: number): void {
    this.scanner.setItemCount(this.getAllCards().length);
    this.scanner.jumpTo(index);
  }

  // Smart Home Control (Never fakes success unless connected OR simulator explicitly active)
  public async sendSmartHomeCommand(
    deviceId: string,
    command: SmartHomeCommandResult['command']
  ): Promise<SmartHomeCommandResult> {
    const lang = this.state.settings.language;
    const target = this.state.smartHomeDevices.find((d) => d.id === deviceId);
    if (!target) {
      return {
        ok: false,
        deviceId,
        command,
        message: 'Smart-home device not found.',
        verifiedAt: Date.now(),
        simulated: false,
      };
    }

    target.pending = true;
    target.error = null;
    this.emit();

    let result: SmartHomeCommandResult;

    if (this.wsService.isConnected()) {
      result = await this.wsService.sendDeviceCommand(deviceId, command);
    } else if (this.state.simulatorActive) {
      // Clearly labeled development simulator response
      await new Promise((r) => window.setTimeout(r, 320));
      const nextState =
        command === 'toggle'
          ? target.state === 'on'
            ? 'off'
            : 'on'
          : command === 'trigger'
            ? 'active'
            : command === 'silence'
              ? 'off'
              : command;
      result = {
        ok: true,
        deviceId,
        command,
        reportedState: nextState,
        message: `[SIMULATED] Local test harness acknowledged ${nextState.toUpperCase()}.`,
        verifiedAt: Date.now(),
        simulated: true,
      };
    } else {
      result = {
        ok: false,
        deviceId,
        command,
        message: FEEDBACK_MESSAGES[lang].noDeviceConnected,
        verifiedAt: Date.now(),
        simulated: false,
      };
    }

    this.applySmartHomeResult(result);
    return result;
  }

  private applySmartHomeResult(result: SmartHomeCommandResult): void {
    const lang = this.state.settings.language;
    const target = this.state.smartHomeDevices.find((d) => d.id === result.deviceId);
    if (!target) return;

    target.pending = false;
    target.lastResponse = result.message;
    target.lastVerifiedAt = result.ok ? result.verifiedAt : target.lastVerifiedAt;

    if (result.ok) {
      if (result.reportedState) {
        target.state = result.reportedState;
      }
      target.error = null;
      const msg = result.simulated
        ? `[SIM] ${FEEDBACK_MESSAGES[lang].commandAckOk(target.name[lang], target.state)}`
        : FEEDBACK_MESSAGES[lang].commandAckOk(target.name[lang], target.state);
      this.state.lastFeedbackMessage = msg;
      this.addLog(result.simulated ? 'info' : 'success', result.simulated ? 'Simulator' : 'SmartHome', `${target.name['en-IN']}: ${result.message}`);
      deviceFeedback.feedbackAction('select', msg, lang);
    } else {
      target.error = result.message;
      const msg = FEEDBACK_MESSAGES[lang].commandFailed(target.name[lang]);
      this.state.lastFeedbackMessage = msg;
      this.addLog('error', 'SmartHome', `${target.name['en-IN']}: ${result.message}`);
      deviceFeedback.feedbackAction('error', msg, lang);
    }
    this.emit();
  }

  // Emergency Hardware Module
  public updateEmergencyConfig(partial: Partial<EmergencyHardwareConfig>): void {
    this.state.emergencyConfig = { ...this.state.emergencyConfig, ...partial };
    void saveEmergencyConfig(this.state.emergencyConfig);
    this.emit();
  }

  public activateEmergency(sourceLabel: string, bypassConfirmCheck = false): void {
    const lang = this.state.settings.language;
    const message =
      this.state.emergencyConfig.customEmergencyMessage[lang] ||
      FEEDBACK_MESSAGES[lang].emergencyTriggered;

    let hardwareAck: string | null = null;

    if (this.state.emergencyConfig.hardwareAlertEnabled) {
      if (this.wsService.isConnected()) {
        const sent = this.wsService.sendEmergencySignal({
          active: true,
          buzzer: this.state.emergencyConfig.buzzerEnabled,
          light: this.state.emergencyConfig.warningLightEnabled,
        });
        hardwareAck = sent
          ? 'Alert signal sent to connected ESP32 gateway. Awaiting physical indicator response.'
          : 'Failed to transmit alert signal to ESP32 gateway.';
      } else {
        const connectedBle = this.state.devices.find(
          (d) => d.transport === 'ble' && d.status === 'connected' && d.supportsWrite
        );
        if (connectedBle) {
          void this.sendBLECommand(connectedBle.id, 'ALERT:ON').catch(() => {});
          hardwareAck = `Sent ALERT:ON to BLE device "${connectedBle.name}".`;
        } else if (this.state.simulatorActive) {
          hardwareAck = '[SIMULATED] Warning buzzer & LED alert triggered in test simulator.';
        } else {
          hardwareAck = 'No emergency hardware connected. Local screen, voice, and vibration alert active only.';
        }
      }
    }

    this.state.emergencyAlert = {
      active: true,
      triggeredBy: sourceLabel,
      triggeredAt: Date.now(),
      message,
      hardwareAck,
      awaitingExternalConfirmation:
        !bypassConfirmCheck && this.state.emergencyConfig.requireConfirmationForExternal,
    };

    this.state.lastSpokenPhrase = message;
    this.state.lastFeedbackMessage = message;
    this.addLog('error', 'Emergency', `Emergency triggered by ${sourceLabel}. ${hardwareAck ?? ''}`);

    deviceFeedback.feedbackAction('emergency', message, lang);
    deviceFeedback.sendLocalNotification('EasyTalk Emergency Alert', message);
    this.emergencyTriggerHandler?.();
    this.emit();
  }

  public confirmCaregiverNotification(): void {
    // We NEVER claim emergency services have been contacted without a verified integration.
    const hasIntegration = this.state.emergencyConfig.caregiverWebhookConfigured;
    this.state.emergencyAlert.awaitingExternalConfirmation = false;
    if (!hasIntegration) {
      const note =
        'No verified external caregiver/emergency API is configured in this zero-cost browser build. Please call your caregiver or local emergency number directly.';
      this.state.emergencyAlert.hardwareAck = note;
      this.addLog('warning', 'Emergency', note);
    } else {
      const note = `Notification prepared for configured caregiver: ${this.state.emergencyConfig.caregiverContactLabel || 'Caregiver'}. Verify receipt externally.`;
      this.state.emergencyAlert.hardwareAck = note;
      this.addLog('info', 'Emergency', note);
    }
    this.emit();
  }

  public clearEmergency(): void {
    const lang = this.state.settings.language;
    if (this.wsService.isConnected()) {
      this.wsService.sendEmergencySignal({ active: false, buzzer: false, light: false });
    }
    const connectedBle = this.state.devices.find(
      (d) => d.transport === 'ble' && d.status === 'connected' && d.supportsWrite
    );
    if (connectedBle) {
      void this.sendBLECommand(connectedBle.id, 'ALERT:OFF').catch(() => {});
    }
    this.state.emergencyAlert = {
      active: false,
      triggeredBy: null,
      triggeredAt: null,
      message: '',
      hardwareAck: null,
      awaitingExternalConfirmation: false,
    };
    const msg = FEEDBACK_MESSAGES[lang].emergencyCleared;
    this.state.lastFeedbackMessage = msg;
    deviceFeedback.feedbackAction('select', msg, lang);
    this.addLog('info', 'Emergency', 'Emergency alert cleared.');
    this.emit();
  }

  // Custom Cards
  public async addCustomCard(label: string, phrase: string): Promise<void> {
    const cleanLabel = label.trim();
    const cleanPhrase = phrase.trim();
    if (!cleanLabel || !cleanPhrase) return;
    const card: CommunicationCard = {
      id: this.nextId('card'),
      category: 'social',
      iconName: 'phone',
      labels: { 'en-IN': cleanLabel, 'te-IN': cleanLabel, 'hi-IN': cleanLabel },
      phrases: { 'en-IN': cleanPhrase, 'te-IN': cleanPhrase, 'hi-IN': cleanPhrase },
      confirmations: {
        'en-IN': `${cleanLabel} selected.`,
        'te-IN': `${cleanLabel} ఎంచుకున్నారు.`,
        'hi-IN': `${cleanLabel} चुना गया।`,
      },
      custom: true,
    };
    await saveCustomCard(card);
    this.state.customCards = [...this.state.customCards, card];
    this.scanner.setItemCount(this.getAllCards().length);
    this.emit();
  }

  public async removeCustomCard(id: string): Promise<void> {
    await deleteCustomCard(id);
    this.state.customCards = this.state.customCards.filter((c) => c.id !== id);
    this.scanner.setItemCount(this.getAllCards().length);
    this.emit();
  }

  // Clearly Labeled Development Simulator (OFF by default, never confused with real hardware)
  public enableSimulator(): void {
    this.state.simulatorActive = true;
    this.updateSettings({ simulatorEnabled: true });
    this.upsertDevice({
      id: SIMULATOR_DEVICE_ID,
      name: 'ESP32 Test Simulator (Dev Only)',
      transport: 'simulator',
      category: 'esp32',
      status: 'connected',
      batteryLevel: 84,
      lastActivityAt: Date.now(),
      lastEvent: 'Development simulator enabled (no physical hardware)',
      isSimulated: true,
      autoReconnect: false,
      authorizedAt: Date.now(),
      firmwareVersion: 'SIM-1.0',
      supportsBattery: true,
      supportsNotify: true,
      supportsWrite: true,
    });
    this.addLog(
      'warning',
      'Simulator',
      'Development simulator enabled. All events from this device are simulated for testing only.'
    );
    this.emit();
  }

  public disableSimulator(): void {
    this.state.simulatorActive = false;
    this.updateSettings({ simulatorEnabled: false });
    this.state.devices = this.state.devices.filter((d) => d.id !== SIMULATOR_DEVICE_ID);
    this.addLog('info', 'Simulator', 'Development simulator disabled.');
    this.emit();
  }

  public simulateHardwareEvent(kind: 'single' | 'double' | 'long' | 'next' | 'prev' | 'battery-drop' | 'temp'): void {
    if (!this.state.simulatorActive) return;
    const sim = this.state.devices.find((d) => d.id === SIMULATOR_DEVICE_ID);
    if (!sim) return;

    if (kind === 'battery-drop') {
      const nextBat = Math.max(10, (sim.batteryLevel ?? 84) - 7);
      sim.batteryLevel = nextBat;
      sim.lastActivityAt = Date.now();
      sim.lastEvent = `[SIM] Battery reported ${nextBat}%`;
      this.recordSensorEvent(sim.id, sim.name, 'battery', `${nextBat}%`, true);
      this.emit();
      return;
    }

    if (kind === 'temp') {
      const val = `${(26 + Math.random() * 2.5).toFixed(1)}°C`;
      sim.lastActivityAt = Date.now();
      sim.lastEvent = `[SIM] Room temperature ${val}`;
      this.recordSensorEvent(sim.id, sim.name, 'temperature', val, true);
      this.emit();
      return;
    }

    sim.lastActivityAt = Date.now();
    sim.lastEvent = `[SIM] Button ${kind}`;
    this.recordSensorEvent(sim.id, sim.name, 'button', `BTN:${kind.toUpperCase()}`, true);
    this.switchController.handleRawHardwareCode(`BTN:${kind.toUpperCase()}`, 'Simulator');
  }

  public async requestNotifications(): Promise<NotificationPermission | 'unsupported'> {
    const perm = await deviceFeedback.requestNotificationPermission();
    this.state.capabilities = detectBrowserCapabilities();
    this.emit();
    return perm;
  }

  public async clearAllData(): Promise<void> {
    this.bleService.disconnectAll();
    this.wsService.disconnect();
    this.disableSimulator();
    await clearAllConnectData();
    this.state.devices = [];
    this.state.customCards = [];
    this.state.logs = [];
    this.state.sensorEvents = [];
    this.state.switchMappings = { ...DEFAULT_SWITCH_MAPPINGS };
    this.switchController.updateMapping(this.state.switchMappings);
    this.state.emergencyConfig = { ...DEFAULT_EMERGENCY_CONFIG };
    this.addLog('info', 'System', 'Cleared all stored EasyTalk Connect preferences and logs.');
    this.emit();
  }
}

export const deviceManager = new DeviceManager();
