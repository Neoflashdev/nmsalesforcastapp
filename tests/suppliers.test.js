const assert = require('assert');
const { sortSuppliers, nameError, productIdsOf, supplierIdsOf, diffSelection, matchingSuppliers } = require('../.test-build/suppliers');

const sellers = [{ id: '2', name: 'Saman' }, { id: '1', name: 'Kamal' }];
const links = [
  { supplier_id: '1', product_id: 'a' },
  { supplier_id: '2', product_id: 'a' },
  { supplier_id: '2', product_id: 'b' },
];

assert.deepStrictEqual(sortSuppliers(sellers).map((s) => s.name), ['Kamal', 'Saman']);
assert.ok(nameError('  ', sellers));
assert.ok(nameError(' kamal ', sellers));
assert.strictEqual(nameError('Kamal', sellers, '1'), null);
assert.strictEqual(nameError('Nimal', sellers), null);
assert.deepStrictEqual(productIdsOf(links, '2'), ['a', 'b']);
assert.deepStrictEqual(supplierIdsOf(links, 'a'), ['1', '2']);
assert.deepStrictEqual(diffSelection(['a', 'b'], ['b', 'c']), { add: ['c'], remove: ['a'] });

assert.strictEqual(matchingSuppliers(sellers, '').length, 2);
assert.strictEqual(matchingSuppliers(sellers, 'Kamal').length, 2);
assert.deepStrictEqual(matchingSuppliers(sellers, ' am ').map((s) => s.id), ['2', '1']);
assert.deepStrictEqual(matchingSuppliers(sellers, 'sam').map((s) => s.id), ['2']);
assert.deepStrictEqual(matchingSuppliers(sellers, 'Nimal'), []);

console.log('suppliers tests passed');
