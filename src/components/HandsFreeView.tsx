import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Pause, Play, Radio, Volume2 } from 'lucide-react';
import type {
  CommunicationCard,
  DeviceManagerSnapshot,
} from '../types/deviceTypes';
import type { DeviceManager } from '../services/deviceManager';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

interface Props {
  snapshot: DeviceManagerSnapshot;
  manager: DeviceManager;
  cards: CommunicationCard[];
}

export function HandsFreeView({ snapshot, manager, cards }: Props) {
  const lang = snapshot.settings.language;
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
    };
  }, []);

  const toggleMicrophone = () => {
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
      setListening(false);
      return;
    }

    const SpeechRec =
      (window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }).SpeechRecognition ||
      (window as unknown as {
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setMicError(
        'Voice recognition is not supported in this browser. Use Smart Scanning with keyboard or BLE switches instead.'
      );
      return;
    }

    setMicError(null);
    const rec = new SpeechRec();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event) => {
      let latest = '';
      for (let i = 0; i < event.results.length; i++) {
        latest = event.results[i][0].transcript;
      }
      const clean = latest.trim();
      setTranscript(clean);

      const lastResult = event.results[event.results.length - 1];
      if (lastResult?.isFinal) {
        const lower = clean.toLowerCase();
        if (lower.includes('next') || lower.includes('తరువాత') || lower.includes('अगला')) {
          manager.stepScanning(1);
        } else if (lower.includes('previous') || lower.includes('back') || lower.includes('पिछला')) {
          manager.stepScanning(-1);
        } else if (lower.includes('select') || lower.includes('speak') || lower.includes('बोलो')) {
          const card = cards[snapshot.scanning.activeIndex];
          if (card) manager.speakCard(card, 'Voice Command');
        } else if (lower.includes('stop') || lower.includes('pause') || lower.includes('रुको')) {
          manager.togglePauseScanning();
        } else {
          const match = cards.find(
            (c) =>
              lower.includes(c.labels['en-IN'].toLowerCase()) ||
              lower.includes(c.labels[lang].toLowerCase())
          );
          if (match) {
            manager.speakCard(match, 'Voice Command');
          }
        }
      }
    };

    rec.onerror = (ev) => {
      setMicError(
        ev.error === 'not-allowed'
          ? 'Microphone permission was denied. Allow microphone access in your browser settings to use voice commands.'
          : `Voice recognition stopped (${ev.error ?? 'unknown error'}).`
      );
      setListening(false);
    };

    rec.onend = () => {
      setListening(false);
    };

    try {
      rec.start();
      recognitionRef.current = rec;
      setListening(true);
    } catch (err) {
      setMicError(err instanceof Error ? err.message : 'Unable to start microphone.');
    }
  };

  const activeCard = cards[snapshot.scanning.activeIndex] ?? cards[0];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2 items-stretch">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              Hands-Free Voice Control
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Speak naturally to navigate communication cards or trigger messages without touching
              the screen. Microphone access starts only when you click the button below.
            </p>
            <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 text-sm text-slate-700 dark:text-slate-200">
              <p className="font-medium">Supported commands ({lang}):</p>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                “Water” · “Food” · “Help” · “Medicine” · “Next” · “Previous” · “Select” · “Pause”
              </p>
            </div>
            {transcript && (
              <p className="mt-4 text-sm text-slate-700 dark:text-slate-200">
                Heard: <span className="font-semibold">{transcript}</span>
              </p>
            )}
            {micError && (
              <p className="mt-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-sm text-amber-900 dark:text-amber-200">
                {micError}
              </p>
            )}
          </div>
          <div className="mt-6">
            <button
              type="button"
              onClick={toggleMicrophone}
              className={`inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-base font-semibold text-white transition-colors cursor-pointer ${
                listening ? 'bg-red-600 hover:bg-red-700' : 'bg-teal-600 hover:bg-teal-700'
              }`}
            >
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              <span>{listening ? 'Stop Listening' : 'Start Hands-Free Microphone'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                Switch & Auto-Scan Mode
              </h2>
              <Radio className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Operate EasyTalk using any single-switch BLE button, ESP32 switch, or Spacebar.
              Cards advance automatically and speak when selected.
            </p>
            <div className="mt-5 rounded-2xl border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/30 p-5 text-center">
              <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
                Currently highlighted ({snapshot.scanning.activeIndex + 1}/{cards.length})
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-50">
                {activeCard?.labels[lang]}
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {activeCard?.phrases[lang]}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                snapshot.scanning.enabled
                  ? manager.togglePauseScanning()
                  : manager.startScanning()
              }
              className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700 cursor-pointer"
            >
              {snapshot.scanning.enabled && !snapshot.scanning.paused ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>Pause Scan</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>{snapshot.scanning.enabled ? 'Resume Scan' : 'Start Scan'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => activeCard && manager.speakCard(activeCard, 'Hands-Free Switch')}
              className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Volume2 className="h-4 w-4" />
              <span>Select Highlighted</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
