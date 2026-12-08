// Target screen logic. Pure functions (no React Native imports) so Node can test them.
// All dates are local YYYY-MM-DD strings in Asia/Colombo.

export type DayType = 'route' | 'off' | 'poya';

/** Amounts typed per customer. Valid only for the route they were typed for. */
export interface CustomerTargets {
  route_id: string;
  values: Record<string, number | null>; // null = the box was emptied
}

export interface PlanRow {
  plan_date: string;
  day_type: DayType;
  route_id: string | null;
  target_value: number | null;
  note?: string | null;
  customer_targets?: CustomerTargets | null;
}

export interface RouteStat {
  route_id: string;
  route_name: string;
  last_visit_date: string | null;
  last_visit_total: number | null;
  last3_avg: number | null;
  days_since_last_visit: number | null;
  customer_count: number;
  suggested_target: number | null;
  is_inactive: boolean;
}

const COLOMBO_OFFSET_MINUTES = 330; // UTC+5:30, no daylight saving
const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

export function colomboToday(now = new Date()) {
  return ymd(new Date(now.getTime() + COLOMBO_OFFSET_MINUTES * 60000));
}

const parts = (month: string) => month.split('-').map(Number) as [number, number];

export function shiftMonth(month: string, by: number) {
  const [y, m] = parts(month);
  return ymd(new Date(Date.UTC(y, m - 1 + by, 1))).substring(0, 7);
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function monthLabel(month: string) {
  const [y, m] = parts(month);
  return `${MONTHS[m - 1]} ${y}`;
}

/** Every date of the month with a label such as "Mon 7". */
export function monthDays(month: string) {
  const [y, m] = parts(month);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => ({
    date: `${month}-${pad(i + 1)}`,
    label: `${WEEKDAYS[new Date(Date.UTC(y, m - 1, i + 1)).getUTCDay()]} ${i + 1}`,
  }));
}

export const roundTo100 = (v: number) => Math.round(v / 100) * 100;

export function defaultTarget(suggested: number | null | undefined) {
  return suggested === null || suggested === undefined ? null : roundTo100(Number(suggested));
}

export const MIN_WORKING_CUSTOMERS = 3;

export interface BillRef {
  date: string;
  route: string | null; // route name, as stored on the bill
  customer_id: string | null;
}

/** Different customers billed, per date and route name. */
export function customersByDay(bills: BillRef[]) {
  const seen: Record<string, Record<string, Set<string>>> = {};
  for (const b of bills) {
    if (!b.route || !b.customer_id) continue;
    const day = (seen[b.date] = seen[b.date] || {});
    (day[b.route] = day[b.route] || new Set()).add(b.customer_id);
  }
  const counts: Record<string, Record<string, number>> = {};
  for (const date of Object.keys(seen)) {
    counts[date] = Object.fromEntries(Object.entries(seen[date]).map(([route, ids]) => [route, ids.size]));
  }
  return counts;
}

/**
 * Different customers that decide whether a day was worked: those of the planned route, or, on a day
 * with no planned route, those of the route with the most.
 */
export function workingCustomers(row: PlanRow | undefined, routes: Record<string, number> | undefined, plannedName: string | undefined) {
  if (row?.day_type === 'route') return (plannedName && routes?.[plannedName]) || 0;
  return Math.max(0, ...Object.values(routes || {}));
}

export function monthSummary(
  month: string,
  plan: Record<string, PlanRow>,
  actuals: Record<string, number>,
  monthlyTarget: number | null,
  today: string,
  worked: Set<string> // dates that count as actual working days
) {
  let planned = 0;
  let plannedDays = 0;
  let offDays = 0;
  let actualToDate = 0;
  let plannedToDate = 0;
  let plannedDaysToDate = 0;
  let actualDays = 0;
  const days = monthDays(month);
  for (const { date } of days) {
    const row = plan[date];
    if (row?.day_type === 'route') {
      plannedDays += 1;
      planned += Number(row.target_value || 0);
    } else if (row) {
      offDays += 1;
    }
    if (date <= today) {
      actualToDate += actuals[date] || 0;
      if (worked.has(date)) actualDays += 1;
      if (row?.day_type === 'route') {
        plannedToDate += Number(row.target_value || 0);
        plannedDaysToDate += 1;
      }
    }
  }
  return {
    planned,
    gap: monthlyTarget === null ? null : monthlyTarget - planned,
    actualToDate,
    plannedToDate,
    gapToDate: actualToDate - plannedToDate, // positive = ahead of plan
    plannedDaysToDate,
    actualDays,
    plannedDays,
    offDays,
    unplannedDays: days.length - plannedDays - offDays,
  };
}

/** Result of a past planned route day; null when there is nothing to compare. */
export function dayResult(row: PlanRow | undefined, date: string, actual: number | undefined, today: string) {
  if (!row || row.day_type !== 'route' || date >= today || !row.target_value) return null;
  const sales = actual || 0;
  return { sales, met: sales >= row.target_value, difference: sales - row.target_value };
}

/** Typed amounts of the day's current route. */
export function typedAmounts(row: PlanRow | undefined): Record<string, number | null> {
  const saved = row?.customer_targets;
  return row?.route_id && saved && saved.route_id === row.route_id ? saved.values : {};
}

/** A customer's planned amount: the typed one, else the average of the last visits. */
export function customerAmount(values: Record<string, number | null>, customer: { customer_id: string; expected: number }) {
  const typed = values[customer.customer_id];
  return typed === undefined ? Number(customer.expected || 0) : typed ?? 0;
}

/**
 * A planned route day becomes a day off: its route and the following ones each move to the next
 * working day of the same month. Off and poya days are skipped, an empty day ends the move, and
 * the route with no day left in the month is returned as `dropped`.
 */
export function shiftRoutes(plan: Record<string, PlanRow>, date: string, offType: 'off' | 'poya') {
  const rows: PlanRow[] = [{ plan_date: date, day_type: offType, route_id: null, target_value: null, note: null, customer_targets: null }];
  let carry: PlanRow | null = plan[date]?.day_type === 'route' ? plan[date] : null;
  for (const day of monthDays(date.substring(0, 7))) {
    if (!carry) break;
    const row: PlanRow | undefined = plan[day.date];
    if (day.date <= date || (row && row.day_type !== 'route')) continue;
    rows.push({ ...carry, plan_date: day.date });
    carry = row || null;
  }
  return { rows, moved: rows.length - 1, dropped: carry };
}

/**
 * The reverse of shiftRoutes, for an off day that is now worked: the following routes each move one
 * working day earlier, up to the first empty day. `vacated` is the day left without a route.
 */
export function pullRoutes(plan: Record<string, PlanRow>, date: string) {
  const rows: PlanRow[] = [];
  let free = date;
  for (const day of monthDays(date.substring(0, 7))) {
    const row: PlanRow | undefined = plan[day.date];
    if (day.date <= date || (row && row.day_type !== 'route')) continue;
    if (!row) break;
    rows.push({ ...row, plan_date: free });
    free = day.date;
  }
  return { rows, vacated: rows.length ? free : null };
}

/** Poya days (date -> name) from an iCalendar holiday feed. "Day after ..." holidays are left out. */
export function parsePoyaDays(ics: string) {
  const days: Record<string, string> = {};
  const text = ics.replace(/\r/g, '').replace(/\n[ \t]/g, '');
  for (const event of text.split('BEGIN:VEVENT').slice(1)) {
    const date = event.match(/\nDTSTART[^:\n]*:(\d{4})(\d{2})(\d{2})/);
    const name = event.match(/\nSUMMARY:(.*)/)?.[1].trim();
    if (!date || !name || !/poya/i.test(name) || /^day (after|following)/i.test(name)) continue;
    days[`${date[1]}-${date[2]}-${date[3]}`] = name;
  }
  return days;
}

/** The saved plan, plus a Poya day off on every Poya date that has nothing saved. */
export function withPoya(plan: Record<string, PlanRow>, month: string, poyaDays: Record<string, string>) {
  const view: Record<string, PlanRow> = { ...plan };
  for (const { date } of monthDays(month)) {
    if (poyaDays[date] && !view[date]) view[date] = { plan_date: date, day_type: 'poya', route_id: null, target_value: null };
  }
  return view;
}

/** Number of planned days per route in the month, to warn about repeats. */
export function routeUse(plan: Record<string, PlanRow>) {
  const use: Record<string, number> = {};
  Object.values(plan).forEach((r) => {
    if (r.route_id) use[r.route_id] = (use[r.route_id] || 0) + 1;
  });
  return use;
}

/** Routes matching the search; inactive ones last. */
export function filterRoutes(routes: RouteStat[], query: string) {
  const q = query.trim().toLowerCase();
  return routes
    .filter((r) => r.route_name.toLowerCase().includes(q))
    .sort((a, b) => Number(a.is_inactive) - Number(b.is_inactive) || a.route_name.localeCompare(b.route_name));
}
