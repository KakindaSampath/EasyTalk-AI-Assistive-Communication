import { ArrowLeft, ArrowRight, Eye, RotateCcw, Volume2 } from 'lucide-react';
import type {
  CommunicationCard,
  DeviceManagerSnapshot,
} from '../types/deviceTypes';
import type { DeviceManager } from '../services/deviceManager';
import { CardIcon } from './CardIcon';

interface Props {
  snapshot: DeviceManagerSnapshot;
  manager: DeviceManager;
  cards: CommunicationCard[];
}

export function BlindModeView({ snapshot, manager, cards }: Props) {
  const lang = snapshot.settings.language;
  const activeCard = cards[snapshot.scanning.activeIndex] ?? cards[0];

  const handleStep = (delta: number) => {
    manager.stepScanning(delta);
    const total = cards.length;
    const nextIdx = ((snapshot.scanning.activeIndex + delta) % total + total) % total;
    const nextCard = cards[nextIdx];
    if (nextCard) {
      manager.speakPhrase(nextCard.labels[lang], 'Blind Accessibility Mode');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border-2 border-slate-900 dark:border-teal-400 bg-slate-950 p-6 md:p-10 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <Eye className="h-6 w-6 text-teal-400" />
            <h2 className="font-display text-xl font-bold">
              Blind Accessibility Mode
            </h2>
          </div>
          <p className="text-sm text-slate-300 tabular-nums">
            Card {snapshot.scanning.activeIndex + 1} of {cards.length} · Audio & Vibration Active
          </p>
        </div>

        <button
          type="button"
          onClick={() => activeCard && manager.speakCard(activeCard, 'Blind Mode Touch')}
          className="mt-6 flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border-2 border-teal-400 bg-slate-900 p-8 text-center transition-transform active:scale-[0.99] hover:bg-slate-800 cursor-pointer"
          aria-label={`Activate ${activeCard?.labels[lang]}`}
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-teal-500/20 text-teal-300">
            {activeCard && <CardIcon name={activeCard.iconName} className="h-11 w-11" />}
          </div>
          <p className="mt-6 font-display text-4xl font-bold tracking-tight md:text-5xl">
            {activeCard?.labels[lang]}
          </p>
          <p className="mt-3 max-w-xl text-xl text-slate-200">
            {activeCard?.phrases[lang]}
          </p>
          <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-teal-300">
            <Volume2 className="h-5 w-5" />
            Tap anywhere here or press Space / BLE switch to speak
          </span>
        </button>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            className="inline-flex min-h-[72px] items-center justify-center gap-3 rounded-2xl bg-slate-800 text-lg font-semibold text-white hover:bg-slate-700 cursor-pointer"
          >
            <ArrowLeft className="h-6 w-6" />
            <span>Previous</span>
          </button>
          <button
            type="button"
            onClick={() => manager.repeatLastPhrase()}
            className="inline-flex min-h-[72px] items-center justify-center gap-3 rounded-2xl bg-sky-700 text-lg font-semibold text-white hover:bg-sky-600 cursor-pointer"
          >
            <RotateCcw className="h-6 w-6" />
            <span>Repeat Last</span>
          </button>
          <button
            type="button"
            onClick={() => handleStep(1)}
            className="inline-flex min-h-[72px] items-center justify-center gap-3 rounded-2xl bg-slate-800 text-lg font-semibold text-white hover:bg-slate-700 cursor-pointer"
          >
            <span>Next</span>
            <ArrowRight className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Keyboard & External Switch Controls
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Use Left/Right arrows (or a two-button BLE switch) to step through cards with spoken audio
          and vibration confirmation. Press Space/Enter (or single switch press) to speak the
          selected message. Double-press repeats the last spoken phrase. Hold Space or your long-press
          switch to activate emergency assistance safely.
        </p>
      </div>
    </div>
  );
}
