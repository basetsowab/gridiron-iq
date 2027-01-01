import { useCallback, useState } from 'react';

const KEY = 'gridiron-iq:theme';

export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  const toggle = useCallback(() => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem(KEY, next ? 'dark' : 'light');
    } catch {
      // Storage can be blocked; the choice then lasts for this visit only.
    }
    setDark(next);
  }, []);

  return { dark, toggle };
}
