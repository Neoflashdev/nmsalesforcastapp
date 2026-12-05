// Top customers and routes, and revisit alerts. Pure (no React Native imports).
import { orderGap } from './shops';

export function customerMetrics(filteredDetails: any[], headerMap: Map<any, any>, invoiceGrossMap: Map<any, any>, rawData: any) {
  // Customer-level metrics
  const customerMap = new Map<string, { id: string; name: string; revenue: number; profit: number }>();
  for (const d of filteredDetails) {
    const cid = d.customer_id;
    if (!cid) continue;
    
    const custObj = rawData.customers.find((c: any) => c.id === cid);
    const custName = custObj ? custObj.name : 'Unknown Customer';
    
    // Exclude "New Shop" and "New Shops"
    if (custName.toLowerCase().includes('new shop')) {
      continue;
    }

    const h = headerMap.get(d.sales_header_id);
    if (!h) continue;
    
    const invItemTotal = invoiceGrossMap.get(h.id) || 1;
    const share = (d.total_price || 0) / invItemTotal;
    const apportionedRev = share * (h.grand_total || 0);
    const detailProfit = d.profit || 0;
    
    if (!customerMap.has(cid)) {
      customerMap.set(cid, {
        id: cid,
        name: custName,
        revenue: 0,
        profit: 0
      });
    }
    
    const entry = customerMap.get(cid)!;
    entry.revenue += apportionedRev;
    entry.profit += detailProfit;
  }
  
  const customerList = Array.from(customerMap.values());
  const topRevenueCustomers = [...customerList].sort((a: any, b: any) => b.revenue - a.revenue).slice(0, 5);
  const topProfitCustomers = [...customerList].sort((a: any, b: any) => b.profit - a.profit).slice(0, 5);

  // Route-level metrics
  const routeMetricsMap = new Map<string, { id: string; name: string; revenue: number; profit: number }>();
  for (const d of filteredDetails) {
    const rid = d.route_id;
    if (!rid) continue;
    const h = headerMap.get(d.sales_header_id);
    if (!h) continue;
    
    const invItemTotal = invoiceGrossMap.get(h.id) || 1;
    const share = (d.total_price || 0) / invItemTotal;
    const apportionedRev = share * (h.grand_total || 0);
    const detailProfit = d.profit || 0;
    
    if (!routeMetricsMap.has(rid)) {
      const rObj = rawData.routes.find((r: any) => r.id === rid);
      routeMetricsMap.set(rid, {
        id: rid,
        name: rObj ? rObj.route_name : 'Unknown Route',
        revenue: 0,
        profit: 0
      });
    }
    
    const entry = routeMetricsMap.get(rid)!;
    entry.revenue += apportionedRev;
    entry.profit += detailProfit;
  }
  
  const routeMetricsList = Array.from(routeMetricsMap.values());
  const topRevenueRoutes = [...routeMetricsList].sort((a: any, b: any) => b.revenue - a.revenue).slice(0, 5);
  const topProfitRoutes = [...routeMetricsList].sort((a: any, b: any) => b.profit - a.profit).slice(0, 5);

  // --- Customer Revisit Alerts ---
  const customerOrderDatesMap = new Map<string, { name: string; dates: number[] }>();
  for (const d of filteredDetails) {
    const cid = d.customer_id;
    if (!cid) continue;
    const h = headerMap.get(d.sales_header_id);
    if (!h) continue;
    const custObj = rawData.customers.find((c: any) => c.id === cid);
    const custName = custObj ? custObj.name : 'Unknown';
    if (custName.toLowerCase().includes('new shop')) continue;
    if (!customerOrderDatesMap.has(cid)) customerOrderDatesMap.set(cid, { name: custName, dates: [] });
    const ts = new Date(h.date || h.created_at).getTime();
    const entry = customerOrderDatesMap.get(cid)!;
    if (!entry.dates.includes(ts)) entry.dates.push(ts);
  }
  const nowDate = new Date();
  const customerRevisitAlerts: any[] = [];
  for (const [cid, info] of Array.from(customerOrderDatesMap.entries())) {
    if (info.dates.length < 2) continue;
    const gap = orderGap(info.dates);
    const avgGap = gap.avgGap!;
    const lastOrderDate = new Date(gap.last);
    const daysSinceLast = Math.floor((nowDate.getTime() - lastOrderDate.getTime()) / (1000 * 60 * 60 * 24));
    const overdueDays = daysSinceLast - avgGap;
    if (overdueDays > 5) {
      customerRevisitAlerts.push({
        customerId: cid,
        customerName: info.name,
        avgOrderGapDays: avgGap,
        daysSinceLastOrder: daysSinceLast,
        overdueDays,
        lastOrderDate: lastOrderDate.toISOString().split('T')[0],
      });
    }
  }
  customerRevisitAlerts.sort((a, b) => b.overdueDays - a.overdueDays);

  return { topRevenueCustomers, topProfitCustomers, topRevenueRoutes, topProfitRoutes, customerRevisitAlerts };
}
