import { useState } from 'react';
import {
  Activity,
  Bluetooth,
  Loader2,
  Send,
  ShieldCheck,
  Unplug,
  Wifi,
} from 'lucide-react';
import type { DeviceManagerSnapshot } from '../../types/deviceTypes';
import type { DeviceManager } from '../../services/deviceManager';
import {
  EASYTALK_BLE_SERVICE_UUID,
  EASYTALK_BUTTON_CHAR_UUID,
  EASYTALK_COMMAND_CHAR_UUID,
} from '../../services/bluetoothService';
import { validateLocalWebSocketUrl } from '../../services/websocketService';
import { DeviceCard } from './DeviceCard';

interface PanelProps {
  snapshot: DeviceManagerSnapshot;
  manager: DeviceManager;
}

export function BluetoothPanel({ snapshot, manager }: PanelProps) {
  const [acceptAll, setAcceptAll] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [commandInput, setCommandInput] = useState('ALERT:ON');

  const bleDevices = snapshot.devices.filter((d) => d.transport === 'ble');

  const handlePair = async () => {
    setShowConsent(false);
    setError(null);
    try {
      await manager.connectBLE(acceptAll);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Bluetooth pairing cancelled or unavailable.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              Bluetooth Low Energy (BLE) Devices
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {snapshot.capabilities.webBluetoothReason}
            </p>
          </div>
          <button
            type="button"
            disabled={!snapshot.capabilities.webBluetooth || snapshot.bleScanning}
            onClick={() => setShowConsent(true)}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {snapshot.bleScanning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bluetooth className="h-4 w-4" />
            )}
            <span>{snapshot.bleScanning ? 'Waiting for Picker...' : 'Scan & Pair BLE Device'}</span>
          </button>
        </div>

        <label className="mt-4 flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={acceptAll}
            onChange={(e) => setAcceptAll(e.target.checked)}
            className="h-4 w-4 rounded accent-teal-600"
          />
          <span>Show all nearby BLE devices (use only if your switch does not advertise “EasyTalk” or “ESP32”)</span>
        </label>

        {error && (
          <p className="mt-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-sm text-amber-900 dark:text-amber-200">
            {error}
          </p>
        )}

        <div className="mt-5 grid gap-3 border-t border-slate-100 dark:border-slate-800 pt-4 text-xs text-slate-600 dark:text-slate-400 md:grid-cols-3">
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">Service UUID</p>
            <p className="mt-0.5 break-all font-mono">{EASYTALK_BLE_SERVICE_UUID}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">Button Notify UUID</p>
            <p className="mt-0.5 break-all font-mono">{EASYTALK_BUTTON_CHAR_UUID}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">Command Write UUID</p>
            <p className="mt-0.5 break-all font-mono">{EASYTALK_COMMAND_CHAR_UUID}</p>
          </div>
        </div>
      </div>

      {/* Explicit user permission confirmation before invoking Web Bluetooth dialog */}
      {showConsent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-teal-600 dark:text-teal-400" />
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                Confirm Bluetooth Pairing
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              EasyTalk Connect will open your browser’s Bluetooth picker so you can explicitly choose
              one compatible assistive switch or ESP32 controller. No unknown devices are connected
              automatically.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowConsent(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handlePair()}
                className="min-h-[44px] rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 cursor-pointer"
              >
                Continue to Picker
              </button>
            </div>
          </div>
        </div>
      )}

      {bleDevices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-8 text-center">
          <Bluetooth className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
            No real BLE devices paired yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Power on your ESP32 or Bluetooth switch, then click “Scan & Pair BLE Device”. No fake
            devices are listed here.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {bleDevices.map((d) => (
              <DeviceCard
                key={d.id}
                device={d}
                onConnect={(id) => void manager.reconnectDevice(id).catch((e) => setError(String(e)))}
                onDisconnect={(id) => manager.disconnectDevice(id)}
                onForget={(id) => void manager.forgetDevice(id)}
                onRefreshBattery={(id) => void manager.refreshBLEBattery(id)}
                onSendCommand={(id, cmd) =>
                  void manager.sendBLECommand(id, cmd).catch((e) => setError(String(e)))
                }
              />
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Send Custom BLE Command
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder="ALERT:ON, ALERT:OFF, LIGHT:ON"
                className="min-h-[44px] flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono text-sm text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  const connected = bleDevices.find((d) => d.status === 'connected');
                  if (!connected) {
                    setError('Connect a BLE device first before sending commands.');
                    return;
                  }
                  void manager.sendBLECommand(connected.id, commandInput).catch((e) => setError(String(e)));
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>Send Command</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function WifiPanel({ snapshot, manager }: PanelProps) {
  const [endpoint, setEndpoint] = useState(snapshot.settings.wsDefaultEndpoint);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const validation = validateLocalWebSocketUrl(endpoint);
  const diag = snapshot.wsDiagnostics;
  const isConnected = diag.state === 'connected';

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid WebSocket URL.');
      return;
    }
    setConnecting(true);
    try {
      await manager.connectWebSocket(endpoint);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed.');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              Wi-Fi / ESP32 Local Gateway
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Connect to an ESP32 WebSocket server on your private local network (LAN only). Do not
              expose devices directly to the public internet.
            </p>
          </div>
          <span
            className={`text-sm font-semibold capitalize ${
              isConnected
                ? 'text-teal-700 dark:text-teal-300'
                : diag.state === 'error'
                  ? 'text-red-700 dark:text-red-300'
                  : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {diag.state}
          </span>
        </div>

        <form onSubmit={handleConnect} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            placeholder="ws://192.168.4.1:81"
            className="min-h-[48px] flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 font-mono text-sm text-slate-900 dark:text-slate-100"
          />
          {!isConnected ? (
            <button
              type="submit"
              disabled={connecting}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wifi className="h-4 w-4" />}
              <span>{connecting ? 'Connecting...' : 'Connect ESP32'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => manager.disconnectWebSocket()}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Unplug className="h-4 w-4" />
              <span>Disconnect</span>
            </button>
          )}
        </form>

        {validation.warning && (
          <p className="mt-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
            {validation.warning}
          </p>
        )}

        {(error || diag.lastError) && (
          <p className="mt-3 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-800 dark:text-red-200">
            {error || diag.lastError}
          </p>
        )}
      </div>

      {/* Diagnostics */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Connection Diagnostics
            </h3>
          </div>
          <button
            type="button"
            disabled={!isConnected}
            onClick={() => manager.pingWebSocket()}
            className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            Send Ping
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Status</p>
            <p className="mt-1 text-base font-semibold capitalize text-slate-900 dark:text-slate-100">
              {diag.state}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Round-Trip Time</p>
            <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {diag.rttMs !== null ? `${diag.rttMs} ms` : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Messages Sent</p>
            <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {diag.messagesSent}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Messages Received</p>
            <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {diag.messagesReceived}
            </p>
          </div>
        </div>
      </div>

      {/* Sensor & Event Stream */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Received Device & Sensor Events
        </h3>
        {snapshot.sensorEvents.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            No sensor or button events received yet. Connect an ESP32 device or enable the
            Development Simulator in Device Settings to test event flow.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-4 font-medium">Time</th>
                  <th className="py-2 pr-4 font-medium">Device</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 font-medium">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {snapshot.sensorEvents.slice(0, 12).map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-800 dark:text-slate-200">
                      {ev.deviceName}
                      {ev.simulated ? ' (SIM)' : ''}
                    </td>
                    <td className="py-2.5 pr-4 capitalize text-slate-600 dark:text-slate-300">
                      {ev.sensorType}
                    </td>
                    <td className="py-2.5 font-mono text-xs text-slate-900 dark:text-slate-100">
                      {ev.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
