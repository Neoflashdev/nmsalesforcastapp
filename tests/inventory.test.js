// Run: npm test
const assert = require('assert');
const f = require('../.test-build/forecast.js');
const inv = require('../.test-build/inventory.js');

const iso = (n) => new Date(Date.UTC(2026, 0, 1) + n * 86400000).toISOString().slice(0, 10);
const day = (n) => f.toDay(iso(n));

// Daily demand: 1 a day while in stock (70 days), then 14 stock-out days that must not count
const headers = [], details = [];
for (let i = 0; i < 84; i++) {
  headers.push({ id: 'h' + i, date: iso(i) });
  details.push({ sales_header_id: 'h' + i, product_id: i < 70 ? 'p' : 'other', quantity: 1 });
}
const h = f.buildHistory(headers, details, [], [{ product_id: 'p', quantity_in: 70, grn_date: iso(0) }]);
assert.strictEqual(f.recentDailyDemand(h, 'p', day(84)), 1);
// New item: 14 units on its first day, 20 days ago -> measured over 20 days, not 84
const h2 = f.buildHistory(headers, details.concat({ sales_header_id: 'h64', product_id: 'new', quantity: 14 }), [], []);
assert.strictEqual(f.recentDailyDemand(h2, 'new', day(84)), 0.7);
assert.strictEqual(f.recentDailyDemand(h2, 'never', day(84)), 0);

// ABC by profit
const abc = inv.abcByProfit([{ id: 'a', profit: 800 }, { id: 'b', profit: 150 }, { id: 'c', profit: 50 }, { id: 'loss', profit: -10 }]);
assert.deepStrictEqual(['a', 'b', 'c', 'loss'].map(i => abc.get(i)), ['A', 'B', 'C', 'C']);
assert.strictEqual(inv.abcByProfit([{ id: 'only', profit: 5 }]).get('only'), 'A');

// FSN
const weekly = (n) => Array.from({ length: n }, (_, w) => 1000 - w * 7);
const cls = (n) => inv.movementClass(weekly(n), 1000, 0).movement;
assert.deepStrictEqual([18, 17, 8, 7, 1, 0].map(cls), ['Fast', 'Medium', 'Medium', 'Slow', 'Slow', 'Non']);
assert.strictEqual(inv.movementClass(weekly(4), 1000, 1000 - 27).movement, 'Fast'); // 4 of 4 weeks old

// Order quantity per class
const base = { currentStock: 10, weeklyDemand: 10, dailyDemand: 10 / 7, abcClass: 'A', movement: 'Fast', daysSinceLastSale: 1, minPack: 12 };
const plan = (o) => inv.planStock({ ...base, ...o });
assert.strictEqual(plan({}).orderQty, 25);                       // 10 x (3 + 0.5) - 10
assert.strictEqual(plan({}).status, 'urgent');
assert.strictEqual(plan({ currentStock: 16 }).orderQty, 0);      // cover 1.6 weeks
assert.strictEqual(plan({ abcClass: 'B', movement: 'Medium', currentStock: 16 }).orderQty, 22); // ceil(37.5 - 16)
assert.strictEqual(plan({ abcClass: 'B', movement: 'Medium', currentStock: 16 }).status, 'soon');
assert.strictEqual(plan({ movement: 'Slow', currentStock: 1 }).orderQty, 0);
assert.strictEqual(plan({ movement: 'Slow', currentStock: 0 }).orderQty, 12);
assert.strictEqual(plan({ movement: 'Non', currentStock: 0, weeklyDemand: 0, dailyDemand: 0 }).orderQty, 0);

// Overstock vs dead
assert.strictEqual(plan({ currentStock: 500 }).status, 'overstock');                    // cover 350 days
assert.strictEqual(plan({ currentStock: 500, daysSinceLastSale: 91 }).status, 'dead');
assert.strictEqual(plan({ currentStock: 0, daysSinceLastSale: 91, movement: 'Non', weeklyDemand: 0, dailyDemand: 0 }).status, 'healthy');

// Season
const sold = new Map([[1000 - 360, 100]]);
assert.deepStrictEqual(inv.seasonCheck(sold, 1000, 0, 1, 40, 'Fast'), { lastYearSameWindowQty: 100, isSeason: true, seasonOrderQty: 60 });
assert.strictEqual(inv.seasonCheck(sold, 1000, 0, 4, 40, 'Fast').isSeason, false);
assert.strictEqual(inv.seasonCheck(sold, 1000, 0, 1, 0, 'Non').seasonOrderQty, 0);

assert.strictEqual(inv.medianQty([1, 12, 6, 6, 100]), 6);
assert.strictEqual(inv.gmroi(500, 365, 1000), 0.5);
assert.strictEqual(inv.gmroi(500, 365, 0), null);
console.log('inventory tests passed');
