import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  Eye,
  LayoutGrid,
  MessageSquare,
  Mic,
  Moon,
  Sun,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useEasyTalkConnect } from './hooks/useEasyTalkConnect';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { LANGUAGE_OPTIONS, UI_LABELS } from './services/i18n';
import type { AppSection, SupportedLanguage } from './types/deviceTypes';
import { CommunicationBoard } from './components/CommunicationBoard';
import { BlindModeView } from './components/BlindModeView';
import { HandsFreeView } from './components/HandsFreeView';
import { AgentAndStudioView } from './components/AgentAndStudioView';
import { EmergencyView } from './components/EmergencyView';
import { EasyTalkConnectHub } from './components/connect/EasyTalkConnectHub';
import { PWAInstallButton } from './components/PWAInstallButton';

export default function App() {
  const { snapshot, manager, allCards } = useEasyTalkConnect();
  const isOnline = useOnlineStatus();
  const [section, setSection] = useState<AppSection>('connect');

  const lang = snapshot.settings.language;
  const labels = UI_LABELS[lang];
  const isDark = snapshot.settings.theme === 'dark';

  useEffect(() => {
    manager.setEmergencyNavigationCallback(() => {
      setSection('emergency');
    });
  }, [manager]);

  // Global accessible keyboard switch support (works without external hardware)
  useEffect(() => {
    const isEditable = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return;
      if (e.repeat) return;

      if (e.code === 'ArrowRight') {
        e.preventDefault();
        manager.stepScanning(1);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        manager.stepScanning(-1);
      } else if (e.code === 'Escape') {
        manager.stopSpeech();
        if (snapshot.scanning.enabled && !snapshot.scanning.paused) {
          manager.togglePauseScanning();
        }
      } else if (e.code === 'Space' && (snapshot.scanning.enabled || section === 'blind')) {
        e.preventDefault();
        manager.handleSwitchDown('Keyboard Space');
      } else if (e.code === 'KeyR' && (e.ctrlKey || e.metaKey || snapshot.scanning.enabled)) {
        e.preventDefault();
        manager.repeatLastPhrase();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return;
      if (e.code === 'Space' && (snapshot.scanning.enabled || section === 'blind')) {
        e.preventDefault();
        manager.handleSwitchUp('Keyboard Space');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [manager, section, snapshot.scanning.enabled, snapshot.scanning.paused]);

  const toggleTheme = () => {
    manager.updateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  const navItems: { id: AppSection; label: string; shortLabel: string; icon: typeof LayoutGrid }[] = [
    { id: 'board', label: labels.navBoard, shortLabel: 'Board', icon: LayoutGrid },
    { id: 'blind', label: labels.navBlind, shortLabel: 'Blind', icon: Eye },
    { id: 'handsfree', label: labels.navHandsFree, shortLabel: 'Voice', icon: Mic },
    { id: 'agent', label: labels.navAgent, shortLabel: 'Agent', icon: MessageSquare },
    { id: 'studio', label: labels.navStudio, shortLabel: 'Studio', icon: Volume2 },
  ];

  const mobileTabs: { id: AppSection; label: string; icon: typeof LayoutGrid }[] = [
    { id: 'board', label: 'Board', icon: LayoutGrid },
    { id: 'blind', label: 'Blind', icon: Eye },
    { id: 'handsfree', label: 'Hands-Free', icon: Mic },
    { id: 'emergency', label: 'SOS', icon: AlertTriangle },
    { id: 'connect', label: 'Connect', icon: Cpu },
  ];

  const realConnectedCount = snapshot.devices.filter(
    (d) => d.status === 'connected' && !d.isSimulated
  ).length;

  return (
    <div
      className={`min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B1220] dark:text-slate-100 transition-colors ${
        snapshot.settings.highContrast ? 'high-contrast-mode' : ''
      }`}
    >
      {/* Top Bar Contract: Zone 1 Brand — Zone 2 5 single-line nav links — Zone 3 1 primary action */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setSection('board')}
            className="font-display text-lg font-extrabold tracking-tight text-teal-700 dark:text-teal-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            EasyTalk
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'border-teal-600 text-slate-900 dark:border-teal-400 dark:text-white font-semibold'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setSection('connect')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'connect'
                  ? 'bg-sky-700 text-white'
                  : 'bg-teal-600 text-white hover:bg-teal-700'
              }`}
            >
              <Cpu className="h-4 w-4 shrink-0" />
              <span>EasyTalk Connect</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pb-12 lg:px-8">
        {/* Emergency active banner when browsing other tabs */}
        {snapshot.emergencyAlert.active && section !== 'emergency' && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-red-600 px-5 py-3.5 text-white"
          >
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span className="text-sm font-semibold">
                Emergency alert active: {snapshot.emergencyAlert.message}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSection('emergency')}
              className="min-h-[36px] rounded-lg bg-white px-3.5 text-xs font-bold text-red-700 hover:bg-red-50 cursor-pointer whitespace-nowrap"
            >
              Open Emergency View
            </button>
          </div>
        )}

        {/* Workspace toolbar (language, theme, emergency quick access, install PWA) */}
        <div className="mb-6 flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl text-balance">
              {section === 'connect'
                ? 'EasyTalk Connect – Smart Device Integration'
                : section === 'board'
                  ? 'Communication Board'
                  : section === 'blind'
                    ? 'Blind Accessibility Mode'
                    : section === 'handsfree'
                      ? 'Hands-Free Mode'
                      : section === 'agent'
                        ? 'AI Voice Agent'
                        : section === 'studio'
                          ? 'Speech Studio'
                          : 'Emergency Assistance'}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {labels.tagline}
              <span aria-hidden="true"> · </span>
              <span>
                {realConnectedCount > 0
                  ? `${realConnectedCount} hardware device connected`
                  : snapshot.simulatorActive
                    ? 'Development simulator active'
                    : 'Zero hardware required with keyboard scan'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Select language"
              value={lang}
              onChange={(e) => void manager.setLanguage(e.target.value as SupportedLanguage)}
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeName} ({opt.code})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setSection('emergency')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                section === 'emergency'
                  ? 'bg-red-700 text-white'
                  : 'border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/60'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
              <span>Emergency</span>
            </button>

            <PWAInstallButton compact />
          </div>
        </div>

        {/* Active View */}
        {section === 'board' && (
          <CommunicationBoard snapshot={snapshot} manager={manager} cards={allCards} />
        )}
        {section === 'blind' && (
          <BlindModeView snapshot={snapshot} manager={manager} cards={allCards} />
        )}
        {section === 'handsfree' && (
          <HandsFreeView snapshot={snapshot} manager={manager} cards={allCards} />
        )}
        {section === 'agent' && (
          <AgentAndStudioView mode="agent" snapshot={snapshot} manager={manager} cards={allCards} />
        )}
        {section === 'studio' && (
          <AgentAndStudioView mode="studio" snapshot={snapshot} manager={manager} cards={allCards} />
        )}
        {section === 'emergency' && <EmergencyView snapshot={snapshot} manager={manager} />}
        {section === 'connect' && (
          <EasyTalkConnectHub snapshot={snapshot} manager={manager} cards={allCards} />
        )}
      </main>

      {/* Quiet desktop footer */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
        EasyTalk – Your Voice, Your Way · Zero-cost assistive communication & open-source ESP32 integration
      </footer>

      {/* Mobile Bottom Tab Bar (5 evenly spaced thumb-zone tabs) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md pb-safe md:hidden"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                active
                  ? tab.id === 'emergency'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate max-w-full px-1">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Non-intrusive offline indicator */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-16 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg md:bottom-4"
        >
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>{labels.offlineBadge}</span>
        </div>
      )}
    </div>
  );
}
