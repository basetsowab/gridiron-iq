import { useSyncExternalStore } from 'react';
import { NEW_PREFERENCES, parsePreferences, type Preferences } from '@/lib/onboarding';

const KEY = 'gridiron-iq:preferences';
const listeners = new Set<() => void>();

function read(): Preferences {
  try {
    return parsePreferences(localStorage.getItem(KEY));
  } catch {
    return NEW_PREFERENCES;
  }
}

let current = read();

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    current = read();
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function savePreferences(next: Preferences) {
  current = next;
  try {
    if (next.done) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage can be blocked; preferences then last for this visit only.
  }
  listeners.forEach((listener) => listener());
}

export function usePreferences() {
  return useSyncExternalStore(subscribe, () => current);
}
