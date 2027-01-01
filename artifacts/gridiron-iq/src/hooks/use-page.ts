import { useEffect, useState } from 'react';

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | GridironIQ`;
  }, [title]);
}

export function useDebounced(value: string, ms = 250) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return settled;
}
