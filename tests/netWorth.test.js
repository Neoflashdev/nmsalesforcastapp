const assert = require('assert');
const n = require('../.test-build/netWorth.js');

assert.strictEqual(n.stockValueAtCost([{ quantity_balance: 2, unit_cost: 10.5 }, { quantity_balance: 0, unit_cost: 99 }]), 21);

const headers = [
  { bill_number: '1', customer_id: 'a', payment_type: 'Credit', grand_total: 100 },
  { bill_number: '2', customer_id: 'a', payment_type: 'Credit', grand_total: 100 },
  { bill_number: '3', customer_id: 'a', payment_type: 'Cheque', grand_total: 50 },
  { bill_number: '4', customer_id: 'a', payment_type: 'Cheque', grand_total: 70 },
  { bill_number: '5', customer_id: 'a', payment_type: 'Cash', grand_total: 999 },
];
assert.deepStrictEqual(
  n.receivables(headers, { 1: { paidAmount: 40 }, 2: { isFullyPaid: true }, 3: { isConfirmed: true } }),
  { credit: 60, cheques: 70 }
);

assert.strictEqual(n.supplierOwed([{ amount: 10 }, { amount: 5, is_paid: true }], [{ amount: 3 }, { amount: 4, is_cleared: true }]), 13);
assert.strictEqual(n.supplierOwed(undefined, undefined), 0);

const values = {};
[...n.ASSET_FIELDS, ...n.LIABILITY_FIELDS].forEach((f) => { values[f] = 0; });
Object.assign(values, { stock_value_pelmadulla: 1000, cash_on_hand: 200, lorry_finance_balance: 300 });
assert.deepStrictEqual(n.netWorthTotals(values), { assets: 1200, liabilities: 300, netWorth: 900 });

const trend = n.trendPoints(
  [{ snapshot_date: '2026-12-05', net_worth: '500' }],
  [
    { date: '2025-07-10', cash: 154305, sales_cheque_and_credit: 93617, purchase_credit: 87750, available_stock: 924242, updated_at: 'a' },
    { date: '2025-07-10', available_stock: 0, updated_at: 'b' },
  ]
);
assert.deepStrictEqual(trend, [
  { month: '2025-07', netWorth: 1084414, old: true },
  { month: '2026-12', netWorth: 500, old: false },
]);

// Returned cheque: still owed, less what was received
assert.deepStrictEqual(
  n.receivables(
    [{ customer_id: 'a', payment_type: 'Cheque', grand_total: 100, bill_number: '9' }],
    { 9: { paidAmount: 30 } },
    { 9: '2026-02-01' }
  ),
  { credit: 0, cheques: 70 }
);

console.log('net worth tests passed');
