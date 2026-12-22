import type { ConnectionState, SmartHomeCommandResult } from '../types/deviceTypes';

export interface WebSocketValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
  normalizedUrl?: string;
}

export function validateLocalWebSocketUrl(raw: string): WebSocketValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a WebSocket endpoint URL (e.g. ws://192.168.4.1:81).' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Invalid URL format. Expected ws://192.168.x.x:81 or wss://local-gateway.local:8443.' };
  }

  if (parsed.protocol !== 'ws:' && parsed.protocol !== 'wss:') {
    return { valid: false, error: 'Only ws:// and wss:// protocols are permitted.' };
  }

  const host = parsed.hostname.toLowerCase();
  const isLocalHost =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.lan');

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  let isPrivateIpv4 = false;
  if (ipv4Match) {
    const [a, b, c, d] = ipv4Match.slice(1).map(Number);
    const validOctets = [a, b, c, d].every((n) => n >= 0 && n <= 255);
    if (!validOctets) {
      return { valid: false, error: 'Invalid IPv4 address in WebSocket URL.' };
    }
    isPrivateIpv4 =
      a === 10 ||
      a === 127 ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31);
  }

  if (parsed.protocol === 'ws:' && !isLocalHost && !isPrivateIpv4) {
    return {
      valid: false,
      error:
        'Unencrypted ws:// connections are restricted to private local-network addresses (192.168.x.x, 10.x.x.x, 172.16–31.x.x, localhost, or .local). Do not expose ESP32 devices directly to the public internet.',
    };
  }

  let warning: string | undefined;
  if (
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    parsed.protocol === 'ws:'
  ) {
    warning =
      'This app is loaded over HTTPS. Some browsers block ws:// connections to LAN IPs (mixed content). Use wss:// with a local TLS certificate, or run EasyTalk locally on http://localhost:3000.';
  }

  return {
    valid: true,
    warning,
    normalizedUrl: parsed.toString(),
  };
}

export interface WebSocketCallbacks {
  onStateChange: (state: ConnectionState, info?: { error?: string; rttMs?: number }) => void;
  onSensorEvent: (payload: {
    sensorType: 'button' | 'battery' | 'motion' | 'temperature' | 'door' | 'emergency' | 'status';
    value: string;
  }) => void;
  onCommandAck: (result: SmartHomeCommandResult) => void;
  onLog: (level: 'info' | 'success' | 'warning' | 'error', message: string) => void;
}

interface PendingAck {
  timer: number;
  deviceId: string;
  command: SmartHomeCommandResult['command'];
  resolve: (result: SmartHomeCommandResult) => void;
}

export class WebSocketService {
  private ws: WebSocket | null = null;
  private callbacks: WebSocketCallbacks;
  private state: ConnectionState = 'disconnected';
  private endpoint = '';
  private connectTimer: number | null = null;
  private pingTimer: number | null = null;
  private lastPingSentAt: number | null = null;
  private lastRttMs: number | null = null;
  private lastError: string | null = null;
  private messagesSent = 0;
  private messagesReceived = 0;
  private pendingAcks = new Map<string, PendingAck>();
  private reqCounter = 0;

  constructor(callbacks: WebSocketCallbacks) {
    this.callbacks = callbacks;
  }

  public getDiagnostics() {
    return {
      endpoint: this.endpoint,
      state: this.state,
      rttMs: this.lastRttMs,
      lastPingAt: this.lastPingSentAt,
      lastError: this.lastError,
      messagesSent: this.messagesSent,
      messagesReceived: this.messagesReceived,
    };
  }

  public isConnected(): boolean {
    return this.state === 'connected' && this.ws?.readyState === WebSocket.OPEN;
  }

  public connect(rawUrl: string, timeoutMs = 6000): Promise<void> {
    const validation = validateLocalWebSocketUrl(rawUrl);
    if (!validation.valid || !validation.normalizedUrl) {
      this.lastError = validation.error ?? 'Invalid WebSocket URL';
      this.callbacks.onStateChange('error', { error: this.lastError });
      return Promise.reject(new Error(this.lastError));
    }

    if (validation.warning) {
      this.callbacks.onLog('warning', validation.warning);
    }

    this.disconnect(true);
    this.endpoint = validation.normalizedUrl;
    this.state = 'connecting';
    this.lastError = null;
    this.callbacks.onStateChange('connecting');
    this.callbacks.onLog('info', `Connecting to local ESP32 gateway at ${this.endpoint}...`);

    return new Promise((resolve, reject) => {
      let settled = false;

      let socket: WebSocket;
      try {
        socket = new WebSocket(this.endpoint);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Browser refused to open the WebSocket connection (check HTTPS mixed-content policy).';
        this.state = 'error';
        this.lastError = msg;
        this.callbacks.onStateChange('error', { error: msg });
        this.callbacks.onLog('error', `WebSocket creation failed: ${msg}`);
        reject(new Error(msg));
        return;
      }

      this.ws = socket;

      this.connectTimer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          this.lastError = `Connection timed out after ${Math.round(timeoutMs / 1000)}s.`;
          this.state = 'error';
          this.callbacks.onStateChange('error', { error: this.lastError });
          this.callbacks.onLog('error', this.lastError);
          try {
            socket.close();
          } catch {
            // Ignore
          }
          reject(new Error(this.lastError));
        }
      }, timeoutMs);

      socket.onopen = () => {
        if (this.connectTimer) {
          window.clearTimeout(this.connectTimer);
          this.connectTimer = null;
        }
        settled = true;
        this.state = 'connected';
        this.lastError = null;
        this.callbacks.onStateChange('connected');
        this.callbacks.onLog('success', `Connected to ESP32 Wi-Fi gateway at ${this.endpoint}.`);
        this.startKeepalive();
        this.sendPing();
        resolve();
      };

      socket.onmessage = (event) => {
        this.messagesReceived += 1;
        this.handleIncomingMessage(String(event.data ?? ''));
      };

      socket.onerror = () => {
        if (!settled) {
          settled = true;
          if (this.connectTimer) {
            window.clearTimeout(this.connectTimer);
            this.connectTimer = null;
          }
          this.state = 'error';
          this.lastError =
            'Unable to reach the ESP32 WebSocket endpoint. Verify device power, local Wi-Fi network, and CORS/TLS settings.';
          this.callbacks.onStateChange('error', { error: this.lastError });
          this.callbacks.onLog('error', this.lastError);
          reject(new Error(this.lastError));
        }
      };

      socket.onclose = (ev) => {
        this.stopKeepalive();
        this.rejectPendingAcks('Gateway disconnected before sending confirmation.');
        if (this.connectTimer) {
          window.clearTimeout(this.connectTimer);
          this.connectTimer = null;
        }
        if (this.state === 'connected') {
          this.state = 'disconnected';
          this.callbacks.onStateChange('disconnected', {
            error: ev.reason || undefined,
          });
          this.callbacks.onLog(
            'warning',
            `WebSocket closed (code ${ev.code}${ev.reason ? `: ${ev.reason}` : ''}).`
          );
        } else if (!settled) {
          settled = true;
          this.state = 'error';
          this.lastError = `Connection closed before opening (code ${ev.code}).`;
          this.callbacks.onStateChange('error', { error: this.lastError });
          reject(new Error(this.lastError));
        }
      };
    });
  }

  private startKeepalive(): void {
    this.stopKeepalive();
    this.pingTimer = window.setInterval(() => {
      if (this.isConnected()) {
        this.sendPing();
      }
    }, 15000);
  }

  private stopKeepalive(): void {
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  public sendPing(): void {
    if (!this.isConnected() || !this.ws) return;
    this.lastPingSentAt = Date.now();
    this.safeSend({ type: 'ping', ts: this.lastPingSentAt });
  }

  private safeSend(payload: Record<string, unknown>): boolean {
    if (!this.isConnected() || !this.ws) return false;
    try {
      this.ws.send(JSON.stringify(payload));
      this.messagesSent += 1;
      return true;
    } catch {
      return false;
    }
  }

  private handleIncomingMessage(raw: string): void {
    if (!raw || raw.length > 4096) return;
    let parsed: Record<string, unknown>;
    try {
      const val = JSON.parse(raw) as unknown;
      if (!val || typeof val !== 'object' || Array.isArray(val)) return;
      parsed = val as Record<string, unknown>;
    } catch {
      this.callbacks.onSensorEvent({ sensorType: 'status', value: raw.slice(0, 120) });
      return;
    }

    const type = typeof parsed.type === 'string' ? parsed.type : '';

    if (type === 'pong') {
      const ts = typeof parsed.ts === 'number' ? parsed.ts : this.lastPingSentAt;
      if (ts) {
        this.lastRttMs = Math.max(1, Date.now() - ts);
        this.callbacks.onStateChange('connected', { rttMs: this.lastRttMs });
      }
      return;
    }

    if (type === 'ack') {
      const requestId = typeof parsed.requestId === 'string' ? parsed.requestId : '';
      const ok = Boolean(parsed.ok);
      const deviceId = typeof parsed.deviceId === 'string' ? parsed.deviceId : 'unknown';
      const reportedStateRaw = typeof parsed.state === 'string' ? parsed.state : undefined;
      const reportedState =
        reportedStateRaw === 'on' ||
        reportedStateRaw === 'off' ||
        reportedStateRaw === 'active'
          ? reportedStateRaw
          : undefined;
      const message =
        typeof parsed.message === 'string'
          ? parsed.message.slice(0, 180)
          : ok
            ? `Device reported ${reportedState ?? 'OK'}.`
            : 'Device rejected the command.';

      const pending = this.pendingAcks.get(requestId);
      const result: SmartHomeCommandResult = {
        ok,
        deviceId,
        command: pending?.command ?? 'toggle',
        reportedState,
        message,
        verifiedAt: Date.now(),
        simulated: false,
      };

      if (pending) {
        window.clearTimeout(pending.timer);
        this.pendingAcks.delete(requestId);
        pending.resolve(result);
      }
      this.callbacks.onCommandAck(result);
      return;
    }

    if (type === 'button' || type === 'emergency' || type === 'sensor') {
      const sensorType =
        type === 'emergency'
          ? 'emergency'
          : type === 'button'
            ? 'button'
            : typeof parsed.sensor === 'string' &&
                ['motion', 'temperature', 'door', 'battery', 'status'].includes(parsed.sensor)
              ? (parsed.sensor as 'motion' | 'temperature' | 'door' | 'battery' | 'status')
              : 'status';

      const value =
        typeof parsed.value === 'string' || typeof parsed.value === 'number'
          ? String(parsed.value).slice(0, 80)
          : type === 'emergency'
            ? 'EMERGENCY_TRIGGERED'
            : 'event';

      this.callbacks.onSensorEvent({ sensorType, value });
    }
  }

  public sendDeviceCommand(
    deviceId: string,
    command: SmartHomeCommandResult['command'],
    timeoutMs = 5000
  ): Promise<SmartHomeCommandResult> {
    if (!this.isConnected()) {
      return Promise.resolve({
        ok: false,
        deviceId,
        command,
        message: 'No live WebSocket gateway connected. Command was not sent.',
        verifiedAt: Date.now(),
        simulated: false,
      });
    }

    if (!/^[a-zA-Z0-9_-]{1,48}$/.test(deviceId)) {
      return Promise.resolve({
        ok: false,
        deviceId,
        command,
        message: 'Invalid target device identifier.',
        verifiedAt: Date.now(),
        simulated: false,
      });
    }

    const requestId = `req-${Date.now()}-${++this.reqCounter}`;
    return new Promise((resolve) => {
      const timer = window.setTimeout(() => {
        this.pendingAcks.delete(requestId);
        resolve({
          ok: false,
          deviceId,
          command,
          message: `Timed out waiting for hardware confirmation from "${deviceId}".`,
          verifiedAt: Date.now(),
          simulated: false,
        });
      }, timeoutMs);

      this.pendingAcks.set(requestId, { timer, deviceId, command, resolve });
      const sent = this.safeSend({
        type: 'command',
        requestId,
        deviceId,
        action: command,
      });

      if (!sent) {
        window.clearTimeout(timer);
        this.pendingAcks.delete(requestId);
        resolve({
          ok: false,
          deviceId,
          command,
          message: 'Failed to transmit command over WebSocket.',
          verifiedAt: Date.now(),
          simulated: false,
        });
      }
    });
  }

  public sendEmergencySignal(payload: {
    buzzer: boolean;
    light: boolean;
    active: boolean;
  }): boolean {
    return this.safeSend({
      type: 'emergency',
      active: payload.active,
      buzzer: payload.buzzer,
      warningLight: payload.light,
      ts: Date.now(),
    });
  }

  private rejectPendingAcks(reason: string): void {
    for (const [key, pending] of this.pendingAcks.entries()) {
      window.clearTimeout(pending.timer);
      pending.resolve({
        ok: false,
        deviceId: pending.deviceId,
        command: pending.command,
        message: reason,
        verifiedAt: Date.now(),
        simulated: false,
      });
      this.pendingAcks.delete(key);
    }
  }

  public disconnect(silent = false): void {
    this.stopKeepalive();
    if (this.connectTimer) {
      window.clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    this.rejectPendingAcks('Disconnected by user.');
    if (this.ws) {
      try {
        this.ws.close(1000, 'User disconnected');
      } catch {
        // Ignore
      }
      this.ws = null;
    }
    this.state = 'disconnected';
    if (!silent) {
      this.callbacks.onStateChange('disconnected');
      this.callbacks.onLog('info', 'Disconnected from ESP32 WebSocket gateway.');
    }
  }
}
