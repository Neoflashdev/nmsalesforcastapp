// Compact table format returned by the SQL functions in supabase/sql/003. Pure, testable with Node.

export interface Compact {
  columns: string[];
  rows: any[][];
}

/** {columns, rows} -> array of objects, the same shape the paged download returns. */
export function expandCompact(data: Compact): any[] {
  const { columns, rows } = data;
  return rows.map((row) => {
    const obj: Record<string, any> = {};
    for (let i = 0; i < columns.length; i++) obj[columns[i]] = row[i];
    return obj;
  });
}

export const isCompact = (data: any): data is Compact =>
  !!data && Array.isArray(data.columns) && Array.isArray(data.rows);
