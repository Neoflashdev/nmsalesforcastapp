const assert = require('assert');
const c = require('../.test-build/compact.js');

const data = { columns: ['id', 'qty'], rows: [['a', 1], ['b', null]] };
assert.strictEqual(c.isCompact(data), true);
assert.strictEqual(c.isCompact(null), false);
assert.strictEqual(c.isCompact([{ id: 'a' }]), false);
assert.deepStrictEqual(c.expandCompact(data), [{ id: 'a', qty: 1 }, { id: 'b', qty: null }]);
assert.deepStrictEqual(c.expandCompact({ columns: ['id'], rows: [] }), []);

console.log('compact tests passed');
