// Baseline forecast and accuracy. Mirrors scratch/forecast_eval.py - keep both in sync.
// Pure functions only (no React Native imports) so they can be tested with Node.

export const BASELINE_WINDOW_DAYS = 84; // 12 weeks
export const MIN_AVAILABLE_DAYS = 14;
// Excluding stock-out days may raise the rate by at most this factor over the all-days average
export const MAX_STOCKOUT_UPLIFT = 1.25;
export const RECENT_MONTHS = 3;
export const MIN_COMPARED_MONTHS = 2;
export const MODEL_STALE_DAYS = 40;
// Working-day method: a day is worked when the sector made at least this many bills
export const MIN_BILLS_WORKING_DAY = 3;
export const MIN_AVAILABLE_WORKING_DAYS = 10;

export type ForecastMethod = 'AI' | 'Baseline';

export interface ProductAccuracy {
  aiWape: number | null;
  baselineWape: number | null;
  months: number;
  method: ForecastMethod;
}

export interface AccuracySummary {
  aiWape: number | null;
  baselineWape: number | null;
  months: string[];
  lastUpdated: string | null; // latest training date found in forecast_accuracy
}

const DAY_MS = 86400000;
export const toDay = (iso: string) => Math.floor(Date.parse(iso.substring(0, 10) + 'T00:00:00Z') / DAY_MS);
const monthStartDay = (month: string) => toDay(`${month}-01`);
const nextMonthStartDay = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return Math.floor(Date.UTC(y, m, 1) / DAY_MS);
};

type Daily = Map<string, Map<number, number>>;

function addDaily(map: Daily, pid: string, day: number, qty: number) {
  let days = map.get(pid);
  if (!days) map.set(pid, (days = new Map()));
  days.set(day, (days.get(day) || 0) + qty);
}

function sumRange(days: Map<number, number> | undefined, start: number, end: number) {
  let total = 0;
  days?.forEach((q, d) => { if (d >= start && d < end) total += q; });
  return total;
}

/** Inputs must already be limited to one sector and exclude deleted rows. */
export function buildHistory(headers: any[], details: any[], returns: any[], stocks: any[]) {
  const headerDay = new Map<string, number>();
  const dayBills = new Map<number, Set<string>>();
  let firstDay = Infinity;
  for (const h of headers) {
    const date = h.date || h.created_at;
    if (!date) continue;
    const day = toDay(date);
    headerDay.set(h.id, day);
    let bills = dayBills.get(day);
    if (!bills) dayBills.set(day, (bills = new Set()));
    bills.add(h.id);
  }
  const workingDays = new Set<number>();
  dayBills.forEach((bills, day) => { if (bills.size >= MIN_BILLS_WORKING_DAY) workingDays.add(day); });
  const sold: Daily = new Map();
  for (const d of details) {
    const day = headerDay.get(d.sales_header_id);
    if (day === undefined) continue;
    firstDay = Math.min(firstDay, day);
    addDaily(sold, d.product_id, day, d.quantity || 0);
  }
  const returned: Daily = new Map();
  for (const r of returns) {
    if (r.created_at) addDaily(returned, r.product_id, toDay(r.created_at), r.return_qty || 0);
  }
  const received: Daily = new Map();
  for (const s of stocks) {
    const date = s.grn_date || s.created_at;
    if (date) addDaily(received, s.product_id, toDay(date), s.quantity_in || 0);
  }
  return { sold, returned, received, firstDay, workingDays, billedDays: new Set(dayBills.keys()) };
}

export type History = ReturnType<typeof buildHistory>;

/**
 * Days in [start, end) on which the product could be sold (not stocked out).
 * `counts` limits which days are counted; the stock is replayed over every day.
 */
function availableDays(
  received: Map<number, number> | undefined,
  sold: Map<number, number> | undefined,
  start: number,
  end: number,
  counts: (day: number) => boolean = () => true
) {
  if (!received) { // no stock records: cannot tell
    let all = 0;
    for (let day = start; day < end; day++) if (counts(day)) all++;
    return all;
  }
  let stock = sumRange(received, -Infinity, start) - sumRange(sold, -Infinity, start);
  let count = 0;
  for (let day = start; day < end; day++) {
    stock += received.get(day) || 0;
    const soldToday = sold?.get(day) || 0;
    if ((stock > 0 || soldToday > 0) && counts(day)) count++;
    stock -= soldToday;
  }
  return count;
}

/** Net units per day from `start` up to `asOfDay`, ignoring stock-out days. */
function rateBetween(h: History, pid: string, start: number, asOfDay: number) {
  if (!(start < asOfDay)) return 0;
  const sold = h.sold.get(pid);
  let days = availableDays(h.received.get(pid), sold, start, asOfDay);
  if (days < MIN_AVAILABLE_DAYS) days = asOfDay - start;
  days = Math.max(days, (asOfDay - start) / MAX_STOCKOUT_UPLIFT);
  const net = Math.max(0, sumRange(sold, start, asOfDay) - sumRange(h.returned.get(pid), start, asOfDay));
  return net / days;
}

/** Net units per day over the 12 weeks before `asOfDay`, ignoring stock-out days. */
export function dailyRate(h: History, pid: string, asOfDay: number) {
  return rateBetween(h, pid, Math.max(asOfDay - BASELINE_WINDOW_DAYS, h.firstDay), asOfDay);
}

/** Day the product first appeared (first receipt or sale), or Infinity. */
export function firstProductDay(h: History, pid: string) {
  let first = Infinity;
  h.received.get(pid)?.forEach((_, d) => { first = Math.min(first, d); });
  h.sold.get(pid)?.forEach((_, d) => { first = Math.min(first, d); });
  return first;
}

/**
 * Current daily demand. Same as the baseline, except that a new item is measured
 * from its first appearance (at least MIN_AVAILABLE_DAYS), not over all 12 weeks.
 */
export function recentDailyDemand(h: History, pid: string, asOfDay: number) {
  const first = firstProductDay(h, pid);
  if (!Number.isFinite(first)) return 0;
  const start = Math.max(asOfDay - BASELINE_WINDOW_DAYS, h.firstDay, Math.min(first, asOfDay - MIN_AVAILABLE_DAYS));
  return rateBetween(h, pid, start, asOfDay);
}

export function countWorkingDays(h: History, start: number, end: number) {
  let count = 0;
  for (let day = start; day < end; day++) if (h.workingDays.has(day)) count++;
  return count;
}

/**
 * Net units per WORKING day over the 12 weeks before `asOfDay`, ignoring working days on which the
 * product was stocked out. A new item is measured from its first appearance (at least
 * MIN_AVAILABLE_WORKING_DAYS working days). Mirrors working_rate in scratch/forecast_eval.py.
 */
export function workingRate(h: History, pid: string, asOfDay: number) {
  const none = { start: asOfDay, workingDays: 0, availableDays: 0, rate: 0 };
  const first = firstProductDay(h, pid);
  if (!Number.isFinite(first)) return none;
  const windowStart = Math.max(asOfDay - BASELINE_WINDOW_DAYS, h.firstDay);
  let minStart = asOfDay;
  for (let found = 0; found < MIN_AVAILABLE_WORKING_DAYS && minStart > windowStart; ) {
    minStart--;
    if (h.workingDays.has(minStart)) found++;
  }
  const start = Math.max(windowStart, Math.min(first, minStart));
  const worked = countWorkingDays(h, start, asOfDay);
  if (!worked) return none;
  const sold = h.sold.get(pid);
  let days = availableDays(h.received.get(pid), sold, start, asOfDay, (d) => h.workingDays.has(d));
  if (days < MIN_AVAILABLE_WORKING_DAYS) days = worked;
  days = Math.max(days, worked / MAX_STOCKOUT_UPLIFT);
  const net = Math.max(0, sumRange(sold, start, asOfDay) - sumRange(h.returned.get(pid), start, asOfDay));
  return { start, workingDays: worked, availableDays: days, rate: net / days };
}

export function baselineMonthQty(h: History, pid: string, month: string, asOf: string) {
  const days = nextMonthStartDay(month) - monthStartDay(month);
  return dailyRate(h, pid, toDay(asOf)) * days;
}

const wape = (absError: number, actual: number) => (actual > 0 ? (absError / actual) * 100 : null);

/**
 * Compares the stored AI predictions with the baseline at product-month level
 * (routes summed). Only finished months count. AI is chosen for a product only
 * when its error over the last RECENT_MONTHS is lower than the baseline's.
 */
export function evaluateForecasts(rows: any[], h: History, today: string) {
  const currentMonth = today.substring(0, 7);
  const grouped = new Map<string, Map<string, { ai: number; asOf: string }>>();
  const currentAi = new Map<string, number>();
  let lastUpdated: string | null = null;

  for (const r of rows) {
    const month: string = r.prediction_month;
    if (!month) continue;
    const trained = r.trained_at ? String(r.trained_at).substring(0, 10) : '';
    if (trained && (!lastUpdated || trained > lastUpdated)) lastUpdated = trained;
    const qty = Number(r.predicted_qty || 0);
    if (month === currentMonth) currentAi.set(r.product_id, (currentAi.get(r.product_id) || 0) + qty);
    if (month >= currentMonth) continue;

    let months = grouped.get(r.product_id);
    if (!months) grouped.set(r.product_id, (months = new Map()));
    const monthStart = `${month}-01`;
    // The baseline may only use data the AI prediction also had
    const asOf = trained && trained < monthStart ? trained : monthStart;
    const g = months.get(month) || { ai: 0, asOf };
    g.ai += qty;
    months.set(month, g);
  }

  const byProduct = new Map<string, ProductAccuracy>();
  const evaluated = new Set<string>();
  let aiErr = 0, baseErr = 0, actualSum = 0;

  grouped.forEach((months, pid) => {
    const results = Array.from(months.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, g]) => {
        const start = monthStartDay(month);
        const end = nextMonthStartDay(month);
        const actual = Math.max(0, sumRange(h.sold.get(pid), start, end) - sumRange(h.returned.get(pid), start, end));
        const base = baselineMonthQty(h, pid, month, g.asOf);
        evaluated.add(month);
        aiErr += Math.abs(g.ai - actual);
        baseErr += Math.abs(base - actual);
        actualSum += actual;
        return { actual, aiErr: Math.abs(g.ai - actual), baseErr: Math.abs(base - actual) };
      })
      .slice(-RECENT_MONTHS);

    const a = results.reduce((s, r) => s + r.aiErr, 0);
    const b = results.reduce((s, r) => s + r.baseErr, 0);
    const act = results.reduce((s, r) => s + r.actual, 0);
    byProduct.set(pid, {
      aiWape: wape(a, act),
      baselineWape: wape(b, act),
      months: results.length,
      method: results.length >= MIN_COMPARED_MONTHS && a < b ? 'AI' : 'Baseline',
    });
  });

  const summary: AccuracySummary = {
    aiWape: wape(aiErr, actualSum),
    baselineWape: wape(baseErr, actualSum),
    months: Array.from(evaluated).sort(),
    lastUpdated,
  };
  return { byProduct, summary, currentAi };
}

/** Age of the model in days, or null when the training date is unknown. */
export function modelAgeDays(trainedAt: string | undefined, today: string) {
  if (!trainedAt || trainedAt === 'N/A') return null;
  const age = toDay(today) - toDay(trainedAt);
  return Number.isFinite(age) ? age : null;
}
