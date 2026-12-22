import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, XCircle } from 'lucide-react';
import type { DeviceManagerSnapshot, SupportedLanguage } from '../../types/deviceTypes';
import type { DeviceManager } from '../../services/deviceManager';
import { SmartHomeIcon } from '../CardIcon';

interface PanelProps {
  snapshot: DeviceManagerSnapshot;
  manager: DeviceManager;
}

export function SmartHomePanel({ snapshot, manager }: PanelProps) {
  const lang = snapshot.settings.language;
  const wsConnected = snapshot.wsDiagnostics.state === 'connected';
  const simActive = snapshot.simulatorActive;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              Smart Environment Control
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Commands are transmitted over your configured local ESP32 WebSocket gateway. EasyTalk
              only marks a device changed after receiving an explicit hardware confirmation.
            </p>
          </div>
          <div className="text-sm font-semibold shrink-0">
            {wsConnected ? (
              <span className="text-teal-700 dark:text-teal-300">Gateway Connected (Real)</span>
            ) : simActive ? (
              <span className="text-amber-700 dark:text-amber-300">Simulator Active (Dev Only)</span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">Gateway Offline</span>
            )}
          </div>
        </div>

        {!wsConnected && !simActive && (
          <p className="mt-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-sm text-amber-900 dark:text-amber-200">
            No local smart-home gateway is connected. Attempting to toggle a device will report the
            real failure instead of faking success. Connect an ESP32 in the Wi-Fi Devices tab (or
            enable the Development Simulator in Device Settings).
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {snapshot.smartHomeDevices.map((device) => (
          <article
            key={device.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      device.state === 'on' || device.state === 'active'
                        ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <SmartHomeIcon type={device.type} className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                      {device.name[lang]}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {device.room} · State:{' '}
                      <span className="font-semibold capitalize text-slate-700 dark:text-slate-200">
                        {device.state}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {device.lastResponse && !device.error && (
                <p className="mt-3 flex items-start gap-2 text-xs text-teal-700 dark:text-teal-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{device.lastResponse}</span>
                </p>
              )}

              {device.error && (
                <p className="mt-3 flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
                  <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{device.error}</span>
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
              {device.type === 'doorbell' || device.type === 'alarm' ? (
                <>
                  <button
                    type="button"
                    disabled={device.pending}
                    onClick={() => void manager.sendSmartHomeCommand(device.id, 'trigger')}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
                  >
                    {device.pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Trigger</span>
                  </button>
                  <button
                    type="button"
                    disabled={device.pending}
                    onClick={() => void manager.sendSmartHomeCommand(device.id, 'silence')}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
                  >
                    Silence
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={device.pending}
                    onClick={() => void manager.sendSmartHomeCommand(device.id, 'on')}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
                  >
                    {device.pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Turn On</span>
                  </button>
                  <button
                    type="button"
                    disabled={device.pending}
                    onClick={() => void manager.sendSmartHomeCommand(device.id, 'off')}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
                  >
                    Turn Off
                  </button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function EmergencyHardwarePanel({ snapshot, manager }: PanelProps) {
  const cfg = snapshot.emergencyConfig;

  const updateMsg = (lang: SupportedLanguage, value: string) => {
    manager.updateEmergencyConfig({
      customEmergencyMessage: {
        ...cfg.customEmergencyMessage,
        [lang]: value,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-6 w-6 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              Emergency Hardware Configuration
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Configure how EasyTalk interacts with a physical SOS switch (ESP32 GPIO 5 or BLE
              long-press), local buzzer (GPIO 15), and warning LED (GPIO 2). External notifications
              always require confirmation.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3 text-sm text-slate-800 dark:text-slate-100">
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.hardwareAlertEnabled}
              onChange={(e) =>
                manager.updateEmergencyConfig({ hardwareAlertEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-red-600"
            />
            <span>Send alert command to connected BLE / Wi-Fi emergency hardware</span>
          </label>
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.buzzerEnabled}
              onChange={(e) => manager.updateEmergencyConfig({ buzzerEnabled: e.target.checked })}
              className="h-4 w-4 accent-red-600"
            />
            <span>Enable physical buzzer output on ESP32 (GPIO 15)</span>
          </label>
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.warningLightEnabled}
              onChange={(e) =>
                manager.updateEmergencyConfig({ warningLightEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-red-600"
            />
            <span>Enable physical warning LED on ESP32 (GPIO 2)</span>
          </label>
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.requireConfirmationForExternal}
              onChange={(e) =>
                manager.updateEmergencyConfig({
                  requireConfirmationForExternal: e.target.checked,
                })
              }
              className="h-4 w-4 accent-red-600"
            />
            <span>Require explicit user confirmation before any external caregiver alert</span>
          </label>
        </div>

        <div className="mt-6 grid gap-4 border-t border-slate-100 dark:border-slate-800 pt-5 md:grid-cols-3">
          {([
            ['en-IN', 'Emergency Message (English)'],
            ['te-IN', 'Emergency Message (Telugu)'],
            ['hi-IN', 'Emergency Message (Hindi)'],
          ] as const).map(([code, label]) => (
            <div key={code}>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {label}
              </label>
              <textarea
                rows={2}
                value={cfg.customEmergencyMessage[code]}
                onChange={(e) => updateMsg(code, e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-5">
          <p className="max-w-xl text-xs text-slate-500 dark:text-slate-400">
            Zero-cost browser scope: No paid SMS or emergency call API is wired. EasyTalk will never
            claim emergency services were contacted without a verified integration.
          </p>
          <button
            type="button"
            onClick={() => manager.activateEmergency('Emergency Hardware Test', false)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
          >
            <AlertTriangle className="h-4 w-4" />
            <span>Test Local Emergency Alert</span>
          </button>
        </div>
      </div>
    </div>
  );
}
