// Sri Lanka Poya days from Google's public holiday calendar (no key, nothing is sent).
import { useCallback, useEffect, useState } from 'react';
import { parsePoyaDays } from '../services/targets';

const FEED = 'https://calendar.google.com/calendar/ical/en.lk%23holiday%40group.v.calendar.google.com/public/basic.ics';
let cached: Record<string, string> | null = null; // date -> name, kept while the app runs

export function usePoyaDays() {
  const [days, setDays] = useState<Record<string, string>>(cached || {});
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(cached ? 'ready' : 'loading');

  const load = useCallback(async () => {
    if (cached) return;
    setStatus('loading');
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 15000);
    try {
      const response = await fetch(FEED, { signal: abort.signal });
      const parsed = response.ok ? parsePoyaDays(await response.text()) : {};
      if (!Object.keys(parsed).length) throw new Error('No Poya days in the calendar');
      cached = parsed;
      setDays(parsed);
      setStatus('ready');
    } catch {
      setStatus('error');
    } finally {
      clearTimeout(timer);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return { poyaDays: days, poyaStatus: status, retryPoya: load };
}
