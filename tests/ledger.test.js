const assert = require('assert');
const l = require('../.test-build/ledger.js');

// Cash balances: same rules as before the split
const b = l.cashBalances(
  { is_initialized: true, starting_cash_on_hand: 100, starting_bank_1: 10, starting_bank_2: 0, starting_ac_account: 0 },
  [
    { type: 'income', account: 'cash_on_hand', amount: 50, category: 'Sales Cash' },
    { type: 'expense', account: 'bank_1', amount: 5 },
    { type: 'cheque_clear', account: 'ac_account', amount: 30 },
    { type: 'income', account: 'profit_management', amount: 7, category: 'Other' },
  ]
);
assert.deepStrictEqual(b, { balanceCash: 157, balanceBank1: 5, balanceBank2: 0, balanceAC: 30, balanceProfit: 2 });
assert.deepStrictEqual(l.cashBalances(null, []), { balanceCash: 0, balanceBank1: 0, balanceBank2: 0, balanceAC: 0, balanceProfit: 0 });

// Credit and cheques
const r = l.creditAndCheques(
  [
    { customer_id: 'a', payment_type: 'Credit', grand_total: 100, bill_number: '1', date: '2026-01-01', route: 'R' },
    { customer_id: 'a', payment_type: 'Cheque', grand_total: 40, bill_number: '2', date: '2026-01-01', route: 'R' },
  ],
  { customers: [{ id: 'a', name: 'Alpha' }], trackingRecords: [{ bill_number: '1', paid_amount: 30 }] },
  {},
  []
);
assert.strictEqual(r.creditSummary.totalValue, 70);
assert.strictEqual(r.chequeSummary.totalValue, 40);
assert.strictEqual(r.chequeCustomers[0].bills[0].chequeDate, '2026-01-31');

// A returned cheque leaves pending cheques and is collected like a credit bill
const rr = l.creditAndCheques(
  [
    { customer_id: 'a', payment_type: 'Cheque', grand_total: 40, bill_number: '2', date: '2026-01-01', route: 'R' },
    { customer_id: 'a', payment_type: 'Cheque', grand_total: 60, bill_number: '3', date: '2026-01-01', route: 'R' },
  ],
  { customers: [{ id: 'a', name: 'Alpha' }], trackingRecords: [{ bill_number: '2', paid_amount: 15 }] },
  {},
  [],
  { 2: '2026-02-01' }
);
assert.strictEqual(rr.chequeSummary.totalValue, 60);
assert.strictEqual(rr.returnedSummary.totalValue, 25);
assert.strictEqual(rr.returnedSummary.count, 1);
assert.strictEqual(rr.returnedCustomers[0].bills[0].returnedDate, '2026-02-01');

// Money received into a bank or A/C account shows in that balance
const bank = l.cashBalances({ is_initialized: true }, [
  { type: 'credit_payment', account: 'bank_1', amount: 1 },
  { type: 'credit_payment', account: 'bank_2', amount: 2 },
  { type: 'credit_payment', account: 'ac_account', amount: 3 },
]);
assert.deepStrictEqual([bank.balanceBank1, bank.balanceBank2, bank.balanceAC], [1, 2, 3]);

// Part cash, rest by cheque: only the rest is pending, and it is what bounces
const header = [{ customer_id: 'a', payment_type: 'Cheque', grand_total: 24520, bill_number: '5', date: '2026-01-01', route: 'R' }];
const base = { customers: [], trackingRecords: [{ bill_number: '5', paid_amount: 4520 }] };
const part = l.creditAndCheques(header, base, {}, []);
assert.strictEqual(part.chequeSummary.totalValue, 20000);
assert.strictEqual(part.chequeCustomers[0].bills[0].remainingAmount, 20000);
assert.strictEqual(l.creditAndCheques(header, base, {}, [], { 5: '2026-02-01' }).returnedSummary.totalValue, 20000);

// Cheque customers: nearest pending cheque date first, settled ones last
const sorted = l.creditAndCheques(
  [['a', '1', 500], ['b', '2', 10], ['c', '3', 20]].map(([customer_id, bill_number, grand_total]) =>
    ({ customer_id, bill_number, grand_total, payment_type: 'Cheque', date: '2026-01-01', route: 'R' })),
  { customers: [], trackingRecords: [
    { bill_number: '1', cheque_date: '2026-03-01' },
    { bill_number: '2', cheque_date: '2026-02-01' },
    { bill_number: '3', cheque_date: '2026-01-05', is_confirmed: true },
  ] }, {}, []
);
assert.deepStrictEqual(sorted.chequeCustomers.map(c => c.customerId), ['b', 'a', 'c']);

console.log('ledger tests passed');
