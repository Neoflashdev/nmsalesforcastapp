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

console.log('ledger tests passed');
