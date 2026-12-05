import { useEffect, useState } from 'react';
import { fetchAll } from '../services/supabase';

/**
 * Customer phone numbers, loaded only by the screen that shows them
 * (the analysis data does not include phones). Read only.
 */
export function useCustomerPhones() {
  const [phones, setPhones] = useState<Record<string, string>>({});
  useEffect(() => {
    let cancelled = false;
    fetchAll('customers', 'id,phone')
      .then((rows) => {
        if (cancelled) return;
        const map: Record<string, string> = {};
        for (const r of rows) if (r.phone) map[r.id] = r.phone;
        setPhones(map);
      })
      .catch(() => {}); // offline: show no phones
    return () => { cancelled = true; };
  }, []);
  return phones;
}
