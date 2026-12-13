// Net worth figures. Pure functions (no React Native imports) so Node can test them.

export const ASSET_FIELDS = [
  'stock_value_pelmadulla', 'receivables_credit', 'receivables_cheques',
  'cash_on_hand', 'bank_1', 'bank_2', 'ac_account', 'other_assets',
] as const;

export const LIABILITY_FIELDS = [
  'supplier_credit', 'lorry_finance_balance', 'bank_loan_balance', 'other_liabilities',
] as const;

export type NetWorthField = (typeof ASSET_FIELDS)[number] | (typeof LIABILITY_FIELDS)[number];
export type NetWorthValues = Record<NetWorthField, number>;

const sum = (values: number[]) => values.reduce((s, v) => s + v, 0);
export const round2 = (v: number) => Math.round(v * 100) / 100;

export function netWorthTotals(v: NetWorthValues) {
  const assets = round2(sum(ASSET_FIELDS.map((f) => v[f] || 0)));
  const liabilities = round2(sum(LIABILITY_FIELDS.map((f) => v[f] || 0)));
  return { assets, liabilities, netWorth: round2(assets - liabilities) };
}

export function stockValueAtCost(stocks: any[]) {
  return round2(sum(stocks.map((s) => Number(s.quantity_balance || 0) * Number(s.unit_cost || 0))));
}

/**
 * Unpaid credit and unconfirmed cheques, by the same rules as Credit Management.
 * `tracking` is keyed by bill number.
 */
export function receivables(headers: any[], tracking: Record<string, any>, chequeReturns: Record<string, string> = {}) {
  let credit = 0;
  let cheques = 0;
  for (const h of headers) {
    if (h.is_deleted || !h.customer_id) continue;
    const total = Number(h.grand_total || 0);
    const t = tracking[h.bill_number || 'N/A'];
    if (h.payment_type === 'Credit') {
      if (!t?.isFullyPaid) credit += Math.max(0, total - Number(t?.paidAmount || 0));
    } else if (h.payment_type === 'Cheque') {
      // Only what cash has not covered is still owed; a returned cheque stays owed even if once confirmed
      const settled = t?.isFullyPaid || (t?.isConfirmed && !chequeReturns[h.bill_number || 'N/A']);
      if (!settled) cheques += Math.max(0, total - Number(t?.paidAmount || 0));
    }
  }
  return { credit: round2(credit), cheques: round2(cheques) };
}

/** Supplier credits not yet paid plus supplier cheques not yet cleared. */
export function supplierOwed(credits: any[] | undefined, cheques: any[] | undefined) {
  return round2(
    sum((credits || []).filter((c) => !c.is_paid).map((c) => Number(c.amount || 0))) +
    sum((cheques || []).filter((c) => !c.is_cleared).map((c) => Number(c.amount || 0)))
  );
}

export interface TrendPoint {
  month: string;      // YYYY-MM
  netWorth: number;
  old: boolean;       // from the retired capital_calculator
}

/**
 * Monthly points, oldest first. Old capital_calculator rows (Pelmadulla, with stock)
 * fill months that have no snapshot: cash + receivables - purchase credit + stock.
 */
export function trendPoints(snapshots: any[], oldRows: any[]): TrendPoint[] {
  const months = new Map<string, TrendPoint>();
  const ordered = [...oldRows].sort((a, b) => String(a.updated_at).localeCompare(String(b.updated_at)));
  for (const r of ordered) {
    if (!(Number(r.available_stock) > 0)) continue;
    const month = String(r.date).substring(0, 7);
    const netWorth = round2(
      Number(r.cash || 0) + Number(r.sales_cheque_and_credit || 0) - Number(r.purchase_credit || 0) + Number(r.available_stock || 0)
    );
    months.set(month, { month, netWorth, old: true });
  }
  for (const s of snapshots) {
    const month = String(s.snapshot_date).substring(0, 7);
    months.set(month, { month, netWorth: Number(s.net_worth), old: false });
  }
  return Array.from(months.values()).sort((a, b) => a.month.localeCompare(b.month));
}
