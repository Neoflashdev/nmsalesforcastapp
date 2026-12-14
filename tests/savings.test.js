const assert = require('assert');
const { savingsPots, potNameError } = require('../.test-build/savings');

const rows = [
  { id: 'r1', date: '2026-12-01', amount: 2000, category: 'Savings Pot', description: 'Box', reference_id: 'p1' },
  { id: 'r2', date: '2026-12-01', amount: 0, category: 'Savings Pot', description: 'Another', reference_id: 'p2' },
  { id: 'a', date: '2026-12-02', amount: -100.1, category: 'Savings', reference_id: 'p1' },
  { id: 'b', date: '2026-12-03', amount: -520.2, category: 'Savings', reference_id: 'p1' },
  { id: 'c', date: '2026-12-04', amount: 300, category: 'Savings', reference_id: 'p1' },
  { id: 'd', date: '2026-12-04', amount: -5000, category: 'Savings', reference_id: 'p2' },
  { id: 'e', date: '2026-12-04', amount: -999, category: 'Transfer', reference_id: 'p1' },
];

const pots = savingsPots(rows);
assert.deepStrictEqual(pots.map((p) => [p.name, p.balance]), [['Another', 5000], ['Box', 2320.3]]);
assert.strictEqual(pots[1].rowId, 'r1');
assert.strictEqual(pots[1].opening, 2000);
assert.ok(potNameError('  ', pots));
assert.ok(potNameError(' box ', pots));
assert.strictEqual(potNameError('Box', pots, 'p1'), null);
assert.strictEqual(potNameError('New one', pots), null);

console.log('savings tests passed');
