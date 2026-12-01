// Player preferences (sound, volume, vibration), saved on this device.
import { useSyncExternalStore } from 'react';
import { load, save } from './storage';

export interface Settings {
  sound: boolean;
  /** 0–1 */
  volume: number;
  vibration: boolean;
}

const DEFAULTS: Settings = { sound: true, volume: 0.8, vibration: true };
let current: Settings = { ...DEFAULTS, ...load<Partial<Settings>>('settings', {}) };
const listeners = new Set<() => void>();

export const getSettings = () => current;

export function updateSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch };
  save('settings', current);
  listeners.forEach((l) => l());
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => void listeners.delete(cb);
    },
    getSettings,
  );
}
