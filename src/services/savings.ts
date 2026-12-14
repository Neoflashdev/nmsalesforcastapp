// Money put aside (a savings box, a seettu...). It stays the owner's money, so it
// is never an expense. Kept in cash_transactions, without a table of its own:
// - one "pot" row per name; its account and type change no balance, and its
//   amount is what was already saved when the pot was added
// - every save or take-out is an adjustment on a cash/bank account

export const SAVINGS_CATEGORY = 'Savings';
export const POT_CATEGORY = 'Savings Pot';
export const POT_ROW = { type: 'credit_payment', account: 'profit_management' } as const;

export type SavingsPot = { id: string; rowId: string; name: string; date: string; opening: number; balance: number };

type Row = { id: string; date: string; amount: number; category?: string; description?: string; reference_id?: string };

export const isPotRow = (t: { category?: string }) => t.category === POT_CATEGORY;

const round = (value: number) => Math.round(value * 100) / 100;

export function savingsPots(rows: Row[]): SavingsPot[] {
  const moved = new Map<string, number>();
  for (const t of rows) {
    if (t.category !== SAVINGS_CATEGORY || !t.reference_id) continue;
    // money leaving an account (negative) is money going into the pot
    moved.set(t.reference_id, (moved.get(t.reference_id) || 0) - Number(t.amount || 0));
  }
  return rows
    .filter(isPotRow)
    .map((t) => {
      const id = t.reference_id || t.id;
      const opening = Number(t.amount || 0);
      return { id, rowId: t.id, name: t.description || 'Savings', date: t.date, opening, balance: round(opening + (moved.get(id) || 0)) };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function potNameError(name: string, pots: SavingsPot[], exceptId?: string): string | null {
  const key = name.trim().toLowerCase();
  if (!key) return 'Please enter a name.';
  const taken = pots.some((p) => p.id !== exceptId && p.name.trim().toLowerCase() === key);
  return taken ? 'You already have one with this name.' : null;
}
