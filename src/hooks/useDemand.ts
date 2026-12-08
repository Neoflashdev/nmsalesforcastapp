// Data for the Demand Forecast screen. Read only.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../services/supabase';
import { BacktestRow, ForecastRow } from '../services/demand';

const SECTOR = 'Pelmadulla';

export interface PlannedRoute {
  plan_date: string;
  route_id: string;
  route_name: string | null;
  visits_used: number;
}

export interface RouteBreakdown {
  plan_date: string;
  route_name: string | null;
  visits_used: number;
  mean_rp: number;
  last_qty: number[] | null;
}

type Forecast = { routes: PlannedRoute[]; products: ForecastRow[] };
type Status = 'loading' | 'ready' | 'missing' | 'error';

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return (data || []) as T;
}

/** Forecast of one horizon, cached per horizon until the screen is focused again. */
export function useDemandForecast(from: string, to: string) {
  const cache = useRef(new Map<string, Forecast>());
  const [data, setData] = useState<Forecast | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [message, setMessage] = useState('');
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => {
    cache.current.clear();
    setVersion((v) => v + 1);
  }, []);

  // The plan may have changed on the Target screen meanwhile
  const focused = useRef(false);
  useFocusEffect(useCallback(() => {
    if (focused.current) reload();
    focused.current = true;
  }, [reload]));

  useEffect(() => {
    const key = `${from}|${to}`;
    const hit = cache.current.get(key);
    if (hit) {
      setData(hit);
      setStatus('ready');
      return;
    }
    let cancelled = false;
    setStatus('loading');
    setData(null);
    const args = { p_from: from, p_to: to, p_sector: SECTOR };
    Promise.all([rpc<PlannedRoute[]>('get_forecast_routes', args), rpc<ForecastRow[]>('get_demand_forecast', args)])
      .then(([routes, products]) => {
        if (cancelled) return;
        cache.current.set(key, { routes, products });
        setData({ routes, products });
        setStatus('ready');
      })
      .catch((e: any) => {
        if (cancelled) return;
        setMessage(e.message || 'No connection');
        setStatus(['42P01', 'PGRST202', 'PGRST205'].includes(e.code) ? 'missing' : 'error');
      });
    return () => { cancelled = true; };
  }, [from, to, version]);

  return { data, status, message, reload, cache: cache.current };
}

const backtests = new Map<string, BacktestRow>(); // history changes once a day at most

/** Overall backtest result for a window length. A failure never blocks the forecast. */
export function useBacktest(windowDays: number, today: string) {
  const key = `${today}|${windowDays}`;
  const [result, setResult] = useState<{ key: string; row: BacktestRow | null; error: string }>({ key: '', row: null, error: '' });

  useEffect(() => {
    const hit = backtests.get(key);
    if (hit) {
      setResult({ key, row: hit, error: '' });
      return;
    }
    let cancelled = false;
    rpc<BacktestRow[]>('get_forecast_backtest', { p_window_days: windowDays, p_sector: SECTOR })
      .then((rows) => {
        const overall = rows.find((r) => r.window_start === null) || null;
        if (overall) backtests.set(key, overall);
        if (!cancelled) setResult({ key, row: overall, error: overall ? '' : 'Not enough history' });
      })
      .catch((e: any) => {
        if (!cancelled) setResult({ key, row: null, error: e.message || 'No connection' });
      });
    return () => { cancelled = true; };
  }, [key, windowDays]);

  const current = result.key === key;
  return { backtest: current ? result.row : null, backtestError: current ? result.error : '', backtestLoading: !current };
}

/** Per-route breakdown of one product, loaded when its row is opened. */
export function useRouteBreakdown(from: string, to: string, productId: string | null) {
  const [rows, setRows] = useState<RouteBreakdown[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setRows(null);
    setError('');
    if (!productId) return;
    let cancelled = false;
    rpc<RouteBreakdown[]>('get_demand_forecast_by_route', { p_from: from, p_to: to, p_product_id: productId, p_sector: SECTOR })
      .then((data) => { if (!cancelled) setRows(data); })
      .catch((e: any) => { if (!cancelled) setError(e.message || 'No connection'); });
    return () => { cancelled = true; };
  }, [from, to, productId]);

  return { rows, error };
}
