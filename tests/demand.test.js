const assert = require('assert');
const d = require('../.test-build/demand.js');

assert.deepStrictEqual(d.horizonRange('7', '2026-12-07'), { from: '2026-12-07', to: '2026-12-13', days: 7 });
assert.deepStrictEqual(d.horizonRange('21', '2026-12-20'), { from: '2026-12-20', to: '2027-01-09', days: 21 });
assert.deepStrictEqual(d.horizonRange('month', '2026-12-07'), { from: '2026-12-07', to: '2026-12-31', days: 25 });
assert.deepStrictEqual(d.horizonRange('month', '2028-02-29'), { from: '2028-02-29', to: '2028-02-29', days: 1 });

assert.strictEqual(d.backtestDays(1), 7);
assert.strictEqual(d.backtestDays(25), 25);
assert.strictEqual(d.qty(2.345), '2.3');
assert.strictEqual(d.qty(1234.6), '1,235');
assert.strictEqual(d.qty(0), '0');
assert.strictEqual(d.percent(0.839), '84%');
assert.strictEqual(d.percent(null), '—');

const row = (product_name, likely, likely_value, likely_profit) => ({ product_name, likely, likely_value, likely_profit });
const rows = [row('Pen', 5, 100, 20), row('Book', 0, 0, 0), row('Eraser', 2, 40, 30), row('Glue', 1, 10, null)];
assert.deepStrictEqual(d.totals(rows), { likely: 8, value: 150, profit: 50 });
assert.deepStrictEqual(d.visibleProducts(rows, '', true).map((r) => r.product_name), ['Eraser', 'Pen', 'Glue']);
assert.deepStrictEqual(d.visibleProducts(rows, 'oo', false).map((r) => r.product_name), ['Book']);

assert.strictEqual(d.beatsNaive({ wape: 0.74, naive_wape: 0.77 }), true);
assert.strictEqual(d.beatsNaive({ wape: 0.84, naive_wape: 0.82 }), false);
assert.strictEqual(d.beatsNaive({ wape: null, naive_wape: 0.8 }), null);

console.log('demand tests passed');
