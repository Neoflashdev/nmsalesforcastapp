import React, { createContext, useContext, useState, useEffect } from 'react';
import { fetchAll, supabase } from '../services/supabase';
import { computeAll, applyOrderPlan } from '../services/calculations';
import { loadModelDynamically, getModelInfo } from '../services/xgboostPredictor';
import { buildHistory, evaluateForecasts, baselineMonthQty, AccuracySummary } from '../services/forecast';
import * as FileSystem from 'expo-file-system/legacy';
import { orderGap } from '../services/shops';
import { stockValueAtCost, receivables, supplierOwed, round2 } from '../services/netWorth';

const SYNC_QUEUE_FILE = FileSystem.documentDirectory + 'pending_sync_queue.json';
const CASH_CONFIG_FILE = FileSystem.documentDirectory + 'cached_cash_config.json';
const CASH_TRANSACTIONS_FILE = FileSystem.documentDirectory + 'cached_cash_transactions.json';
const CASH_SYNC_QUEUE_FILE = FileSystem.documentDirectory + 'pending_cash_sync_queue.json';

const addDays = (dateStr: string, days: number): string => {
  if (!dateStr || dateStr === 'N/A') return '';
  try {
    const cleanDateStr = dateStr.substring(0, 10);
    const parts = cleanDateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const yyyy = parseInt(parts[0], 10);
    const mm = parseInt(parts[1], 10) - 1;
    const dd = parseInt(parts[2], 10);
    const date = new Date(yyyy, mm, dd);
    date.setDate(date.getDate() + days);
    const resY = date.getFullYear();
    const resM = String(date.getMonth() + 1).padStart(2, '0');
    const resD = String(date.getDate()).padStart(2, '0');
    return `${resY}-${resM}-${resD}`;
  } catch (e) {
    return dateStr;
  }
};

const getAgeInDays = (dateStr: string): number => {
  if (!dateStr || dateStr === 'N/A') return 0;
  try {
    const cleanDateStr = dateStr.substring(0, 10);
    const parts = cleanDateStr.split('-');
    if (parts.length !== 3) return 0;
    const yyyy = parseInt(parts[0], 10);
    const mm = parseInt(parts[1], 10) - 1;
    const dd = parseInt(parts[2], 10);
    const date = new Date(yyyy, mm, dd);
    const today = new Date();
    
    date.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    
    const diffTime = today.getTime() - date.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  } catch (e) {
    return 0;
  }
};

export interface OrderItem {
  productId: string;
  productName: string;
  qty: number;
  lastCost: number;
}

export interface FixedExpense {
  id: string;
  name: string;
  amount: number;
  pay_date: string; // YYYY-MM-DD
  month?: string;
}

export interface SupplierCredit {
  id: string;
  supplier_name: string;
  bill_number: string;
  amount: number;
  due_date: string; // YYYY-MM-DD
  is_paid: boolean;
  paid_date?: string; // YYYY-MM-DD
  paid_account?: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account';
  created_at?: string;
}

export interface SupplierCheque {
  id: string;
  supplier_name: string;
  cheque_number: string;
  amount: number;
  cheque_date: string; // YYYY-MM-DD
  is_cleared: boolean;
  cleared_date?: string; // YYYY-MM-DD
  cleared_account?: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account';
  created_at?: string;
}

export interface CashConfig {
  id: number;
  starting_cash_on_hand: number;
  starting_bank_1: number;
  starting_bank_2: number;
  starting_ac_account: number;
  starting_date: string;
  categories: string[];
  is_initialized: boolean;
  cash_on_hand_name?: string;
  bank_1_name?: string;
  bank_2_name?: string;
  ac_account_name?: string;
  fixed_expenses?: FixedExpense[];
  supplier_credits?: SupplierCredit[];
  supplier_cheques?: SupplierCheque[];
}

export interface CashTransaction {
  id: string;
  date: string;
  type: 'income' | 'expense' | 'purchase' | 'credit_payment' | 'cheque_clear' | 'adjustment';
  account: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' | 'profit_management';
  amount: number;
  category?: string;
  description?: string;
  reference_id?: string;
  created_at?: string;
}

interface DashboardData {
  calculations: any[];
  salesTrend: any[];
  monthlyBreakdown: any[];
  routeList: any[];
  kpis: any;
  monthlyKPIs: any;
  topProfitProducts: any[];
  topMarginProducts: any[];
  topRevenueCustomers: any[];
  topProfitCustomers: any[];
  topRevenueRoutes: any[];
  topProfitRoutes: any[];
  customerRevisitAlerts: any[];
  routeVisitForecasts: any[];
  lastSynced: string;
  modelInfo: { lastTrainedMonth: string; trainedAt: string };
  forecastAccuracy: AccuracySummary | null;
  /** Bills and lines of the selected sector */
  sectorData: { sector: string; headers: any[]; details: any[] };
  /** Auto-filled net worth figures: always Pelmadulla, whatever sector is selected */
  netWorthAuto: Record<string, number>;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  selectedSector: string;
  setSelectedSector: (sector: string) => void;
  orderItems: OrderItem[];
  addToOrder: (product: { productId: string; productName: string; lastPurchaseCost: number }, qty: number) => void;
  updateOrderQty: (productId: string, qty: number) => void;
  updateOrderCost: (productId: string, cost: number) => void;
  removeFromOrder: (productId: string) => void;
  clearOrder: () => void;
  creditCustomers: any[];
  chequeCustomers: any[];
  creditSummary: { totalValue: number; count: number; overdueValue: number };
  chequeSummary: { totalValue: number; count: number };
  updateBillOverride: (billNumber: string, update: {
    paidAmount?: number;
    isFullyPaid?: boolean;
    chequeDate?: string;
    isConfirmed?: boolean;
  }, cashAccount?: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account') => Promise<void>;
  pendingSyncCount: number;
  syncOfflineQueue: () => Promise<void>;
  
  rawData: any;
  
  // Cash Management fields
  cashConfig: CashConfig | null;
  cashTransactions: CashTransaction[];
  cashBalances: {
    cash_on_hand: number;
    bank_1: number;
    bank_2: number;
    ac_account: number;
    profit_management?: number;
  };
  initializeCashConfig: (
    startingCash: number,
    startingBank1: number,
    startingBank2: number,
    startingAC: number,
    startingDate: string
  ) => Promise<void>;
  addCashTransaction: (
    date: string,
    type: 'income' | 'expense' | 'purchase' | 'credit_payment' | 'cheque_clear' | 'adjustment',
    account: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' | 'profit_management',
    amount: number,
    category?: string,
    description?: string,
    reference_id?: string
  ) => Promise<void>;
  addCashTransactions: (
    transactions: {
      date: string;
      type: 'income' | 'expense' | 'purchase' | 'credit_payment' | 'cheque_clear' | 'adjustment';
      account: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' | 'profit_management';
      amount: number;
      category?: string;
      description?: string;
      reference_id?: string;
    }[]
  ) => Promise<void>;
  updateCashTransaction: (
    id: string,
    date: string,
    type: 'income' | 'expense' | 'purchase' | 'credit_payment' | 'cheque_clear' | 'adjustment',
    account: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' | 'profit_management',
    amount: number,
    category?: string,
    description?: string
  ) => Promise<void>;
  deleteCashTransaction: (id: string) => Promise<void>;
  updateExpenseCategories: (categories: string[]) => Promise<void>;
  updateFixedExpenses: (fixedExpenses: FixedExpense[]) => Promise<void>;
  updateSupplierCredits: (supplierCredits: SupplierCredit[]) => Promise<void>;
  updateSupplierCheques: (supplierCheques: SupplierCheque[]) => Promise<void>;
  pendingCashSyncCount: number;
  syncCashOfflineQueue: () => Promise<void>;
  renameAccounts: (cashName: string, bank1Name: string, bank2Name: string, acName: string) => Promise<void>;
}

const DashboardDataContext = createContext<DashboardData | undefined>(undefined);

const getMonthMetricsExact = (
  monthKey: string, 
  headers: any[], 
  details: any[]
) => {
  const mHeaders = headers.filter(h => (h.date || h.created_at).substring(0, 7) === monthKey);
  const headerIds = new Set(mHeaders.map(h => h.id));
  const mDetails = details.filter(d => headerIds.has(d.sales_header_id));

  const sales = mHeaders.reduce((s, h) => s + (h.grand_total || 0), 0);
  const profit = mDetails.reduce((s, d) => s + (d.profit || 0), 0);
  const workingDays = new Set(mHeaders.map(h => (h.date || h.created_at).substring(0, 10))).size;

  return { sales, profit, workingDays };
};

const getMonthMetricsExactMTD = (
  monthKey: string, 
  startDay: number, 
  endDay: number, 
  headers: any[], 
  details: any[]
) => {
  const mHeaders = headers.filter(h => {
    const dateStr = h.date || h.created_at;
    if (dateStr.substring(0, 7) !== monthKey) return false;
    const day = parseInt(dateStr.substring(8, 10), 10);
    return day >= startDay && day <= endDay;
  });
  const headerIds = new Set(mHeaders.map(h => h.id));
  const mDetails = details.filter(d => headerIds.has(d.sales_header_id));

  const sales = mHeaders.reduce((s, h) => s + (h.grand_total || 0), 0);
  const profit = mDetails.reduce((s, d) => s + (d.profit || 0), 0);
  const workingDays = new Set(mHeaders.map(h => (h.date || h.created_at).substring(0, 10))).size;

  return { sales, profit, workingDays };
};

export function DashboardDataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<any>({
    calculations: [],
    salesTrend: [],
    monthlyBreakdown: [],
    routeList: [],
    kpis: null,
    monthlyKPIs: null,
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
    chequeSummary: { totalValue: 0, count: 0 }
  });
  const [rawData, setRawData] = useState<any>(null);
  const [selectedSector, setSelectedSector] = useState<string>('Pelmadulla');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [trackingOverrides, setTrackingOverrides] = useState<Record<string, any>>({});
  const [pendingSyncQueue, setPendingSyncQueue] = useState<any[]>([]);
  const [cashConfig, setCashConfig] = useState<CashConfig | null>(null);
  const [cashTransactions, setCashTransactions] = useState<CashTransaction[]>([]);
  const [pendingCashSyncQueue, setPendingCashSyncQueue] = useState<any[]>([]);

  const addToOrder = (product: { productId: string; productName: string; lastPurchaseCost: number }, qty: number) => {
    setOrderItems((prev) => {
      const existing = prev.find((item) => item.productId === product.productId);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.productId ? { ...item, qty } : item
        );
      }
      return [
        ...prev,
        {
          productId: product.productId,
          productName: product.productName,
          qty,
          lastCost: product.lastPurchaseCost,
        },
      ];
    });
  };

  const updateOrderQty = (productId: string, qty: number) => {
    setOrderItems((prev) => {
      if (qty <= 0) {
        return prev.filter((item) => item.productId !== productId);
      }
      return prev.map((item) =>
        item.productId === productId ? { ...item, qty } : item
      );
    });
  };

  const updateOrderCost = (productId: string, lastCost: number) => {
    setOrderItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, lastCost } : item
      )
    );
  };

  const removeFromOrder = (productId: string) => {
    setOrderItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearOrder = () => {
    setOrderItems([]);
  };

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
          salesHeaders, salesDetails, products, stocks, customers, routes, returnDetails, trackingRecords,
          dbCashConfig, dbCashTransactions, forecastRows
        ],
        _modelLoaded
      ] = await Promise.all([
        Promise.all([
          fetchAll('sales_header', 'id,date,grand_total,subtotal,total_discount,sector,route,bill_number,customer_id,payment_type', 1000, 'is_deleted=eq.false'),
          fetchAll('sales_details', 'product_id,product_name,quantity,profit,total_price,sales_header_id,customer_id,route_id,unit_price,unit_cost', 1000, 'is_deleted=eq.false'),
          fetchAll('products', 'id,name,product_code,selling_price,cost_price,low_stock_qty,disable'),
          fetchAll('stocks', 'product_id,product_name,quantity_balance,quantity_in,unit_cost,unit_price,batch_number,sector,grn_date,created_at', 1000, 'is_deleted=eq.false'),
          fetchAll('customers', 'id,name,customer_type,phone'),
          fetchAll('routes', 'id,route_name,sector'),
          fetchAll('return_details', 'product_id,return_qty,total_return_value,created_at,sector'),
          fetchAll('credit_cheque_tracking', 'bill_number,paid_amount,is_fully_paid,cheque_date,is_confirmed'),
          fetchAll('cash_config', '*'),
          fetchAll('cash_transactions', '*'),
          // Accuracy is optional: the rest of the app must load without it
          fetchAll('forecast_accuracy', '*').catch(() => []),
        ]),
        loadModelDynamically()
      ]);
  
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
        forecastRows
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

      // Find latest month key in filteredHeaders
      let latestMonthKey = '';
      if (filteredHeaders.length > 0) {
        latestMonthKey = filteredHeaders.reduce((max: string, h: any) => {
          const m = (h.date || h.created_at).substring(0, 7);
          return m > max ? m : max;
        }, '');
      }
      
      const today = new Date();
      const tYear = today.getFullYear();
      const tMonth = String(today.getMonth() + 1).padStart(2, '0');
      const thisMonthCalendarKey = `${tYear}-${tMonth}`;
      
      if (!latestMonthKey) {
        latestMonthKey = thisMonthCalendarKey;
      }

      // Parse latestMonthKey to get date object for previous month
      const parts = latestMonthKey.split('-');
      const latestYear = parseInt(parts[0], 10);
      const latestMonth = parseInt(parts[1], 10);
      const latestMonthDate = new Date(latestYear, latestMonth - 1, 1);
      
      const prevMonthDate = new Date(latestMonthDate.getFullYear(), latestMonthDate.getMonth() - 1, 1);
      const prevYear = prevMonthDate.getFullYear();
      const prevMonth = String(prevMonthDate.getMonth() + 1).padStart(2, '0');
      const prevMonthKey = `${prevYear}-${prevMonth}`;

      const thisMonthMetrics = getMonthMetricsExact(latestMonthKey, filteredHeaders, filteredDetails);
      const prevMonthFullMetrics = getMonthMetricsExact(prevMonthKey, filteredHeaders, filteredDetails);
      
      let prevMonthCompareMetrics = prevMonthFullMetrics;
      
      if (latestMonthKey === thisMonthCalendarKey) {
        const currentDay = today.getDate();
        const daysInPrevMonth = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth() + 1, 0).getDate();
        const compareDuration = Math.min(currentDay, daysInPrevMonth);
        const startDayOfPrev = daysInPrevMonth - compareDuration + 1;
        
        prevMonthCompareMetrics = getMonthMetricsExactMTD(prevMonthKey, startDayOfPrev, daysInPrevMonth, filteredHeaders, filteredDetails);
      }

      const salesGrowth = prevMonthCompareMetrics.sales > 0 ? ((thisMonthMetrics.sales - prevMonthCompareMetrics.sales) / prevMonthCompareMetrics.sales) * 100 : 0;
      const profitGrowth = prevMonthCompareMetrics.profit > 0 ? ((thisMonthMetrics.profit - prevMonthCompareMetrics.profit) / prevMonthCompareMetrics.profit) * 100 : 0;
      const daysGrowth = prevMonthCompareMetrics.workingDays > 0 ? ((thisMonthMetrics.workingDays - prevMonthCompareMetrics.workingDays) / prevMonthCompareMetrics.workingDays) * 100 : 0;

      const monthlyKPIs = {
        sales: { thisMonth: thisMonthMetrics.sales, prevMonth: prevMonthFullMetrics.sales, growth: salesGrowth },
        profit: { thisMonth: thisMonthMetrics.profit, prevMonth: prevMonthFullMetrics.profit, growth: profitGrowth },
        workingDays: { thisMonth: thisMonthMetrics.workingDays, prevMonth: prevMonthFullMetrics.workingDays, growth: daysGrowth }
      };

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

      // --- Route Visit Forecasts ---
      const routeVisitForecasts = filteredRoutes.map((r: any) => {
        const routeCalcs = calculations.filter((c: any) => c.routeData.some((rd: any) => rd.routeId === r.id));
        const expectedUnits = routeCalcs.reduce((sum: number, c: any) => {
          const rd = c.routeData.find((rd: any) => rd.routeId === r.id);
          return sum + (rd ? (rd.aiVisitForecast !== undefined ? rd.aiVisitForecast : rd.avgPerVisit) : 0);
        }, 0);
        const expectedRevenue = routeCalcs.reduce((sum: number, c: any) => {
          const rd = c.routeData.find((rd: any) => rd.routeId === r.id);
          if (!rd) return sum;
          const val = rd.aiVisitForecast !== undefined ? rd.aiVisitForecast : rd.avgPerVisit;
          return sum + val * (c.sellingPrice || 0);
        }, 0);
        const expectedProfit = routeCalcs.reduce((sum: number, c: any) => {
          const rd = c.routeData.find((rd: any) => rd.routeId === r.id);
          if (!rd) return sum;
          const val = rd.aiVisitForecast !== undefined ? rd.aiVisitForecast : rd.avgPerVisit;
          return sum + val * ((c.sellingPrice || 0) - (c.costPrice || 0));
        }, 0);
        const totalVisits = routeCalcs.reduce((sum: number, c: any) => {
          const rd = c.routeData.find((rd: any) => rd.routeId === r.id);
          return sum + (rd ? rd.visits : 0);
        }, 0);
        const avgBillsPerVisit = routeCalcs.length > 0
          ? Math.round(routeCalcs.reduce((sum: number, c: any) => {
              const rd = c.routeData.find((rd: any) => rd.routeId === r.id);
              return sum + (rd ? rd.visits : 0);
            }, 0) / routeCalcs.length)
          : 0;
        // Rule-Based Expected Revenue Calculation for Route r.id
        const routeDetails = filteredDetails.filter((d: any) => (d.route_id || 'unknown') === r.id);
        const routeHeaderIds = new Set(routeDetails.map((d: any) => d.sales_header_id));
        const routeHeaders = filteredHeaders.filter((h: any) => routeHeaderIds.has(h.id) || h.route === r.id);

        const dailyRevenueMap = new Map<string, { totalRevenue: number; billsCount: number }>();
        for (const h of routeHeaders) {
          const dateStr = (h.date || h.created_at || '').substring(0, 10);
          if (!dateStr) continue;
          if (!dailyRevenueMap.has(dateStr)) {
            dailyRevenueMap.set(dateStr, { totalRevenue: 0, billsCount: 0 });
          }
          const dayData = dailyRevenueMap.get(dateStr)!;
          dayData.totalRevenue += h.grand_total || 0;
          dayData.billsCount += 1;
        }

        const dailyDataList = Array.from(dailyRevenueMap.entries())
          .map(([date, data]) => ({ date, ...data }))
          .sort((a, b) => a.date.localeCompare(b.date));

        const totalRouteRevenue = dailyDataList.reduce((sum, d) => sum + d.totalRevenue, 0);
        const validVisits = dailyDataList.filter(d => d.billsCount >= 3);
        const validVisitsCount = validVisits.length;

        const allVisitAvgRevenue = validVisitsCount > 0 
          ? totalRouteRevenue / validVisitsCount 
          : (dailyDataList.length > 0 ? totalRouteRevenue / dailyDataList.length : 0);

        const last2Visits = validVisits.slice(-2);
        const last2AvgRevenue = last2Visits.length > 0
          ? last2Visits.reduce((sum, d) => sum + d.totalRevenue, 0) / last2Visits.length
          : allVisitAvgRevenue;

        const last3Visits = validVisits.slice(-3);
        const last3AvgRevenue = last3Visits.length > 0
          ? last3Visits.reduce((sum, d) => sum + d.totalRevenue, 0) / last3Visits.length
          : allVisitAvgRevenue;

        const last6Visits = validVisits.slice(-6);
        const last6AvgRevenue = last6Visits.length > 0
          ? last6Visits.reduce((sum, d) => sum + d.totalRevenue, 0) / last6Visits.length
          : allVisitAvgRevenue;

        // Blended base visit revenue
        let baseVisitRevenue = allVisitAvgRevenue;
        if (validVisitsCount >= 3) {
          baseVisitRevenue = last2AvgRevenue * 0.5 + last3AvgRevenue * 0.3 + last6AvgRevenue * 0.2;
        } else if (validVisitsCount === 2) {
          baseVisitRevenue = last2AvgRevenue * 0.7 + allVisitAvgRevenue * 0.3;
        } else if (validVisitsCount === 1) {
          baseVisitRevenue = last2AvgRevenue;
        }

        // Monthly revenue growth rates
        const monthlyRevenueMap = new Map<string, number>();
        for (const h of routeHeaders) {
          const monthStr = (h.date || h.created_at || '').substring(0, 7);
          if (!monthStr) continue;
          monthlyRevenueMap.set(monthStr, (monthlyRevenueMap.get(monthStr) || 0) + (h.grand_total || 0));
        }

        const monthlyDataList = Array.from(monthlyRevenueMap.entries())
          .map(([month, rev]) => ({ month, rev }))
          .sort((a, b) => a.month.localeCompare(b.month));

        let lastMonthGrowthRate = 0;
        if (monthlyDataList.length >= 2) {
          const last = monthlyDataList[monthlyDataList.length - 1].rev;
          const prev = monthlyDataList[monthlyDataList.length - 2].rev;
          lastMonthGrowthRate = prev > 0 ? (last - prev) / prev : 0;
        }

        let last3MonthGrowthRate = 0;
        if (monthlyDataList.length >= 6) {
          const last3Sum = monthlyDataList.slice(-3).reduce((sum, m) => sum + m.rev, 0);
          const prior3Sum = monthlyDataList.slice(-6, -3).reduce((sum, m) => sum + m.rev, 0);
          last3MonthGrowthRate = prior3Sum > 0 ? (last3Sum - prior3Sum) / prior3Sum : 0;
        }

        let overallGrowthRate = lastMonthGrowthRate;
        if (monthlyDataList.length >= 3) {
          const growthRates: number[] = [];
          for (let i = 1; i < monthlyDataList.length; i++) {
            const prev = monthlyDataList[i - 1].rev;
            const curr = monthlyDataList[i].rev;
            if (prev > 0) growthRates.push((curr - prev) / prev);
          }
          overallGrowthRate = growthRates.length > 0 
            ? growthRates.reduce((s, g) => s + g, 0) / growthRates.length 
            : 0;
        }

        const blendedGrowth = lastMonthGrowthRate * 0.5 + last3MonthGrowthRate * 0.3 + overallGrowthRate * 0.2;
        const growthMultiplier = Math.max(0.75, Math.min(1.25, 1 + blendedGrowth));
        const ruleExpectedRevenue = Math.round(baseVisitRevenue * growthMultiplier);

        return {
          routeId: r.id,
          routeName: r.route_name,
          sector: r.sector,
          expectedUnits: Math.round(expectedUnits),
          expectedRevenue: Math.round(expectedRevenue),
          expectedProfit: Math.round(expectedProfit),
          ruleExpectedRevenue,
          productCount: routeCalcs.length,
          avgBillsPerVisit,
          monthlyRevenueHistory: monthlyDataList,
          dailyRevenueHistory: dailyDataList,
        };
      }).filter((r: any) => r.productCount > 0)
        .sort((a: any, b: any) => b.expectedRevenue - a.expectedRevenue);

      // --- Credit and Cheque Customer Calculations ---
      let activeOverrides = trackingOverrides;
      if (Object.keys(activeOverrides).length === 0 && rawData.trackingRecords) {
        const tempMap: Record<string, any> = {};
        for (const rec of rawData.trackingRecords) {
          tempMap[rec.bill_number] = {
            billNumber: rec.bill_number,
            paidAmount: Number(rec.paid_amount || 0),
            isFullyPaid: Boolean(rec.is_fully_paid),
            chequeDate: rec.cheque_date || '',
            isConfirmed: Boolean(rec.is_confirmed)
          };
        }
        for (const qItem of pendingSyncQueue || []) {
          const existing = tempMap[qItem.billNumber] || {
            billNumber: qItem.billNumber,
            paidAmount: 0,
            isFullyPaid: false,
            chequeDate: '',
            isConfirmed: false
          };
          tempMap[qItem.billNumber] = {
            ...existing,
            ...qItem
          };
        }
        activeOverrides = tempMap;
      }

      const creditCustomerMap = new Map<string, {
        customerId: string;
        customerName: string;
        customerPhone?: string;
        routeName: string;
        totalValue: number;
        originalValue: number;
        bills: Array<{
          billNumber: string;
          date: string;
          amount: number;
          route: string;
          paidAmount: number;
          remainingAmount: number;
          isFullyPaid: boolean;
        }>;
      }>();

      const chequeCustomerMap = new Map<string, {
        customerId: string;
        customerName: string;
        customerPhone?: string;
        routeName: string;
        totalValue: number;
        bills: Array<{
          billNumber: string;
          date: string;
          amount: number;
          route: string;
          chequeDate: string;
          isConfirmed: boolean;
        }>;
      }>();

      for (const h of filteredHeaders) {
        if (h.is_deleted) continue;
        const pType = h.payment_type;
        if (pType === 'Credit' || pType === 'Cheque') {
          const cid = h.customer_id;
          if (!cid) continue;

          const custObj = rawData.customers.find((c: any) => c.id === cid);
          const custName = custObj ? custObj.name : (h.customer_name || 'Unknown Customer');
          const custPhone = custObj ? custObj.phone : '';
          const routeName = h.route || 'Unknown Route';
          const billVal = h.grand_total || 0;
          const billNum = h.bill_number || 'N/A';
          const billDate = h.date || h.created_at || 'N/A';

          const override = activeOverrides[billNum] || {
            paidAmount: 0,
            isFullyPaid: false,
            chequeDate: '',
            isConfirmed: false
          };

          if (pType === 'Credit') {
            const paidAmount = Number(override.paidAmount || 0);
            const isFullyPaid = Boolean(override.isFullyPaid);
            const remainingAmount = isFullyPaid ? 0 : Math.max(0, billVal - paidAmount);

            if (!creditCustomerMap.has(cid)) {
              creditCustomerMap.set(cid, {
                customerId: cid,
                customerName: custName,
                customerPhone: custPhone,
                routeName: routeName,
                totalValue: 0,
                originalValue: 0,
                bills: []
              });
            }

            const entry = creditCustomerMap.get(cid)!;
            entry.totalValue += remainingAmount;
            entry.originalValue += billVal;
            entry.bills.push({
              billNumber: billNum,
              date: billDate,
              amount: billVal,
              route: routeName,
              paidAmount,
              remainingAmount,
              isFullyPaid
            });
          } else {
            const defaultChequeDate = addDays(billDate, 30);
            const chequeDate = override.chequeDate || defaultChequeDate;
            const isConfirmed = Boolean(override.isConfirmed);

            if (!chequeCustomerMap.has(cid)) {
              chequeCustomerMap.set(cid, {
                customerId: cid,
                customerName: custName,
                customerPhone: custPhone,
                routeName: routeName,
                totalValue: 0,
                bills: []
              });
            }

            const entry = chequeCustomerMap.get(cid)!;
            if (!isConfirmed) {
              entry.totalValue += billVal;
            }
            entry.bills.push({
              billNumber: billNum,
              date: billDate,
              amount: billVal,
              route: routeName,
              chequeDate,
              isConfirmed
            });
          }
        }
      }

      const creditCustomers = Array.from(creditCustomerMap.values()).sort((a, b) => b.totalValue - a.totalValue);
      const chequeCustomers = Array.from(chequeCustomerMap.values()).sort((a, b) => b.totalValue - a.totalValue);

      let totalOverdueValue = 0;
      for (const c of creditCustomers) {
        for (const b of c.bills) {
          if (!b.isFullyPaid && getAgeInDays(b.date) > 30) {
            totalOverdueValue += b.remainingAmount;
          }
        }
      }

      const creditSummary = {
        totalValue: creditCustomers.reduce((sum, c) => sum + c.totalValue, 0),
        count: creditCustomers.filter(c => c.totalValue > 0).length,
        overdueValue: totalOverdueValue
      };

      const chequeSummary = {
        totalValue: chequeCustomers.reduce((sum, c) => sum + c.totalValue, 0),
        count: chequeCustomers.filter(c => c.totalValue > 0).length
      };

      // Calculate cash balances
      let balanceCash = 0;
      let balanceBank1 = 0;
      let balanceBank2 = 0;
      let balanceAC = 0;
      let balanceProfit = 0;

      if (cashConfig && cashConfig.is_initialized) {
        balanceCash = Number(cashConfig.starting_cash_on_hand || 0);
        balanceBank1 = Number(cashConfig.starting_bank_1 || 0);
        balanceBank2 = Number(cashConfig.starting_bank_2 || 0);
        balanceAC = Number(cashConfig.starting_ac_account || 0);

        // 1. Add Daily Sales Cash (Cash payment_type >= starting_date)
        // Disabled to prevent double counting - sales added manually via "Add Sales" button
        /*
        const startingDateStr = cashConfig.starting_date || new Date().toISOString().split('T')[0];
        const dailySalesCash = filteredHeaders
          .filter((h: any) => {
            if (h.is_deleted) return false;
            if (h.payment_type !== 'Cash') return false;
            const hDate = (h.date || h.created_at || '').substring(0, 10);
            return hDate >= startingDateStr.substring(0, 10);
          })
          .reduce((sum: number, h: any) => sum + (h.grand_total || 0), 0);

        balanceCash += dailySalesCash;
        */

        // 2. Add/subtract all transactions in cashTransactions
        for (const t of cashTransactions) {
          const amt = Number(t.amount || 0);

          // Deduct all expenses from profit management balance globally
          if (t.type === 'expense') {
            balanceProfit -= amt;
          }

          // Add all incomes to profit management balance globally (except Sales Cash which is just cash, not new profit)
          if (t.type === 'income' && t.category !== 'Sales Cash') {
            balanceProfit += amt;
          }

          if (t.account === 'cash_on_hand') {
            if (t.type === 'income' || t.type === 'credit_payment' || t.type === 'adjustment') {
              balanceCash += amt;
            } else if (t.type === 'expense' || t.type === 'purchase') {
              balanceCash -= amt;
            }
          } else if (t.account === 'bank_1') {
            if (t.type === 'income' || t.type === 'adjustment') {
              balanceBank1 += amt;
            } else if (t.type === 'expense' || t.type === 'purchase') {
              balanceBank1 -= amt;
            }
          } else if (t.account === 'bank_2') {
            if (t.type === 'income' || t.type === 'adjustment') {
              balanceBank2 += amt;
            } else if (t.type === 'expense' || t.type === 'purchase') {
              balanceBank2 -= amt;
            }
          } else if (t.account === 'ac_account') {
            if (t.type === 'income' || t.type === 'cheque_clear' || t.type === 'adjustment') {
              balanceAC += amt;
            } else if (t.type === 'expense' || t.type === 'purchase') {
              balanceAC -= amt;
            }
          } else if (t.account === 'profit_management') {
            if (t.type === 'income') {
              // Income on profit_management also goes to cash_on_hand (except Sales Profit daily adjustment which is already in cash sales)
              if (t.category !== 'Sales Profit') {
                balanceCash += amt;
              }
            } else if (t.type === 'adjustment') {
              balanceProfit += amt;
            } else if (t.type === 'purchase') {
              balanceProfit -= amt;
            }
          }
        }
      }

      const isPelmadullaRow = (x: any) => x.sector?.toLowerCase() === 'pelmadulla';
      const owedToUs = receivables(rawData.salesHeaders.filter(isPelmadullaRow), activeOverrides);

      setData({
        netWorthAuto: {
          stock_value_pelmadulla: stockValueAtCost(rawData.stocks.filter(isPelmadullaRow)),
          receivables_credit: owedToUs.credit,
          receivables_cheques: owedToUs.cheques,
          cash_on_hand: round2(balanceCash),
          bank_1: round2(balanceBank1),
          bank_2: round2(balanceBank2),
          ac_account: round2(balanceAC),
          supplier_credit: supplierOwed(cashConfig?.supplier_credits, cashConfig?.supplier_cheques),
        },
        calculations,
        salesTrend: result.salesTrend,
        monthlyBreakdown: result.monthlyBreakdown,
        routeList,
        kpis,
        monthlyKPIs,
        topProfitProducts,
        topMarginProducts,
        topRevenueCustomers,
        topProfitCustomers,
        topRevenueRoutes,
        topProfitRoutes,
        customerRevisitAlerts,
        routeVisitForecasts,
        lastSynced: new Date().toLocaleString(),
        modelInfo: getModelInfo(),
        forecastAccuracy: accuracy.summary,
        sectorData: { sector: selectedSector, headers: filteredHeaders, details: filteredDetails },
        creditCustomers,
        chequeCustomers,
        creditSummary,
        chequeSummary,
        cashConfig,
        cashTransactions,
        cashBalances: {
          cash_on_hand: balanceCash,
          bank_1: balanceBank1,
          bank_2: balanceBank2,
          ac_account: balanceAC,
          profit_management: balanceProfit
        },
        pendingCashSyncCount: pendingCashSyncQueue.length
      });
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Error computing data');
    } finally {
      setLoading(false);
    }
  }, [rawData, selectedSector, trackingOverrides, cashConfig, cashTransactions, pendingCashSyncQueue]);

  const getLocalISODate = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const initializeCashConfig = async (
    startingCash: number,
    startingBank1: number,
    startingBank2: number,
    startingAC: number,
    startingDate: string
  ) => {
    const updatedConfig: CashConfig = {
      id: 1,
      starting_cash_on_hand: startingCash,
      starting_bank_1: startingBank1,
      starting_bank_2: startingBank2,
      starting_ac_account: startingAC,
      starting_date: startingDate,
      categories: cashConfig?.categories || ['Fuel', 'Food', 'Rent', 'Travel', 'Utilities', 'Salaries', 'Other'],
      is_initialized: true,
      cash_on_hand_name: cashConfig?.cash_on_hand_name || 'Cash on Hand',
      bank_1_name: cashConfig?.bank_1_name || 'Bank Account 1',
      bank_2_name: cashConfig?.bank_2_name || 'Bank Account 2',
      ac_account_name: cashConfig?.ac_account_name || 'A/C Account'
    };

    setCashConfig(updatedConfig);

    try {
      await FileSystem.writeAsStringAsync(CASH_CONFIG_FILE, JSON.stringify(updatedConfig, null, 2));
    } catch (e) {
      console.error('Failed to cache cash config', e);
    }

    const queueItem = {
      id: 'config',
      table: 'cash_config',
      action: 'update',
      data: updatedConfig
    };

    let currentQueue = [...pendingCashSyncQueue].filter(item => item.table !== 'cash_config');
    currentQueue.push(queueItem);
    setPendingCashSyncQueue(currentQueue);

    try {
      await FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(currentQueue, null, 2));
    } catch (e) {
      console.error('Failed to write cash queue', e);
    }

    // Sync in background
    setTimeout(() => {
      syncCashOfflineQueue().catch(e => console.log('Background cash config sync offline:', e));
    }, 50);
  };

  const generateUUID = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  };

  const addCashTransaction = async (
    date: string,
    type: 'income' | 'expense' | 'purchase' | 'credit_payment' | 'cheque_clear' | 'adjustment',
    account: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' | 'profit_management',
    amount: number,
    category?: string,
    description?: string,
    reference_id?: string
  ) => {
    const newTransaction: CashTransaction = {
      id: generateUUID(),
      date,
      type,
      account,
      amount,
      category: category || '',
      description: description || '',
      reference_id: reference_id || '',
      created_at: new Date().toISOString()
    };

    const updatedTransactions = [...cashTransactions, newTransaction];
    setCashTransactions(updatedTransactions);

    const queueItem = {
      id: newTransaction.id,
      table: 'cash_transactions',
      action: 'insert',
      data: newTransaction
    };

    const currentQueue = [...pendingCashSyncQueue, queueItem];
    setPendingCashSyncQueue(currentQueue);

    // Defer all serialization + disk writes past the current render frame
    setTimeout(() => {
      FileSystem.writeAsStringAsync(CASH_TRANSACTIONS_FILE, JSON.stringify(updatedTransactions))
        .catch(e => console.error('Failed to cache transaction', e));
      FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(currentQueue))
        .catch(e => console.error('Failed to write cash queue', e));
      // Sync to server after disk is written
      syncCashOfflineQueue().catch(e => console.log('Background cash insert sync offline:', e));
    }, 0);
  };

  const addCashTransactions = async (
    transactions: {
      date: string;
      type: 'income' | 'expense' | 'purchase' | 'credit_payment' | 'cheque_clear' | 'adjustment';
      account: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' | 'profit_management';
      amount: number;
      category?: string;
      description?: string;
      reference_id?: string;
    }[]
  ) => {
    const newTransactions: CashTransaction[] = transactions.map(tx => ({
      id: generateUUID(),
      date: tx.date,
      type: tx.type,
      account: tx.account,
      amount: tx.amount,
      category: tx.category || '',
      description: tx.description || '',
      reference_id: tx.reference_id || '',
      created_at: new Date().toISOString()
    }));

    const updatedTransactions = [...cashTransactions, ...newTransactions];
    setCashTransactions(updatedTransactions);

    const queueItems = newTransactions.map(tx => ({
      id: tx.id,
      table: 'cash_transactions',
      action: 'insert',
      data: tx
    }));

    const currentQueue = [...pendingCashSyncQueue, ...queueItems];
    setPendingCashSyncQueue(currentQueue);

    // Defer all serialization + disk writes past the current render frame
    setTimeout(() => {
      FileSystem.writeAsStringAsync(CASH_TRANSACTIONS_FILE, JSON.stringify(updatedTransactions))
        .catch(e => console.error('Failed to cache transactions', e));
      FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(currentQueue))
        .catch(e => console.error('Failed to write cash queue', e));
      // Sync to server after disk is written
      syncCashOfflineQueue().catch(e => console.log('Background cash insert sync offline:', e));
    }, 0);
  };

  const updateCashTransaction = async (
    id: string,
    date: string,
    type: 'income' | 'expense' | 'purchase' | 'credit_payment' | 'cheque_clear' | 'adjustment',
    account: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' | 'profit_management',
    amount: number,
    category?: string,
    description?: string
  ) => {
    const updatedTransactions = cashTransactions.map(tx =>
      tx.id === id ? { ...tx, date, type, account, amount, category, description } : tx
    );
    setCashTransactions(updatedTransactions);

    const queueItem = {
      id,
      table: 'cash_transactions',
      action: 'update',
      data: { date, type, account, amount, category, description }
    };

    let currentQueue = pendingCashSyncQueue.filter(item => !(item.id === id && item.action === 'update'));
    const insertIdx = currentQueue.findIndex(item => item.id === id && item.action === 'insert');
    if (insertIdx > -1) {
      currentQueue[insertIdx].data = { ...currentQueue[insertIdx].data, date, type, account, amount, category, description };
    } else {
      currentQueue.push(queueItem);
    }
    setPendingCashSyncQueue(currentQueue);

    // Defer all serialization + disk writes past the current render frame
    setTimeout(() => {
      FileSystem.writeAsStringAsync(CASH_TRANSACTIONS_FILE, JSON.stringify(updatedTransactions))
        .catch(e => console.error('Failed to cache update', e));
      FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(currentQueue))
        .catch(e => console.error('Failed to write cash queue', e));
      syncCashOfflineQueue().catch(e => console.log('Background cash update sync offline:', e));
    }, 0);
  };

  const deleteCashTransaction = async (id: string) => {
    const updatedTransactions = cashTransactions.filter(tx => tx.id !== id);
    setCashTransactions(updatedTransactions);

    let currentQueue = pendingCashSyncQueue.filter(item => !(item.id === id && item.action === 'insert'));
    const wasInsertedOffline = pendingCashSyncQueue.some(item => item.id === id && item.action === 'insert');
    if (!wasInsertedOffline) {
      currentQueue.push({
        id,
        table: 'cash_transactions',
        action: 'delete'
      });
    }
    setPendingCashSyncQueue(currentQueue);

    // Defer all serialization + disk writes past the current render frame
    setTimeout(() => {
      FileSystem.writeAsStringAsync(CASH_TRANSACTIONS_FILE, JSON.stringify(updatedTransactions))
        .catch(e => console.error('Failed to cache delete', e));
      FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(currentQueue))
        .catch(e => console.error('Failed to write cash queue', e));
      syncCashOfflineQueue().catch(e => console.log('Background cash delete sync offline:', e));
    }, 0);
  };

  const updateExpenseCategories = async (categories: string[]) => {
    if (!cashConfig) return;
    const updatedConfig = { ...cashConfig, categories };
    setCashConfig(updatedConfig);

    const queueItem = {
      id: 'categories',
      table: 'cash_config',
      action: 'update',
      data: { categories }
    };

    let currentQueue = pendingCashSyncQueue.filter(item => item.id !== 'categories');
    currentQueue.push(queueItem);
    setPendingCashSyncQueue(currentQueue);

    // Defer all serialization + disk writes past the current render frame
    setTimeout(() => {
      FileSystem.writeAsStringAsync(CASH_CONFIG_FILE, JSON.stringify(updatedConfig))
        .catch(e => console.error('Failed to cache categories', e));
      FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(currentQueue))
        .catch(e => console.error('Failed to write cash queue', e));
      syncCashOfflineQueue().catch(e => console.log('Background categories sync offline:', e));
    }, 0);
  };

  const updateFixedExpenses = async (fixedExpenses: FixedExpense[]) => {
    if (!cashConfig) return;
    const updatedConfig = { ...cashConfig, fixed_expenses: fixedExpenses };
    setCashConfig(updatedConfig);

    const queueItem = {
      id: 'fixed_expenses',
      table: 'cash_config',
      action: 'update',
      data: { fixed_expenses: fixedExpenses }
    };

    let currentQueue = pendingCashSyncQueue.filter(item => item.id !== 'fixed_expenses');
    currentQueue.push(queueItem);
    setPendingCashSyncQueue(currentQueue);

    // Defer all serialization + disk writes past the current render frame
    setTimeout(() => {
      FileSystem.writeAsStringAsync(CASH_CONFIG_FILE, JSON.stringify(updatedConfig))
        .catch(e => console.error('Failed to cache fixed expenses', e));
      FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(currentQueue))
        .catch(e => console.error('Failed to write cash queue', e));
      syncCashOfflineQueue().catch(e => console.log('Background fixed expenses sync offline:', e));
    }, 0);
  };

  const updateSupplierCredits = async (supplierCredits: SupplierCredit[]) => {
    if (!cashConfig) return;
    const updatedConfig = { ...cashConfig, supplier_credits: supplierCredits };
    setCashConfig(updatedConfig);

    const queueItem = {
      id: 'supplier_credits',
      table: 'cash_config',
      action: 'update',
      data: { supplier_credits: supplierCredits }
    };

    let currentQueue = pendingCashSyncQueue.filter(item => item.id !== 'supplier_credits');
    currentQueue.push(queueItem);
    setPendingCashSyncQueue(currentQueue);

    // Defer all serialization + disk writes past the current render frame
    setTimeout(() => {
      FileSystem.writeAsStringAsync(CASH_CONFIG_FILE, JSON.stringify(updatedConfig))
        .catch(e => console.error('Failed to cache supplier credits', e));
      FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(currentQueue))
        .catch(e => console.error('Failed to write cash queue', e));
      syncCashOfflineQueue().catch(e => console.log('Background supplier credits sync offline:', e));
    }, 0);
  };

  const updateSupplierCheques = async (supplierCheques: SupplierCheque[]) => {
    if (!cashConfig) return;
    const updatedConfig = { ...cashConfig, supplier_cheques: supplierCheques };
    setCashConfig(updatedConfig);

    const queueItem = {
      id: 'supplier_cheques',
      table: 'cash_config',
      action: 'update',
      data: { supplier_cheques: supplierCheques }
    };

    let currentQueue = pendingCashSyncQueue.filter(item => item.id !== 'supplier_cheques');
    currentQueue.push(queueItem);
    setPendingCashSyncQueue(currentQueue);

    // Defer all serialization + disk writes past the current render frame
    setTimeout(() => {
      FileSystem.writeAsStringAsync(CASH_CONFIG_FILE, JSON.stringify(updatedConfig))
        .catch(e => console.error('Failed to cache supplier cheques', e));
      FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(currentQueue))
        .catch(e => console.error('Failed to write cash queue', e));
      syncCashOfflineQueue().catch(e => console.log('Background supplier cheques sync offline:', e));
    }, 0);
  };

  const renameAccounts = async (
    cashName: string,
    bank1Name: string,
    bank2Name: string,
    acName: string
  ) => {
    if (!cashConfig) return;
    const updatedConfig = {
      ...cashConfig,
      cash_on_hand_name: cashName,
      bank_1_name: bank1Name,
      bank_2_name: bank2Name,
      ac_account_name: acName
    };
    setCashConfig(updatedConfig);

    const queueItem = {
      id: 'config_names',
      table: 'cash_config',
      action: 'update',
      data: {
        cash_on_hand_name: cashName,
        bank_1_name: bank1Name,
        bank_2_name: bank2Name,
        ac_account_name: acName
      }
    };

    let currentQueue = pendingCashSyncQueue.filter(item => item.id !== 'config_names');
    currentQueue.push(queueItem);
    setPendingCashSyncQueue(currentQueue);

    // Defer all serialization + disk writes past the current render frame
    setTimeout(() => {
      FileSystem.writeAsStringAsync(CASH_CONFIG_FILE, JSON.stringify(updatedConfig))
        .catch(e => console.error('Failed to cache config', e));
      FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(currentQueue))
        .catch(e => console.error('Failed to write cash queue', e));
      syncCashOfflineQueue().catch(e => console.log('Background rename accounts sync offline:', e));
    }, 0);
  };

  const syncCashOfflineQueue = async () => {
    let currentQueue: any[] = [];
    try {
      const queueFileInfo = await FileSystem.getInfoAsync(CASH_SYNC_QUEUE_FILE);
      if (queueFileInfo.exists) {
        const content = await FileSystem.readAsStringAsync(CASH_SYNC_QUEUE_FILE);
        currentQueue = JSON.parse(content);
      }
    } catch (e) {
      currentQueue = [...pendingCashSyncQueue];
    }

    if (currentQueue.length === 0) return;

    const remainingQueue: any[] = [];

    for (const qItem of currentQueue) {
      try {
        if (qItem.table === 'cash_config') {
          if (qItem.id === 'config') {
            const { error } = await supabase
              .from('cash_config')
              .upsert(qItem.data, { onConflict: 'id' });
            if (error) throw error;
          } else {
            const { error } = await supabase
              .from('cash_config')
              .update(qItem.data)
              .eq('id', 1);
            if (error) throw error;
          }
        } else if (qItem.table === 'cash_transactions') {
          if (qItem.action === 'insert') {
            const { error } = await supabase
              .from('cash_transactions')
              .insert({
                id: qItem.data.id,
                date: qItem.data.date,
                type: qItem.data.type,
                account: qItem.data.account,
                amount: qItem.data.amount,
                category: qItem.data.category,
                description: qItem.data.description,
                reference_id: qItem.data.reference_id
              });
            if (error) {
              if (error.code === '23505') {
                console.log(`Queue item ${qItem.id} already exists in DB. Skipping constraint check.`);
              } else {
                throw error;
              }
            }
          } else if (qItem.action === 'update') {
            const { error } = await supabase
              .from('cash_transactions')
              .update(qItem.data)
              .eq('id', qItem.id);
            if (error) throw error;
          } else if (qItem.action === 'delete') {
            const { error } = await supabase
              .from('cash_transactions')
              .delete()
              .eq('id', qItem.id);
            if (error) throw error;
          }
        }
      } catch (err) {
        console.warn(`Failed to sync cash queue item ${qItem.id}:`, err);
        remainingQueue.push(qItem);
      }
    }

    try {
      await FileSystem.writeAsStringAsync(CASH_SYNC_QUEUE_FILE, JSON.stringify(remainingQueue, null, 2));
    } catch (e) {
      console.error('Failed to write cash queue', e);
    }
    
    setPendingCashSyncQueue(remainingQueue);

    if (remainingQueue.length > 0) {
      throw new Error(`${remainingQueue.length} cash items failed to synchronize.`);
    }
  };

  const updateBillOverride = async (billNumber: string, update: {
    paidAmount?: number;
    isFullyPaid?: boolean;
    chequeDate?: string;
    isConfirmed?: boolean;
  }, cashAccount: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' = 'cash_on_hand') => {
    const existing = trackingOverrides[billNumber] || {
      billNumber,
      paidAmount: 0,
      isFullyPaid: false,
      chequeDate: '',
      isConfirmed: false
    };
    const updated = { ...existing, ...update };
    
    // Auto-log to Cash ledger
    try {
      const prevRecord = rawData?.trackingRecords?.find((r: any) => r.bill_number === billNumber);
      const prevPaidAmount = prevRecord ? Number(prevRecord.paid_amount || 0) : 0;
      const currentPaidInState = trackingOverrides[billNumber]
        ? Number(trackingOverrides[billNumber].paidAmount || 0)
        : prevPaidAmount;

      if (update.paidAmount !== undefined) {
        const paymentAmount = Number(update.paidAmount) - currentPaidInState;
        if (paymentAmount > 0.01) {
          addCashTransaction(
            getLocalISODate(),
            'credit_payment',
            cashAccount,
            paymentAmount,
            'Credit Payment',
            `Credit payment for bill #${billNumber}`,
            billNumber
          ).catch(e => console.error('Failed to log credit payment transaction:', e));
        }
      }

      const prevConfirmed = prevRecord ? Boolean(prevRecord.is_confirmed) : false;
      const currentConfirmed = trackingOverrides[billNumber]
        ? Boolean(trackingOverrides[billNumber].isConfirmed)
        : prevConfirmed;

      if (update.isConfirmed === true && !currentConfirmed) {
        const bill = rawData?.salesHeaders?.find((h: any) => h.bill_number === billNumber);
        const billAmount = bill ? Number(bill.grand_total || 0) : 0;
        if (billAmount > 0) {
          addCashTransaction(
            getLocalISODate(),
            'cheque_clear',
            'ac_account',
            billAmount,
            'Cheque Cleared',
            `Cheque cleared for bill #${billNumber}`,
            billNumber
          ).catch(e => console.error('Failed to log cheque clearance transaction:', e));
        }
      }
    } catch (e) {
      console.warn('Error auto-logging credit/cheque action to cash register:', e);
    }

    // Update local state immediately (Optimistic UI)
    setTrackingOverrides(prev => ({
      ...prev,
      [billNumber]: updated
    }));

    // Use in-memory queue — no disk read needed (avoids blocking the UI)
    let currentQueue: any[] = [...pendingSyncQueue];

    const idx = currentQueue.findIndex(item => item.billNumber === billNumber);
    if (idx > -1) {
      currentQueue[idx] = { ...currentQueue[idx], ...update };
    } else {
      currentQueue.push(updated);
    }

    // Persist queue to disk in background — do NOT await
    setPendingSyncQueue(currentQueue);

    // Defer serialization + disk write past the current render frame
    setTimeout(() => {
      FileSystem.writeAsStringAsync(SYNC_QUEUE_FILE, JSON.stringify(currentQueue))
        .catch(e => console.error('Failed to write to queue file:', e));
      syncOfflineQueue().catch(e => console.log('Background credit/cheque override sync offline:', e));
    }, 0);
  };

  const syncOfflineQueue = async () => {
    let currentQueue: any[] = [];
    try {
      const queueFileInfo = await FileSystem.getInfoAsync(SYNC_QUEUE_FILE);
      if (queueFileInfo.exists) {
        const content = await FileSystem.readAsStringAsync(SYNC_QUEUE_FILE);
        currentQueue = JSON.parse(content);
      }
    } catch (e) {
      currentQueue = [...pendingSyncQueue];
    }

    if (currentQueue.length === 0) return;

    const remainingQueue: any[] = [];
    let hasSuccess = false;

    for (const qItem of currentQueue) {
      try {
        const { error: upsertError } = await supabase
          .from('credit_cheque_tracking')
          .upsert({
            bill_number: qItem.billNumber,
            paid_amount: qItem.paidAmount,
            is_fully_paid: qItem.isFullyPaid,
            cheque_date: qItem.chequeDate ? qItem.chequeDate : null,
            is_confirmed: qItem.isConfirmed
          }, { onConflict: 'bill_number' });

        if (upsertError) {
          throw upsertError;
        }
        hasSuccess = true;
      } catch (err) {
        console.warn(`Failed to sync bill ${qItem.billNumber}:`, err);
        remainingQueue.push(qItem);
      }
    }

    try {
      await FileSystem.writeAsStringAsync(SYNC_QUEUE_FILE, JSON.stringify(remainingQueue, null, 2));
    } catch (e) {
      console.error('Failed to save updated sync queue:', e);
    }
    
    setPendingSyncQueue(remainingQueue);

    if (remainingQueue.length > 0) {
      throw new Error(`${remainingQueue.length} items failed to synchronize.`);
    }
  };

  return (
    <DashboardDataContext.Provider value={{
      ...data,
      loading,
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
