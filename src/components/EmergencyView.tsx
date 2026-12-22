import { useState } from 'react';
import { AlertTriangle, BellOff, CheckCircle2, ShieldAlert, Volume2 } from 'lucide-react';
import type { DeviceManagerSnapshot } from '../types/deviceTypes';
import type { DeviceManager } from '../services/deviceManager';

interface Props {
  snapshot: DeviceManagerSnapshot;
  manager: DeviceManager;
}

export function EmergencyView({ snapshot, manager }: Props) {
  const [confirmArm, setConfirmArm] = useState(false);
  const lang = snapshot.settings.language;
  const { emergencyAlert, emergencyConfig } = snapshot;

  return (
    <div className="space-y-6">
      {emergencyAlert.active && (
        <div
          role="alert"
          className="rounded-3xl border-2 border-red-600 bg-red-600 p-6 text-white shadow-lg"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <AlertTriangle className="h-9 w-9 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-2xl font-bold">
                  Emergency Alert Active
                </h2>
                <p className="mt-1 text-lg font-medium">{emergencyAlert.message}</p>
                <p className="mt-2 text-sm text-red-100">
                  Triggered by {emergencyAlert.triggeredBy} ·{' '}
                  {emergencyAlert.triggeredAt
                    ? new Date(emergencyAlert.triggeredAt).toLocaleTimeString()
                    : ''}
                </p>
                {emergencyAlert.hardwareAck && (
                  <p className="mt-2 rounded-xl bg-red-700/70 px-3.5 py-2 text-sm text-white">
                    {emergencyAlert.hardwareAck}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => manager.speakPhrase(emergencyAlert.message, 'Emergency Repeat')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
                <span>Repeat Loudly</span>
              </button>
              <button
                type="button"
                onClick={() => manager.clearEmergency()}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/60 bg-red-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800 cursor-pointer"
              >
                <BellOff className="h-4 w-4" />
                <span>Clear Alert</span>
              </button>
            </div>
          </div>

          {emergencyAlert.awaitingExternalConfirmation && (
            <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-red-800/80 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-red-50">
                External caregiver notification requires explicit confirmation. EasyTalk will never
                claim emergency services were contacted without a verified integration.
              </p>
              <button
                type="button"
                onClick={() => manager.confirmCaregiverNotification()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Confirm Caregiver Notice</span>
              </button>
            </div>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              Emergency Assistance
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Trigger an immediate on-screen alert, spoken emergency phrase in {lang}, vibration
              pattern, and optional warning LED/buzzer on connected ESP32 hardware.
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Emergency Message ({lang})
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {emergencyConfig.customEmergencyMessage[lang]}
          </p>
        </div>

        <div className="mt-6">
          {!confirmArm ? (
            <button
              type="button"
              onClick={() => setConfirmArm(true)}
              className="inline-flex min-h-[68px] w-full items-center justify-center gap-3 rounded-2xl bg-red-600 px-6 text-lg font-bold text-white hover:bg-red-700 transition-colors cursor-pointer"
            >
              <AlertTriangle className="h-6 w-6" />
              <span>Activate Emergency Alert</span>
            </button>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setConfirmArm(false);
                  manager.activateEmergency('On-Screen Emergency Button', false);
                }}
                className="inline-flex min-h-[60px] flex-1 items-center justify-center gap-2 rounded-2xl bg-red-600 px-6 text-base font-bold text-white hover:bg-red-700 cursor-pointer"
              >
                <AlertTriangle className="h-5 w-5" />
                <span>Confirm Emergency Now</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmArm(false)}
                className="min-h-[60px] rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-6 text-base font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        <p className="mt-5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Safety note: Accidental triggers are protected by a two-step confirmation on touch and a
          configurable long-press hold delay on physical switches. This browser application cannot
          automatically dial emergency services without a verified native integration.
        </p>
      </div>
    </div>
  );
}
