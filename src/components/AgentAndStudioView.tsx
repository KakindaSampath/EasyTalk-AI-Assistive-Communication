import { useState } from 'react';
import { Loader2, MessageSquare, Send, Volume2, Wand2 } from 'lucide-react';
import type {
  CommunicationCard,
  DeviceManagerSnapshot,
} from '../types/deviceTypes';
import type { DeviceManager } from '../services/deviceManager';
import { deviceFeedback } from '../services/deviceFeedback';

interface Props {
  mode: 'agent' | 'studio';
  snapshot: DeviceManagerSnapshot;
  manager: DeviceManager;
  cards: CommunicationCard[];
}

export function AgentAndStudioView({ mode, snapshot, manager, cards }: Props) {
  const lang = snapshot.settings.language;
  const [input, setInput] = useState('');
  const [responseText, setResponseText] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const voices = deviceFeedback.getVoicesForLanguage(lang);

  const callAssistant = async (requestMode: 'assist' | 'refine' | 'expand') => {
    const clean = input.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          language: lang,
          mode: requestMode,
          contextCards: cards.map((c) => c.labels[lang]).slice(0, 10),
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        setError(data.error || 'Could not reach AI Voice Agent right now.');
        return;
      }
      if (requestMode === 'expand') {
        const lines = data.text
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        setSuggestions(lines.slice(0, 4));
      } else {
        setResponseText(data.text);
        if (requestMode === 'refine') {
          setInput(data.text);
        }
        manager.speakPhrase(data.text, mode === 'agent' ? 'AI Voice Agent' : 'Speech Studio');
      }
    } catch {
      setError('You appear to be offline. EasyTalk Communication Board and local speech remain available.');
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'agent') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center gap-3">
            <MessageSquare className="h-6 w-6 text-violet-600 dark:text-violet-400" />
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              AI Voice Agent ({lang})
            </h2>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Type short keywords or a question. The assistant replies in your selected language and
            reads the message aloud. Works online; offline phrases stay available on the Board.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void callAssistant('assist');
              }}
              placeholder="e.g. cold room fan off"
              maxLength={400}
              className="min-h-[48px] flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              disabled={loading || !input.trim()}
              onClick={() => void callAssistant('assist')}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>Ask & Speak</span>
            </button>
            <button
              type="button"
              disabled={loading || !input.trim()}
              onClick={() => void callAssistant('expand')}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Wand2 className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <span>Suggest Phrases</span>
            </button>
          </div>

          {error && (
            <p className="mt-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-sm text-amber-900 dark:text-amber-200">
              {error}
            </p>
          )}

          {responseText && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 p-5">
              <p className="text-base font-medium text-slate-900 dark:text-slate-50">
                {responseText}
              </p>
              <button
                type="button"
                onClick={() => manager.speakPhrase(responseText, 'AI Voice Agent')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
                <span>Speak Again</span>
              </button>
            </div>
          )}

          {suggestions.length > 0 && (
            <div className="mt-5 space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Suggested spoken phrases (tap to speak)
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {suggestions.map((line, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => manager.speakPhrase(line, 'AI Suggestion')}
                    className="flex min-h-[48px] items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-left text-sm font-medium text-slate-900 dark:text-slate-100 hover:border-teal-500 cursor-pointer"
                  >
                    <span>{line}</span>
                    <Volume2 className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
          Speech Studio
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Compose custom messages in English, Telugu, or Hindi and fine-tune local Web Speech voice
          playback (zero cost, works offline).
        </p>

        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={4}
          placeholder="Type any sentence to speak aloud..."
          className="mt-4 w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-4 text-base text-slate-900 dark:text-slate-100"
        />

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!input.trim()}
            onClick={() => manager.speakPhrase(input, 'Speech Studio')}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
          >
            <Volume2 className="h-4 w-4" />
            <span>Speak Now</span>
          </button>
          <button
            type="button"
            disabled={loading || !input.trim()}
            onClick={() => void callAssistant('refine')}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4 text-violet-600 dark:text-violet-400" />}
            <span>Polish with AI</span>
          </button>
          <button
            type="button"
            onClick={() => manager.stopSpeech()}
            className="min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Stop
          </button>
        </div>

        {error && (
          <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">{error}</p>
        )}

        <div className="mt-6 grid gap-5 border-t border-slate-100 dark:border-slate-800 pt-5 md:grid-cols-2">
          <div>
            <label className="flex justify-between text-sm font-medium text-slate-700 dark:text-slate-300">
              <span>Speech Rate</span>
              <span className="tabular-nums font-mono">{snapshot.settings.speechRate.toFixed(2)}x</span>
            </label>
            <input
              type="range"
              min="0.6"
              max="1.5"
              step="0.05"
              value={snapshot.settings.speechRate}
              onChange={(e) => manager.updateSettings({ speechRate: Number(e.target.value) })}
              className="mt-2 w-full accent-teal-600"
            />
          </div>
          <div>
            <label className="flex justify-between text-sm font-medium text-slate-700 dark:text-slate-300">
              <span>Voice Pitch</span>
              <span className="tabular-nums font-mono">{snapshot.settings.speechPitch.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min="0.7"
              max="1.3"
              step="0.05"
              value={snapshot.settings.speechPitch}
              onChange={(e) => manager.updateSettings({ speechPitch: Number(e.target.value) })}
              className="mt-2 w-full accent-sky-600"
            />
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          Installed browser voices matching {lang}:{' '}
          <span className="font-mono tabular-nums">{voices.length}</span>
          {voices.length === 0 ? ' (Browser default fallback voice will be used.)' : ` · ${voices[0].name}`}
        </p>
      </div>
    </div>
  );
}
