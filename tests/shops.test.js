const assert = require('assert');
const s = require('../.test-build/shops.js');

const headers = [];
const details = [];
function bill(id, date, total, customer, lines, route = 'r1') {
  headers.push({ id, date, grand_total: total, customer_id: customer, route });
  for (let i = 0; i < lines; i++) details.push({ sales_header_id: id, product_name: `P${i}`, profit: 10 });
}

// Shop a: six bills, value halves
['2026-01-01', '2026-02-01', '2026-03-01'].forEach((d, i) => bill(`a${i}`, d, 1000, 'a', 12));
['2026-04-01', '2026-05-01', '2026-06-01'].forEach((d, i) => bill(`a${i + 3}`, d, 500, 'a', 2));
bill('b1', '2026-11-20', 300, 'b', 5);
bill('n1', '2026-11-25', 100, 'n', 1);

const customers = [{ id: 'a', name: 'Alpha' }, { id: 'b', name: 'Beta' }, { id: 'n', name: 'New Shop' }];
const bills = s.buildBills(headers, details);
const shops = s.buildShops(bills, customers, [{ id: 'r1', route_name: 'Route One' }]);

assert.strictEqual(bills.length, 8);
assert.deepStrictEqual(shops.map((x) => x.name).sort(), ['Alpha', 'Beta']);
assert.strictEqual(shops[0].routeName, 'Route One');

const recovery = s.shopRecovery(shops, '2026-12-05');
assert.strictEqual(recovery.length, 1);
assert.strictEqual(recovery[0].name, 'Alpha');
assert.strictEqual(recovery[0].daysSince, 187);
assert.strictEqual(recovery[0].avgBill, 750);
assert.deepStrictEqual(recovery[0].usualItems, ['P0', 'P1', 'P10']);

// Exactly 45 days without a bill needs recovery; 44 does not
assert.strictEqual(s.shopRecovery(shops, '2027-01-03').some((x) => x.name === 'Beta'), false);
assert.strictEqual(s.shopRecovery(shops, '2027-01-04').some((x) => x.name === 'Beta'), true);

const stats = s.billSizeStats(bills, 0);
assert.strictEqual(stats.billCount, 8);
assert.strictEqual(stats.smallCount, 5);
assert.deepStrictEqual(stats.bands.map((b) => b.count), [4, 1, 3, 0]);

const trends = s.billTrends(shops);
assert.strictEqual(trends.length, 1);
assert.strictEqual(trends[0].changePct, -50);
assert.strictEqual(trends[0].dropping, true);

const kpis = s.weeklyKpis(bills, shops, '2026-12-05');
assert.strictEqual(kpis.current.sales, 0);
assert.strictEqual(kpis.current.margin, null);
assert.strictEqual(kpis.activeShops, 1);
assert.strictEqual(s.weeklyKpis(bills, shops, '2026-06-02').current.sales, 500);
assert.strictEqual(s.weeklyKpis(bills, shops, '2026-06-02').previous.sales, 500);

assert.strictEqual(s.orderGap([0, 10 * 86400000, 30 * 86400000]).avgGap, 15);
assert.strictEqual(s.lowCoverAFast([
  { itemClass: 'A-Fast', stockCoverage: 5 },
  { itemClass: 'A-Fast', stockCoverage: 14 },
  { itemClass: 'B-Fast', stockCoverage: 1 },
]), 1);

console.log('shops tests passed');
