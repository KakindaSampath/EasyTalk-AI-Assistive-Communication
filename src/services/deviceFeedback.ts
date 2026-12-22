import type { SupportedLanguage } from '../types/deviceTypes';

export type VibrationPattern = 'select' | 'double' | 'scan' | 'emergency' | 'error' | 'connect';

const VIBRATION_PATTERNS: Record<VibrationPattern, number[]> = {
  select: [45],
  double: [40, 60, 40],
  scan: [18],
  emergency: [200, 100, 200, 100, 350],
  error: [120, 60, 120],
  connect: [30, 40, 80],
};

class DeviceFeedbackService {
  private audioCtx: AudioContext | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private rate = 0.95;
  private pitch = 1.0;
  private vibrationEnabled = true;
  private tonesEnabled = true;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener('voiceschanged', () => this.refreshVoices());
    }
  }

  public configure(opts: {
    rate?: number;
    pitch?: number;
    vibrationEnabled?: boolean;
    tonesEnabled?: boolean;
  }): void {
    if (typeof opts.rate === 'number') this.rate = Math.min(2, Math.max(0.5, opts.rate));
    if (typeof opts.pitch === 'number') this.pitch = Math.min(2, Math.max(0.5, opts.pitch));
    if (typeof opts.vibrationEnabled === 'boolean') this.vibrationEnabled = opts.vibrationEnabled;
    if (typeof opts.tonesEnabled === 'boolean') this.tonesEnabled = opts.tonesEnabled;
  }

  public refreshVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    this.cachedVoices = window.speechSynthesis.getVoices();
    return this.cachedVoices;
  }

  public getVoicesForLanguage(language: SupportedLanguage): SpeechSynthesisVoice[] {
    const voices = this.cachedVoices.length > 0 ? this.cachedVoices : this.refreshVoices();
    const prefix = language.split('-')[0].toLowerCase();
    return voices.filter(
      (v) => v.lang.toLowerCase() === language.toLowerCase() || v.lang.toLowerCase().startsWith(prefix)
    );
  }

  public speak(text: string, language: SupportedLanguage, options?: { interrupt?: boolean }): boolean {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    const clean = text.trim();
    if (!clean) return false;

    try {
      if (options?.interrupt !== false) {
        window.speechSynthesis.cancel();
      }
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = language;
      utterance.rate = this.rate;
      utterance.pitch = this.pitch;

      const voices = this.cachedVoices.length > 0 ? this.cachedVoices : this.refreshVoices();
      const exact = voices.find((v) => v.lang.toLowerCase() === language.toLowerCase());
      const prefix = voices.find((v) =>
        v.lang.toLowerCase().startsWith(language.split('-')[0].toLowerCase())
      );
      if (exact) utterance.voice = exact;
      else if (prefix) utterance.voice = prefix;

      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }

  public stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public vibrate(pattern: VibrationPattern): boolean {
    if (!this.vibrationEnabled) return false;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return false;
    }
    try {
      return navigator.vibrate(VIBRATION_PATTERNS[pattern]);
    } catch {
      return false;
    }
  }

  public playTone(type: VibrationPattern): void {
    if (!this.tonesEnabled || typeof window === 'undefined') return;
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      if (!this.audioCtx) {
        this.audioCtx = new AudioContextClass();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      const now = this.audioCtx.currentTime;
      const playBeep = (freq: number, offset: number, duration: number, gainLevel = 0.08) => {
        if (!this.audioCtx) return;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = type === 'emergency' ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(gainLevel, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + duration);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + duration);
      };

      switch (type) {
        case 'scan':
          playBeep(520, 0, 0.045, 0.035);
          break;
        case 'select':
          playBeep(660, 0, 0.09, 0.07);
          playBeep(880, 0.07, 0.11, 0.06);
          break;
        case 'double':
          playBeep(740, 0, 0.07, 0.06);
          playBeep(740, 0.1, 0.07, 0.06);
          break;
        case 'connect':
          playBeep(523, 0, 0.08, 0.06);
          playBeep(659, 0.08, 0.08, 0.06);
          playBeep(784, 0.16, 0.12, 0.06);
          break;
        case 'error':
          playBeep(260, 0, 0.14, 0.08);
          playBeep(210, 0.16, 0.18, 0.08);
          break;
        case 'emergency':
          playBeep(880, 0, 0.18, 0.11);
          playBeep(620, 0.2, 0.18, 0.11);
          playBeep(880, 0.4, 0.22, 0.11);
          break;
      }
    } catch {
      // Ignore autoplay errors until user gesture unlocks audio context
    }
  }

  public feedbackAction(
    pattern: VibrationPattern,
    spokenText?: string,
    language: SupportedLanguage = 'en-IN'
  ): void {
    this.vibrate(pattern);
    this.playTone(pattern);
    if (spokenText) {
      this.speak(spokenText, language);
    }
  }

  public async requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    try {
      return await Notification.requestPermission();
    } catch {
      return Notification.permission;
    }
  }

  public sendLocalNotification(title: string, body: string): boolean {
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return false;
    }
    try {
      new Notification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: 'easytalk-connect',
      });
      return true;
    } catch {
      return false;
    }
  }
}

export const deviceFeedback = new DeviceFeedbackService();
