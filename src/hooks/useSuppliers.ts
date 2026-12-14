import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase, fetchAll } from '../services/supabase';
import { isMissingTable } from '../services/dbErrors';
import { Supplier, SupplierLink, sortSuppliers, diffSelection, productIdsOf, supplierIdsOf } from '../services/suppliers';
import { SUPPLIERS_FILE } from './storageFiles';

const SUPPLIERS = 'wholesale_suppliers';
const LINKS = 'wholesale_supplier_products';

/**
 * Wholesale sellers and their products. Loaded when the screen is opened and
 * cached on the phone for offline filtering. Changes need internet: they are
 * not queued, the caller shows the error.
 */
export function useSuppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [links, setLinks] = useState<SupplierLink[]>([]);
  const [tablesMissing, setTablesMissing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, l] = await Promise.all([
        fetchAll(SUPPLIERS, 'id,name'),
        fetchAll(LINKS, 'supplier_id,product_id'),
      ]);
      setTablesMissing(false);
      setSuppliers(sortSuppliers(s));
      setLinks(l);
      FileSystem.writeAsStringAsync(SUPPLIERS_FILE, JSON.stringify({ suppliers: s, links: l })).catch(() => {});
    } catch (e: any) {
      if (isMissingTable(e)) {
        setTablesMissing(true);
        return;
      }
      try {
        const cached = JSON.parse(await FileSystem.readAsStringAsync(SUPPLIERS_FILE));
        setSuppliers(sortSuppliers(cached.suppliers));
        setLinks(cached.links);
      } catch {
        // nothing cached yet
      }
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const check = (error: any) => {
    if (!error) return;
    if (isMissingTable(error)) throw new Error('Run supabase/sql/008_wholesale_suppliers.sql first.');
    throw new Error(error.message);
  };

  // Reload even after a failure: part of a save may have reached the database
  const write = async (action: () => Promise<void>) => {
    try {
      await action();
    } finally {
      await load();
    }
  };

  const addSupplier = (name: string) => write(async () => {
    check((await supabase.from(SUPPLIERS).insert({ name: name.trim() })).error);
  });

  const renameSupplier = (id: string, name: string) => write(async () => {
    check((await supabase.from(SUPPLIERS).update({ name: name.trim() }).eq('id', id)).error);
  });

  // The product ticks of this seller are removed by the database (on delete cascade)
  const deleteSupplier = (id: string) => write(async () => {
    check((await supabase.from(SUPPLIERS).delete().eq('id', id)).error);
  });

  const addLinks = async (rows: SupplierLink[]) => {
    if (rows.length === 0) return;
    check((await supabase.from(LINKS).upsert(rows, { onConflict: 'supplier_id,product_id', ignoreDuplicates: true })).error);
  };

  const setSupplierProducts = (supplierId: string, productIds: string[]) => write(async () => {
    const { add, remove } = diffSelection(productIdsOf(links, supplierId), productIds);
    await addLinks(add.map((product_id) => ({ supplier_id: supplierId, product_id })));
    // in batches: a very long list does not fit in one request URL
    for (let i = 0; i < remove.length; i += 100) {
      check((await supabase.from(LINKS).delete().eq('supplier_id', supplierId).in('product_id', remove.slice(i, i + 100))).error);
    }
  });

  const setProductSuppliers = (productId: string, supplierIds: string[]) => write(async () => {
    const { add, remove } = diffSelection(supplierIdsOf(links, productId), supplierIds);
    await addLinks(add.map((supplier_id) => ({ supplier_id, product_id: productId })));
    if (remove.length > 0) {
      check((await supabase.from(LINKS).delete().eq('product_id', productId).in('supplier_id', remove)).error);
    }
  });

  return { suppliers, links, tablesMissing, addSupplier, renameSupplier, deleteSupplier, setSupplierProducts, setProductSuppliers };
}
