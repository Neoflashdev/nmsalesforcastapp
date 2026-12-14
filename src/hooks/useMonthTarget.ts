import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../services/supabase';

/**
 * The month's sales target saved on the Target screen (Pelmadulla). Read only.
 * Null when none is saved, or offline: the dashboard then shows no progress bar.
 */
export function useMonthTarget(month: string) {
  const [target, setTarget] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      supabase.from('monthly_targets').select('sales_target').eq('sector', 'Pelmadulla').eq('month', month)
        .then(({ data, error }) => {
          if (!cancelled && !error) setTarget(Number(data?.[0]?.sales_target) || null);
        });
      return () => { cancelled = true; };
    }, [month])
  );
  return target;
}
