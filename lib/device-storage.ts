/**
 * Where personal records are kept: this browser, or nowhere. With saving switched off, records live
 * only in memory until the page closes. Nothing here ever sends anything.
 */
import { createJSONStorage } from 'zustand/middleware';

const OFF = 'neuro.saving-off.v1';
export const RECORD_KEYS = ['neuro.journal.v1', 'neuro.lifestyle.v1', 'neuro.paths.v1', 'neuro.paths.v2'];

const store = () => (typeof window === 'undefined' ? null : window.localStorage);
const quietly = <T,>(run: () => T, otherwise: T): T => {
  try {
    return run();
  } catch {
    // Storage can be blocked or full; the page still works without it.
    return otherwise;
  }
};

export const savingOff = () => quietly(() => store()?.getItem(OFF) === '1', false);

export const deviceStorage = <T,>() =>
  createJSONStorage<T>(() => ({
    getItem: (name) => quietly(() => store()?.getItem(name) ?? null, null),
    setItem: (name, value) => quietly(() => { if (!savingOff()) store()?.setItem(name, value); }, undefined),
    removeItem: (name) => quietly(() => store()?.removeItem(name), undefined),
  }));

/** Switching saving off also erases what was already saved on this device. */
export function setSaving(on: boolean) {
  quietly(() => {
    if (on) store()?.removeItem(OFF);
    else {
      store()?.setItem(OFF, '1');
      for (const key of RECORD_KEYS) store()?.removeItem(key);
    }
  }, undefined);
}
