// Run: npm test
const assert = require('assert');
const f = require('../.test-build/forecast.js');

const iso = (n) => new Date(Date.UTC(2026, 0, 1) + n * 86400000).toISOString().slice(0, 10);

// 1 unit a day for 42 days, then stocked out for the next 42 days
const headers = [], details = [];
for (let i = 0; i < 42; i++) {
  headers.push({ id: 'h' + i, date: iso(i) });
  details.push({ sales_header_id: 'h' + i, product_id: 'p', quantity: 1 });
}
const stocks = [{ product_id: 'p', quantity_in: 42, grn_date: iso(0) }];
const h = f.buildHistory(headers, details, [], stocks);
// March has 31 days. Excluding the stock-out days would give 31; the 1.25x cap holds it to 19.4
assert.strictEqual(Math.round(f.baselineMonthQty(h, 'p', '2026-03', iso(84))), 19);
// A short stock-out (below the cap) is excluded fully: 70 sold in 70 available days
const h1 = f.buildHistory(headers.concat(Array.from({ length: 28 }, (_, i) => ({ id: 'x' + i, date: iso(42 + i) }))),
  details.concat(Array.from({ length: 28 }, (_, i) => ({ sales_header_id: 'x' + i, product_id: 'p', quantity: 1 }))),
  [], [{ product_id: 'p', quantity_in: 70, grn_date: iso(0) }]);
assert.strictEqual(Math.round(f.baselineMonthQty(h1, 'p', '2026-03', iso(84))), 31);
// Without stock records every day counts
const h2 = f.buildHistory(headers, details, [], []);
assert.strictEqual(Math.round(f.baselineMonthQty(h2, 'p', '2026-03', iso(84))), 16);

// Method choice: AI only when it beat the baseline in at least 2 months
const daily = [], dd = [];
for (let i = 0; i < 150; i++) {
  daily.push({ id: 'd' + i, date: iso(i) });
  dd.push({ sales_header_id: 'd' + i, product_id: 'p', quantity: i < 90 ? 1 : 2 });
}
const h3 = f.buildHistory(daily, dd, [], []);
const row = (month, qty) => ({ product_id: 'p', prediction_month: month, predicted_qty: qty, trained_at: month + '-01' });
const good = f.evaluateForecasts([row('2026-04', 60), row('2026-05', 62)], h3, '2026-06-10');
assert.strictEqual(good.byProduct.get('p').method, 'AI');
assert.ok(good.summary.aiWape < good.summary.baselineWape);
const bad = f.evaluateForecasts([row('2026-04', 500), row('2026-05', 500)], h3, '2026-06-10');
assert.strictEqual(bad.byProduct.get('p').method, 'Baseline');
const single = f.evaluateForecasts([row('2026-05', 62)], h3, '2026-06-10');
assert.strictEqual(single.byProduct.get('p').method, 'Baseline');

assert.strictEqual(f.modelAgeDays('2026-09-01 03:18:51', '2026-12-05'), 95);
console.log('forecast tests passed');
