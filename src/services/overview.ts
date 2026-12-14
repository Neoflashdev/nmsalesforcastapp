// Dashboard figures. Pure functions (no React Native imports) so Node can test them.

export type Period = 'today' | 'month';
export interface Range { from: string; to: string }   // YYYY-MM-DD, both included

const pad = (n: number) => String(n).padStart(2, '0');
const dayOf = (h: any): string => String(h.date || h.created_at || '').substring(0, 10);

export function addIsoDays(iso: string, days: number) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().substring(0, 10);
}

/**
 * Month: the 1st to today, against the same dates of last month.
 * Today: today, against the latest earlier day that has a bill.
 * Every tile uses these two ranges, so no two growth figures can disagree.
 */
export function periodRanges(period: Period, today: string, headers: any[]): { current: Range; previous: Range | null } {
  if (period === 'today') {
    const last = headers.reduce((max: string, h) => {
      const d = dayOf(h);
      return d < today && d > max ? d : max;
    }, '');
    return { current: { from: today, to: today }, previous: last ? { from: last, to: last } : null };
  }
  const [y, m, d] = today.split('-').map(Number);
  const prev = new Date(Date.UTC(y, m - 2, 1));
  const prevMonth = `${prev.getUTCFullYear()}-${pad(prev.getUTCMonth() + 1)}`;
  const prevDays = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();
  return {
    current: { from: `${today.substring(0, 7)}-01`, to: today },
    previous: { from: `${prevMonth}-01`, to: `${prevMonth}-${pad(Math.min(d, prevDays))}` },
  };
}

export function periodMetrics(headers: any[], details: any[], range: Range) {
  const used = headers.filter((h) => dayOf(h) >= range.from && dayOf(h) <= range.to);
  const ids = new Set(used.map((h) => h.id));
  const sales = used.reduce((s, h) => s + Number(h.grand_total || 0), 0);
  const discount = used.reduce((s, h) => s + Number(h.total_discount || 0), 0);
  // sales_details.profit is already net of the bill discount
  const profit = details.reduce((s, d) => (ids.has(d.sales_header_id) ? s + Number(d.profit || 0) : s), 0);
  return {
    bills: used.length,
    sales,
    profit,
    discount,
    margin: sales > 0 ? (profit / sales) * 100 : null,
    discountPct: sales + discount > 0 ? (discount / (sales + discount)) * 100 : null,
    avgBill: used.length ? sales / used.length : null,
    workingDays: new Set(used.map(dayOf)).size,
  };
}

/** Percentage change; null when there is nothing to compare with. */
export const growthPct = (now: number, before: number | null | undefined) =>
  before && before > 0 ? ((now - before) / before) * 100 : null;

/** One short money format for every tile: Rs.950, Rs.57k, Rs.1.19M */
export function compactMoney(v: number) {
  const n = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (n >= 999500) return `${sign}Rs.${(n / 1e6).toFixed(2)}M`;
  if (n >= 10000) return `${sign}Rs.${Math.round(n / 1000)}k`;
  if (n >= 999.5) return `${sign}Rs.${(n / 1000).toFixed(1)}k`;
  return `${sign}Rs.${Math.round(n)}`;
}

/** What to order, most urgent first: urgent items, then ABC class, then fewest days of cover. */
export function reorderList<T extends { orderQty: number; status: string; abcClass: string; stockCoverage: number }>(items: T[]) {
  return items
    .filter((c) => c.orderQty > 0)
    .sort((a, b) =>
      Number(b.status === 'urgent') - Number(a.status === 'urgent')
      || a.abcClass.localeCompare(b.abcClass)
      || a.stockCoverage - b.stockCoverage);
}

/** Unpaid supplier records dated on or before `limit` (overdue ones included). */
export function dueBy(rows: any[] | undefined, dateKey: string, doneKey: string, limit: string) {
  const due = (rows || []).filter((r) => !r[doneKey] && r[dateKey] && String(r[dateKey]).substring(0, 10) <= limit);
  return { count: due.length, amount: due.reduce((s, r) => s + Number(r.amount || 0), 0) };
}

/** Customer cheques still to be banked with a cheque date on or before `limit`. */
export function chequesDue(customers: { bills: { chequeDate: string; remainingAmount: number }[] }[], limit: string) {
  const due = customers.flatMap((c) => c.bills).filter((b) => b.remainingAmount > 0 && b.chequeDate <= limit);
  return { count: due.length, amount: due.reduce((s, b) => s + b.remainingAmount, 0) };
}
