// Net worth snapshots, shared by the Net Worth screen and the KPI card.
import { useEffect, useSyncExternalStore } from 'react';
import { supabase } from '../services/supabase';

interface State {
  status: 'idle' | 'loading' | 'ready' | 'missing' | 'error';
  snapshots: any[];   // oldest first
  oldRows: any[];     // retired capital_calculator, read only
  message: string;
}

let state: State = { status: 'idle', snapshots: [], oldRows: [], message: '' };
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

const tableMissing = (error: any) =>
  error?.code === '42P01' || error?.code === 'PGRST205';

export async function loadSnapshots() {
  set({ status: 'loading' });
  try {
    const [snapshots, old] = await Promise.all([
      supabase.from('net_worth_snapshots').select('*').order('snapshot_date'),
      supabase.from('capital_calculator').select('date,cash,sales_cheque_and_credit,purchase_credit,available_stock,updated_at').eq('sector', 'Pelmadulla'),
    ]);
    const oldRows = old.data || [];
    if (snapshots.error) {
      if (tableMissing(snapshots.error)) set({ status: 'missing', snapshots: [], oldRows });
      else set({ status: 'error', message: snapshots.error.message, oldRows });
      return;
    }
    set({ status: 'ready', snapshots: snapshots.data || [], oldRows, message: '' });
  } catch (e: any) {
    set({ status: 'error', message: e.message || 'No connection' });
  }
}

/** Insert only: a saved month is never changed from the app. */
export async function saveSnapshot(row: Record<string, any>) {
  const { error } = await supabase.from('net_worth_snapshots').insert(row);
  if (error) {
    throw new Error(error.code === '23505' ? 'A snapshot for this month is already saved.' : error.message);
  }
  await loadSnapshots();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};
const getState = () => state;

export function useNetWorth() {
  const current = useSyncExternalStore(subscribe, getState, getState);
  useEffect(() => {
    if (state.status === 'idle') loadSnapshots();
  }, []);
  return current;
}
