import { useState } from 'react';
import {
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import type {
  CommunicationCard,
  DeviceManagerSnapshot,
} from '../types/deviceTypes';
import type { DeviceManager } from '../services/deviceManager';
import { UI_LABELS } from '../services/i18n';
import { CardIcon } from './CardIcon';

interface Props {
  snapshot: DeviceManagerSnapshot;
  manager: DeviceManager;
  cards: CommunicationCard[];
}

export function CommunicationBoard({ snapshot, manager, cards }: Props) {
  const lang = snapshot.settings.language;
  const labels = UI_LABELS[lang];
  const [filter, setFilter] = useState<'all' | CommunicationCard['category']>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newPhrase, setNewPhrase] = useState('');

  const filteredCards =
    filter === 'all' ? cards : cards.filter((c) => c.category === filter);

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim() || !newPhrase.trim()) return;
    await manager.addCustomCard(newLabel, newPhrase);
    setNewLabel('');
    setNewPhrase('');
    setShowAddForm(false);
  };

  const categoryStyles: Record<CommunicationCard['category'], string> = {
    needs: 'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50',
    health: 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50',
    home: 'text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50',
    social: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50',
    emergency: 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50',
  };

  return (
    <div className="space-y-6">
      {/* Spoken feedback bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {snapshot.lastFeedbackMessage || 'Ready to communicate · Tap any card or press Space with scanning'}
            </p>
            <p className="mt-1 truncate text-xl font-semibold text-slate-900 dark:text-slate-50 font-display">
              {snapshot.lastSpokenPhrase || cards[snapshot.scanning.activeIndex]?.phrases[lang] || 'Select a phrase to speak'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => manager.repeatLastPhrase()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{labels.repeatLast}</span>
            </button>
            <button
              type="button"
              onClick={() => manager.stopSpeech()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Square className="h-4 w-4" />
              <span>{labels.stopSpeech}</span>
            </button>
            {!snapshot.scanning.enabled ? (
              <button
                type="button"
                onClick={() => manager.startScanning()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Play className="h-4 w-4" />
                <span>{labels.startScanning}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => manager.togglePauseScanning()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 transition-colors whitespace-nowrap cursor-pointer"
              >
                {snapshot.scanning.paused ? (
                  <>
                    <Play className="h-4 w-4" />
                    <span>{labels.resumeScanning}</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>{labels.pauseScanning}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Scanning stepper bar */}
        {snapshot.scanning.enabled && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-4 text-sm">
            <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300 font-medium">
              <span>
                Smart Scanning {snapshot.scanning.paused ? 'paused' : 'active'}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span className="tabular-nums text-slate-600 dark:text-slate-300">
                {(snapshot.scanning.speedMs / 1000).toFixed(1)}s interval
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span className="text-slate-600 dark:text-slate-300">
                Space selects · Hold for emergency
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => manager.stepScanning(-1)}
                aria-label="Previous card"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => manager.stepScanning(1)}
                aria-label="Next card"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <SkipForward className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => manager.stopScanning()}
                className="min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Stop Scan
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Category segmented filter + Add custom phrase */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1">
          {(['all', 'needs', 'health', 'home', 'social', 'emergency'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-sm font-medium capitalize transition-colors whitespace-nowrap cursor-pointer ${
                filter === cat
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          <span>Add Phrase Card</span>
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddCard}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Create Custom Communication Card
          </h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Short Card Title
              </label>
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Glasses"
                maxLength={32}
                required
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Phrase to Speak Aloud
              </label>
              <input
                type="text"
                value={newPhrase}
                onChange={(e) => setNewPhrase(e.target.value)}
                placeholder="e.g. Please hand me my reading glasses."
                maxLength={140}
                required
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 cursor-pointer"
            >
              Save Card
            </button>
          </div>
        </form>
      )}

      {/* Communication cards grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {filteredCards.map((card) => {
          const globalIndex = cards.findIndex((c) => c.id === card.id);
          const isScanTarget =
            snapshot.scanning.enabled && globalIndex === snapshot.scanning.activeIndex;
          const isEmergency = Boolean(card.isEmergency);

          return (
            <div key={card.id} className="relative">
              <button
                type="button"
                onClick={() => {
                  manager.jumpScanningTo(globalIndex);
                  manager.speakCard(card, 'Touch');
                }}
                aria-label={`${card.labels[lang]}: ${card.phrases[lang]}`}
                className={`group flex h-full min-h-[144px] w-full flex-col items-start justify-between rounded-2xl border p-5 text-left transition-all duration-150 cursor-pointer ${
                  isScanTarget ? 'scan-highlight border-violet-600 dark:border-violet-400' : ''
                } ${
                  isEmergency
                    ? 'border-red-300 dark:border-red-800/80 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100/80 dark:hover:bg-red-950/50'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-400 dark:hover:border-teal-600 hover:bg-slate-50/70 dark:hover:bg-slate-800/80'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                      categoryStyles[card.category]
                    }`}
                  >
                    <CardIcon name={card.iconName} className="h-6 w-6" />
                  </div>
                  <Volume2
                    className={`h-4 w-4 transition-opacity ${
                      isEmergency
                        ? 'text-red-500 opacity-80'
                        : 'text-slate-400 opacity-40 group-hover:opacity-100'
                    }`}
                  />
                </div>
                <div className="mt-4 w-full">
                  <p
                    className={`font-display font-semibold text-slate-900 dark:text-slate-50 ${
                      snapshot.settings.largeText ? 'text-2xl' : 'text-lg'
                    }`}
                  >
                    {card.labels[lang]}
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm leading-snug text-slate-600 dark:text-slate-300">
                    {card.phrases[lang]}
                  </p>
                  {card.smartHomeCommand && (
                    <p className="mt-2 text-xs font-medium text-violet-700 dark:text-violet-300">
                      Sends IoT command
                    </p>
                  )}
                </div>
              </button>
              {card.custom && (
                <button
                  type="button"
                  onClick={() => void manager.removeCustomCard(card.id)}
                  aria-label={`Remove ${card.labels[lang]}`}
                  className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/90 dark:bg-slate-800 text-slate-500 hover:text-red-600 border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
