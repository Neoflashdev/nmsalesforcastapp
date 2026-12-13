import { AccuracySummary } from '../services/forecast';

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

export interface DashboardData {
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
  /** True when the large tables came from the SQL functions in 003 */
  fastLoad: boolean;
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
  returnedCustomers: any[];
  returnedSummary: { totalValue: number; count: number };
  markChequeReturned: (billNumber: string) => Promise<void>;
  undoChequeReturn: (billNumber: string) => Promise<void>;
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
