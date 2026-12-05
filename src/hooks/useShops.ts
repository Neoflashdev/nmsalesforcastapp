import { useMemo } from 'react';
import { useDashboardData } from './useDashboardData';
import { buildBills, buildShops } from '../services/shops';

/** Bills and shops of the selected sector. */
export function useShops() {
  const { sectorData, rawData } = useDashboardData();
  return useMemo(() => {
    const bills = buildBills(sectorData.headers, sectorData.details);
    return { bills, shops: buildShops(bills, rawData?.customers || [], rawData?.routes || []) };
  }, [sectorData, rawData]);
}
