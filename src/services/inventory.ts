// Inventory classes and order rules. Pure functions (no React Native imports) so Node can test them.

export const INVENTORY_RULES = {
  abcA: 0.8,               // A = products making the top 80% of profit
  abcB: 0.95,              // B = next 15%; the rest, and loss makers, are C
  fsnWeeks: 26,
  fastWeeks: 18,           // weeks with a sale (out of 26)
  mediumWeeks: 8,
  deadDays: 90,
  overstockDays: 120,
  seasonWindowDays: 28,
  seasonFactor: 1.2,       // last year's window must beat current demand by this much
  // Weeks of stock: reorder below `reorder`, order up to `target` + `safety`
  aFast: { reorder: 1.5, target: 3, safety: 0.5 },
  regular: { reorder: 2, target: 3.5, safety: 0.25 }, // Medium, and B/C Fast
};

export type AbcClass = 'A' | 'B' | 'C';
export type Movement = 'Fast' | 'Medium' | 'Slow' | 'Non';
export type StockStatus = 'dead' | 'overstock' | 'urgent' | 'soon' | 'healthy';

export const STATUS_LABELS: Record<StockStatus, string> = {
  dead: '🐢 Dead Stock',
  overstock: '📦 Overstock',
  urgent: '🔴 Urgent',
  soon: '🟡 Soon',
  healthy: '🟢 Healthy',
};

/** ABC by profit. */
export function abcByProfit(items: { id: string; profit: number }[]) {
  const result = new Map<string, AbcClass>();
  const total = items.reduce((s, i) => s + Math.max(0, i.profit), 0);
  let before = 0;
  for (const item of [...items].sort((a, b) => b.profit - a.profit)) {
    // Classed by where the item starts, so the one crossing a boundary stays in the upper class
    const start = total > 0 ? before / total : 1;
    result.set(item.id, item.profit <= 0 ? 'C' : start < INVENTORY_RULES.abcA ? 'A' : start < INVENTORY_RULES.abcB ? 'B' : 'C');
    before += Math.max(0, item.profit);
  }
  return result;
}

/**
 * FSN class from the days (day numbers) with a sale. For an item younger than
 * 26 weeks the count is scaled to its age (at least 4 weeks).
 */
export function movementClass(saleDays: number[], today: number, firstDay: number) {
  const weeks = new Set<number>();
  for (const d of saleDays) {
    const week = Math.floor((today - d) / 7);
    if (week >= 0 && week < INVENTORY_RULES.fsnWeeks) weeks.add(week);
  }
  const age = Math.min(INVENTORY_RULES.fsnWeeks, Math.max(4, Math.ceil((today - firstDay) / 7) || INVENTORY_RULES.fsnWeeks));
  const scaled = Math.min(weeks.size, age) * (INVENTORY_RULES.fsnWeeks / age);
  const movement: Movement = weeks.size === 0 ? 'Non'
    : scaled >= INVENTORY_RULES.fastWeeks ? 'Fast'
    : scaled >= INVENTORY_RULES.mediumWeeks ? 'Medium' : 'Slow';
  return { movement, activeWeeks: weeks.size };
}

export interface PlanInput {
  currentStock: number;
  weeklyDemand: number;      // demand used for ordering (recent demand, or AI where it won)
  dailyDemand: number;       // recent demand, for days of cover
  abcClass: AbcClass;
  movement: Movement;
  daysSinceLastSale: number;
  minPack: number;
}

export function planStock(p: PlanInput) {
  const stock = Math.max(0, p.currentStock);
  const weekly = Math.max(0, p.weeklyDemand);
  const daysOfCover = p.dailyDemand > 0 ? stock / p.dailyDemand : 999;
  const rule = p.movement === 'Fast' || p.movement === 'Medium'
    ? (p.movement === 'Fast' && p.abcClass === 'A' ? INVENTORY_RULES.aFast : INVENTORY_RULES.regular)
    : null;

  let orderQty = 0;
  let belowTrigger = false;
  if (rule && weekly > 0) {
    belowTrigger = stock / weekly < rule.reorder;
    if (belowTrigger) orderQty = Math.max(0, Math.ceil(weekly * (rule.target + rule.safety) - stock));
  } else if (p.movement === 'Slow' && stock === 0) {
    belowTrigger = true;
    orderQty = Math.max(1, Math.round(p.minPack));
  }

  let status: StockStatus = 'healthy';
  if (p.daysSinceLastSale > INVENTORY_RULES.deadDays && stock > 0) status = 'dead';
  else if (stock > 0 && daysOfCover > INVENTORY_RULES.overstockDays) status = 'overstock';
  else if (p.movement !== 'Non' && ((belowTrigger && (p.abcClass === 'A' || p.movement === 'Fast')) || (stock === 0 && weekly > 0))) status = 'urgent';
  else if (belowTrigger) status = 'soon';
  if (status === 'dead' || status === 'overstock') orderQty = 0;

  const safetyStock = rule ? Math.round(weekly * rule.safety) : 0;
  const reorderPoint = rule ? Math.round(weekly * rule.reorder) : 0;
  return { orderQty, status, statusLabel: STATUS_LABELS[status], daysOfCover, safetyStock, reorderPoint, belowTrigger };
}

/** Quantity sold in the same upcoming weeks last year, and whether that signals a season. */
export function seasonCheck(sold: Map<number, number> | undefined, today: number, firstDay: number, dailyDemand: number, currentStock: number, movement: Movement) {
  const start = today - 364; // 52 weeks, keeps weekdays aligned
  const end = start + INVENTORY_RULES.seasonWindowDays;
  let lastYearSameWindowQty = 0;
  sold?.forEach((q, d) => { if (d >= start && d < end) lastYearSameWindowQty += q; });
  const normal = dailyDemand * INVENTORY_RULES.seasonWindowDays;
  const isSeason = firstDay <= start && lastYearSameWindowQty > 0 && lastYearSameWindowQty > normal * INVENTORY_RULES.seasonFactor;
  const seasonOrderQty = isSeason && movement !== 'Non' ? Math.max(0, Math.ceil(lastYearSameWindowQty - Math.max(0, currentStock))) : 0;
  return { lastYearSameWindowQty, isSeason, seasonOrderQty };
}

/** Median quantity per bill line: the "minimum pack" when no pack size is recorded. */
export function medianQty(quantities: number[]) {
  const q = quantities.filter(x => x > 0).sort((a, b) => a - b);
  if (!q.length) return 1;
  const mid = Math.floor(q.length / 2);
  return Math.round(q.length % 2 ? q[mid] : (q[mid - 1] + q[mid]) / 2);
}

/** Annual gross profit / stock value at cost; null without stock. */
export function gmroi(grossProfit: number, daysCovered: number, stockValue: number) {
  if (stockValue <= 0 || daysCovered <= 0) return null;
  return (grossProfit * 365) / daysCovered / stockValue;
}
