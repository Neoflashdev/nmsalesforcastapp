// Data for the Target screen. Writes only to monthly_targets and route_day_plan.
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../services/supabase';
import { PlanRow, RouteStat, BillRef, monthDays, customersByDay } from '../services/targets';

const SECTOR = 'Pelmadulla';
const SAVE_DELAY_MS = 700;

export interface MonthlyTarget {
  sales_target: number;
  note: string | null;
}

/** Who was billed on which route (read only), for counting working days. */
async function loadBillRefs(from: string, to: string) {
  const all: BillRef[] = [];
  for (let start = 0; ; start += 1000) {
    const page = check(
      await supabase.from('sales_header').select('date,route,customer_id')
        .eq('sector', SECTOR).eq('is_deleted', false).gte('date', from).lte('date', to)
        .order('id').range(start, start + 999)
    ) as BillRef[];
    all.push(...(page || []));
    if (!page || page.length < 1000) return all;
  }
}

/** The SQL file has not been run yet. */
const notInstalled = (e: any) => ['42P01', 'PGRST202', 'PGRST205'].includes(e?.code);

function check<T>(result: { data: T; error: any }): T {
  if (result.error) throw result.error;
  return result.data;
}

export function useTargets(month: string) {
  const [routes, setRoutes] = useState<RouteStat[]>([]);
  const [target, setTarget] = useState<MonthlyTarget | null>(null);
  const [plan, setPlan] = useState<Record<string, PlanRow>>({});
  const [actuals, setActuals] = useState<Record<string, number>>({});
  const [billed, setBilled] = useState<Record<string, Record<string, number>>>({});
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [canSaveCustomers, setCanSaveCustomers] = useState(false);
  const hasCustomerColumn = useRef(false); // added by supabase/sql/005

  const routeStats = useRef<RouteStat[] | null>(null); // once per screen load
  const timers = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; row: PlanRow }>());
  const queue = useRef(new Map<string, Promise<void>>()); // writes of one date run in order

  const write = useCallback((dates: string[], op: () => PromiseLike<{ error: any }>) => {
    const next = Promise.all(dates.map((d) => queue.current.get(d))).then(async () => {
      try {
        const { error } = await op();
        if (error) throw error;
      } catch (e: any) {
        setSaveError(`${dates[0]} was not saved: ${e.message || 'no connection'}`);
      }
    });
    dates.forEach((d) => queue.current.set(d, next));
    return next;
  }, []);

  const record = (row: PlanRow) => ({
    sector: SECTOR,
    plan_date: row.plan_date,
    day_type: row.day_type,
    route_id: row.route_id,
    target_value: row.target_value,
    updated_at: new Date().toISOString(), // a timestamp, not a plan date
  });

  const upsertDay = useCallback(
    (row: PlanRow) =>
      write([row.plan_date], () =>
        supabase.from('route_day_plan').upsert(
          {
            ...record(row),
            ...(hasCustomerColumn.current && row.customer_targets !== undefined
              ? { customer_targets: row.customer_targets }
              : {}),
          },
          { onConflict: 'sector,plan_date' }
        )
      ),
    [write]
  );

  const cancelPending = (date: string) => {
    const pending = timers.current.get(date);
    if (pending) clearTimeout(pending.timer);
    timers.current.delete(date);
  };

  /** Writes any target still waiting for its delay. */
  const flush = useCallback(() => {
    timers.current.forEach(({ timer, row }) => {
      clearTimeout(timer);
      upsertDay(row);
    });
    timers.current.clear();
  }, [upsertDay]);

  useEffect(() => flush, [flush]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setStatus('loading');
      setPlan({});
      setActuals({});
      setBilled({});
      setTarget(null);
      try {
        flush();
        await Promise.all(Array.from(queue.current.values()));
        const days = monthDays(month);
        const from = days[0].date;
        const to = days[days.length - 1].date;
        const [stats, targetRows, planRows, actualRows, customerColumn, billRefs] = await Promise.all([
          routeStats.current
            ? Promise.resolve(routeStats.current)
            : supabase.rpc('get_route_plan_stats', { p_sector: SECTOR }).then((r) => check(r) as RouteStat[]),
          supabase.from('monthly_targets').select('sales_target,note').eq('sector', SECTOR).eq('month', month).then(check),
          supabase.from('route_day_plan').select('*').eq('sector', SECTOR).gte('plan_date', from).lte('plan_date', to).then(check),
          supabase.rpc('get_daily_actuals', { p_from: from, p_to: to, p_sector: SECTOR }).then(check),
          supabase.from('route_day_plan').select('customer_targets').limit(1).then((r) => !r.error),
          loadBillRefs(from, to),
        ]);
        if (cancelled) return;
        routeStats.current = stats || [];
        hasCustomerColumn.current = customerColumn;
        setCanSaveCustomers(customerColumn);
        setRoutes(stats || []);
        const t = (targetRows as any[])?.[0];
        setTarget(t ? { sales_target: Number(t.sales_target), note: t.note } : null);
        setPlan(Object.fromEntries(((planRows as any[]) || []).map((r) => [
          r.plan_date,
          { ...r, target_value: r.target_value === null ? null : Number(r.target_value) },
        ])));
        setActuals(Object.fromEntries(((actualRows as any[]) || []).map((r) => [r.sale_date, Number(r.sales_total)])));
        setBilled(customersByDay(billRefs));
        setStatus('ready');
      } catch (e: any) {
        if (cancelled) return;
        setMessage(e.message || 'No connection');
        setStatus(notInstalled(e) ? 'missing' : 'error');
      }
    })();
    return () => { cancelled = true; };
  }, [month, reloadKey, flush]);

  /** Route, day off or poya: saved at once. */
  const setDay = useCallback((row: PlanRow) => {
    cancelPending(row.plan_date);
    setPlan((prev) => ({ ...prev, [row.plan_date]: row }));
    upsertDay(row);
  }, [upsertDay]);

  /** Typed target: saved after a short pause. */
  const setDayTarget = useCallback((row: PlanRow) => {
    cancelPending(row.plan_date);
    setPlan((prev) => ({ ...prev, [row.plan_date]: row }));
    const timer = setTimeout(() => {
      timers.current.delete(row.plan_date);
      upsertDay(row);
    }, SAVE_DELAY_MS);
    timers.current.set(row.plan_date, { timer, row });
  }, [upsertDay]);

  /** Several days at once (one request, so all or none), then `emptied` is cleared if given. */
  const setDays = useCallback((rows: PlanRow[], emptied?: string | null) => {
    const dates = rows.map((row) => row.plan_date).concat(emptied ? [emptied] : []);
    dates.forEach(cancelPending);
    setPlan((prev) => {
      const next = { ...prev, ...Object.fromEntries(rows.map((row) => [row.plan_date, row])) };
      if (emptied) delete next[emptied];
      return next;
    });
    write(dates, async () => {
      const saved = await supabase.from('route_day_plan').upsert(
        rows.map((row) => ({
          ...record(row),
          note: row.note ?? null,
          ...(hasCustomerColumn.current ? { customer_targets: row.customer_targets ?? null } : {}),
        })),
        { onConflict: 'sector,plan_date' }
      );
      if (saved.error || !emptied) return saved;
      return supabase.from('route_day_plan').delete().eq('sector', SECTOR).eq('plan_date', emptied);
    });
  }, [write]);

  const clearDay = useCallback((date: string) => {
    cancelPending(date);
    setPlan(({ [date]: _removed, ...rest }) => rest);
    write([date], () => supabase.from('route_day_plan').delete().eq('sector', SECTOR).eq('plan_date', date));
  }, [write]);

  const saveTarget = useCallback(async (sales_target: number, note: string | null) => {
    const { error } = await supabase.from('monthly_targets').upsert(
      { sector: SECTOR, month, sales_target, note, updated_at: new Date().toISOString() },
      { onConflict: 'sector,month' }
    );
    if (error) throw error;
    setTarget({ sales_target, note });
  }, [month]);

  const reload = useCallback(() => {
    routeStats.current = null;
    setSaveError(''); // the reload shows what was really saved
    setReloadKey((k) => k + 1);
  }, []);

  return { routes, target, plan, actuals, billed, status, message, saveError, canSaveCustomers, setDay, setDays, setDayTarget, clearDay, saveTarget, reload };
}

export interface RouteCustomer {
  customer_id: string;
  customer_name: string;
  last_bill_date: string | null;
  last_bill_value: number | null;
  avg_last3_visits: number;
  bought_visits: number;
  total_visits_considered: number;
  expected: number;
}

/** Customers of one route, loaded on demand and kept while the screen is open. */
export function useRouteCustomers(routeId: string | null, cache: Map<string, RouteCustomer[]>) {
  const [rows, setRows] = useState<RouteCustomer[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    setRows(routeId ? cache.get(routeId) || null : null);
    if (!routeId || cache.has(routeId)) return;
    let cancelled = false;
    supabase.rpc('get_route_customers', { p_route_id: routeId, p_sector: SECTOR }).then(({ data, error: e }) => {
      if (cancelled) return;
      if (e) {
        setError(e.message);
        return;
      }
      cache.set(routeId, (data || []) as RouteCustomer[]);
      setRows((data || []) as RouteCustomer[]);
    });
    return () => { cancelled = true; };
  }, [routeId, cache]);

  return { rows, error };
}
