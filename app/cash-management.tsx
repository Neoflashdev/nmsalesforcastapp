import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Dimensions,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, G, Text as SvgText } from 'react-native-svg';
import { useDashboardData, CashTransaction, FixedExpense } from '../src/hooks/useDashboardData';
import { theme } from '../src/theme';
import { MotiView } from 'moti';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Banknote,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowDown,
  ArrowUp,
  Wallet,
  CreditCard,
  Calendar,
  CloudLightning,
  Settings,
  ChevronRight,
  ChevronLeft,
  HelpCircle,
  Tag,
  Briefcase,
  ArrowRightLeft,
  TrendingUp,
  RefreshCw
} from 'lucide-react-native';
import { styles } from '../src/components/cash/styles';
import CategoryDonutChart from '../src/components/cash/CategoryDonutChart';
import CustomCalendarModal from '../src/components/cash/CustomCalendarModal';
import TransactionModal from '../src/components/cash/TransactionModal';
import TransferModal from '../src/components/cash/TransferModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Toast } from '../src/components/ui';
import { isPotRow } from '../src/services/savings';
import CategoriesModal from '../src/components/cash/CategoriesModal';
import FixedExpensesModal from '../src/components/cash/FixedExpensesModal';
import EditAccountModal from '../src/components/cash/EditAccountModal';
import DailyStatsModal from '../src/components/cash/DailyStatsModal';
import CashMainList from '../src/components/cash/CashMainList';

const screenWidth = Dimensions.get('window').width;

// Custom Donut Chart colors matching the modern premium look


export default function CashManagementScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  
  const {
    rawData,
    cashConfig,
    cashTransactions,
    cashBalances,
    initializeCashConfig,
    addCashTransaction,
    addCashTransactions,
    updateCashTransaction,
    deleteCashTransaction,
    updateExpenseCategories,
    updateFixedExpenses,
    pendingCashSyncCount,
    syncCashOfflineQueue,
    renameAccounts,
    loading,
    error,
    refresh
  } = useDashboardData();

  // Initialization States
  const [initCash, setInitCash] = useState('0');
  const [initBank1, setInitBank1] = useState('0');
  const [initBank2, setInitBank2] = useState('0');
  const [initAC, setInitAC] = useState('0');
  const [initDate, setInitDate] = useState(new Date().toLocaleDateString('en-CA'));

  // Transaction Modal States
  const [txModalVisible, setTxModalVisible] = useState(false);
  const [txId, setTxId] = useState<string | null>(null); // null means adding, string means editing
  const [txDate, setTxDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [txType, setTxType] = useState<'income' | 'expense' | 'purchase' | 'credit_payment' | 'cheque_clear' | 'adjustment'>('expense');
  const [txAccount, setTxAccount] = useState<'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' | 'profit_management'>('cash_on_hand');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('Other');
  const [txDescription, setTxDescription] = useState('');

  // Categories Modal States
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Fixed Expenses Modal States
  const [fixedModalVisible, setFixedModalVisible] = useState(false);
  const [fixedExpenseName, setFixedExpenseName] = useState('');
  const [fixedExpenseAmount, setFixedExpenseAmount] = useState('');
  const [fixedExpensePayDate, setFixedExpensePayDate] = useState<string>(
    new Date().toLocaleDateString('en-CA')
  );
  const [fixedDatePickerVisible, setFixedDatePickerVisible] = useState(false);

  // Edit Single Account States
  const [singleAccountModalVisible, setSingleAccountModalVisible] = useState(false);
  const [editingAccountKey, setEditingAccountKey] = useState<'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' | 'profit_management' | null>(null);
  const [editingAccountName, setEditingAccountName] = useState('');
  const [editingAccountBalance, setEditingAccountBalance] = useState('');

  const [notice, setNotice] = useState('');

  // Transfer State
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [transferFromAccount, setTransferFromAccount] = useState<'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account'>('cash_on_hand');
  const [transferToAccount, setTransferToAccount] = useState<'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account'>('bank_1');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDate, setTransferDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [transferDescription, setTransferDescription] = useState('');

  // The button being worked on shows a spinner and nothing else can be saved
  const [busy, setBusy] = useState<string | null>(null);
  const runBusy = async (key: string, work: () => void | Promise<void>, done?: string) => {
    if (busy) return;
    setBusy(key);
    // saving is instant, so hold the spinner long enough to be seen
    await new Promise(resolve => setTimeout(resolve, 350));
    try {
      await work();
      if (done) setNotice(done);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not save.');
    } finally {
      setBusy(null);
    }
  };
  const [isInitializing, setIsInitializing] = useState(false);

  // UI Filters
  const [selectedAccountFilter, setSelectedAccountFilter] = useState<string>('All');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('All');

  // Manual Sync State
  const [isSyncing, setIsSyncing] = useState(false);

  // Pagination State for Transaction History
  const [txCurrentPage, setTxCurrentPage] = useState(1);

  // Date Filter State
  const [selectedDateFilter, setSelectedDateFilter] = useState<string | null>(
    new Date().toLocaleDateString('en-CA')
  );
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);
  const [statsModalVisible, setStatsModalVisible] = useState(false);
  const [statsDate, setStatsDate] = useState<string>(
    new Date().toLocaleDateString('en-CA')
  );
  const [statsDatePickerVisible, setStatsDatePickerVisible] = useState(false);

  // Reset pagination when filters change
  useEffect(() => {
    setTxCurrentPage(1);
  }, [selectedAccountFilter, selectedTypeFilter, selectedDateFilter]);

  // Set default category when type changes
  useEffect(() => {
    if (txType === 'expense') {
      const cats = cashConfig?.categories || [];
      if (cats.length > 0) {
        setTxCategory(cats[0]);
      } else {
        setTxCategory('Other');
      }
    } else if (txType === 'income') {
      setTxCategory('Income Source');
    } else if (txType === 'purchase') {
      setTxCategory('Business Purchase');
    } else {
      setTxCategory('Adjustment');
    }
  }, [txType, cashConfig]);

  // Adjust account options based on transaction type
  useEffect(() => {
    if (txType === 'purchase') {
      // Purchases cannot be paid with Cash on Hand (Bank 1, Bank 2, or A/C only)
      if (txAccount === 'cash_on_hand') {
        setTxAccount('bank_1');
      }
    }
  }, [txType]);

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await syncCashOfflineQueue();
      Alert.alert('Sync Complete', 'Offline cash transactions synced successfully.');
    } catch (err: any) {
      Alert.alert('Sync Failed', err.message || 'Could not synchronize. Please try again.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleInitialize = async () => {
    const cashVal = parseFloat(initCash);
    const b1Val = parseFloat(initBank1);
    const b2Val = parseFloat(initBank2);
    const acVal = parseFloat(initAC);

    if (isNaN(cashVal) || isNaN(b1Val) || isNaN(b2Val) || isNaN(acVal)) {
      Alert.alert('Invalid Input', 'Please enter valid numbers for starting balances.');
      return;
    }

    if (!initDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Invalid Date', 'Date must be in YYYY-MM-DD format.');
      return;
    }

    setIsInitializing(true);
    try {
      await initializeCashConfig(cashVal, b1Val, b2Val, acVal, initDate);
      Alert.alert('Success', 'Cash register initialized successfully.');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to initialize.');
    } finally {
      setIsInitializing(false);
    }
  };

  const openAddModal = () => {
    setTxId(null);
    setTxDate(new Date().toLocaleDateString('en-CA'));
    setTxType('expense');
    setTxAccount('cash_on_hand');
    setTxAmount('');
    setTxDescription('');
    const cats = cashConfig?.categories || [];
    setTxCategory(cats.length > 0 ? cats[0] : 'Other');
    setTxModalVisible(true);
  };

  const openEditModal = (tx: CashTransaction) => {
    setTxId(tx.id);
    setTxDate(tx.date);
    setTxType(tx.type);
    setTxAccount(tx.account);
    setTxAmount(tx.amount.toString());
    setTxCategory(tx.category || '');
    setTxDescription(tx.description || '');
    setTxModalVisible(true);
  };

  const handleSetTxType = (type: typeof txType) => {
    setTxType(type);
    if (type === 'purchase' || type === 'expense') {
      if (txAccount === 'profit_management') {
        setTxAccount('cash_on_hand');
      }
    } else if (type === 'income') {
      setTxAccount('profit_management');
    }
  };

  const handleSaveTransaction = () => {
    const amtVal = parseFloat(txAmount);
    if (isNaN(amtVal) || amtVal <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive number.');
      return;
    }

    if (!txDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Invalid Date', 'Date must be in YYYY-MM-DD format.');
      return;
    }

    runBusy('save_tx', () => {
      // These hooks update state at once and persist/sync in background
      if (txId) {
        updateCashTransaction(txId, txDate, txType, txAccount, amtVal, txCategory, txDescription);
      } else {
        addCashTransaction(txDate, txType, txAccount, amtVal, txCategory, txDescription);
      }
      setTxModalVisible(false);
    }, txId ? 'Transaction updated' : 'Transaction saved');
  };

  const handleSaveTransfer = () => {
    const amtVal = parseFloat(transferAmount);
    if (isNaN(amtVal) || amtVal <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive number.');
      return;
    }

    if (!transferDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Invalid Date', 'Date must be in YYYY-MM-DD format.');
      return;
    }

    if (transferFromAccount === transferToAccount) {
      Alert.alert('Invalid Transfer', 'Cannot transfer to the same account.');
      return;
    }

    const desc = transferDescription || `Transfer from ${getAccountLabel(transferFromAccount)} to ${getAccountLabel(transferToAccount)}`;

    runBusy('save_transfer', () => {
    // Add both transactions as a batch to avoid React state update race conditions
    addCashTransactions([
      {
        date: transferDate,
        type: 'adjustment',
        account: transferFromAccount,
        amount: -amtVal,
        category: 'Transfer',
        description: desc
      },
      {
        date: transferDate,
        type: 'adjustment',
        account: transferToAccount,
        amount: amtVal,
        category: 'Transfer',
        description: desc
      }
    ]);
    setTransferModalVisible(false);
    setTransferAmount('');
    setTransferDescription('');
    }, 'Transfer saved');
  };

  const handleDeleteTransaction = (id: string, desc: string, isAuto: boolean) => {
    let alertMsg = 'Are you sure you want to delete this transaction?';
    if (isAuto) {
      alertMsg = 'Warning: This transaction was automatically created by Credit/Cheque Management. Deleting it here will only update your cash register ledger, not the customer credit records. Proceed?';
    }

    Alert.alert(
      'Delete Transaction',
      alertMsg,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => runBusy(`tx:${id}`, () => deleteCashTransaction(id), 'Transaction deleted')
        }
      ]
    );
  };

  const handleAddCategory = () => {
    const name = newCategoryName.trim();
    if (!name) {
      Alert.alert('Empty Name', 'Please enter a category name.');
      return;
    }
    const currentCats = cashConfig?.categories || [];
    if (currentCats.includes(name)) {
      Alert.alert('Duplicate', 'Category already exists.');
      return;
    }

    runBusy('add_category', () => {
      updateExpenseCategories([...currentCats, name]); // persists/syncs in background
      setNewCategoryName('');
    });
  };

  const handleDeleteCategory = (catName: string) => {
    Alert.alert(
      'Delete Category',
      `Delete expense category "${catName}"? This will not delete transactions using this category, but they will be categorized under uncategorized.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => runBusy(`cat:${catName}`, () => updateExpenseCategories((cashConfig?.categories || []).filter(c => c !== catName)))
        }
      ]
    );
  };

  const handleAddFixedExpense = () => {
    const name = fixedExpenseName.trim();
    const amountVal = parseFloat(fixedExpenseAmount);

    if (!name) {
      Alert.alert('Empty Name', 'Please enter a name for the fixed expense.');
      return;
    }
    if (isNaN(amountVal) || amountVal <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }
    if (!fixedExpensePayDate) {
      Alert.alert('Empty Pay Date', 'Please select a pay date from the calendar.');
      return;
    }

    const currentMonthPrefix = fixedExpensePayDate.substring(0, 7);

    const currentList = cashConfig?.fixed_expenses || [];
    const newItem: FixedExpense = {
      id: Math.random().toString(36).substring(2, 11),
      name,
      amount: amountVal,
      pay_date: fixedExpensePayDate,
      month: currentMonthPrefix
    };

    runBusy('add_fixed', () => {
      updateFixedExpenses([...currentList, newItem]);
      setFixedExpenseName('');
      setFixedExpenseAmount('');
      setFixedExpensePayDate(new Date().toLocaleDateString('en-CA'));
    });
  };

  const handleDeleteFixedExpense = (id: string) => {
    const currentList = cashConfig?.fixed_expenses || [];
    const updated = currentList.filter(item => item.id !== id);
    runBusy(`fixed:${id}`, () => updateFixedExpenses(updated));
  };

  const handlePayFixedExpense = (expense: FixedExpense) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const now = new Date();
    const description = `[Fixed Expense] ${expense.name} - ${months[now.getMonth()]} ${now.getFullYear()}`;

    const cats = cashConfig?.categories || [];
    let selectedCat = 'Other';
    const lowerName = expense.name.toLowerCase();
    for (const cat of cats) {
      const lowerCat = cat.toLowerCase();
      if (lowerName.includes(lowerCat) || lowerCat.includes(lowerName)) {
        selectedCat = cat;
        break;
      }
    }
    if (selectedCat === 'Other' && cats.length > 0) {
      if (lowerName.includes('salary') || lowerName.includes('wage') || lowerName.includes('helper')) {
        const salaryCat = cats.find(c => c.toLowerCase().includes('salary') || c.toLowerCase().includes('staff') || c.toLowerCase().includes('helper'));
        if (salaryCat) selectedCat = salaryCat;
      } else if (lowerName.includes('phone') || lowerName.includes('mobile') || lowerName.includes('bill') || lowerName.includes('utility')) {
        const utilCat = cats.find(c => c.toLowerCase().includes('phone') || c.toLowerCase().includes('utility') || c.toLowerCase().includes('bill'));
        if (utilCat) selectedCat = utilCat;
      } else if (lowerName.includes('finance') || lowerName.includes('lease') || lowerName.includes('vehicle') || lowerName.includes('loan')) {
        const finCat = cats.find(c => c.toLowerCase().includes('finance') || c.toLowerCase().includes('lease') || c.toLowerCase().includes('loan') || c.toLowerCase().includes('vehicle'));
        if (finCat) selectedCat = finCat;
      }
    }

    setTxId(null);
    setTxDate(now.toLocaleDateString('en-CA'));
    setTxType('expense');
    setTxAccount('cash_on_hand');
    setTxAmount(expense.amount.toString());
    setTxCategory(selectedCat);
    setTxDescription(description);
    
    setFixedModalVisible(false);
    setTimeout(() => {
      setTxModalVisible(true);
    }, 300);
  };

  const openSingleAccountModal = (key: 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' | 'profit_management') => {
    setEditingAccountKey(key);
    let currentName = '';
    let currentBalance = 0;
    if (key === 'cash_on_hand') {
      currentName = cashConfig?.cash_on_hand_name || 'Cash on Hand';
      currentBalance = cashBalances.cash_on_hand;
    } else if (key === 'bank_1') {
      currentName = cashConfig?.bank_1_name || 'Bank Account 1';
      currentBalance = cashBalances.bank_1;
    } else if (key === 'bank_2') {
      currentName = cashConfig?.bank_2_name || 'Bank Account 2';
      currentBalance = cashBalances.bank_2;
    } else if (key === 'ac_account') {
      currentName = cashConfig?.ac_account_name || 'A/C Account';
      currentBalance = cashBalances.ac_account;
    } else if (key === 'profit_management') {
      currentName = 'Profit Management';
      currentBalance = cashBalances.profit_management || 0;
    }
    setEditingAccountName(currentName);
    setEditingAccountBalance(currentBalance.toString());
    setSingleAccountModalVisible(true);
  };

  const handleSaveSingleAccount = () => {
    if (!editingAccountKey) return;
    if (!editingAccountName.trim()) {
      Alert.alert('Invalid Name', 'Account display name cannot be empty.');
      return;
    }

    const newBalVal = parseFloat(editingAccountBalance);
    if (isNaN(newBalVal)) {
      Alert.alert('Invalid Balance', 'Please enter a valid number for balance.');
      return;
    }

    runBusy('save_account', () => {

    // Rename if changed — instant (persists/syncs in background)
    let newCashName = cashConfig?.cash_on_hand_name || 'Cash on Hand';
    let newBank1Name = cashConfig?.bank_1_name || 'Bank Account 1';
    let newBank2Name = cashConfig?.bank_2_name || 'Bank Account 2';
    let newACName = cashConfig?.ac_account_name || 'A/C Account';

    if (editingAccountKey === 'cash_on_hand') newCashName = editingAccountName;
    else if (editingAccountKey === 'bank_1') newBank1Name = editingAccountName;
    else if (editingAccountKey === 'bank_2') newBank2Name = editingAccountName;
    else if (editingAccountKey === 'ac_account') newACName = editingAccountName;

    if (
      editingAccountKey !== 'profit_management' && (
        newCashName !== (cashConfig?.cash_on_hand_name || 'Cash on Hand') ||
        newBank1Name !== (cashConfig?.bank_1_name || 'Bank Account 1') ||
        newBank2Name !== (cashConfig?.bank_2_name || 'Bank Account 2') ||
        newACName !== (cashConfig?.ac_account_name || 'A/C Account')
      )
    ) {
      renameAccounts(newCashName, newBank1Name, newBank2Name, newACName);
    }

    // Adjust balance if changed — instant (persists/syncs in background)
    let currentBalVal = 0;
    if (editingAccountKey === 'cash_on_hand') currentBalVal = cashBalances.cash_on_hand;
    else if (editingAccountKey === 'bank_1') currentBalVal = cashBalances.bank_1;
    else if (editingAccountKey === 'bank_2') currentBalVal = cashBalances.bank_2;
    else if (editingAccountKey === 'ac_account') currentBalVal = cashBalances.ac_account;
    else if (editingAccountKey === 'profit_management') currentBalVal = cashBalances.profit_management || 0;

    const diff = newBalVal - currentBalVal;
    if (Math.abs(diff) > 0.01) {
      const todayStr = new Date().toLocaleDateString('en-CA');
      addCashTransaction(todayStr, 'adjustment', editingAccountKey, diff, 'Adjustment', 'Manual balance adjustment');
    }
    setSingleAccountModalVisible(false);
    }, 'Account saved');
  };

  // Calculations for charts/summaries
  const getExpensesByCategory = () => {
    const summary: Record<string, number> = {};
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    for (const t of cashTransactions) {
      if (!t.date || t.date.substring(0, 7) !== currentMonthPrefix) continue;
      if (t.type === 'expense') {
        const cat = t.category || 'Other';
        summary[cat] = (summary[cat] || 0) + t.amount;
      }
    }
    return Object.entries(summary)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  };

  // Filtered transactions
  const getFilteredTransactions = () => {
    // the rows that only hold a savings name are not money movements
    let list = cashTransactions.filter(t => !isPotRow(t));
    
    // Sort by date desc, then by created_at desc if available
    list.sort((a, b) => {
      const dateDiff = b.date.localeCompare(a.date);
      if (dateDiff !== 0) return dateDiff;
      const aTime = a.created_at || '';
      const bTime = b.created_at || '';
      return bTime.localeCompare(aTime);
    });

    if (selectedAccountFilter !== 'All') {
      list = list.filter(t => t.account === selectedAccountFilter);
    }
    if (selectedTypeFilter !== 'All') {
      list = list.filter(t => t.type === selectedTypeFilter);
    }
    if (selectedDateFilter) {
      list = list.filter(t => t.date === selectedDateFilter);
    }
    return list;
  };

  const getAccountLabel = (accKey: string) => {
    switch (accKey) {
      case 'cash_on_hand': return cashConfig?.cash_on_hand_name || 'Cash on Hand';
      case 'bank_1': return cashConfig?.bank_1_name || 'Bank Account 1';
      case 'bank_2': return cashConfig?.bank_2_name || 'Bank Account 2';
      case 'ac_account': return cashConfig?.ac_account_name || 'A/C Account';
      case 'profit_management': return 'Profit Management';
      default: return accKey;
    }
  };

  const getTxTypeLabel = (typeKey: string) => {
    switch (typeKey) {
      case 'income': return 'Income';
      case 'expense': return 'Expense';
      case 'purchase': return 'Business Purchase';
      case 'credit_payment': return 'Credit Payment';
      case 'cheque_clear': return 'Cheque Cleared';
      case 'adjustment': return 'Adjustment';
      default: return typeKey;
    }
  };

  const getTxTypeColor = (typeKey: string) => {
    switch (typeKey) {
      case 'income':
      case 'credit_payment':
      case 'cheque_clear':
        return theme.colors.green;
      case 'expense':
        return theme.colors.red;
      case 'purchase':
        return theme.colors.yellow;
      case 'adjustment':
        return theme.colors.orange;
      default:
        return theme.colors.text;
    }
  };

  const formatCurrency = (val: number) => {
    return `Rs. ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  if (loading) {
    return (
      <View style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.blue} />
          <Text style={styles.loadingText}>Loading Ledger Data...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.safeArea}>
        <View style={[styles.header, { paddingTop: insets.top, height: 56 + insets.top }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft color="#ffffff" size={24} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Cash Management</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.center}>
          <Text style={styles.errorText}>Error: {error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={refresh}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Render initialization form if cash configuration is not initialized
  if (!cashConfig || !cashConfig.is_initialized) {
    return (
      <View style={styles.safeArea}>
        <View style={[styles.header, { paddingTop: insets.top, height: 56 + insets.top }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft color="#ffffff" size={24} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Ledger Setup</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.initContainer} keyboardShouldPersistTaps="handled">
          <MotiView
            from={{ opacity: 0, translateY: 15 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 300 }}
            style={styles.initCard}
          >
            <View style={styles.initIconBg}>
              <Banknote size={40} color={theme.colors.blue} />
            </View>
            <Text style={styles.initTitle}>Initialize Your Ledger</Text>
            <Text style={styles.initDescription}>
              Input your manual starting balances first to begin tracking. Daily cash sales will automatically integrate going forward.
            </Text>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Starting Cash on Hand (Rs.)</Text>
              <TextInput
                style={styles.formInput}
                keyboardType="numeric"
                value={initCash}
                onChangeText={setInitCash}
                placeholder="0.00"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Starting Bank Account 1 Balance (Rs.)</Text>
              <TextInput
                style={styles.formInput}
                keyboardType="numeric"
                value={initBank1}
                onChangeText={setInitBank1}
                placeholder="0.00"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Starting Bank Account 2 Balance (Rs.)</Text>
              <TextInput
                style={styles.formInput}
                keyboardType="numeric"
                value={initBank2}
                onChangeText={setInitBank2}
                placeholder="0.00"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Starting A/C Account Balance (Rs.)</Text>
              <TextInput
                style={styles.formInput}
                keyboardType="numeric"
                value={initAC}
                onChangeText={setInitAC}
                placeholder="0.00"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Starting Date (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.formInput}
                value={initDate}
                onChangeText={setInitDate}
                placeholder="YYYY-MM-DD"
              />
              <Text style={styles.inputHelp}>Only cash sales from this date forward will be accumulated.</Text>
            </View>

            <TouchableOpacity
              style={[styles.initButton, isInitializing && { backgroundColor: theme.colors.border }]}
              onPress={handleInitialize}
              disabled={isInitializing}
              activeOpacity={0.8}
            >
              <Text style={styles.initButtonText}>
                {isInitializing ? 'Initializing Ledger...' : 'Initialize Ledger'}
              </Text>
            </TouchableOpacity>
          </MotiView>
        </ScrollView>
      </View>
    );
  }

  const categoryExpenses = getExpensesByCategory();
  const totalExpensesSum = categoryExpenses.reduce((sum, item) => sum + item.amount, 0);

  const currentMonthFixedExpenses = (cashConfig?.fixed_expenses || []).filter(e => {
    const nowObj = new Date();
    const currentMonthPrefix = `${nowObj.getFullYear()}-${String(nowObj.getMonth() + 1).padStart(2, '0')}`;
    const m = e.month || '2026-06';
    return m === currentMonthPrefix;
  });

  const allFilteredTx = getFilteredTransactions();
  const totalTxPages = Math.max(1, Math.ceil(allFilteredTx.length / 10));
  const activeTxPage = Math.min(txCurrentPage, totalTxPages);
  const paginatedTransactions = allFilteredTx.slice((activeTxPage - 1) * 10, activeTxPage * 10);

  const handleOpenDailyStats = () => {
    if (!rawData) {
      Alert.alert('Loading Data', 'Please wait for dashboard data to load.');
      return;
    }
    setStatsModalVisible(true);
  };

  const getTodayStats = () => {
    const todayStr = statsDate;
    const todaySalesHeaders = rawData?.salesHeaders?.filter((h: any) => h.date === todayStr) || [];
    
    // Cash Sales
    const todayCashSalesAmount = todaySalesHeaders
      .filter((h: any) => h.payment_type === 'Cash')
      .reduce((sum: number, h: any) => sum + Number(h.grand_total || 0), 0);
      
    // Profit
    const todayHeaderIds = new Set(todaySalesHeaders.map((h: any) => h.id));
    const todayProfitAmount = rawData?.salesDetails
      ?.filter((d: any) => todayHeaderIds.has(d.sales_header_id))
      .reduce((sum: number, d: any) => sum + Number(d.profit || 0), 0) || 0;
      
    return {
      todayStr,
      todayCashSalesAmount,
      todayProfitAmount,
    };
  };

  const todayStats = getTodayStats();

  const isTodaySalesAdded = cashTransactions.some(t => 
    t.date === todayStats.todayStr && 
    (t.description?.includes('Daily sales cash adjustment') || t.description?.includes('Daily profit adjustment'))
  );

  const getProfitStats = () => {
    let totalIncome = 0;
    let totalExpenses = 0;
    
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    
    for (const t of cashTransactions) {
      // Filter transactions to only include the current calendar month
      const isCurrentMonth = t.date && t.date.substring(0, 7) === currentMonthPrefix;
      if (!isCurrentMonth) continue;

      const amt = Number(t.amount || 0);
      if (t.type === 'expense') {
        totalExpenses += amt;
      }
      if (t.type === 'income' && t.category !== 'Sales Cash') {
        totalIncome += amt;
      }
      if (t.account === 'profit_management') {
        if (t.type === 'adjustment') {
          if (amt > 0) {
            totalIncome += amt;
          } else {
            totalExpenses += Math.abs(amt);
          }
        } else if (t.type === 'purchase') {
          totalExpenses += amt;
        }
      }
    }
    return { totalIncome, totalExpenses };
  };

  const profitStats = getProfitStats();

  const getPrevMonthEndBalance = () => {
    let balance = 0;
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    
    for (const t of cashTransactions) {
      const txMonthPrefix = t.date ? t.date.substring(0, 7) : '';
      if (txMonthPrefix && txMonthPrefix < currentMonthPrefix) {
        const amt = Number(t.amount || 0);
        if (t.type === 'expense') {
          balance -= amt;
        }
        if (t.type === 'income' && t.category !== 'Sales Cash') {
          balance += amt;
        }
        if (t.account === 'profit_management') {
          if (t.type === 'adjustment') {
            balance += amt;
          } else if (t.type === 'purchase') {
            balance -= amt;
          }
        }
      }
    }
    return balance;
  };

  const prevMonthEndBalance = getPrevMonthEndBalance();

  const handleAddSales = () => {
    const { todayStr, todayCashSalesAmount, todayProfitAmount } = todayStats;
    if (todayCashSalesAmount <= 0 && todayProfitAmount <= 0) {
      Alert.alert('No Sales', `There are no cash sales or profit recorded for ${todayStr}.`);
      return;
    }

    if (isTodaySalesAdded) {
      Alert.alert(
        'Already Added',
        `Sales and profit for ${todayStr} have already been added. You can only add them once per day.`
      );
      return;
    }

    const performAdd = async () => {
      setBusy('add_sales');
      await new Promise(resolve => setTimeout(resolve, 350));
      try {
        const txsToInsert = [];
        if (todayCashSalesAmount > 0) {
          txsToInsert.push({
            date: todayStr,
            type: 'income' as const,
            account: 'cash_on_hand' as const,
            amount: todayCashSalesAmount,
            category: 'Sales Cash',
            description: `Daily sales cash adjustment (${todayStr})`,
          });
        }
        if (todayProfitAmount > 0) {
          txsToInsert.push({
            date: todayStr,
            type: 'income' as const,
            account: 'profit_management' as const,
            amount: todayProfitAmount,
            category: 'Sales Profit',
            description: `Daily profit adjustment (${todayStr})`,
          });
        }
        if (txsToInsert.length > 0) {
          await addCashTransactions(txsToInsert);
          Alert.alert('Success', 'Sales and Profit balances updated successfully!');
          setStatsModalVisible(false);
        } else {
          Alert.alert('Info', 'Nothing to add.');
        }
      } catch (e: any) {
        Alert.alert('Error', e.message || 'Failed to add sales transactions.');
      } finally {
        setBusy(null);
      }
    };

    const title = todayStr === new Date().toLocaleDateString('en-CA') ? "Add Today's Sales" : `Add Sales for ${todayStr}`;
    Alert.alert(
      title,
      `Add ${formatCurrency(todayCashSalesAmount)} to Cash on Hand and ${formatCurrency(todayProfitAmount)} to Profit Management?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Add Sales', onPress: performAdd }
      ]
    );
  };

  return (
    <View style={styles.safeArea}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top, height: 56 + insets.top }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft color="#ffffff" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cash Management</Text>
        <TouchableOpacity style={styles.settingsButton} onPress={() => setCatModalVisible(true)}>
          <Settings color="#ffffff" size={22} />
        </TouchableOpacity>
      </View>

      {/* Offline Sync Banner */}
      {pendingCashSyncCount > 0 && (
        <MotiView
          from={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ type: 'timing', duration: 250 }}
          style={styles.syncBanner}
        >
          <TouchableOpacity
            style={styles.syncBannerButton}
            onPress={handleManualSync}
            disabled={isSyncing}
            activeOpacity={0.8}
          >
            {isSyncing ? (
              <ActivityIndicator size="small" color={theme.colors.orange} style={{ marginRight: 8 }} />
            ) : (
              <CloudLightning size={16} color={theme.colors.orange} style={{ marginRight: 8 }} />
            )}
            <Text style={styles.syncBannerText}>
              {isSyncing ? 'Syncing Cash Ledger...' : `${pendingCashSyncCount} changes offline. Tap to Sync`}
            </Text>
          </TouchableOpacity>
        </MotiView>
      )}

      <CashMainList {...{ onSavingsDone: setNotice, busy, activeTxPage, allFilteredTx, cashBalances, cashTransactions, categoryExpenses, currentMonthFixedExpenses, formatCurrency, getAccountLabel, getTxTypeColor, getTxTypeLabel, handleDeleteTransaction, handleOpenDailyStats, handlePayFixedExpense, openEditModal, openSingleAccountModal, paginatedTransactions, prevMonthEndBalance, profitStats, selectedAccountFilter, selectedDateFilter, selectedTypeFilter, setDatePickerVisible, setFixedModalVisible, setSelectedAccountFilter, setSelectedDateFilter, setSelectedTypeFilter, setStatsDatePickerVisible, setTxCurrentPage, statsDate, totalExpensesSum, totalTxPages }} />

      <TransactionModal {...{ cashConfig, busy, getAccountLabel, handleSaveTransaction, handleSetTxType, setTxAccount, setTxAmount, setTxCategory, setTxDate, setTxDescription, setTxModalVisible, txAccount, txAmount, txCategory, txDate, txDescription, txId, txModalVisible, txType }} />

      <TransferModal {...{ busy, getAccountLabel, handleSaveTransfer, setTransferAmount, setTransferDate, setTransferDescription, setTransferFromAccount, setTransferModalVisible, setTransferToAccount, transferAmount, transferDate, transferDescription, transferFromAccount, transferModalVisible, transferToAccount }} />

      <CategoriesModal {...{ busy, cashConfig, catModalVisible, handleAddCategory, handleDeleteCategory, newCategoryName, setCatModalVisible, setNewCategoryName }} />

      <FixedExpensesModal {...{ busy, currentMonthFixedExpenses, fixedExpenseAmount, fixedExpenseName, fixedExpensePayDate, fixedModalVisible, handleAddFixedExpense, handleDeleteFixedExpense, setFixedDatePickerVisible, setFixedExpenseAmount, setFixedExpenseName, setFixedModalVisible }} />

      <EditAccountModal {...{ busy, editingAccountBalance, editingAccountKey, editingAccountName, handleSaveSingleAccount, setEditingAccountBalance, setEditingAccountName, setSingleAccountModalVisible, singleAccountModalVisible }} />

      <CustomCalendarModal
        visible={datePickerVisible}
        onClose={() => setDatePickerVisible(false)}
        selectedDate={selectedDateFilter}
        onSelectDate={setSelectedDateFilter}
      />

      <CustomCalendarModal
        visible={statsDatePickerVisible}
        onClose={() => setStatsDatePickerVisible(false)}
        selectedDate={statsDate}
        onSelectDate={(date) => {
          if (date) {
            setStatsDate(date);
          }
          setStatsDatePickerVisible(false);
        }}
      />

      <CustomCalendarModal
        visible={fixedDatePickerVisible}
        onClose={() => setFixedDatePickerVisible(false)}
        selectedDate={fixedExpensePayDate}
        onSelectDate={(date) => {
          if (date) {
            setFixedExpensePayDate(date);
          }
          setFixedDatePickerVisible(false);
        }}
      />

      <DailyStatsModal {...{ busy, formatCurrency, handleAddSales, isTodaySalesAdded, setStatsModalVisible, statsModalVisible, todayStats }} />

      {/* Floating Action Button & Speed Dial Overlay */}
      {fabOpen && (
        <TouchableOpacity
          style={styles.fabBackdrop}
          onPress={() => setFabOpen(false)}
          activeOpacity={1}
        />
      )}

      {/* Speed Dial Menu Options */}
      {fabOpen && (
        <View style={styles.fabMenuContainer}>
          <MotiView
            from={{ opacity: 0, translateY: 15, scale: 0.9 }}
            animate={{ opacity: 1, translateY: 0, scale: 1 }}
            transition={{ type: 'spring', damping: 22 }}
            style={styles.fabMenuItemWrapper}
          >
            <TouchableOpacity
              style={styles.fabMenuItem}
              onPress={() => {
                setFabOpen(false);
                openAddModal();
              }}
              activeOpacity={0.8}
            >
              <View style={styles.fabMenuItemIconBgBlue}>
                <Plus size={16} color="#ffffff" />
              </View>
              <Text style={styles.fabMenuItemText}>Record Transaction</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.fabMenuItem}
              onPress={() => {
                setFabOpen(false);
                setTransferModalVisible(true);
              }}
              activeOpacity={0.8}
            >
              <View style={styles.fabMenuItemIconBgOrange}>
                <ArrowRightLeft size={16} color="#ffffff" />
              </View>
              <Text style={styles.fabMenuItemText}>Transfer Funds</Text>
            </TouchableOpacity>
          </MotiView>
        </View>
      )}

      <Toast message={notice} onHide={() => setNotice('')} />

      {/* Main Floating Action Button */}
      <View style={styles.fabMainContainer}>
        <TouchableOpacity
          style={[styles.fabButton, fabOpen && styles.fabButtonActive]}
          onPress={() => setFabOpen(prev => !prev)}
          activeOpacity={0.8}
        >
          <MotiView
            animate={{ rotate: fabOpen ? '45deg' : '0deg' }}
            transition={{ type: 'timing', duration: 200 }}
            style={styles.fabIconRotateContainer}
          >
            <Plus size={24} color="#ffffff" />
          </MotiView>
        </TouchableOpacity>
      </View>
    </View>
  );
}
