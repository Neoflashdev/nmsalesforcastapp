const assert = require('assert');
const o = require('../.test-build/overview');

const headers = [
  { id: '1', date: '2026-11-03', grand_total: 900, total_discount: 100 },
  { id: '2', date: '2026-11-20', grand_total: 500, total_discount: 0 },
  { id: '3', date: '2026-12-02', grand_total: 800, total_discount: 200 },
  { id: '4', date: '2026-12-14', grand_total: 200, total_discount: 0 },
];
const details = [
  { sales_header_id: '1', profit: 90 },
  { sales_header_id: '3', profit: 80 },
  { sales_header_id: '4', profit: 20 },
];

// month: same dates of last month, not its last days
const month = o.periodRanges('month', '2026-12-14', headers);
assert.deepStrictEqual(month.current, { from: '2026-12-01', to: '2026-12-14' });
assert.deepStrictEqual(month.previous, { from: '2026-11-01', to: '2026-11-14' });
// a shorter previous month is clamped
assert.strictEqual(o.periodRanges('month', '2027-03-31', []).previous.to, '2027-02-28');
assert.strictEqual(o.periodRanges('month', '2027-01-05', []).previous.to, '2026-12-05');

const today = o.periodRanges('today', '2026-12-14', headers);
assert.deepStrictEqual(today.previous, { from: '2026-12-02', to: '2026-12-02' });
assert.strictEqual(o.periodRanges('today', '2026-11-03', headers).previous, null);

const m = o.periodMetrics(headers, details, month.current);
assert.strictEqual(m.sales, 1000);
assert.strictEqual(m.profit, 100);
assert.strictEqual(m.margin, 10);
assert.strictEqual(m.discountPct, 200 / 1200 * 100);
assert.strictEqual(m.avgBill, 500);
assert.strictEqual(m.workingDays, 2);
assert.strictEqual(o.periodMetrics(headers, details, { from: '2027-01-01', to: '2027-01-02' }).margin, null);

assert.strictEqual(o.growthPct(80, 100), -20);
assert.strictEqual(o.growthPct(80, 0), null);

assert.strictEqual(o.compactMoney(950), 'Rs.950');
assert.strictEqual(o.compactMoney(2245), 'Rs.2.2k');
assert.strictEqual(o.compactMoney(418838), 'Rs.419k');
assert.strictEqual(o.compactMoney(1192580), 'Rs.1.19M');
assert.strictEqual(o.compactMoney(-57042), '-Rs.57k');
assert.strictEqual(o.compactMoney(999600), 'Rs.1.00M');

const items = [
  { id: 'c', orderQty: 5, status: 'soon', abcClass: 'A', stockCoverage: 2 },
  { id: 'b', orderQty: 5, status: 'urgent', abcClass: 'B', stockCoverage: 0 },
  { id: 'a2', orderQty: 5, status: 'urgent', abcClass: 'A', stockCoverage: 9 },
  { id: 'a1', orderQty: 5, status: 'urgent', abcClass: 'A', stockCoverage: 3 },
  { id: 'none', orderQty: 0, status: 'urgent', abcClass: 'A', stockCoverage: 0 },
];
assert.deepStrictEqual(o.reorderList(items).map((i) => i.id), ['a1', 'a2', 'b', 'c']);

assert.strictEqual(o.addIsoDays('2026-12-28', 7), '2027-01-04');
assert.deepStrictEqual(
  o.dueBy([{ amount: 10, due_date: '2026-12-20', is_paid: false }, { amount: 5, due_date: '2026-12-01', is_paid: true }, { amount: 7, due_date: '2027-01-30', is_paid: false }], 'due_date', 'is_paid', '2026-12-21'),
  { count: 1, amount: 10 }
);
assert.deepStrictEqual(
  o.chequesDue([{ bills: [{ chequeDate: '2026-12-15', remainingAmount: 40 }, { chequeDate: '2026-12-15', remainingAmount: 0 }, { chequeDate: '2027-02-01', remainingAmount: 9 }] }], '2026-12-21'),
  { count: 1, amount: 40 }
);

console.log('overview tests passed');
