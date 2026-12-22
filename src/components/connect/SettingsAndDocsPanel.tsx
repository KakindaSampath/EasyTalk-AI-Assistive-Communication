import { useState } from 'react';
import {
  Bell,
  Copy,
  Check,
  Cpu,
  FlaskConical,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type { DeviceManagerSnapshot } from '../../types/deviceTypes';
import type { DeviceManager } from '../../services/deviceManager';
import {
  COMPATIBILITY_ROWS,
  ESP32_FIRMWARE_SNIPPET,
  WIRING_ROWS,
} from '../../data/esp32Resources';

interface Props {
  snapshot: DeviceManagerSnapshot;
  manager: DeviceManager;
}

export function SettingsAndDocsPanel({ snapshot, manager }: Props) {
  const { settings, capabilities } = snapshot;
  const [copied, setCopied] = useState(false);

  const handleCopyFirmware = async () => {
    try {
      await navigator.clipboard.writeText(ESP32_FIRMWARE_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  return (
    <div className="space-y-6">
      {/* Device & Accessibility Preferences */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
          Device & Accessibility Settings
        </h2>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 text-sm text-slate-800 dark:text-slate-100 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.vibrationEnabled}
              onChange={(e) => manager.updateSettings({ vibrationEnabled: e.target.checked })}
              className="h-4 w-4 accent-teal-600"
            />
            <span>Mobile vibration feedback ({capabilities.vibration ? 'supported' : 'not supported on this device'})</span>
          </label>
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 text-sm text-slate-800 dark:text-slate-100 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.audioTonesEnabled}
              onChange={(e) => manager.updateSettings({ audioTonesEnabled: e.target.checked })}
              className="h-4 w-4 accent-teal-600"
            />
            <span>Tactile confirmation audio beeps</span>
          </label>
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 text-sm text-slate-800 dark:text-slate-100 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.bleAutoReconnect}
              onChange={(e) => manager.updateSettings({ bleAutoReconnect: e.target.checked })}
              className="h-4 w-4 accent-teal-600"
            />
            <span>Auto-reconnect BLE devices on drop (up to 3 tries)</span>
          </label>
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 text-sm text-slate-800 dark:text-slate-100 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.highContrast}
              onChange={(e) => manager.updateSettings({ highContrast: e.target.checked })}
              className="h-4 w-4 accent-teal-600"
            />
            <span>High-contrast visual mode</span>
          </label>
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 text-sm text-slate-800 dark:text-slate-100 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.largeText}
              onChange={(e) => manager.updateSettings({ largeText: e.target.checked })}
              className="h-4 w-4 accent-teal-600"
            />
            <span>Extra-large card typography</span>
          </label>
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 text-sm text-slate-800 dark:text-slate-100 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.blindModeAnnouncements}
              onChange={(e) =>
                manager.updateSettings({ blindModeAnnouncements: e.target.checked })
              }
              className="h-4 w-4 accent-teal-600"
            />
            <span>Spoken announcements during card focus/scan</span>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 dark:border-slate-800 pt-5">
          <button
            type="button"
            onClick={() => void manager.requestNotifications()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Bell className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <span>
              Notifications: {capabilities.notificationPermission}
            </span>
          </button>
          <button
            type="button"
            onClick={() => void manager.clearAllData()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/30 px-4 text-sm font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear Stored Connect Data</span>
          </button>
        </div>
      </div>

      {/* Clearly Separated Development Simulator */}
      <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <FlaskConical className="h-6 w-6 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-lg font-bold text-amber-950 dark:text-amber-100">
                Development Simulator (Testing Only — Not Real Hardware)
              </h3>
              <p className="mt-1 text-sm text-amber-900/90 dark:text-amber-200/90">
                No ESP32 or Bluetooth switch on your desk right now? Enable this isolated simulator
                to test button events, smart-home ACK responses, battery updates, and scanning. All
                simulated events are explicitly tagged “(SIM)”.
              </p>
            </div>
          </div>
          {!snapshot.simulatorActive ? (
            <button
              type="button"
              onClick={() => manager.enableSimulator()}
              className="min-h-[44px] rounded-xl bg-amber-600 px-5 text-sm font-semibold text-white hover:bg-amber-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Enable Simulator
            </button>
          ) : (
            <button
              type="button"
              onClick={() => manager.disableSimulator()}
              className="min-h-[44px] rounded-xl border border-amber-700 bg-white dark:bg-slate-900 px-5 text-sm font-semibold text-amber-800 dark:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Disable Simulator
            </button>
          )}
        </div>

        {snapshot.simulatorActive && (
          <div className="mt-5 flex flex-wrap gap-2 border-t border-amber-200 dark:border-amber-800/70 pt-4">
            {(
              [
                ['single', 'Sim Single Press'],
                ['double', 'Sim Double Press'],
                ['long', 'Sim Emergency Long Press'],
                ['prev', 'Sim Prev Button'],
                ['next', 'Sim Next Button'],
                ['battery-drop', 'Sim Battery -7%'],
                ['temp', 'Sim Temp Sensor'],
              ] as const
            ).map(([evt, label]) => (
              <button
                key={evt}
                type="button"
                onClick={() => manager.simulateHardwareEvent(evt)}
                className="min-h-[40px] rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 px-3.5 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Browser Compatibility & Mobile vs Native Distinction */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-center gap-2.5">
          <Smartphone className="h-5 w-5 text-sky-600 dark:text-sky-400" />
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
            Browser Compatibility & Mobile Limitations
          </h3>
        </div>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {capabilities.platformNote}
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Browser / Platform</th>
                <th className="py-2.5 pr-4 font-semibold">Web Bluetooth</th>
                <th className="py-2.5 pr-4 font-semibold">Wi-Fi WS</th>
                <th className="py-2.5 pr-4 font-semibold">Speech TTS</th>
                <th className="py-2.5 font-semibold">PWA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {COMPATIBILITY_ROWS.map((row) => (
                <tr key={row.browser}>
                  <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100">{row.browser}</td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{row.ble}</td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{row.ws}</td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{row.speech}</td>
                  <td className="py-3 text-slate-600 dark:text-slate-300">{row.pwa}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Features requiring a native Android/iOS app: background BLE switch listening when screen
          is locked, automatic direct emergency calling/SMS, system-level accessibility switch
          injection across other apps, and guaranteed continuous device wake-locks.
        </p>
      </div>

      {/* ESP32 Wiring & Firmware Docs */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
              ESP32 Wiring & Firmware Reference
            </h3>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyFirmware()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4 text-teal-600" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </button>
        </div>

        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Full Arduino sketch included in <code className="font-mono text-xs">/esp32/easytalk_esp32_ble_wifi.ino</code>,
          detailed setup guide in <code className="font-mono text-xs">/docs/ESP32_INTEGRATION.md</code>, and
          testing checklist in <code className="font-mono text-xs">/docs/TESTING_AND_COMPATIBILITY.md</code>.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-4 font-semibold">Component</th>
                <th className="py-2 pr-4 font-semibold">ESP32 Pin</th>
                <th className="py-2 font-semibold">Connection Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {WIRING_ROWS.map((w) => (
                <tr key={w.pin}>
                  <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">{w.part}</td>
                  <td className="py-2.5 pr-4 font-mono text-teal-700 dark:text-teal-300">{w.pin}</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-300">{w.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200">
          {ESP32_FIRMWARE_SNIPPET}
        </pre>
      </div>
    </div>
  );
}
