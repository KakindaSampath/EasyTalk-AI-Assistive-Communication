import {
  ArrowLeft,
  ArrowRight,
  Gamepad2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
} from 'lucide-react';
import type {
  CommunicationCard,
  DeviceManagerSnapshot,
  SwitchActionType,
} from '../../types/deviceTypes';
import type { DeviceManager } from '../../services/deviceManager';

interface PanelProps {
  snapshot: DeviceManagerSnapshot;
  manager: DeviceManager;
  cards: CommunicationCard[];
}

const ACTION_OPTIONS: { value: SwitchActionType; label: string }[] = [
  { value: 'select', label: 'Select & Speak Card' },
  { value: 'repeat', label: 'Repeat Last Speech' },
  { value: 'next', label: 'Next Card' },
  { value: 'prev', label: 'Previous Card' },
  { value: 'toggle_scan', label: 'Pause / Resume Scan' },
  { value: 'emergency', label: 'Emergency Assistance' },
];

export function SwitchControlPanel({ snapshot, manager }: PanelProps) {
  const m = snapshot.switchMappings;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-center gap-3">
          <Gamepad2 className="h-5 w-5 text-teal-600 dark:text-teal-400" />
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
            Physical Switch Action Mapping
          </h2>
        </div>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          Customize how connected Bluetooth buttons, ESP32 switches, or keyboard Space/Arrow keys
          control EasyTalk. Emergency actions use a safe hold delay to prevent accidental presses.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {([
            ['single', 'Single Press (or Space)'],
            ['double', 'Double Press'],
            ['long', 'Long Press (Hold)'],
            ['prev', 'Button 2: Previous (←)'],
            ['next', 'Button 2: Next (→)'],
          ] as const).map(([key, title]) => (
            <div key={key} className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4">
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                {title}
              </label>
              <select
                value={m[key]}
                onChange={(e) =>
                  manager.updateSwitchMappings({ [key]: e.target.value as SwitchActionType })
                }
                className="mt-2 min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {ACTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-5 border-t border-slate-100 dark:border-slate-800 pt-5 md:grid-cols-2">
          <div>
            <label className="flex justify-between text-sm font-medium text-slate-700 dark:text-slate-300">
              <span>Double-Press Window</span>
              <span className="font-mono tabular-nums">{m.doublePressWindowMs} ms</span>
            </label>
            <input
              type="range"
              min="250"
              max="700"
              step="10"
              value={m.doublePressWindowMs}
              onChange={(e) =>
                manager.updateSwitchMappings({ doublePressWindowMs: Number(e.target.value) })
              }
              className="mt-2 w-full accent-teal-600"
            />
          </div>
          <div>
            <label className="flex justify-between text-sm font-medium text-slate-700 dark:text-slate-300">
              <span>Long-Press Hold Safeguard</span>
              <span className="font-mono tabular-nums">{m.longPressHoldMs} ms</span>
            </label>
            <input
              type="range"
              min="800"
              max="3000"
              step="100"
              value={m.longPressHoldMs}
              onChange={(e) =>
                manager.updateSwitchMappings({ longPressHoldMs: Number(e.target.value) })
              }
              className="mt-2 w-full accent-red-600"
            />
          </div>
        </div>
      </div>

      {/* Interactive Virtual Switch Test Pad (clearly labeled local test control) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Switch Input Test Pad (Keyboard & Touch)
        </h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Test your button mappings right now without external hardware: tap once, double-tap, or
          press and hold the button below (or use your keyboard Spacebar / Arrow keys).
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => manager.triggerSwitchGesture('prev', 'Two-Button Nav')}
            className="inline-flex min-h-[60px] items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-6 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onPointerDown={() => manager.handleSwitchDown('On-Screen Switch')}
            onPointerUp={() => manager.handleSwitchUp('On-Screen Switch')}
            onPointerLeave={() => manager.handleSwitchUp('On-Screen Switch')}
            className="relative flex min-h-[72px] flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl bg-teal-600 px-6 text-base font-bold text-white hover:bg-teal-700 active:scale-[0.99] transition-transform cursor-pointer select-none"
          >
            <span>Press, Double-Tap, or Hold Switch</span>
            <span className="mt-0.5 text-xs font-normal text-teal-100">
              {snapshot.holdProgress > 0
                ? `Holding... ${Math.round(snapshot.holdProgress * 100)}%`
                : 'Single: ' + m.single + ' · Double: ' + m.double + ' · Hold: ' + m.long}
            </span>
            {snapshot.holdProgress > 0 && (
              <span
                className="absolute bottom-0 left-0 h-1.5 bg-red-400 transition-all"
                style={{ width: `${Math.round(snapshot.holdProgress * 100)}%` }}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => manager.triggerSwitchGesture('next', 'Two-Button Nav')}
            className="inline-flex min-h-[60px] items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-6 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <span>Next</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function SmartScanningPanel({ snapshot, manager, cards }: PanelProps) {
  const lang = snapshot.settings.language;
  const sc = snapshot.scanning;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              Smart Scanning Mode
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Automatically steps through communication cards (Water → Food → Bathroom → Help →
              Medicine). Select the highlighted card using a BLE switch, ESP32 button, or Spacebar.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {!sc.enabled ? (
              <button
                type="button"
                onClick={() => manager.startScanning()}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-700 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                <span>Start Scanning</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => manager.togglePauseScanning()}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-700 cursor-pointer"
                >
                  {sc.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  <span>{sc.paused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => manager.stopScanning()}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Square className="h-4 w-4" />
                  <span>Stop</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Live Scan Sequence Preview */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {cards.slice(0, 6).map((card, idx) => {
            const isActive = sc.activeIndex === idx;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  manager.jumpScanningTo(idx);
                  manager.speakCard(card, 'Smart Scan');
                }}
                className={`flex min-h-[72px] flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all cursor-pointer ${
                  isActive
                    ? 'scan-highlight border-violet-600 bg-violet-50 dark:bg-violet-950/50 text-violet-900 dark:text-violet-100'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 hover:border-violet-400'
                }`}
              >
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {idx + 1}
                </span>
                <span className="mt-1 font-display text-sm font-semibold">
                  {card.labels[lang]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => manager.stepScanning(-1)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <SkipBack className="h-4 w-4" />
            <span>Step Back</span>
          </button>
          <button
            type="button"
            onClick={() => manager.stepScanning(1)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <span>Step Forward</span>
            <SkipForward className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const card = cards[sc.activeIndex];
              if (card) manager.speakCard(card, 'Smart Scan Select');
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 cursor-pointer"
          >
            <span>Select Highlighted ({cards[sc.activeIndex]?.labels[lang]})</span>
          </button>
        </div>

        {/* Speed & Feedback Toggles */}
        <div className="mt-6 grid gap-5 border-t border-slate-100 dark:border-slate-800 pt-5 md:grid-cols-2">
          <div>
            <label className="flex justify-between text-sm font-medium text-slate-700 dark:text-slate-300">
              <span>Scanning Speed (dwell time)</span>
              <span className="font-mono tabular-nums">{(sc.speedMs / 1000).toFixed(1)} s</span>
            </label>
            <input
              type="range"
              min="600"
              max="4000"
              step="200"
              value={sc.speedMs}
              onChange={(e) => manager.setScanningSpeed(Number(e.target.value))}
              className="mt-2 w-full accent-violet-600"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-500">
              <span>Fast (0.6s)</span>
              <span>Relaxed (4.0s)</span>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={sc.speakOnHighlight}
                onChange={(e) => manager.updateScanningOptions({ speakOnHighlight: e.target.checked })}
                className="h-4 w-4 rounded accent-violet-600"
              />
              <span>Speak each highlighted card name aloud (for visual impairments)</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={sc.vibrateOnAdvance}
                onChange={(e) => manager.updateScanningOptions({ vibrateOnAdvance: e.target.checked })}
                className="h-4 w-4 rounded accent-violet-600"
              />
              <span>Pulse vibration on card advance (when supported)</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={sc.autoWrap}
                onChange={(e) => manager.updateScanningOptions({ autoWrap: e.target.checked })}
                className="h-4 w-4 rounded accent-violet-600"
              />
              <span>Loop back to first card after the last card</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
