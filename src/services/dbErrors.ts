/** True when a query failed only because the table has not been created yet. */
export const isMissingTable = (e: any): boolean => e?.code === '42P01' || e?.code === 'PGRST205';
