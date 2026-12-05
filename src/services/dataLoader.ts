// Loads the large tables through the read-only functions in supabase/sql/003_app_data_functions.sql,
// or, before that file is run, through the paged download used before.
import { supabase } from './supabase';
import { expandCompact, isCompact } from './compact';

/** Live rows (is_deleted = false), ordered by id so pages never skip or repeat rows. */
async function pagedLiveRows(table: string, columns: string) {
  const pageSize = 1000;
  const all: any[] = [];
  for (let from = 0; from < 200 * pageSize; from += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .eq('is_deleted', false)
      .order('id')
      .range(from, from + pageSize - 1);
    if (error) throw error;
    all.push(...(data || []));
    if (!data || data.length < pageSize) break;
  }
  return all;
}

const TABLES = {
  sales_header: {
    fn: 'app_sales_header',
    columns: 'id,date,grand_total,subtotal,total_discount,sector,route,bill_number,customer_id,payment_type',
  },
  sales_details: {
    fn: 'app_sales_details',
    columns: 'product_id,product_name,quantity,profit,total_price,sales_header_id,customer_id,route_id,unit_price,unit_cost',
  },
  stocks: {
    fn: 'app_stocks',
    columns: 'product_id,product_name,quantity_balance,quantity_in,unit_cost,unit_price,batch_number,sector,grn_date,created_at',
  },
} as const;

export type LargeTable = keyof typeof TABLES;

/** Returns the rows and whether the fast function was used. */
export async function loadLiveRows(table: LargeTable): Promise<{ rows: any[]; fast: boolean }> {
  const { fn, columns } = TABLES[table];
  try {
    const { data, error } = await supabase.rpc(fn);
    if (!error && isCompact(data)) return { rows: expandCompact(data), fast: true };
  } catch {
    // fall through to the paged download
  }
  return { rows: await pagedLiveRows(table, columns), fast: false };
}
