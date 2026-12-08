// Demand Forecast screen helpers. Pure functions so Node can test them.
// Dates are local YYYY-MM-DD strings (Asia/Colombo).
//
// TODO (later phase): stock-out adjustment of the forecast quantities.
// TODO (later phase): seasonality.

export type HorizonId = '7' | '14' | '21' | 'month';

export const HORIZONS: { id: HorizonId; label: string }[] = [
  { id: '7', label: 'Next 7 days' },
  { id: '14', label: 'Next 14 days' },
  { id: '21', label: 'Next 21 days' },
  { id: 'month', label: 'Rest of month' },
];

export interface ForecastRow {
  product_id: string;
  product_name: string;
  likely: number;
  low: number;
  high: number;
  likely_value: number | null;
  likely_profit: number | null;
  routes_used: number;
  routes_without_history: number;
  weak_data: boolean;
}

export interface BacktestRow {
  window_start: string | null; // null = overall
  wape: number | null;
  bias: number | null;
  coverage: number | null;
  naive_wape: number | null;
  route_product_wape: number | null;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Calendar arithmetic in UTC only, so no time zone can move the day. */
function ymd(y: number, m: number, d: number) {
  const date = new Date(Date.UTC(y, m - 1, d));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** The horizon always starts today and includes both ends. */
export function horizonRange(id: HorizonId, today: string) {
  const [y, m, d] = today.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const days = id === 'month' ? lastDay - d + 1 : Number(id);
  return { from: today, to: ymd(y, m, d + days - 1), days };
}

/** Window length of the backtest that matches the horizon (at least a week). */
export const backtestDays = (horizonDays: number) => Math.min(31, Math.max(7, horizonDays));

/** Quantities: one decimal below 10, whole numbers above. */
export function qty(v: number) {
  const n = Number(v);
  return n > 0 && n < 10 ? String(Math.round(n * 10) / 10) : Math.round(n).toLocaleString('en-US');
}

export const percent = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${Math.round(Number(v) * 100)}%`);

export function totals(rows: ForecastRow[]) {
  return rows.reduce(
    (t, r) => ({
      likely: t.likely + Number(r.likely || 0),
      value: t.value + Number(r.likely_value || 0),
      profit: t.profit + Number(r.likely_profit || 0),
    }),
    { likely: 0, value: 0, profit: 0 }
  );
}

/** Highest likely profit first. "Zero" means nothing in the last 3 visits of any planned route. */
export function visibleProducts(rows: ForecastRow[], query: string, hideZero: boolean) {
  const q = query.trim().toLowerCase();
  return rows
    .filter((r) => (!hideZero || Number(r.likely) > 0) && r.product_name.toLowerCase().includes(q))
    .sort((a, b) => Number(b.likely_profit || 0) - Number(a.likely_profit || 0) || a.product_name.localeCompare(b.product_name));
}

/** Whether the method beat the naive baseline in the backtest; null if unknown. */
export function beatsNaive(row: BacktestRow | null | undefined) {
  if (!row || row.wape === null || row.naive_wape === null) return null;
  return Number(row.wape) < Number(row.naive_wape);
}
