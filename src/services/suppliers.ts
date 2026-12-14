export type Supplier = { id: string; name: string };
export type SupplierLink = { supplier_id: string; product_id: string };

export const sortSuppliers = (list: Supplier[]): Supplier[] =>
  [...list].sort((a, b) => a.name.localeCompare(b.name));

/** Why a seller name cannot be saved, or null when it can. */
export function nameError(name: string, suppliers: Supplier[], exceptId?: string): string | null {
  const key = name.trim().toLowerCase();
  if (!key) return 'Please enter a name.';
  const taken = suppliers.some((s) => s.id !== exceptId && s.name.trim().toLowerCase() === key);
  return taken ? 'A seller with this name already exists.' : null;
}

export const productIdsOf = (links: SupplierLink[], supplierId: string): string[] =>
  links.filter((l) => l.supplier_id === supplierId).map((l) => l.product_id);

export const supplierIdsOf = (links: SupplierLink[], productId: string): string[] =>
  links.filter((l) => l.product_id === productId).map((l) => l.supplier_id);

/** Only what changed, so ticks that were not on screen are never removed. */
export function diffSelection(before: string[], after: string[]): { add: string[]; remove: string[] } {
  return {
    add: after.filter((id) => !before.includes(id)),
    remove: before.filter((id) => !after.includes(id)),
  };
}

/** Sellers to offer under a name box: all of them until the text narrows the list. */
export function matchingSuppliers(suppliers: Supplier[], text: string): Supplier[] {
  const key = text.trim().toLowerCase();
  if (!key || suppliers.some((s) => s.name.trim().toLowerCase() === key)) return suppliers;
  return suppliers.filter((s) => s.name.toLowerCase().includes(key));
}
