import { useSyncExternalStore } from 'react';

const KEY = 'gridiron-iq:favorites';
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

let ids = read();

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    ids = read();
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function toggleFavorite(id: string) {
  ids = ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Storage can be blocked; favorites then last for this visit only.
  }
  listeners.forEach((listener) => listener());
}

export function useFavorites() {
  return useSyncExternalStore(subscribe, () => ids);
}
