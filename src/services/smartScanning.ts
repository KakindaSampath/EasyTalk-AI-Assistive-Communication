import type { ScanningConfig } from '../types/deviceTypes';

export interface SmartScannerCallbacks {
  onChange: (config: ScanningConfig) => void;
  onHighlight: (index: number) => void;
}

export class SmartScanner {
  private config: ScanningConfig;
  private callbacks: SmartScannerCallbacks;
  private timer: number | null = null;
  private itemCount = 12;

  constructor(initial: ScanningConfig, callbacks: SmartScannerCallbacks) {
    this.config = { ...initial };
    this.callbacks = callbacks;
  }

  public setItemCount(count: number): void {
    this.itemCount = Math.max(1, count);
    if (this.config.activeIndex >= this.itemCount) {
      this.config.activeIndex = 0;
      this.emit();
    }
  }

  public getConfig(): ScanningConfig {
    return { ...this.config };
  }

  public start(): void {
    this.config = {
      ...this.config,
      enabled: true,
      paused: false,
      activeIndex: Math.min(this.config.activeIndex, this.itemCount - 1),
    };
    this.restartInterval();
    this.emit();
    this.callbacks.onHighlight(this.config.activeIndex);
  }

  public stop(): void {
    this.clearInterval();
    this.config = { ...this.config, enabled: false, paused: false };
    this.emit();
  }

  public togglePause(): boolean {
    if (!this.config.enabled) {
      this.start();
      return false;
    }
    this.config = { ...this.config, paused: !this.config.paused };
    if (this.config.paused) {
      this.clearInterval();
    } else {
      this.restartInterval();
    }
    this.emit();
    return this.config.paused;
  }

  public setSpeed(speedMs: number): void {
    const clamped = Math.max(600, Math.min(4500, Math.round(speedMs)));
    this.config = { ...this.config, speedMs: clamped };
    if (this.config.enabled && !this.config.paused) {
      this.restartInterval();
    }
    this.emit();
  }

  public updateOptions(
    partial: Partial<Pick<ScanningConfig, 'speakOnHighlight' | 'vibrateOnAdvance' | 'toneOnAdvance' | 'autoWrap'>>
  ): void {
    this.config = { ...this.config, ...partial };
    this.emit();
  }

  public step(delta: number): number {
    let next = this.config.activeIndex + delta;
    if (this.config.autoWrap) {
      next = ((next % this.itemCount) + this.itemCount) % this.itemCount;
    } else {
      next = Math.max(0, Math.min(this.itemCount - 1, next));
    }
    this.config = { ...this.config, activeIndex: next };
    this.emit();
    this.callbacks.onHighlight(next);
    return next;
  }

  public jumpTo(index: number): void {
    const safe = Math.max(0, Math.min(this.itemCount - 1, index));
    this.config = { ...this.config, activeIndex: safe };
    this.emit();
  }

  private restartInterval(): void {
    this.clearInterval();
    this.timer = window.setInterval(() => {
      if (!this.config.enabled || this.config.paused) return;
      if (!this.config.autoWrap && this.config.activeIndex >= this.itemCount - 1) {
        this.config = { ...this.config, paused: true };
        this.clearInterval();
        this.emit();
        return;
      }
      this.step(1);
    }, this.config.speedMs);
  }

  private clearInterval(): void {
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private emit(): void {
    this.callbacks.onChange({ ...this.config });
  }

  public dispose(): void {
    this.clearInterval();
  }
}
