import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { fetchAll, supabase } from '../services/supabase';
import { loadLiveRows } from '../services/dataLoader';
import { computeAll, applyOrderPlan } from '../services/calculations';
import { loadModelDynamically, getModelInfo } from '../services/xgboostPredictor';
import { buildHistory, evaluateForecasts, baselineMonthQty, AccuracySummary } from '../services/forecast';
import * as FileSystem from 'expo-file-system/legacy';
import { stockValueAtCost, receivables, supplierOwed, round2 } from '../services/netWorth';

import { isMissingTable } from '../services/dbErrors';
import { CASH_CONFIG_FILE, CASH_TRANSACTIONS_FILE, CASH_SYNC_QUEUE_FILE, SYNC_QUEUE_FILE } from './storageFiles';
import { getLocalISODate } from '../services/dashboardHelpers';
import { customerMetrics } from '../services/customerMetrics';
import { routeVisitForecastsFor } from '../services/routeForecasts';
import { creditAndCheques, cashBalances } from '../services/ledger';
import { useOrderCart } from './useOrderCart';
import { useCashStore } from './useCashStore';
import { useCreditStore } from './useCreditStore';
import type { DashboardData } from './dashboardTypes';
export type { OrderItem, FixedExpense, SupplierCredit, SupplierCheque, CashConfig, CashTransaction, DashboardData } from './dashboardTypes';

const DashboardDataContext = createContext<DashboardData | undefined>(undefined);

export function DashboardDataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<any>({
    calculations: [],
    salesTrend: [],
    monthlyBreakdown: [],
    routeList: [],
    kpis: null,
    topProfitProducts: [],
    topMarginProducts: [],
    topRevenueCustomers: [],
    topProfitCustomers: [],
    topRevenueRoutes: [],
    topProfitRoutes: [],
    customerRevisitAlerts: [],
    routeVisitForecasts: [],
    lastSynced: '',
    modelInfo: { lastTrainedMonth: 'N/A', trainedAt: 'N/A' },
    forecastAccuracy: null,
    sectorData: { sector: 'Pelmadulla', headers: [], details: [] },
    netWorthAuto: {},
    creditCustomers: [],
    chequeCustomers: [],
    creditSummary: { totalValue: 0, count: 0, overdueValue: 0 },
    chequeSummary: { totalValue: 0, count: 0 },
    returnedCustomers: [],
    returnedSummary: { totalValue: 0, count: 0 }
  });
  const [rawData, setRawData] = useState<any>(null);
  const [selectedSector, setSelectedSector] = useState<string>('Pelmadulla');
  const [loading, setLoading] = useState(true);
  const [fastLoad, setFastLoad] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { orderItems, addToOrder, updateOrderQty, updateOrderCost, removeFromOrder, clearOrder } = useOrderCart();
  const {
    cashConfig, setCashConfig, cashTransactions, setCashTransactions, pendingCashSyncQueue, setPendingCashSyncQueue,
    initializeCashConfig, addCashTransaction, addCashTransactions, updateCashTransaction, deleteCashTransaction,
    updateExpenseCategories, updateFixedExpenses, updateSupplierCredits, updateSupplierCheques, renameAccounts, syncCashOfflineQueue,
  } = useCashStore();
  const {
    trackingOverrides, setTrackingOverrides, pendingSyncQueue, setPendingSyncQueue, updateBillOverride, syncOfflineQueue,
    chequeReturns, setChequeReturns, markChequeReturned, undoChequeReturn,
  } =
    useCreditStore(rawData, addCashTransaction);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Load offline cash data from cache files as fallbacks
      let initialConfig: any = null;
      let initialTransactions: any[] = [];
      try {
        const configFileInfo = await FileSystem.getInfoAsync(CASH_CONFIG_FILE);
        if (configFileInfo.exists) {
          const content = await FileSystem.readAsStringAsync(CASH_CONFIG_FILE);
          initialConfig = JSON.parse(content);
        }
      } catch (e) {
        console.log('Failed to read cash config from cache', e);
      }

      try {
        const transFileInfo = await FileSystem.getInfoAsync(CASH_TRANSACTIONS_FILE);
        if (transFileInfo.exists) {
          const content = await FileSystem.readAsStringAsync(CASH_TRANSACTIONS_FILE);
          initialTransactions = JSON.parse(content);
        }
      } catch (e) {
        console.log('Failed to read cash transactions from cache', e);
      }
      
      const [
        [
          headerLoad, detailLoad, products, stockLoad, customers, routes, returnDetails, trackingRecords,
          dbCashConfig, dbCashTransactions, forecastRows, returnRows
        ],
        _modelLoaded
      ] = await Promise.all([
        Promise.all([
          loadLiveRows('sales_header'),
          loadLiveRows('sales_details'),
          fetchAll('products', 'id,name,product_code,selling_price,cost_price,low_stock_qty,disable'),
          loadLiveRows('stocks'),
          fetchAll('customers', 'id,name,customer_type'),
          fetchAll('routes', 'id,route_name,sector'),
          fetchAll('return_details', 'product_id,return_qty,total_return_value,created_at,sector'),
          fetchAll('credit_cheque_tracking', 'bill_number,paid_amount,is_fully_paid,cheque_date,is_confirmed'),
          fetchAll('cash_config', '*'),
          fetchAll('cash_transactions', '*'),
          // Accuracy is optional: the rest of the app must load without it
          fetchAll('forecast_accuracy', '*').catch(() => []),
          // Empty until supabase/sql/007_cheque_returns.sql has been run. Other errors must not be hidden:
          // returned cheques would silently show as pending again.
          fetchAll('cheque_returns', 'bill_number,returned_date').catch((e: any) => {
            if (isMissingTable(e)) return [];
            throw e;
          }),
        ]),
        loadModelDynamically()
      ]);
      const salesHeaders = headerLoad.rows;
      const salesDetails = detailLoad.rows;
      const stocks = stockLoad.rows;
      setFastLoad(headerLoad.fast && detailLoad.fast && stockLoad.fast);
  
      const overridesMap: Record<string, any> = {};
      for (const rec of trackingRecords || []) {
        overridesMap[rec.bill_number] = {
          billNumber: rec.bill_number,
          paidAmount: Number(rec.paid_amount || 0),
          isFullyPaid: Boolean(rec.is_fully_paid),
          chequeDate: rec.cheque_date || '',
          isConfirmed: Boolean(rec.is_confirmed)
        };
      }

      // Load offline sync queue from file system
      let queue: any[] = [];
      try {
        const queueFileInfo = await FileSystem.getInfoAsync(SYNC_QUEUE_FILE);
        if (queueFileInfo.exists) {
          const content = await FileSystem.readAsStringAsync(SYNC_QUEUE_FILE);
          queue = JSON.parse(content);
        }
      } catch (e) {
        console.error('Failed to load pending sync queue:', e);
      }
      setPendingSyncQueue(queue);

      // Merge queue items on top of database records
      for (const qItem of queue) {
        const existing = overridesMap[qItem.billNumber] || {
          billNumber: qItem.billNumber,
          paidAmount: 0,
          isFullyPaid: false,
          chequeDate: '',
          isConfirmed: false
        };
        overridesMap[qItem.billNumber] = {
          ...existing,
          ...qItem
        };
      }
      
      setTrackingOverrides(overridesMap);
      setChequeReturns(Object.fromEntries((returnRows || []).map((r: any) => [r.bill_number, r.returned_date])));

      // Cache cash configuration
      const finalConfig = dbCashConfig && dbCashConfig.length > 0 ? dbCashConfig[0] : initialConfig;
      let finalTransactions = dbCashTransactions || initialTransactions;

      if (dbCashConfig && dbCashConfig.length > 0) {
        try {
          await FileSystem.writeAsStringAsync(CASH_CONFIG_FILE, JSON.stringify(dbCashConfig[0], null, 2));
        } catch (e) {
          console.warn(e);
        }
      }

      // Load offline cash sync queue
      let cashQueue: any[] = [];
      try {
        const cashQueueFileInfo = await FileSystem.getInfoAsync(CASH_SYNC_QUEUE_FILE);
        if (cashQueueFileInfo.exists) {
          const content = await FileSystem.readAsStringAsync(CASH_SYNC_QUEUE_FILE);
          cashQueue = JSON.parse(content);
        }
      } catch (e) {
        console.error('Failed to load pending cash sync queue:', e);
      }

      // Validate and clean up any malformed IDs (non-UUIDs)
      const isUUID = (str: string) => {
        return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
      };
      const inlineGenerateUUID = () => {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          const v = c === 'x' ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });
      };

      const idMap: Record<string, string> = {};
      const sanitizeId = (id: string) => {
        if (!id) return inlineGenerateUUID();
        if (isUUID(id)) return id;
        if (idMap[id]) return idMap[id];
        const newId = inlineGenerateUUID();
        idMap[id] = newId;
        return newId;
      };

      let transactionsChanged = false;
      finalTransactions = finalTransactions.map((t: any) => {
        const newId = sanitizeId(t.id);
        if (newId !== t.id) {
          transactionsChanged = true;
          return { ...t, id: newId };
        }
        return t;
      });

      let queueChanged = false;
      cashQueue = cashQueue.map((qItem: any) => {
        if (qItem.table === 'cash_transactions') {
          const updatedItem = { ...qItem };
          const newId = sanitizeId(qItem.id);
          if (newId !== qItem.id) {
            queueChanged = true;
            updatedItem.id = newId;
          }
          if (qItem.data && qItem.data.id) {
            const dataNewId = sanitizeId(qItem.data.id);
            if (dataNewId !== qItem.data.id) {
              queueChanged = true;
              updatedItem.data = { ...qItem.data, id: dataNewId };
            }
          }
          return updatedItem;
        }
        return qItem;
      });

      // Write back fixed IDs to file system cache
      if (transactionsChanged || dbCashTransactions) {
        try {
          await FileSystem.writeAsStringAsync(CASH_TRANSACTIONS_FILE, JSON.stringify(finalTransactions, null, 2));
        } catch (e) {
          console.warn('Failed to rewrite sanitized transactions', e);
        }
      }
      if (queueChanged) {
        try {
          await FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(cashQueue, null, 2));
        } catch (e) {
          console.warn('Failed to rewrite sanitized cash queue', e);
        }
      }

      setPendingCashSyncQueue(cashQueue);

      let mergedConfig = finalConfig ? { ...finalConfig } : null;
      let mergedTransactions = [...finalTransactions];

      for (const qItem of cashQueue) {
        if (qItem.table === 'cash_config') {
          mergedConfig = { ...mergedConfig, ...qItem.data };
        } else if (qItem.table === 'cash_transactions') {
          if (qItem.action === 'insert') {
            mergedTransactions.push(qItem.data);
          } else if (qItem.action === 'update') {
            mergedTransactions = mergedTransactions.map(t => t.id === qItem.id ? { ...t, ...qItem.data } : t);
          } else if (qItem.action === 'delete') {
            mergedTransactions = mergedTransactions.filter(t => t.id !== qItem.id);
          }
        }
      }

      setCashConfig(mergedConfig);
      setCashTransactions(mergedTransactions);

      setRawData({
        salesHeaders,
        salesDetails,
        products,
        stocks,
        customers,
        routes,
        returnDetails,
        trackingRecords,
        forecastRows,
        fetchedAt: new Date().toLocaleString() // when the database was read, not when figures were recalculated
      });

      // Try to auto-sync offline queues
      if (queue.length > 0) {
        setTimeout(() => {
          syncOfflineQueue().catch(e => console.log('Auto-sync credit failed:', e));
        }, 500);
      }

      if (cashQueue.length > 0) {
        setTimeout(() => {
          syncCashOfflineQueue().catch(e => console.log('Auto-sync cash failed:', e));
        }, 500);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to sync data');
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!rawData) return;

    try {
      let filteredHeaders = rawData.salesHeaders;
      let filteredRoutes = rawData.routes;
      let filteredStocks = rawData.stocks;
      let filteredReturnDetails = rawData.returnDetails;

      if (selectedSector !== 'All') {
        const sectorLower = selectedSector.toLowerCase();
        filteredHeaders = rawData.salesHeaders.filter((h: any) => h.sector?.toLowerCase() === sectorLower);
        filteredRoutes = rawData.routes.filter((r: any) => r.sector?.toLowerCase() === sectorLower);
        filteredStocks = rawData.stocks.filter((s: any) => s.sector?.toLowerCase() === sectorLower);
        filteredReturnDetails = rawData.returnDetails.filter((r: any) => r.sector?.toLowerCase() === sectorLower);
      }

      const headerIds = new Set(filteredHeaders.map((h: any) => h.id));
      const filteredDetails = rawData.salesDetails.filter((sd: any) => headerIds.has(sd.sales_header_id));

      const result = computeAll(
        filteredHeaders,
        filteredDetails,
        rawData.products,
        filteredStocks,
        rawData.customers,
        filteredRoutes,
        filteredReturnDetails
      );

      const calculations = result.calculations;

      // --- Forecast method per product (AI only where it beat the 12-week average) ---
      // Predictions are for Pelmadulla, so accuracy is always measured on Pelmadulla data.
      const isPelmadulla = (x: any) => x.sector?.toLowerCase() === 'pelmadulla';
      const history = buildHistory(
        rawData.salesHeaders.filter(isPelmadulla),
        rawData.salesDetails,
        rawData.returnDetails.filter(isPelmadulla),
        rawData.stocks.filter(isPelmadulla)
      );
      const todayStr = getLocalISODate();
      const accuracy = evaluateForecasts(rawData.forecastRows || [], history, todayStr);
      for (const c of calculations as any[]) {
        const acc = accuracy.byProduct.get(c.productId);
        const method = selectedSector !== 'Balangoda' && acc ? acc.method : 'Baseline';
        const aiQty = accuracy.currentAi.get(c.productId) ?? c.aiForecastDemand;
        const baselineQty = selectedSector === 'Balangoda' ? 0
          : baselineMonthQty(history, c.productId, todayStr.substring(0, 7), todayStr);
        c.forecastMethod = method;
        c.forecastQty = Math.round(method === 'AI' ? aiQty : baselineQty);
        // Order with the AI demand only where it beat the 12-week average
        const monthDays = new Date(Number(todayStr.substring(0, 4)), Number(todayStr.substring(5, 7)), 0).getDate();
        applyOrderPlan(c, method === 'AI' ? (aiQty / monthDays) * 7 : c.rawDailyDemand * 7);
        c.aiWape = acc?.aiWape ?? null;
        c.baselineWape = acc?.baselineWape ?? null;
      }

      const totalRevenue = calculations.reduce((s, c) => s + c.revenue, 0);
      const urgentCount = calculations.filter((c: any) => c.status === 'urgent').length;
      const lowStockCount = calculations.filter((c: any) => c.currentStock > 0 && c.currentStock <= c.lowStockQty).length;
      const deadCount = calculations.filter((c: any) => c.status === 'dead').length;
      const growingCount = calculations.filter((c: any) => c.growthRate > 10 && c.totalQty > 0).length;
      const totalStockValue = calculations.reduce((s, c) => s + c.stockValue, 0);
      const totalDeadValue = calculations.reduce((s, c) => s + c.deadStockValue, 0);
      const totalProfit = calculations.reduce((s, c) => s + c.profit, 0);

      const kpis = {
        urgentCount,
        lowStockCount,
        deadCount,
        growingCount,
        totalRevenue,
        totalProfit,
        totalStockValue,
        totalDeadValue,
        zeroStockCount: calculations.filter((c: any) => c.currentStock === 0).length,
        productCount: calculations.length,
      };

      const routeList = filteredRoutes.map((r: any) => ({ id: r.id, name: r.route_name, sector: r.sector }));

      // Top Profit Products & Top Margin Products
      const topProfitProducts = [...calculations]
        .sort((a: any, b: any) => b.profit - a.profit)
        .slice(0, 5);
      
      const topMarginProducts = calculations
        .filter((c: any) => c.revenue > 0)
        .sort((a: any, b: any) => b.profitPercentage - a.profitPercentage)
        .slice(0, 5);

      const headerMap = new Map();
      for (const h of filteredHeaders) headerMap.set(h.id, h);

      const invoiceGrossMap = new Map();
      for (const sd of filteredDetails) {
        invoiceGrossMap.set(sd.sales_header_id, (invoiceGrossMap.get(sd.sales_header_id) || 0) + (sd.total_price || 0));
      }

      const { topRevenueCustomers, topProfitCustomers, topRevenueRoutes, topProfitRoutes, customerRevisitAlerts } =
        customerMetrics(filteredDetails, headerMap, invoiceGrossMap, rawData);
      const routeVisitForecasts = routeVisitForecastsFor(filteredRoutes, calculations, filteredDetails, filteredHeaders);
      setData({
        stockValuePelmadulla: stockValueAtCost(rawData.stocks.filter(isPelmadulla)),
        calculations,
        salesTrend: result.salesTrend,
        monthlyBreakdown: result.monthlyBreakdown,
        routeList,
        kpis,
        topProfitProducts,
        topMarginProducts,
        topRevenueCustomers,
        topProfitCustomers,
        topRevenueRoutes,
        topProfitRoutes,
        customerRevisitAlerts,
        routeVisitForecasts,
        lastSynced: rawData.fetchedAt,
        modelInfo: getModelInfo(),
        forecastAccuracy: accuracy.summary,
        sectorData: { sector: selectedSector, headers: filteredHeaders, details: filteredDetails }
      });
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Error computing data');
    } finally {
      setLoading(false);
    }
  }, [rawData, selectedSector]);

  // Credit, cheque and cash figures are separate so that recording a payment
  // does not rebuild the whole sales analysis (that froze the screen)
  const credit = useMemo(() => {
    if (!rawData) return null;
    const ofSector = (x: any) => selectedSector === 'All' || x.sector?.toLowerCase() === selectedSector.toLowerCase();
    const { creditCustomers, chequeCustomers, returnedCustomers, creditSummary, chequeSummary, returnedSummary, activeOverrides } =
      creditAndCheques(rawData.salesHeaders.filter(ofSector), rawData, trackingOverrides, pendingSyncQueue, chequeReturns);
    const owedToUs = receivables(rawData.salesHeaders.filter((h: any) => h.sector?.toLowerCase() === 'pelmadulla'), activeOverrides, chequeReturns);
    return {
      lists: { creditCustomers, chequeCustomers, returnedCustomers, creditSummary, chequeSummary, returnedSummary },
      owedToUs,
    };
  }, [rawData, selectedSector, trackingOverrides, chequeReturns]);

  const cash = useMemo(() => {
    const { balanceCash, balanceBank1, balanceBank2, balanceAC, balanceProfit } = cashBalances(cashConfig, cashTransactions);
    return {
      cash_on_hand: balanceCash,
      bank_1: balanceBank1,
      bank_2: balanceBank2,
      ac_account: balanceAC,
      profit_management: balanceProfit,
    };
  }, [cashConfig, cashTransactions]);

  const netWorthAuto = useMemo(() => (!credit ? {} : {
    stock_value_pelmadulla: data.stockValuePelmadulla,
    receivables_credit: credit.owedToUs.credit,
    receivables_cheques: credit.owedToUs.cheques,
    cash_on_hand: round2(cash.cash_on_hand),
    bank_1: round2(cash.bank_1),
    bank_2: round2(cash.bank_2),
    ac_account: round2(cash.ac_account),
    supplier_credit: supplierOwed(cashConfig?.supplier_credits, cashConfig?.supplier_cheques),
  }), [credit, cash, data.stockValuePelmadulla, cashConfig]);

  return (
    <DashboardDataContext.Provider value={{
      ...data,
      ...credit?.lists,
      netWorthAuto,
      cashBalances: cash,
      loading,
      fastLoad,
      error,
      refresh: load,
      selectedSector,
      setSelectedSector,
      orderItems,
      addToOrder,
      updateOrderQty,
      updateOrderCost,
      removeFromOrder,
      clearOrder,
      updateBillOverride,
      markChequeReturned,
      undoChequeReturn,
      pendingSyncCount: pendingSyncQueue.length,
      syncOfflineQueue,
      
      // Export Cash Management fields and methods
      rawData,
      cashConfig,
      cashTransactions,
      initializeCashConfig,
      addCashTransaction,
      addCashTransactions,
      updateCashTransaction,
      deleteCashTransaction,
      updateExpenseCategories,
      updateFixedExpenses,
      updateSupplierCredits,
      updateSupplierCheques,
      pendingCashSyncCount: pendingCashSyncQueue.length,
      syncCashOfflineQueue,
      renameAccounts
    }}>
      {children}
    </DashboardDataContext.Provider>
  );
}

export function useDashboardData() {
  const context = useContext(DashboardDataContext);
  if (context === undefined) {
    throw new Error('useDashboardData must be used within a DashboardDataProvider');
  }
  return context;
}
