// Shop, bill and KPI analysis. Pure functions (no React Native imports) so Node can test them.
import { toDay } from './forecast';

export const SHOP_RULES = {
  inactiveDays: 45,     // no bill for this long = needs recovery; billed within it = active
  lostDays: 120,
  smallBillItems: 10,   // bills with fewer lines than this are "small"
  trendBills: 3,        // last N bills compared with the N before them
  dropRatio: 0.2,
  usualItems: 3,
};

const BANDS = [
  { label: '1–4 items', min: 0, max: 4 },
  { label: '5–9 items', min: 5, max: 9 },
  { label: '10–19 items', min: 10, max: 19 },
  { label: '20+ items', min: 20, max: Infinity },
];

export interface Bill {
  id: string;
  date: string;        // YYYY-MM-DD
  day: number;
  total: number;
  profit: number;
  items: number;       // line items
  customerId: string | null;
  routeId: string | null;
  products: string[];  // product names on the bill, no repeats
}

export interface Shop {
  id: string;
  name: string;
  routeName: string;
  bills: Bill[];       // oldest first
}

const average = (values: number[]) => (values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0);

export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Average days between orders. `times` are distinct order timestamps (ms), at least one. */
export function orderGap(times: number[]) {
  const sorted = [...times].sort((a, b) => a - b);
  const gaps: number[] = [];
  for (let i = 1; i < sorted.length; i++) gaps.push(Math.round((sorted[i] - sorted[i - 1]) / 86400000));
  return { avgGap: gaps.length ? Math.round(average(gaps)) : null, last: sorted[sorted.length - 1] };
}

/** Inputs must already be limited to one sector and exclude deleted rows. */
export function buildBills(headers: any[], details: any[]): Bill[] {
  const bills = new Map<string, Bill>();
  for (const h of headers) {
    const date = h.date || h.created_at;
    if (!date) continue;
    bills.set(h.id, {
      id: h.id,
      date: date.substring(0, 10),
      day: toDay(date),
      total: Number(h.grand_total || 0),
      profit: 0,
      items: 0,
      customerId: h.customer_id || null,
      routeId: h.route || null,
      products: [],
    });
  }
  for (const d of details) {
    const bill = bills.get(d.sales_header_id);
    if (!bill) continue;
    bill.items += 1;
    bill.profit += Number(d.profit || 0);
    bill.customerId = bill.customerId || d.customer_id || null;
    bill.routeId = d.route_id || bill.routeId;
    if (d.product_name && !bill.products.includes(d.product_name)) bill.products.push(d.product_name);
  }
  return Array.from(bills.values()).sort((a, b) => a.day - b.day);
}

/** Bills grouped per shop. "New shop" placeholder customers are left out. */
export function buildShops(bills: Bill[], customers: any[], routes: any[]): Shop[] {
  const names = new Map<string, string>(customers.map((c) => [c.id, c.name || 'Unknown']));
  const routeNames = new Map<string, string>(routes.map((r) => [r.id, r.route_name]));
  const shops = new Map<string, Shop>();
  for (const bill of bills) {
    if (!bill.customerId) continue;
    const name = names.get(bill.customerId) || 'Unknown';
    if (name.toLowerCase().includes('new shop')) continue;
    let shop = shops.get(bill.customerId);
    if (!shop) shops.set(bill.customerId, (shop = { id: bill.customerId, name, routeName: 'No route', bills: [] }));
    shop.bills.push(bill);
    // Bills are oldest first, so the latest route wins
    if (bill.routeId) shop.routeName = routeNames.get(bill.routeId) || bill.routeId;
  }
  return Array.from(shops.values());
}

function usualItems(bills: Bill[]) {
  const counts = new Map<string, number>();
  bills.forEach((b) => b.products.forEach((p) => counts.set(p, (counts.get(p) || 0) + 1)));
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, SHOP_RULES.usualItems)
    .map(([name]) => name);
}

export function shopRecovery(shops: Shop[], today: string) {
  const todayDay = toDay(today);
  return shops
    .map((shop) => {
      const last = shop.bills[shop.bills.length - 1];
      return {
        id: shop.id,
        name: shop.name,
        routeName: shop.routeName,
        lastBillDate: last.date,
        daysSince: todayDay - last.day,
        billCount: shop.bills.length,
        avgBill: average(shop.bills.map((b) => b.total)),
        avgGapDays: orderGap(Array.from(new Set(shop.bills.map((b) => b.day * 86400000)))).avgGap,
        usualItems: usualItems(shop.bills),
      };
    })
    .filter((s) => s.daysSince >= SHOP_RULES.inactiveDays);
}

export type RecoveryShop = ReturnType<typeof shopRecovery>[number];

/** Share of small bills and average value by item count, for bills on or after `fromDay`. */
export function billSizeStats(bills: Bill[], fromDay: number) {
  const used = bills.filter((b) => b.day >= fromDay && b.items > 0);
  const small = used.filter((b) => b.items < SHOP_RULES.smallBillItems).length;
  return {
    billCount: used.length,
    smallCount: small,
    smallShare: used.length ? (small / used.length) * 100 : 0,
    avgBill: average(used.map((b) => b.total)),
    bands: BANDS.map((band) => {
      const inBand = used.filter((b) => b.items >= band.min && b.items <= band.max);
      return { label: band.label, count: inBand.length, avgBill: average(inBand.map((b) => b.total)) };
    }),
  };
}

/** Per shop: last N bills against the N before. Shops with too few bills are left out. */
export function billTrends(shops: Shop[]) {
  const n = SHOP_RULES.trendBills;
  return shops
    .filter((s) => s.bills.length >= n * 2)
    .map((s) => {
      const values = s.bills.slice(-n * 2).map((b) => b.total);
      const previous = average(values.slice(0, n));
      const recent = average(values.slice(n));
      const change = previous > 0 ? (recent - previous) / previous : 0;
      return {
        id: s.id,
        name: s.name,
        routeName: s.routeName,
        values,
        previous,
        recent,
        changePct: change * 100,
        lastBillDate: s.bills[s.bills.length - 1].date,
        dropping: change < -SHOP_RULES.dropRatio,
      };
    })
    .sort((a, b) => a.changePct - b.changePct);
}

export function activeShopCount(shops: Shop[], asOfDay: number) {
  return shops.filter((s) => s.bills.some((b) => b.day <= asOfDay && asOfDay - b.day < SHOP_RULES.inactiveDays)).length;
}

function periodTotals(bills: Bill[], month: string, lastDayOfMonth: number) {
  const used = bills.filter((b) => b.date.startsWith(month) && Number(b.date.substring(8, 10)) <= lastDayOfMonth);
  const sales = used.reduce((s, b) => s + b.total, 0);
  const profit = used.reduce((s, b) => s + b.profit, 0);
  return { sales, margin: sales > 0 ? (profit / sales) * 100 : null, avgBill: used.length ? sales / used.length : null };
}

/** This month to date against the same days of last month; active shops against 7 days ago. */
export function weeklyKpis(bills: Bill[], shops: Shop[], today: string) {
  const [year, month, day] = today.split('-').map(Number);
  const prevMonth = new Date(Date.UTC(year, month - 2, 1)).toISOString().substring(0, 7);
  const todayDay = toDay(today);
  return {
    current: periodTotals(bills, today.substring(0, 7), day),
    previous: periodTotals(bills, prevMonth, day),
    activeShops: activeShopCount(shops, todayDay),
    activeShopsBefore: activeShopCount(shops, todayDay - 7),
  };
}

export const LOW_COVER_DAYS = 14;

export function lowCoverAFast(calculations: { itemClass: string; stockCoverage: number }[]) {
  return calculations.filter((c) => c.itemClass === 'A-Fast' && c.stockCoverage < LOW_COVER_DAYS).length;
}
