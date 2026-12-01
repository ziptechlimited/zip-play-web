// Small browser helpers: keep the screen on and vibrate. Sounds live in sound.ts.
import { getSettings } from './settings';

let lock: { release: () => Promise<void> } | null = null;

export async function keepAwake(on: boolean) {
  try {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (on && nav.wakeLock && !lock) lock = await nav.wakeLock.request('screen');
    if (!on && lock) {
      await lock.release();
      lock = null;
    }
  } catch {
    /* unsupported or denied */
  }
}

export function vibrate(pattern: number | number[]) {
  if (!getSettings().vibration) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* ignore */
  }
}
