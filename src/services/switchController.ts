import type {
  SwitchActionMapping,
  SwitchActionType,
  SwitchGesture,
} from '../types/deviceTypes';

export interface SwitchControllerCallbacks {
  onAction: (action: SwitchActionType, gesture: SwitchGesture, sourceLabel: string) => void;
  onHoldProgress: (progress: number) => void;
}

export class SwitchController {
  private mapping: SwitchActionMapping;
  private callbacks: SwitchControllerCallbacks;
  private clickCount = 0;
  private clickTimer: number | null = null;
  private holdTimer: number | null = null;
  private holdInterval: number | null = null;
  private holdStartedAt = 0;
  private longPressFired = false;
  private isDown = false;
  private activeSource = 'External Switch';

  constructor(mapping: SwitchActionMapping, callbacks: SwitchControllerCallbacks) {
    this.mapping = mapping;
    this.callbacks = callbacks;
  }

  public updateMapping(mapping: SwitchActionMapping): void {
    this.mapping = mapping;
  }

  public triggerDirectGesture(gesture: SwitchGesture, sourceLabel: string): void {
    const action = this.mapping[gesture];
    this.callbacks.onAction(action, gesture, sourceLabel);
  }

  public handlePressDown(sourceLabel = 'Switch'): void {
    if (this.isDown) return;
    this.isDown = true;
    this.longPressFired = false;
    this.activeSource = sourceLabel;
    this.holdStartedAt = Date.now();
    this.callbacks.onHoldProgress(0);

    const holdMs = Math.max(600, Math.min(4000, this.mapping.longPressHoldMs));

    this.holdInterval = window.setInterval(() => {
      const elapsed = Date.now() - this.holdStartedAt;
      const pct = Math.min(1, elapsed / holdMs);
      this.callbacks.onHoldProgress(pct);
    }, 50);

    this.holdTimer = window.setTimeout(() => {
      this.longPressFired = true;
      this.clearHoldTimers();
      this.callbacks.onHoldProgress(0);
      this.callbacks.onAction(this.mapping.long, 'long', this.activeSource);
    }, holdMs);
  }

  public handlePressUp(sourceLabel?: string): void {
    if (!this.isDown) return;
    this.isDown = false;
    const src = sourceLabel ?? this.activeSource;
    this.clearHoldTimers();
    this.callbacks.onHoldProgress(0);

    if (this.longPressFired) {
      return;
    }

    this.clickCount += 1;
    if (this.clickTimer) {
      window.clearTimeout(this.clickTimer);
    }

    const windowMs = Math.max(200, Math.min(800, this.mapping.doublePressWindowMs));

    if (this.clickCount >= 2) {
      this.clickCount = 0;
      this.clickTimer = null;
      this.callbacks.onAction(this.mapping.double, 'double', src);
      return;
    }

    this.clickTimer = window.setTimeout(() => {
      if (this.clickCount === 1) {
        this.clickCount = 0;
        this.callbacks.onAction(this.mapping.single, 'single', src);
      }
      this.clickTimer = null;
    }, windowMs);
  }

  public handleRawHardwareCode(rawCode: string, sourceLabel: string): void {
    const code = rawCode.trim().toUpperCase();
    if (code === 'BTN:SINGLE' || code === 'SINGLE' || code === 'SELECT' || code === '1') {
      this.triggerDirectGesture('single', sourceLabel);
    } else if (code === 'BTN:DOUBLE' || code === 'DOUBLE' || code === 'REPEAT' || code === '2') {
      this.triggerDirectGesture('double', sourceLabel);
    } else if (code === 'BTN:LONG' || code === 'LONG' || code === 'SOS' || code === 'EMERGENCY') {
      this.triggerDirectGesture('long', sourceLabel);
    } else if (code === 'BTN:NEXT' || code === 'NEXT') {
      this.triggerDirectGesture('next', sourceLabel);
    } else if (code === 'BTN:PREV' || code === 'PREV') {
      this.triggerDirectGesture('prev', sourceLabel);
    } else if (code === 'BTN:DOWN') {
      this.handlePressDown(sourceLabel);
    } else if (code === 'BTN:UP') {
      this.handlePressUp(sourceLabel);
    }
  }

  private clearHoldTimers(): void {
    if (this.holdTimer) {
      window.clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
    if (this.holdInterval) {
      window.clearInterval(this.holdInterval);
      this.holdInterval = null;
    }
  }

  public dispose(): void {
    this.clearHoldTimers();
    if (this.clickTimer) {
      window.clearTimeout(this.clickTimer);
      this.clickTimer = null;
    }
  }
}
