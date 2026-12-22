import { useEffect, useState } from 'react';
import { deviceManager } from '../services/deviceManager';
import type { DeviceManagerSnapshot } from '../types/deviceTypes';

export function useEasyTalkConnect() {
  const [snapshot, setSnapshot] = useState<DeviceManagerSnapshot>(() =>
    deviceManager.getSnapshot()
  );

  useEffect(() => {
    void deviceManager.init();
    const unsubscribe = deviceManager.subscribe((next) => {
      setSnapshot(next);
    });
    return unsubscribe;
  }, []);

  return {
    snapshot,
    manager: deviceManager,
    allCards: deviceManager.getAllCards(),
  };
}
