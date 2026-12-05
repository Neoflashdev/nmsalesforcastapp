import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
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

const screenWidth = Dimensions.get('window').width;

// Custom Donut Chart colors matching the modern premium look
const CATEGORY_COLORS = [
  '#4a90e2', // Sleek Blue
  '#bc6c89', // Muted Pink/Plum
  '#f0657a', // Coral Red
  '#fda78f', // Soft Peach/Orange
  '#77bfa3', // Mint Green
  '#12acb9', // Vibrant Teal
  '#5755ac', // Deep Purple
  '#ffcd56', // Yellow
  '#4bc0c0', // Teal
  '#9966ff', // Lavender
  '#ff9f40'  // Orange
];

interface CategoryDonutChartProps {
  data: { category: string; amount: number }[];
  total: number;
  formatCurrency: (val: number) => string;
}

const CategoryDonutChart = ({ data, total, formatCurrency }: CategoryDonutChartProps) => {
  if (!data || data.length === 0 || total <= 0) return null;

  const size = 180;
  const radius = 60;
  const strokeWidth = 22;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius; // 376.99

  let accumulatedPercentage = 0;

  return (
    <View style={styles.chartWrapper}>
      <View style={styles.svgWrapper}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Base gray ring background */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            fill="transparent"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />
          {/* Slices grouped in G rotated to start at 12 o'clock */}
          <G transform={`rotate(-90 ${center} ${center})`}>
            {data.map((item, idx) => {
              const percentage = item.amount / total;
              const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
              const strokeDasharray = `${percentage * circumference} ${circumference}`;
              const strokeDashoffset = -accumulatedPercentage * circumference;

              accumulatedPercentage += percentage;

              return (
                <Circle
                  key={idx}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="transparent"
                  stroke={color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                />
              );
            })}
          </G>

          {/* Slices percentage labels */}
          {(() => {
            let runningPercentage = 0;
            return data.map((item, idx) => {
              const percentage = item.amount / total;
              const startPercentage = runningPercentage;
              const endPercentage = runningPercentage + percentage;
              runningPercentage += percentage;

              // Only show text if slice is wide enough (>= 6%)
              if (percentage < 0.06) return null;

              const midPercentage = (startPercentage + endPercentage) / 2;
              const midAngle = (midPercentage * 360 - 90) * (Math.PI / 180);
              const tx = center + radius * Math.cos(midAngle);
              const ty = center + radius * Math.sin(midAngle) + 3; // vertical center shift

              return (
                <SvgText
                  key={idx}
                  x={tx}
                  y={ty}
                  fill="#ffffff"
                  fontSize={10}
                  fontWeight="bold"
                  textAnchor="middle"
                  alignmentBaseline="central"
                >
                  {`${Math.round(percentage * 100)}%`}
                </SvgText>
              );
            });
          })()}

          {/* Center text overlay */}
          <SvgText
            x={center}
            y={center}
            fill={theme.colors.text}
            fontSize={14}
            fontWeight="bold"
            textAnchor="middle"
            alignmentBaseline="central"
          >
            Expense
          </SvgText>
        </Svg>
      </View>

      {/* Legend wrapper on the right */}
      <View style={styles.legendWrapper}>
        <ScrollView style={styles.legendScroll} showsVerticalScrollIndicator={false} nestedScrollEnabled={true}>
          {data.map((item, idx) => {
            const percentage = total > 0 ? (item.amount / total) * 100 : 0;
            const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
            return (
              <View key={idx} style={styles.legendItem}>
                <View style={styles.legendTextContainer}>
                  <Text style={styles.legendCategoryName} numberOfLines={1}>
                    {item.category}
                  </Text>
                  <Text style={styles.legendCategoryValue}>
                    {formatCurrency(item.amount)} ({percentage.toFixed(0)}%)
                  </Text>
                </View>
                <View style={[styles.legendColorDot, { borderColor: color, marginLeft: 8, marginRight: 0 }]} />
              </View>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
};

interface CustomCalendarModalProps {
  visible: boolean;
  onClose: () => void;
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
}

const CustomCalendarModal = ({ visible, onClose, selectedDate, onSelectDate }: CustomCalendarModalProps) => {
  const todayStr = new Date().toLocaleDateString('en-CA');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  // Reset month/year to selected date if it changes and is opened
  useEffect(() => {
    if (visible && selectedDate) {
      const parts = selectedDate.split('-');
      if (parts.length === 3) {
        setCurrentYear(parseInt(parts[0]));
        setCurrentMonth(parseInt(parts[1]) - 1);
      }
    }
  }, [visible, selectedDate]);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  // Days in month calculation
  const getDaysGrid = () => {
    const cells = [];
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const currentMonthDays = new Date(currentYear, currentMonth + 1, 0).getDate();
    const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

    // Previous month days padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const m = currentMonth === 0 ? 11 : currentMonth - 1;
      const y = currentMonth === 0 ? currentYear - 1 : currentYear;
      cells.push({
        day: d,
        isCurrentMonth: false,
        dateString: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      });
    }

    // Current month days
    for (let i = 1; i <= currentMonthDays; i++) {
      cells.push({
        day: i,
        isCurrentMonth: true,
        dateString: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`
      });
    }

    // Next month days padding
    const totalCells = cells.length <= 35 ? 35 : 42;
    const remaining = totalCells - cells.length;
    for (let i = 1; i <= remaining; i++) {
      const m = currentMonth === 11 ? 0 : currentMonth + 1;
      const y = currentMonth === 11 ? currentYear + 1 : currentYear;
      cells.push({
        day: i,
        isCurrentMonth: false,
        dateString: `${y}-${String(m + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`
      });
    }

    return cells;
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const handleSelect = (dateStr: string) => {
    onSelectDate(dateStr);
    onClose();
  };

  const handleShowAll = () => {
    onSelectDate(null);
    onClose();
  };

  const handleToday = () => {
    onSelectDate(todayStr);
    onClose();
  };

  const gridCells = getDaysGrid();

  return (
    <Modal visible={visible} transparent={true} animationType="fade" onRequestClose={onClose}>
      <View style={styles.calModalBackdrop}>
        <MotiView
          from={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          style={styles.calModalCard}
        >
          {/* Calendar Header */}
          <View style={styles.calHeader}>
            <TouchableOpacity onPress={handlePrevMonth} style={styles.calNavButton}>
              <ChevronLeft size={16} color={theme.colors.text} />
            </TouchableOpacity>
            <Text style={styles.calHeaderTitle}>
              {months[currentMonth]} {currentYear}
            </Text>
            <TouchableOpacity onPress={handleNextMonth} style={styles.calNavButton}>
              <ChevronRight size={16} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          {/* Weekday Labels */}
          <View style={styles.calWeekdaysRow}>
            {weekdays.map((w, idx) => (
              <Text key={idx} style={styles.calWeekdayText}>
                {w}
              </Text>
            ))}
          </View>

          {/* Days Grid */}
          <View style={styles.calGrid}>
            {gridCells.map((cell, idx) => {
              const isSelected = cell.dateString === selectedDate;
              const isToday = cell.dateString === todayStr;
              
              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.calCell,
                    !cell.isCurrentMonth && styles.calCellInactive,
                    isToday && styles.calCellToday,
                    isSelected && styles.calCellSelected,
                  ]}
                  onPress={() => handleSelect(cell.dateString)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.calCellText,
                      !cell.isCurrentMonth && styles.calCellTextInactive,
                      isToday && styles.calCellTextToday,
                      isSelected && styles.calCellTextSelected,
                    ]}
                  >
                    {cell.day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Calendar Footer Buttons */}
          <View style={styles.calFooter}>
            <TouchableOpacity onPress={handleShowAll} style={styles.calFooterButtonOutline}>
              <Text style={styles.calFooterButtonTextOutline}>Show All Dates</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={handleToday} style={styles.calFooterButtonSolid}>
              <Text style={styles.calFooterButtonTextSolid}>Today</Text>
            </TouchableOpacity>
          </View>

          {/* Close Button */}
          <TouchableOpacity onPress={onClose} style={styles.calCloseButton}>
            <Text style={styles.calCloseButtonText}>Cancel</Text>
          </TouchableOpacity>
        </MotiView>
      </View>
    </Modal>
  );
};

export default function CashManagementScreen() {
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

  // Transfer State
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [transferFromAccount, setTransferFromAccount] = useState<'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account'>('cash_on_hand');
  const [transferToAccount, setTransferToAccount] = useState<'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account'>('bank_1');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDate, setTransferDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [transferDescription, setTransferDescription] = useState('');

  // Button click feedback (prevents duplicate tap, shows visual confirmation)
  const [clickedButton, setClickedButton] = useState<string | null>(null);
  const markClicked = (key: string) => {
    setClickedButton(key);
    setTimeout(() => setClickedButton(null), 1500);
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

    // Visual feedback first, then close modal
    markClicked('save_tx');
    setTimeout(() => setTxModalVisible(false), 120); // brief flash before closing

    // These hooks now update state synchronously and persist/sync in background
    if (txId) {
      updateCashTransaction(txId, txDate, txType, txAccount, amtVal, txCategory, txDescription);
    } else {
      addCashTransaction(txDate, txType, txAccount, amtVal, txCategory, txDescription);
    }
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

    markClicked('save_transfer');
    setTimeout(() => {
      setTransferModalVisible(false);
      setTransferAmount('');
      setTransferDescription('');
    }, 120);

    const desc = transferDescription || `Transfer from ${getAccountLabel(transferFromAccount)} to ${getAccountLabel(transferToAccount)}`;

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
          onPress: async () => {
            try {
              await deleteCashTransaction(id);
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Could not delete transaction.');
            }
          }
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

    setNewCategoryName(''); // Clear input instantly
    const updated = [...currentCats, name];
    updateExpenseCategories(updated); // instant — persists/syncs in background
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
          onPress: async () => {
            try {
              const currentCats = cashConfig?.categories || [];
              const updated = currentCats.filter(c => c !== catName);
              await updateExpenseCategories(updated);
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Could not delete category.');
            }
          }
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

    setFixedExpenseName('');
    setFixedExpenseAmount('');
    setFixedExpensePayDate(new Date().toLocaleDateString('en-CA'));

    updateFixedExpenses([...currentList, newItem]);
  };

  const handleDeleteFixedExpense = (id: string) => {
    const currentList = cashConfig?.fixed_expenses || [];
    const updated = currentList.filter(item => item.id !== id);
    updateFixedExpenses(updated);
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

    // Visual feedback first, then close modal
    markClicked('save_account');
    setTimeout(() => setSingleAccountModalVisible(false), 120);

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
    let list = [...cashTransactions];
    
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
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.blue} />
          <Text style={styles.loadingText}>Loading Ledger Data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft color={theme.colors.text} size={24} />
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
      </SafeAreaView>
    );
  }

  // Render initialization form if cash configuration is not initialized
  if (!cashConfig || !cashConfig.is_initialized) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft color={theme.colors.text} size={24} />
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
      </SafeAreaView>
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
      try {
        markClicked('add_sales');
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
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft color={theme.colors.text} size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cash Management</Text>
        <TouchableOpacity style={styles.settingsButton} onPress={() => setCatModalVisible(true)}>
          <Settings color={theme.colors.text} size={22} />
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

      {/* Main content list */}
      <FlatList
        data={paginatedTransactions}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 100 }}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            {/* Account Balance Grid */}
            <View style={styles.balanceGrid}>
              <TouchableOpacity
                style={[styles.balanceCard, styles.balanceCardCash]}
                onPress={() => openSingleAccountModal('cash_on_hand')}
                activeOpacity={0.7}
              >
                <View style={styles.balanceCardHeader}>
                  <View style={[styles.balanceCardIconBg, { backgroundColor: theme.colors.blueBg }]}>
                    <Wallet size={18} color={theme.colors.blue} />
                  </View>
                  <ChevronRight size={14} color={theme.colors.textSecondary} style={styles.balanceCardArrow} />
                </View>
                <Text style={styles.balanceCardTitle}>{getAccountLabel('cash_on_hand')}</Text>
                <Text style={styles.balanceCardValue}>{formatCurrency(cashBalances.cash_on_hand)}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.balanceCard, styles.balanceCardBank1]}
                onPress={() => openSingleAccountModal('bank_1')}
                activeOpacity={0.7}
              >
                <View style={styles.balanceCardHeader}>
                  <View style={[styles.balanceCardIconBg, { backgroundColor: '#fffde7' }]}>
                    <CreditCard size={18} color="#FFDE00" />
                  </View>
                  <ChevronRight size={14} color={theme.colors.textSecondary} style={styles.balanceCardArrow} />
                </View>
                <Text style={styles.balanceCardTitle}>{getAccountLabel('bank_1')}</Text>
                <Text style={styles.balanceCardValue}>{formatCurrency(cashBalances.bank_1)}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.balanceCard, styles.balanceCardBank2]}
                onPress={() => openSingleAccountModal('bank_2')}
                activeOpacity={0.7}
              >
                <View style={styles.balanceCardHeader}>
                  <View style={[styles.balanceCardIconBg, { backgroundColor: '#fff3e8' }]}>
                    <CreditCard size={18} color="#F37C1E" />
                  </View>
                  <ChevronRight size={14} color={theme.colors.textSecondary} style={styles.balanceCardArrow} />
                </View>
                <Text style={styles.balanceCardTitle}>{getAccountLabel('bank_2')}</Text>
                <Text style={styles.balanceCardValue}>{formatCurrency(cashBalances.bank_2)}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.balanceCard, styles.balanceCardAc]}
                onPress={() => openSingleAccountModal('ac_account')}
                activeOpacity={0.7}
              >
                <View style={styles.balanceCardHeader}>
                  <View style={[styles.balanceCardIconBg, { backgroundColor: '#e9e3ff' }]}>
                    <Banknote size={18} color="#8b5cf6" />
                  </View>
                  <ChevronRight size={14} color={theme.colors.textSecondary} style={styles.balanceCardArrow} />
                </View>
                <Text style={styles.balanceCardTitle}>{getAccountLabel('ac_account')}</Text>
                <Text style={styles.balanceCardValue}>{formatCurrency(cashBalances.ac_account)}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.profitCardContainer}
                onPress={() => openSingleAccountModal('profit_management')}
                activeOpacity={0.75}
              >
                <View style={styles.profitCardHeader}>
                  <Text style={styles.profitCardSubTitle}>Total Balance</Text>
                  <Text style={styles.profitCardValue}>
                    {formatCurrency(cashBalances.profit_management || 0)}
                  </Text>
                  <View style={styles.profitCardIndicator}>
                    <ChevronRight size={16} color={theme.colors.green} />
                  </View>
                </View>

                {/* Previous Month End Balance Badge */}
                <View style={styles.profitTrendBadge}>
                  <Text style={styles.profitTrendBadgeText}>
                    Prev. Month End: {formatCurrency(prevMonthEndBalance)}
                  </Text>
                </View>

                {/* Footer Columns */}
                <View style={styles.profitCardFooter}>
                  {/* Left Column: Total Income */}
                  <View style={styles.profitFooterCol}>
                    <View style={styles.profitFooterColHeader}>
                      <View style={[styles.profitIconCircle, { backgroundColor: '#d1fae5' }]}>
                        <ArrowDown size={10} color="#10b981" />
                      </View>
                      <Text style={[styles.profitFooterValue, { color: '#10b981' }]}>
                        +{formatCurrency(profitStats.totalIncome)}
                      </Text>
                    </View>
                    <Text style={styles.profitFooterLabel}>Total Income</Text>
                  </View>

                  {/* Vertical Divider */}
                  <View style={styles.profitFooterDivider} />

                  {/* Right Column: Total Expenses */}
                  <View style={styles.profitFooterCol}>
                    <View style={styles.profitFooterColHeader}>
                      <View style={[styles.profitIconCircle, { backgroundColor: '#fee2e2' }]}>
                        <ArrowUp size={10} color="#ef4444" />
                      </View>
                      <Text style={[styles.profitFooterValue, { color: '#ef4444' }]}>
                        -{formatCurrency(profitStats.totalExpenses)}
                      </Text>
                    </View>
                    <Text style={styles.profitFooterLabel}>Total Expenses</Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>

            {/* Load Daily Stats Button & Date Picker */}
            <View style={styles.statsLoadContainer}>
              <TouchableOpacity
                style={[styles.statsLoadButton, { flex: 1 }]}
                onPress={handleOpenDailyStats}
                activeOpacity={0.7}
              >
                <TrendingUp size={16} color={theme.colors.blue} />
                <Text style={styles.statsLoadButtonText} numberOfLines={1}>
                  {statsDate === new Date().toLocaleDateString('en-CA') 
                    ? "View Today's Sales Summary" 
                    : `View Sales Summary (${statsDate})`}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.statsDatePickerButton}
                onPress={() => setStatsDatePickerVisible(true)}
                activeOpacity={0.7}
              >
                <Calendar size={15} color={theme.colors.blue} />
                <Text style={styles.statsDatePickerText}>
                  {statsDate === new Date().toLocaleDateString('en-CA') ? 'Today' : statsDate}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Expenses Breakdown */}
            {categoryExpenses.length > 0 && (
              <View style={styles.categoriesPanel}>
                <Text style={styles.sectionTitle}>Expenses Breakdown</Text>
                <View style={styles.categoriesCard}>
                  <CategoryDonutChart data={categoryExpenses} total={totalExpensesSum} formatCurrency={formatCurrency} />
                </View>
              </View>
            )}

            {/* Monthly Fixed Expenses */}
            <View style={styles.categoriesPanel}>
              <View style={styles.fixedExpensesHeader}>
                <Text style={styles.sectionTitle}>Monthly Fixed Expenses</Text>
                <TouchableOpacity
                  style={styles.manageFixedButton}
                  onPress={() => setFixedModalVisible(true)}
                  activeOpacity={0.7}
                >
                  <Settings size={14} color={theme.colors.blue} />
                  <Text style={styles.manageFixedButtonText}>Manage</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.fixedExpensesCard}>
                {currentMonthFixedExpenses.length === 0 ? (
                  <View style={styles.emptyFixedContainer}>
                    <Text style={styles.emptyFixedText}>No fixed expenses added yet.</Text>
                    <TouchableOpacity
                      style={styles.addFirstFixedBtn}
                      onPress={() => setFixedModalVisible(true)}
                      activeOpacity={0.7}
                    >
                      <Plus size={14} color={theme.colors.blue} style={{ marginRight: 4 }} />
                      <Text style={styles.addFirstFixedBtnText}>Add Fixed Expense</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  currentMonthFixedExpenses.map((expense) => {
                    const now = new Date();
                    const currentMonthDescPrefix = `[Fixed Expense] ${expense.name} -`;
                    const isPaid = cashTransactions.some(t => 
                      t.type === 'expense' && 
                      t.description?.startsWith(currentMonthDescPrefix)
                    );

                    const daysRemaining = (() => {
                      if (!expense.pay_date) return 0;
                      try {
                        const cleanDateStr = expense.pay_date.substring(0, 10);
                        const parts = cleanDateStr.split('-');
                        if (parts.length !== 3) return 0;
                        const yyyy = parseInt(parts[0], 10);
                        const mm = parseInt(parts[1], 10) - 1;
                        const dd = parseInt(parts[2], 10);
                        const targetDate = new Date(yyyy, mm, dd);
                        
                        const today = new Date();
                        targetDate.setHours(0, 0, 0, 0);
                        today.setHours(0, 0, 0, 0);
                        
                        const diffTime = targetDate.getTime() - today.getTime();
                        return Math.round(diffTime / (1000 * 60 * 60 * 24));
                      } catch (e) {
                        return 0;
                      }
                    })();

                    const displayDate = expense.pay_date && expense.pay_date.length >= 10 
                      ? expense.pay_date.substring(5) 
                      : expense.pay_date;

                    let statusText = '';
                    let statusColor = '';
                    let statusBg = '';

                    if (isPaid) {
                      statusText = 'Paid';
                      statusColor = theme.colors.green;
                      statusBg = theme.colors.greenBg;
                    } else if (daysRemaining < 0) {
                      statusText = `Overdue (Due: ${displayDate})`;
                      statusColor = theme.colors.red;
                      statusBg = theme.colors.redBg;
                    } else if (daysRemaining === 0) {
                      statusText = 'Due Today';
                      statusColor = theme.colors.orange;
                      statusBg = '#fff3e8';
                    } else {
                      statusText = `Due in ${daysRemaining} days (Due: ${displayDate})`;
                      statusColor = theme.colors.blue;
                      statusBg = theme.colors.blueBg;
                    }

                    return (
                      <View key={expense.id} style={styles.fixedExpenseRow}>
                        <View style={styles.fixedExpenseLeft}>
                          <Text style={styles.fixedExpenseName}>{expense.name}</Text>
                          <View style={[styles.fixedExpenseStatusBadge, { backgroundColor: statusBg }]}>
                            {isPaid && <Check size={10} color={statusColor} style={{ marginRight: 3 }} />}
                            <Text style={[styles.fixedExpenseStatusText, { color: statusColor }]}>
                              {statusText}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.fixedExpenseRight}>
                          <Text style={styles.fixedExpenseAmountText}>
                            {formatCurrency(expense.amount)}
                          </Text>
                          {!isPaid && (
                            <TouchableOpacity
                              style={styles.payFixedBtn}
                              onPress={() => handlePayFixedExpense(expense)}
                              activeOpacity={0.7}
                            >
                              <Text style={styles.payFixedBtnText}>Pay</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            </View>

            {/* Filter and History section title */}
            <View style={styles.historySectionHeader}>
              <View style={styles.historyTitleRow}>
                <Text style={styles.sectionTitle}>Transaction History</Text>
                
                {/* Date Filter Badge / Calendar Button */}
                <View style={styles.dateFilterContainer}>
                  {selectedDateFilter ? (
                    <TouchableOpacity
                      style={styles.activeDateChip}
                      onPress={() => setSelectedDateFilter(null)}
                      activeOpacity={0.7}
                    >
                      <Calendar size={12} color={theme.colors.blue} />
                      <Text style={styles.activeDateChipText}>
                        {selectedDateFilter === new Date().toLocaleDateString('en-CA') ? 'Today' : selectedDateFilter}
                      </Text>
                      <X size={10} color={theme.colors.blue} />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={styles.allDatesChip}
                      onPress={() => setDatePickerVisible(true)}
                      activeOpacity={0.7}
                    >
                      <Calendar size={12} color={theme.colors.textSecondary} />
                      <Text style={styles.allDatesChipText}>All Dates</Text>
                    </TouchableOpacity>
                  )}
                  
                  <TouchableOpacity
                    style={styles.calendarIconButton}
                    onPress={() => setDatePickerVisible(true)}
                    activeOpacity={0.7}
                  >
                    <Calendar size={18} color={selectedDateFilter ? theme.colors.blue : theme.colors.text} />
                  </TouchableOpacity>
                </View>
              </View>
              
              {/* Filter Row */}
              <View style={styles.filterRow}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedAccountFilter === 'All' && styles.filterTagActive]}
                    onPress={() => setSelectedAccountFilter('All')}
                  >
                    <Text style={[styles.filterTagText, selectedAccountFilter === 'All' && styles.filterTagTextActive]}>
                      All Accounts
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedAccountFilter === 'cash_on_hand' && styles.filterTagActive]}
                    onPress={() => setSelectedAccountFilter('cash_on_hand')}
                  >
                    <Text style={[styles.filterTagText, selectedAccountFilter === 'cash_on_hand' && styles.filterTagTextActive]}>
                      {getAccountLabel('cash_on_hand')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedAccountFilter === 'bank_1' && styles.filterTagActive]}
                    onPress={() => setSelectedAccountFilter('bank_1')}
                  >
                    <Text style={[styles.filterTagText, selectedAccountFilter === 'bank_1' && styles.filterTagTextActive]}>
                      {getAccountLabel('bank_1')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedAccountFilter === 'bank_2' && styles.filterTagActive]}
                    onPress={() => setSelectedAccountFilter('bank_2')}
                  >
                    <Text style={[styles.filterTagText, selectedAccountFilter === 'bank_2' && styles.filterTagTextActive]}>
                      {getAccountLabel('bank_2')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedAccountFilter === 'ac_account' && styles.filterTagActive]}
                    onPress={() => setSelectedAccountFilter('ac_account')}
                  >
                    <Text style={[styles.filterTagText, selectedAccountFilter === 'ac_account' && styles.filterTagTextActive]}>
                      {getAccountLabel('ac_account')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedAccountFilter === 'profit_management' && styles.filterTagActive]}
                    onPress={() => setSelectedAccountFilter('profit_management')}
                  >
                    <Text style={[styles.filterTagText, selectedAccountFilter === 'profit_management' && styles.filterTagTextActive]}>
                      {getAccountLabel('profit_management')}
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>

              {/* Type Filter Row */}
              <View style={[styles.filterRow, { marginTop: 8 }]}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedTypeFilter === 'All' && styles.filterTagActive]}
                    onPress={() => setSelectedTypeFilter('All')}
                  >
                    <Text style={[styles.filterTagText, selectedTypeFilter === 'All' && styles.filterTagTextActive]}>
                      All Types
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedTypeFilter === 'income' && styles.filterTagActive]}
                    onPress={() => setSelectedTypeFilter('income')}
                  >
                    <Text style={[styles.filterTagText, selectedTypeFilter === 'income' && styles.filterTagTextActive]}>
                      Income
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedTypeFilter === 'expense' && styles.filterTagActive]}
                    onPress={() => setSelectedTypeFilter('expense')}
                  >
                    <Text style={[styles.filterTagText, selectedTypeFilter === 'expense' && styles.filterTagTextActive]}>
                      Expense
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedTypeFilter === 'purchase' && styles.filterTagActive]}
                    onPress={() => setSelectedTypeFilter('purchase')}
                  >
                    <Text style={[styles.filterTagText, selectedTypeFilter === 'purchase' && styles.filterTagTextActive]}>
                      Purchases
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedTypeFilter === 'credit_payment' && styles.filterTagActive]}
                    onPress={() => setSelectedTypeFilter('credit_payment')}
                  >
                    <Text style={[styles.filterTagText, selectedTypeFilter === 'credit_payment' && styles.filterTagTextActive]}>
                      Credit Payments
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterTag, selectedTypeFilter === 'cheque_clear' && styles.filterTagActive]}
                    onPress={() => setSelectedTypeFilter('cheque_clear')}
                  >
                    <Text style={[styles.filterTagText, selectedTypeFilter === 'cheque_clear' && styles.filterTagTextActive]}>
                      Cheque Clears
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const isAuto = item.type === 'credit_payment' || item.type === 'cheque_clear';
          return (
            <MotiView
              from={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'timing', duration: 200 }}
            >
              <TouchableOpacity
                style={styles.txCard}
                activeOpacity={0.7}
                onPress={() => {
                  if (isAuto) {
                    Alert.alert(
                      'Auto-Generated Transaction',
                      'This transaction was automatically generated by Credit/Cheque Management. It cannot be edited directly. To adjust, record a manual adjustment transaction or update from the credit manager.'
                    );
                  } else {
                    openEditModal(item);
                  }
                }}
                onLongPress={() => handleDeleteTransaction(item.id, item.description || '', isAuto)}
              >
                <View style={[styles.txIndicatorBg, {
                  backgroundColor: item.type === 'expense' ? theme.colors.redBg :
                                   item.type === 'purchase' ? theme.colors.yellowBg : theme.colors.greenBg
                }]}>
                  {item.type === 'expense' ? (
                    <ArrowDownLeft size={16} color={theme.colors.red} />
                  ) : item.type === 'purchase' ? (
                    <Briefcase size={16} color={theme.colors.yellow} />
                  ) : (
                    <ArrowUpRight size={16} color={theme.colors.green} />
                  )}
                </View>

                <View style={styles.txInfoCol}>
                  <View style={styles.txTitleRow}>
                    <Text style={styles.txTitle} numberOfLines={1}>
                      {item.category ? `[${item.category}] ` : ''}
                      {item.description || getTxTypeLabel(item.type)}
                    </Text>
                    <Text style={[styles.txAmountText, { color: getTxTypeColor(item.type) }]}>
                      {item.type === 'expense' || item.type === 'purchase' ? '-' : '+'}
                      {formatCurrency(item.amount)}
                    </Text>
                  </View>
                  <View style={styles.txMetaRow}>
                    <Text style={styles.txMetaText}>{item.date}</Text>
                    <Text style={styles.txMetaDivider}>•</Text>
                    <Text style={[styles.txMetaText, { color: theme.colors.blue, fontFamily: 'Inter_600SemiBold' }]}>
                      {getAccountLabel(item.account)}
                    </Text>
                    {isAuto && (
                      <>
                        <Text style={styles.txMetaDivider}>•</Text>
                        <Text style={[styles.txMetaText, { color: theme.colors.green }]}>System Auto</Text>
                      </>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            </MotiView>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <HelpCircle size={40} color={theme.colors.textSecondary} />
            <Text style={styles.emptyText}>No transactions logged for these filters.</Text>
          </View>
        }
        ListFooterComponent={
          allFilteredTx.length > 10 ? (
            <View style={styles.paginationContainer}>
              <TouchableOpacity
                style={[styles.paginationButton, activeTxPage === 1 && styles.paginationButtonDisabled]}
                onPress={() => setTxCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={activeTxPage === 1}
                activeOpacity={0.7}
              >
                <ChevronLeft size={16} color={activeTxPage === 1 ? '#a0a0a0' : theme.colors.text} />
                <Text style={[styles.paginationButtonText, activeTxPage === 1 && styles.paginationButtonTextDisabled]}>Prev</Text>
              </TouchableOpacity>

              <Text style={styles.paginationInfoText}>
                Page {activeTxPage} of {totalTxPages}
              </Text>

              <TouchableOpacity
                style={[styles.paginationButton, activeTxPage === totalTxPages && styles.paginationButtonDisabled]}
                onPress={() => setTxCurrentPage(prev => Math.min(totalTxPages, prev + 1))}
                disabled={activeTxPage === totalTxPages}
                activeOpacity={0.7}
              >
                <Text style={[styles.paginationButtonText, activeTxPage === totalTxPages && styles.paginationButtonTextDisabled]}>Next</Text>
                <ChevronRight size={16} color={activeTxPage === totalTxPages ? '#a0a0a0' : theme.colors.text} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ height: 20 }} />
          )
        }
      />

      {/* Transaction Entry/Edit Modal */}
      <Modal
        visible={txModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setTxModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <MotiView
            from={{ translateY: 60, opacity: 0 }}
            animate={{ translateY: 0, opacity: 1 }}
            transition={{ type: 'timing', duration: 280 }}
            style={[styles.modalCard, styles.txModalCard]}
          >
            {/* Header */}
            <View style={[
              styles.txModalHeader,
              txType === 'expense' && { borderBottomColor: theme.colors.red + '30' },
              txType === 'income' && { borderBottomColor: theme.colors.green + '30' },
              txType === 'purchase' && { borderBottomColor: theme.colors.yellow + '30' },
            ]}>
              <View style={styles.txModalHeaderLeft}>
                <View style={[
                  styles.txModalHeaderIcon,
                  txType === 'expense' && { backgroundColor: theme.colors.red },
                  txType === 'income' && { backgroundColor: theme.colors.green },
                  txType === 'purchase' && { backgroundColor: theme.colors.yellow },
                ]}>
                  {txType === 'expense' && <ArrowDownLeft size={20} color="#ffffff" />}
                  {txType === 'income' && <ArrowUpRight size={20} color="#ffffff" />}
                  {txType === 'purchase' && <Briefcase size={20} color="#ffffff" />}
                </View>
                <View>
                  <Text style={styles.txModalTitle}>
                    {txId ? 'Edit Transaction' : 'Record Transaction'}
                  </Text>
                  <Text style={styles.txModalSubtitle}>
                    {txType === 'expense' ? 'Deduct from account' : txType === 'income' ? 'Add to account' : 'Business purchase'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setTxModalVisible(false)} style={styles.txModalCloseBtn}>
                <X size={18} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.txScrollBody} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

              {/* Transaction Type — Large Icon Cards */}
              {!txId && (
                <View style={styles.txTypeSection}>
                  <Text style={styles.txSectionLabel}>Transaction Type</Text>
                  <View style={styles.txTypeCards}>
                    <TouchableOpacity
                      style={[styles.txTypeCard, txType === 'expense' && styles.txTypeCardActiveExpense]}
                      onPress={() => handleSetTxType('expense')}
                      activeOpacity={0.75}
                    >
                      <View style={[styles.txTypeCardIcon, txType === 'expense' ? { backgroundColor: theme.colors.red } : { backgroundColor: theme.colors.redBg }]}>
                        <ArrowDownLeft size={18} color={txType === 'expense' ? '#ffffff' : theme.colors.red} />
                      </View>
                      <Text style={[styles.txTypeCardText, txType === 'expense' && { color: theme.colors.red, fontFamily: 'Inter_700Bold' }]}>Expense</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.txTypeCard, txType === 'income' && styles.txTypeCardActiveIncome]}
                      onPress={() => handleSetTxType('income')}
                      activeOpacity={0.75}
                    >
                      <View style={[styles.txTypeCardIcon, txType === 'income' ? { backgroundColor: theme.colors.green } : { backgroundColor: theme.colors.greenBg }]}>
                        <ArrowUpRight size={18} color={txType === 'income' ? '#ffffff' : theme.colors.green} />
                      </View>
                      <Text style={[styles.txTypeCardText, txType === 'income' && { color: theme.colors.green, fontFamily: 'Inter_700Bold' }]}>Income</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.txTypeCard, txType === 'purchase' && styles.txTypeCardActivePurchase]}
                      onPress={() => handleSetTxType('purchase')}
                      activeOpacity={0.75}
                    >
                      <View style={[styles.txTypeCardIcon, txType === 'purchase' ? { backgroundColor: theme.colors.yellow } : { backgroundColor: theme.colors.yellowBg }]}>
                        <Briefcase size={18} color={txType === 'purchase' ? '#ffffff' : theme.colors.yellow} />
                      </View>
                      <Text style={[styles.txTypeCardText, txType === 'purchase' && { color: theme.colors.yellow, fontFamily: 'Inter_700Bold' }]}>Purchase</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Account Chips */}
              <View style={styles.txTypeSection}>
                <Text style={styles.txSectionLabel}>Account</Text>
                <View style={styles.txAccountChips}>
                  <TouchableOpacity
                    style={[styles.txAccChip, txAccount === 'cash_on_hand' && { backgroundColor: theme.colors.blueBg, borderColor: theme.colors.blue }]}
                    onPress={() => setTxAccount('cash_on_hand')}
                    activeOpacity={0.75}
                  >
                    <Wallet size={13} color={txAccount === 'cash_on_hand' ? theme.colors.blue : theme.colors.textSecondary} />
                    <Text style={[styles.txAccChipText, txAccount === 'cash_on_hand' && { color: theme.colors.blue, fontFamily: 'Inter_700Bold' }]}>
                      {getAccountLabel('cash_on_hand')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.txAccChip, txAccount === 'bank_1' && { backgroundColor: '#fffde7', borderColor: '#FFDE00' }]}
                    onPress={() => setTxAccount('bank_1')}
                    activeOpacity={0.75}
                  >
                    <CreditCard size={13} color={txAccount === 'bank_1' ? '#b8a000' : theme.colors.textSecondary} />
                    <Text style={[styles.txAccChipText, txAccount === 'bank_1' && { color: '#b8a000', fontFamily: 'Inter_700Bold' }]}>
                      {getAccountLabel('bank_1')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.txAccChip, txAccount === 'bank_2' && { backgroundColor: '#fff3e8', borderColor: '#F37C1E' }]}
                    onPress={() => setTxAccount('bank_2')}
                    activeOpacity={0.75}
                  >
                    <CreditCard size={13} color={txAccount === 'bank_2' ? '#F37C1E' : theme.colors.textSecondary} />
                    <Text style={[styles.txAccChipText, txAccount === 'bank_2' && { color: '#F37C1E', fontFamily: 'Inter_700Bold' }]}>
                      {getAccountLabel('bank_2')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.txAccChip, txAccount === 'ac_account' && { backgroundColor: '#f5f3ff', borderColor: '#8b5cf6' }]}
                    onPress={() => setTxAccount('ac_account')}
                    activeOpacity={0.75}
                  >
                    <Banknote size={13} color={txAccount === 'ac_account' ? '#8b5cf6' : theme.colors.textSecondary} />
                    <Text style={[styles.txAccChipText, txAccount === 'ac_account' && { color: '#8b5cf6', fontFamily: 'Inter_700Bold' }]}>
                      {getAccountLabel('ac_account')}
                    </Text>
                  </TouchableOpacity>
                  {txType !== 'expense' && txType !== 'purchase' && (
                    <TouchableOpacity
                      style={[styles.txAccChip, txAccount === 'profit_management' && { backgroundColor: theme.colors.greenBg, borderColor: theme.colors.green }]}
                      onPress={() => setTxAccount('profit_management')}
                      activeOpacity={0.75}
                    >
                      <TrendingUp size={13} color={txAccount === 'profit_management' ? theme.colors.green : theme.colors.textSecondary} />
                      <Text style={[styles.txAccChipText, txAccount === 'profit_management' && { color: theme.colors.green, fontFamily: 'Inter_700Bold' }]}>
                        {getAccountLabel('profit_management')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Amount Input */}
              <View style={styles.txTypeSection}>
                <Text style={styles.txSectionLabel}>Amount</Text>
                <View style={[
                  styles.txAmountRow,
                  txType === 'expense' && { borderColor: theme.colors.red + '60' },
                  txType === 'income' && { borderColor: theme.colors.green + '60' },
                  txType === 'purchase' && { borderColor: theme.colors.yellow + '60' },
                ]}>
                  <View style={[
                    styles.txAmountPrefix,
                    txType === 'expense' && { backgroundColor: theme.colors.redBg },
                    txType === 'income' && { backgroundColor: theme.colors.greenBg },
                    txType === 'purchase' && { backgroundColor: theme.colors.yellowBg },
                  ]}>
                    <Text style={[
                      styles.txAmountPrefixText,
                      txType === 'expense' && { color: theme.colors.red },
                      txType === 'income' && { color: theme.colors.green },
                      txType === 'purchase' && { color: theme.colors.yellow },
                    ]}>Rs.</Text>
                  </View>
                  <TextInput
                    style={styles.txAmountInput}
                    keyboardType="numeric"
                    value={txAmount}
                    onChangeText={setTxAmount}
                    placeholder="0.00"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>
              </View>

              {/* Expense Category chips */}
              {txType === 'expense' && (
                <View style={styles.txTypeSection}>
                  <Text style={styles.txSectionLabel}>Category</Text>
                  <View style={styles.txCategoryChips}>
                    {((cashConfig?.categories) || []).map((cat, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={[styles.txCatChip, txCategory === cat && { backgroundColor: theme.colors.redBg, borderColor: theme.colors.red }]}
                        onPress={() => setTxCategory(cat)}
                        activeOpacity={0.75}
                      >
                        <Tag size={11} color={txCategory === cat ? theme.colors.red : theme.colors.textSecondary} />
                        <Text style={[styles.txCatChipText, txCategory === cat && { color: theme.colors.red, fontFamily: 'Inter_600SemiBold' }]}>
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* Description & Date row */}
              <View style={styles.txRowFields}>
                <View style={{ flex: 1.6 }}>
                  <Text style={styles.txSectionLabel}>Description</Text>
                  <TextInput
                    style={styles.txFieldInput}
                    value={txDescription}
                    onChangeText={setTxDescription}
                    placeholder="e.g. Fuel, Office supply..."
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.txSectionLabel}>Date</Text>
                  <TextInput
                    style={styles.txFieldInput}
                    value={txDate}
                    onChangeText={setTxDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>
              </View>

              {/* Save Button */}
              <TouchableOpacity
                style={[
                  styles.txSaveButton,
                  txType === 'expense' && { backgroundColor: theme.colors.red, shadowColor: theme.colors.red },
                  txType === 'income' && { backgroundColor: theme.colors.green, shadowColor: theme.colors.green },
                  txType === 'purchase' && { backgroundColor: theme.colors.yellow, shadowColor: theme.colors.yellow },
                  clickedButton === 'save_tx' && { backgroundColor: theme.colors.green, shadowColor: theme.colors.green },
                ]}
                onPress={handleSaveTransaction}
                disabled={clickedButton === 'save_tx'}
                activeOpacity={0.85}
              >
                {clickedButton === 'save_tx' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Check size={18} color="#ffffff" />
                    <Text style={styles.txSaveButtonText}>Saved!</Text>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {txId ? <Edit2 size={18} color="#ffffff" /> : <Plus size={18} color="#ffffff" />}
                    <Text style={styles.txSaveButtonText}>
                      {txId ? 'Update Transaction' : 'Save Transaction'}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

            </ScrollView>
          </MotiView>
        </View>
      </Modal>

      {/* Transfer Funds Modal */}
      <Modal
        visible={transferModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setTransferModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <MotiView
            from={{ translateY: 60, opacity: 0 }}
            animate={{ translateY: 0, opacity: 1 }}
            transition={{ type: 'timing', duration: 280 }}
            style={[styles.modalCard, styles.transferModalCard]}
          >
            {/* Header */}
            <View style={styles.transferModalHeader}>
              <View style={styles.transferModalHeaderLeft}>
                <View style={styles.transferHeaderIconBg}>
                  <ArrowRightLeft size={20} color="#ffffff" />
                </View>
                <View>
                  <Text style={styles.transferModalTitle}>Transfer Funds</Text>
                  <Text style={styles.transferModalSubtitle}>Move money between accounts</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setTransferModalVisible(false)} style={styles.transferCloseBtn}>
                <X size={18} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.transferScrollBody} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

              {/* From → To Account Selector */}
              <View style={styles.transferAccountSection}>

                {/* From Account */}
                <View style={styles.transferAccountCol}>
                  <Text style={styles.transferAccountLabel}>FROM</Text>
                  <View style={styles.transferAccountCards}>
                    {(['cash_on_hand', 'bank_1', 'bank_2', 'ac_account'] as const).map(acc => {
                      const isActive = transferFromAccount === acc;
                      const accountColors: Record<string, { bg: string; border: string; text: string }> = {
                        cash_on_hand: { bg: theme.colors.blueBg, border: theme.colors.blue, text: theme.colors.blue },
                        bank_1: { bg: '#fffde7', border: '#FFDE00', text: '#b8a000' },
                        bank_2: { bg: '#fff3e8', border: '#F37C1E', text: '#F37C1E' },
                        ac_account: { bg: '#f5f3ff', border: '#8b5cf6', text: '#8b5cf6' },
                      };
                      const c = accountColors[acc];
                      return (
                        <TouchableOpacity
                          key={acc}
                          style={[
                            styles.transferAccCard,
                            isActive && { backgroundColor: c.bg, borderColor: c.border }
                          ]}
                          onPress={() => setTransferFromAccount(acc)}
                          activeOpacity={0.75}
                        >
                          <Text style={[styles.transferAccCardText, isActive && { color: c.text, fontFamily: 'Inter_700Bold' }]} numberOfLines={1}>
                            {getAccountLabel(acc)}
                          </Text>
                          {isActive && <View style={[styles.transferAccCardDot, { backgroundColor: c.border }]} />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Arrow */}
                <View style={styles.transferArrowCol}>
                  <View style={styles.transferArrowCircle}>
                    <ArrowRightLeft size={16} color={theme.colors.orange} />
                  </View>
                </View>

                {/* To Account */}
                <View style={styles.transferAccountCol}>
                  <Text style={styles.transferAccountLabel}>TO</Text>
                  <View style={styles.transferAccountCards}>
                    {(['cash_on_hand', 'bank_1', 'bank_2', 'ac_account'] as const).map(acc => {
                      const isActive = transferToAccount === acc;
                      const accountColors: Record<string, { bg: string; border: string; text: string }> = {
                        cash_on_hand: { bg: theme.colors.blueBg, border: theme.colors.blue, text: theme.colors.blue },
                        bank_1: { bg: '#fffde7', border: '#FFDE00', text: '#b8a000' },
                        bank_2: { bg: '#fff3e8', border: '#F37C1E', text: '#F37C1E' },
                        ac_account: { bg: '#f5f3ff', border: '#8b5cf6', text: '#8b5cf6' },
                      };
                      const c = accountColors[acc];
                      return (
                        <TouchableOpacity
                          key={acc}
                          style={[
                            styles.transferAccCard,
                            isActive && { backgroundColor: c.bg, borderColor: c.border }
                          ]}
                          onPress={() => setTransferToAccount(acc)}
                          activeOpacity={0.75}
                        >
                          <Text style={[styles.transferAccCardText, isActive && { color: c.text, fontFamily: 'Inter_700Bold' }]} numberOfLines={1}>
                            {getAccountLabel(acc)}
                          </Text>
                          {isActive && <View style={[styles.transferAccCardDot, { backgroundColor: c.border }]} />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>

              {/* Amount Input */}
              <View style={styles.transferAmountSection}>
                <Text style={styles.transferFieldLabel}>Transfer Amount</Text>
                <View style={styles.transferAmountInputRow}>
                  <View style={styles.transferAmountPrefix}>
                    <Text style={styles.transferAmountPrefixText}>Rs.</Text>
                  </View>
                  <TextInput
                    style={styles.transferAmountInput}
                    keyboardType="numeric"
                    value={transferAmount}
                    onChangeText={setTransferAmount}
                    placeholder="0.00"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>
              </View>

              {/* Description & Date side by side */}
              <View style={styles.transferRowFields}>
                <View style={[styles.transferFieldGroup, { flex: 1.5 }]}>
                  <Text style={styles.transferFieldLabel}>Note (Optional)</Text>
                  <TextInput
                    style={styles.transferFieldInput}
                    value={transferDescription}
                    onChangeText={setTransferDescription}
                    placeholder="e.g. ATM Deposit"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>
                <View style={[styles.transferFieldGroup, { flex: 1, marginLeft: 10 }]}>
                  <Text style={styles.transferFieldLabel}>Date</Text>
                  <TextInput
                    style={styles.transferFieldInput}
                    value={transferDate}
                    onChangeText={setTransferDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>
              </View>

              {/* Complete Transfer Button */}
              <TouchableOpacity
                style={[
                  styles.transferSaveButton,
                  clickedButton === 'save_transfer' && styles.transferSaveButtonDone
                ]}
                onPress={handleSaveTransfer}
                disabled={clickedButton === 'save_transfer'}
                activeOpacity={0.85}
              >
                {clickedButton === 'save_transfer' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Check size={18} color="#ffffff" />
                    <Text style={styles.transferSaveButtonText}>Transfer Complete!</Text>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <ArrowRightLeft size={18} color="#ffffff" />
                    <Text style={styles.transferSaveButtonText}>Complete Transfer</Text>
                  </View>
                )}
              </TouchableOpacity>

            </ScrollView>
          </MotiView>
        </View>
      </Modal>

      {/* Categories Management Modal */}
      <Modal
        visible={catModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCatModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <MotiView
            from={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={styles.modalCard}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Expense Categories</Text>
              <TouchableOpacity onPress={() => setCatModalVisible(false)} style={styles.modalCloseButton}>
                <X size={20} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {/* Add New Category Row */}
              <View style={styles.addCategoryRow}>
                <TextInput
                  style={[styles.formInput, { flex: 1, marginBottom: 0 }]}
                  placeholder="New Category Name"
                  value={newCategoryName}
                  onChangeText={setNewCategoryName}
                />
                <TouchableOpacity
                  style={styles.addCategoryBtn}
                  onPress={handleAddCategory}
                >
                  <Plus size={20} color="#ffffff" />
                </TouchableOpacity>
              </View>

              {/* Categories Scroll List */}
              <ScrollView style={styles.categoriesListScroll}>
                {(cashConfig?.categories || []).map((cat, idx) => (
                  <View key={idx} style={styles.categoryItemRow}>
                    <Text style={styles.categoryItemName}>{cat}</Text>
                    {cat !== 'Other' && (
                      <TouchableOpacity onPress={() => handleDeleteCategory(cat)}>
                        <Trash2 size={16} color={theme.colors.red} />
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </ScrollView>
            </View>
          </MotiView>
        </View>
      </Modal>

      {/* Fixed Expenses Management Modal */}
      <Modal
        visible={fixedModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setFixedModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <MotiView
            from={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={[styles.modalCard, { maxHeight: '80%' }]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Manage Fixed Expenses</Text>
              <TouchableOpacity onPress={() => setFixedModalVisible(false)} style={styles.modalCloseButton}>
                <X size={20} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {/* Form Inputs */}
              <View style={styles.fixedExpenseForm}>
                <TextInput
                  style={[styles.formInput, { marginBottom: 10 }]}
                  placeholder="Expense Name (e.g. Helper Salary)"
                  value={fixedExpenseName}
                  onChangeText={setFixedExpenseName}
                />
                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 15 }}>
                  <TextInput
                    style={[styles.formInput, { flex: 1, marginBottom: 0 }]}
                    placeholder="Amount (Rs.)"
                    keyboardType="numeric"
                    value={fixedExpenseAmount}
                    onChangeText={setFixedExpenseAmount}
                  />
                  <TouchableOpacity
                    style={[styles.formInput, { flex: 1, marginBottom: 0, justifyContent: 'center' }]}
                    onPress={() => setFixedDatePickerVisible(true)}
                    activeOpacity={0.7}
                  >
                    <Text style={{
                      fontFamily: 'Inter_400Regular',
                      fontSize: 14,
                      color: fixedExpensePayDate ? theme.colors.text : theme.colors.textSecondary
                    }}>
                      {fixedExpensePayDate || 'Select Pay Date'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.addFixedExpenseBtn, { backgroundColor: theme.colors.blue }]}
                  onPress={handleAddFixedExpense}
                >
                  <Plus size={16} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.addFixedExpenseBtnText}>Add Fixed Expense</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.fixedExpenseListTitle}>Current Fixed Expenses</Text>

              {/* Scroll list */}
              <ScrollView style={styles.fixedExpensesListScroll} keyboardShouldPersistTaps="handled">
                {currentMonthFixedExpenses.length === 0 ? (
                  <Text style={styles.emptyFixedListText}>No fixed expenses added yet for this month.</Text>
                ) : (
                  currentMonthFixedExpenses.map((expense) => (
                    <View key={expense.id} style={styles.fixedExpenseItemRow}>
                      <View style={styles.fixedExpenseItemInfo}>
                        <Text style={styles.fixedExpenseItemName}>{expense.name}</Text>
                        <Text style={styles.fixedExpenseItemSub}>
                          Rs. {expense.amount.toLocaleString('en-IN')} • Due: {expense.pay_date && expense.pay_date.length >= 10 ? expense.pay_date.substring(5) : expense.pay_date}
                        </Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteFixedExpense(expense.id)}>
                        <Trash2 size={16} color={theme.colors.red} />
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </ScrollView>
            </View>
          </MotiView>
        </View>
      </Modal>

      {/* Edit Single Account Modal */}
      {(() => {
        const activeTheme = editingAccountKey ? {
          cash_on_hand: { color: theme.colors.blue, bg: theme.colors.blueBg, icon: Wallet, label: 'Cash Wallet' },
          bank_1: { color: '#b8a000', bg: '#fffde7', icon: CreditCard, label: 'BOC Bank' },
          bank_2: { color: '#F37C1E', bg: '#fff3e8', icon: CreditCard, label: 'Sampath Bank' },
          ac_account: { color: '#8b5cf6', bg: '#f5f3ff', icon: Banknote, label: 'A/C Account' },
          profit_management: { color: theme.colors.green, bg: theme.colors.greenBg, icon: TrendingUp, label: 'Profit Management' },
        }[editingAccountKey] : { color: theme.colors.blue, bg: theme.colors.blueBg, icon: Wallet, label: 'Cash Wallet' };
        
        const HeaderIcon = activeTheme.icon;

        return (
          <Modal
            visible={singleAccountModalVisible}
            transparent={true}
            animationType="slide"
            onRequestClose={() => setSingleAccountModalVisible(false)}
          >
            <View style={styles.modalBackdrop}>
              <MotiView
                from={{ translateY: 100, opacity: 0 }}
                animate={{ translateY: 0, opacity: 1 }}
                style={[styles.modalCard, styles.accModalCard]}
              >
                <View style={styles.accModalHeader}>
                  <View style={styles.accModalHeaderLeft}>
                    <View style={[styles.accHeaderIconBg, { backgroundColor: activeTheme.bg }]}>
                      <HeaderIcon size={20} color={activeTheme.color} />
                    </View>
                    <View>
                      <Text style={styles.accModalTitle}>Account Settings</Text>
                      <Text style={styles.accModalSubtitle}>{activeTheme.label}</Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => setSingleAccountModalVisible(false)} style={styles.accCloseBtn}>
                    <X size={18} color={theme.colors.text} />
                  </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.accScrollBody} keyboardShouldPersistTaps="handled">
                  <Text style={styles.accSectionLabel}>Display Customization</Text>
                  
                  <View style={styles.formGroup}>
                    <Text style={styles.accFieldLabel}>Account Display Name</Text>
                    <TextInput
                      style={styles.accFieldInput}
                      value={editingAccountName}
                      onChangeText={setEditingAccountName}
                      placeholder="Account Name"
                    />
                  </View>

                  <Text style={[styles.accSectionLabel, { marginTop: 12 }]}>Balance Adjustment</Text>

                  <View style={styles.accAmountSection}>
                    <Text style={styles.accFieldLabel}>Current Balance</Text>
                    <View style={styles.accAmountRow}>
                      <View style={[styles.accAmountPrefix, { backgroundColor: activeTheme.bg }]}>
                        <Text style={[styles.accAmountPrefixText, { color: activeTheme.color }]}>Rs.</Text>
                      </View>
                      <TextInput
                        style={styles.accAmountInput}
                        keyboardType="numeric"
                        value={editingAccountBalance}
                        onChangeText={setEditingAccountBalance}
                        placeholder="0.00"
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.accSaveButton,
                      {
                        backgroundColor: activeTheme.color,
                        shadowColor: activeTheme.color,
                      },
                      clickedButton === 'save_account' && styles.accSaveButtonDone
                    ]}
                    onPress={handleSaveSingleAccount}
                    disabled={clickedButton === 'save_account'}
                    activeOpacity={0.8}
                  >
                    {clickedButton === 'save_account' ? (
                      <Check size={20} color="#ffffff" />
                    ) : (
                      <Text style={styles.accSaveButtonText}>Save Changes</Text>
                    )}
                  </TouchableOpacity>
                </ScrollView>
              </MotiView>
            </View>
          </Modal>
        );
      })()}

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

      {/* Daily Stats Modal */}
      <Modal
        visible={statsModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setStatsModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <MotiView
            from={{ translateY: 100, opacity: 0 }}
            animate={{ translateY: 0, opacity: 1 }}
            transition={{ type: 'spring', damping: 22 }}
            style={[styles.modalCard, styles.statsModalCard]}
          >
            <View style={styles.statsModalHeader}>
              <View style={styles.statsModalHeaderLeft}>
                <View style={styles.statsHeaderIconBg}>
                  <TrendingUp size={20} color={theme.colors.blue} />
                </View>
                <View>
                  <Text style={styles.statsModalTitle}>Sales Summary</Text>
                  <Text style={styles.statsModalSubtitle}>Today: {todayStats.todayStr}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setStatsModalVisible(false)} style={styles.statsCloseBtn}>
                <X size={18} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.statsScrollBody} keyboardShouldPersistTaps="handled">
              <Text style={styles.statsSectionLabel}>Key Performance Metrics</Text>

              <View style={styles.statsSummaryCard}>
                {/* Cash Sales Row */}
                <View style={styles.statsRow}>
                  <View style={[styles.statsRowIconBg, { backgroundColor: theme.colors.blueBg }]}>
                    <Wallet size={18} color={theme.colors.blue} />
                  </View>
                  <View style={styles.statsRowInfo}>
                    <Text style={styles.statsRowLabel}>Cash Sales (Today)</Text>
                    <Text style={[styles.statsRowValue, { color: theme.colors.blue }]}>
                      {formatCurrency(todayStats.todayCashSalesAmount)}
                    </Text>
                  </View>
                </View>

                {/* Profit Row */}
                <View style={[styles.statsRow, { borderBottomWidth: 0 }]}>
                  <View style={[styles.statsRowIconBg, { backgroundColor: theme.colors.greenBg }]}>
                    <Banknote size={18} color={theme.colors.green} />
                  </View>
                  <View style={styles.statsRowInfo}>
                    <Text style={styles.statsRowLabel}>Net Profit (Today)</Text>
                    <Text style={[styles.statsRowValue, { color: theme.colors.green }]}>
                      {formatCurrency(todayStats.todayProfitAmount)}
                    </Text>
                  </View>
                </View>
              </View>

              {isTodaySalesAdded ? (
                <TouchableOpacity
                  style={[styles.statsDoneButton, { backgroundColor: theme.colors.border, shadowOpacity: 0, elevation: 0 }]}
                  disabled={true}
                  activeOpacity={1}
                >
                  <Text style={[styles.statsDoneButtonText, { color: theme.colors.textSecondary }]}>Sales Already Posted</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.statsDoneButton}
                  onPress={handleAddSales}
                  activeOpacity={0.8}
                >
                  <Text style={styles.statsDoneButtonText}>Add Sales</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </MotiView>
        </View>
      </Modal>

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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 12,
  },
  errorText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: theme.colors.red,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: theme.colors.blue,
    borderRadius: theme.radius.md,
  },
  retryText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#ffffff',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: theme.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    color: theme.colors.text,
  },
  settingsButton: {
    padding: 8,
  },
  syncBanner: {
    backgroundColor: theme.colors.orangeBg,
  },
  syncBannerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  syncBannerText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: theme.colors.orange,
  },
  initContainer: {
    padding: 16,
    flexGrow: 1,
    justifyContent: 'center',
  },
  initCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
    alignItems: 'center',
  },
  initIconBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.blueBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  initTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  initDescription: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 24,
  },
  formGroup: {
    width: '100%',
    marginBottom: 16,
  },
  formLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: theme.colors.text,
    marginBottom: 6,
  },
  formInput: {
    width: '100%',
    height: 44,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: theme.colors.text,
    backgroundColor: '#ffffff',
  },
  inputHelp: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  initButton: {
    width: '100%',
    height: 48,
    backgroundColor: theme.colors.blue,
    borderRadius: theme.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  initButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: '#ffffff',
  },
  listHeader: {
    padding: 16,
  },
  balanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  balanceCard: {
    width: (screenWidth - 42) / 2,
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderLeftWidth: 4,
    shadowColor: '#1a1d2e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  balanceCardCash: {
    borderLeftColor: theme.colors.blue,
  },
  balanceCardBank1: {
    borderLeftColor: '#FFDE00',
  },
  balanceCardBank2: {
    borderLeftColor: '#F37C1E',
  },
  balanceCardAc: {
    borderLeftColor: '#8b5cf6',
  },
  balanceCardProfit: {
    borderLeftColor: theme.colors.green,
    width: screenWidth - 32,
  },
  balanceCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  balanceCardIconBg: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceCardArrow: {
    opacity: 0.4,
  },
  balanceCardTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  balanceCardValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: theme.colors.text,
    marginTop: 4,
  },
  actionsPanel: {
    marginVertical: 8,
  },
  sectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: theme.colors.text,
    marginBottom: 10,
  },
  primaryActionButton: {
    height: 44,
    backgroundColor: theme.colors.blue,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  primaryActionButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#ffffff',
  },
  categoriesPanel: {
    marginVertical: 12,
  },
  categoriesCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  profitProgressSection: {
    marginTop: 16,
    borderTopWidth: 1.5,
    borderTopColor: theme.colors.border,
    paddingTop: 16,
  },
  profitProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  profitProgressLabelCol: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profitLegendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.green,
    marginRight: 6,
  },
  profitProgressLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  profitProgressValueText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    color: theme.colors.text,
    marginTop: 2,
  },
  progressBarTrack: {
    height: 10,
    width: '100%',
    borderRadius: 5,
    backgroundColor: theme.colors.red + '15',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryName: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: theme.colors.text,
  },
  categoryValues: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryAmount: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: theme.colors.text,
    marginRight: 8,
  },
  categoryPercentage: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: theme.colors.textSecondary,
    width: 30,
    textAlign: 'right',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    marginTop: 6,
  },
  totalLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: theme.colors.text,
  },
  totalValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: theme.colors.blue,
  },
  historySectionHeader: {
    marginTop: 12,
  },
  filterRow: {
    flexDirection: 'row',
  },
  filterTag: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: '#ffffff',
    marginRight: 8,
  },
  filterTagActive: {
    backgroundColor: theme.colors.blueBg,
    borderColor: theme.colors.blue,
  },
  filterTagText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  filterTagTextActive: {
    color: theme.colors.blue,
  },
  txCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  txInfoCol: {
    flex: 1,
  },
  txTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  txIndicatorBg: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  txTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: theme.colors.text,
    flex: 1,
    marginRight: 8,
  },
  txMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  txMetaText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  txMetaDivider: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: theme.colors.border,
    marginHorizontal: 4,
  },
  txActionsCol: {
    alignItems: 'flex-end',
  },
  txAmountText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
  },
  txActionButtonGroup: {
    flexDirection: 'row',
    marginTop: 6,
  },
  txMiniButton: {
    padding: 4,
    marginLeft: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 12,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxHeight: '85%',
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: theme.colors.text,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalScrollBody: {
    padding: 16,
  },
  modalBody: {
    padding: 16,
  },
  typeSelectorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  typeBtn: {
    width: (screenWidth - 72) / 3,
    height: 40,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBtnActiveExpense: {
    backgroundColor: theme.colors.red,
    borderColor: theme.colors.red,
  },
  typeBtnActiveIncome: {
    backgroundColor: theme.colors.green,
    borderColor: theme.colors.green,
  },
  typeBtnActivePurchase: {
    backgroundColor: theme.colors.yellow,
    borderColor: theme.colors.yellow,
  },
  typeBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginLeft: 4,
  },
  typeBtnTextActive: {
    color: '#ffffff',
  },
  accountSelectorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  accBtn: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: '#ffffff',
    borderRadius: theme.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  accBtnActive: {
    backgroundColor: theme.colors.blueBg,
    borderColor: theme.colors.blue,
  },
  accBtnText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  accBtnTextActive: {
    color: theme.colors.blue,
    fontFamily: 'Inter_600SemiBold',
  },
  categoryPickerContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  catSelectBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: '#ffffff',
    marginRight: 8,
    marginBottom: 8,
  },
  catSelectBtnActive: {
    backgroundColor: theme.colors.blueBg,
    borderColor: theme.colors.blue,
  },
  catSelectText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  catSelectTextActive: {
    color: theme.colors.blue,
  },
  modalSaveButton: {
    height: 48,
    backgroundColor: theme.colors.blue,
    borderRadius: theme.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  modalSaveButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: '#ffffff',
  },
  addCategoryRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  addCategoryBtn: {
    width: 44,
    height: 44,
    backgroundColor: theme.colors.blue,
    borderRadius: theme.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  categoriesListScroll: {
    maxHeight: 250,
  },
  categoryItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  categoryItemName: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: theme.colors.text,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionBtn: {
    flex: 1,
    height: 44,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    marginRight: 8,
  },
  actionBtnOutline: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: theme.colors.blue,
    marginRight: 0,
  },
  actionBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#ffffff',
  },
  modalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: 16,
    lineHeight: 18,
  },
  modalSectionCard: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  modalSectionHeading: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: 4,
  },
  chartWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  svgWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 180,
    height: 180,
  },
  legendWrapper: {
    flex: 1,
    marginLeft: 16,
    height: 180,
  },
  legendScroll: {
    flex: 1,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  legendColorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 3,
    backgroundColor: 'transparent',
    marginRight: 8,
  },
  legendTextContainer: {
    flex: 1,
  },
  legendCategoryName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: theme.colors.text,
  },
  legendCategoryValue: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 1,
  },

  // ── Transfer Funds Modal Styles ──────────────────────────────────
  transferModalCard: {
    borderRadius: 24,
    paddingBottom: 0,
    overflow: 'hidden',
  },
  transferModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  transferModalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  transferHeaderIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: theme.colors.orange,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transferModalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: theme.colors.text,
  },
  transferModalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 1,
  },
  transferCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transferScrollBody: {
    padding: 20,
    paddingBottom: 28,
  },
  transferAccountSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
    gap: 8,
  },
  transferAccountCol: {
    flex: 1,
  },
  transferAccountLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    color: theme.colors.textSecondary,
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  transferAccountCards: {
    gap: 6,
  },
  transferAccCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  transferAccCardText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: theme.colors.textSecondary,
    flex: 1,
  },
  transferAccCardDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: 4,
  },
  transferArrowCol: {
    width: 32,
    alignItems: 'center',
    paddingTop: 28,
  },
  transferArrowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.orangeBg,
    borderWidth: 1.5,
    borderColor: theme.colors.orange,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transferAmountSection: {
    marginBottom: 16,
  },
  transferFieldLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  transferAmountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  transferAmountPrefix: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: theme.colors.orangeBg,
    borderRightWidth: 1.5,
    borderRightColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transferAmountPrefixText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: theme.colors.orange,
  },
  transferAmountInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 22,
    color: theme.colors.text,
  },
  transferRowFields: {
    flexDirection: 'row',
    marginBottom: 20,
    alignItems: 'flex-start',
  },
  transferFieldGroup: {
    gap: 0,
  },
  transferFieldInput: {
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: theme.colors.text,
    marginTop: 8,
  },
  transferSaveButton: {
    height: 52,
    backgroundColor: theme.colors.orange,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: theme.colors.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  transferSaveButtonDone: {
    backgroundColor: theme.colors.green,
    shadowColor: theme.colors.green,
  },
  transferSaveButtonText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#ffffff',
  },

  // ── Record Transaction Modal Styles ─────────────────────────────
  txModalCard: {
    borderRadius: 24,
    paddingBottom: 0,
    overflow: 'hidden',
  },
  txModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.border,
  },
  txModalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  txModalHeaderIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txModalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: theme.colors.text,
  },
  txModalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 1,
  },
  txModalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txScrollBody: {
    padding: 20,
    paddingBottom: 28,
  },
  txTypeSection: {
    marginBottom: 16,
  },
  txSectionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: theme.colors.textSecondary,
    letterSpacing: 0.8,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  txTypeCards: {
    flexDirection: 'row',
    gap: 8,
  },
  txTypeCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    gap: 8,
  },
  txTypeCardActiveExpense: {
    borderColor: theme.colors.red,
    backgroundColor: theme.colors.redBg,
  },
  txTypeCardActiveIncome: {
    borderColor: theme.colors.green,
    backgroundColor: theme.colors.greenBg,
  },
  txTypeCardActivePurchase: {
    borderColor: theme.colors.yellow,
    backgroundColor: theme.colors.yellowBg,
  },
  txTypeCardIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txTypeCardText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  txAccountChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  txAccChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  txAccChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  txAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  txAmountPrefix: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRightWidth: 1.5,
    borderRightColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txAmountPrefixText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  txAmountInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 22,
    color: theme.colors.text,
  },
  txCategoryChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  txCatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  txCatChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  txRowFields: {
    flexDirection: 'row',
    marginBottom: 20,
    alignItems: 'flex-start',
  },
  txFieldInput: {
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: theme.colors.text,
    marginTop: 8,
  },
  txSaveButton: {
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  txSaveButtonText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#ffffff',
  },

  // ── Edit Single Account Modal Styles ─────────────────────────────
  accModalCard: {
    borderRadius: 24,
    paddingBottom: 0,
    overflow: 'hidden',
  },
  accModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.border,
  },
  accModalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  accHeaderIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accModalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: theme.colors.text,
  },
  accModalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 1,
  },
  accCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accScrollBody: {
    padding: 20,
    paddingBottom: 28,
  },
  accSectionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: theme.colors.textSecondary,
    letterSpacing: 0.8,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  accFieldLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  accFieldInput: {
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: theme.colors.text,
    marginTop: 4,
    marginBottom: 12,
  },
  accAmountSection: {
    marginBottom: 20,
  },
  accAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  accAmountPrefix: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRightWidth: 1.5,
    borderRightColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accAmountPrefixText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
  },
  accAmountInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 22,
    color: theme.colors.text,
  },
  accSaveButton: {
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
    marginTop: 8,
  },
  accSaveButtonDone: {
    backgroundColor: theme.colors.green,
    shadowColor: theme.colors.green,
  },
  accSaveButtonText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#ffffff',
  },

  // ── Pagination Styles ──────────────────────────────────────────
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 20,
    gap: 16,
  },
  paginationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  paginationButtonDisabled: {
    borderColor: 'rgba(0,0,0,0.03)',
    backgroundColor: '#f9f9fb',
    opacity: 0.5,
    elevation: 0,
  },
  paginationButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: theme.colors.text,
  },
  paginationButtonTextDisabled: {
    color: theme.colors.textSecondary,
  },
  paginationInfoText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: theme.colors.textSecondary,
  },

  // ── Date Filter & Calendar Modal Styles ──────────────────────────
  historyTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dateFilterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activeDateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: theme.colors.blueBg,
    borderWidth: 1,
    borderColor: theme.colors.blue,
  },
  activeDateChipText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: theme.colors.blue,
  },
  allDatesChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  allDatesChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  calendarIconButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: theme.colors.card,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  calModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26,29,46,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  calModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: theme.colors.card,
    borderRadius: 24,
    padding: 20,
    shadowColor: '#1a1d2e',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  calNavButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calHeaderTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: theme.colors.text,
  },
  calWeekdaysRow: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 8,
  },
  calWeekdayText: {
    flex: 1,
    textAlign: 'center',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    marginBottom: 16,
  },
  calCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    marginVertical: 2,
  },
  calCellInactive: {
    opacity: 0.3,
  },
  calCellToday: {
    backgroundColor: theme.colors.blueBg,
    borderWidth: 1,
    borderColor: theme.colors.blue,
  },
  calCellSelected: {
    backgroundColor: theme.colors.blue,
  },
  calCellText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: theme.colors.text,
  },
  calCellTextInactive: {
    color: theme.colors.textSecondary,
  },
  calCellTextToday: {
    color: theme.colors.blue,
    fontFamily: 'Inter_700Bold',
  },
  calCellTextSelected: {
    color: '#ffffff',
    fontFamily: 'Inter_700Bold',
  },
  calFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  calFooterButtonSolid: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: theme.colors.blue,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calFooterButtonOutline: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calFooterButtonTextSolid: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#ffffff',
  },
  calFooterButtonTextOutline: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: theme.colors.text,
  },
  calCloseButton: {
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  calCloseButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: theme.colors.textSecondary,
  },

  // ── Floating Action Button (FAB) Styles ──────────────────────────
  fabBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 29, 46, 0.4)',
    zIndex: 99,
  },
  fabMainContainer: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 101,
  },
  fabButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  fabButtonActive: {
    backgroundColor: '#1a1d2e',
    shadowColor: '#1a1d2e',
  },
  fabIconRotateContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabMenuContainer: {
    position: 'absolute',
    bottom: 92,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  fabMenuItemWrapper: {
    gap: 10,
    alignItems: 'center',
  },
  fabMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    gap: 8,
    shadowColor: '#1a1d2e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  fabMenuItemIconBgBlue: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: theme.colors.blue,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabMenuItemIconBgOrange: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: theme.colors.orange,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabMenuItemText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: theme.colors.text,
  },

  // ── Daily Stats Load Button Styles ─────────────────────────────
  statsLoadContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 6,
    paddingHorizontal: 16,
    width: '100%',
  },
  statsLoadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  statsLoadButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  statsDatePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.blue + '30',
    backgroundColor: theme.colors.blueBg,
    shadowColor: theme.colors.blue,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  statsDatePickerText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: theme.colors.blue,
  },

  // ── Daily Stats Modal Styles ───────────────────────────────────
  statsModalCard: {
    borderRadius: 24,
    paddingBottom: 0,
    overflow: 'hidden',
  },
  statsModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.border,
  },
  statsModalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statsHeaderIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: theme.colors.blueBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsModalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: theme.colors.text,
  },
  statsModalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 1,
  },
  statsCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsScrollBody: {
    padding: 20,
    paddingBottom: 28,
  },
  statsSectionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: theme.colors.textSecondary,
    letterSpacing: 0.8,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  statsSummaryCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    gap: 12,
  },
  statsRowIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRowInfo: {
    flex: 1,
  },
  statsRowLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  statsRowValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    marginTop: 2,
  },
  equationCard: {
    backgroundColor: theme.colors.background,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    padding: 14,
    marginBottom: 20,
  },
  equationTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: theme.colors.text,
    marginBottom: 6,
  },
  equationFormula: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: theme.colors.textSecondary,
    lineHeight: 16,
  },
  equationDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 10,
  },
  equationResult: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: theme.colors.orange,
  },
  statsDoneButton: {
    height: 48,
    backgroundColor: theme.colors.blue,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: theme.colors.blue,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  statsDoneButtonText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: '#ffffff',
  },
  profitCardContainer: {
    width: screenWidth - 32,
    backgroundColor: theme.colors.greenBg,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
    marginTop: 8,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#d1fae5',
    borderLeftWidth: 6,
    borderLeftColor: theme.colors.green,
    shadowColor: theme.colors.green,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    position: 'relative',
  },
  profitCardHeader: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginBottom: 12,
  },
  profitCardIndicator: {
    position: 'absolute',
    right: 0,
    top: 4,
    opacity: 0.6,
  },
  profitCardSubTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  profitCardValue: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 32,
    color: '#064e3b',
    marginTop: 4,
  },
  profitTrendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#064e3b',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 20,
    alignSelf: 'center',
    marginBottom: 20,
  },
  profitTrendBadgeText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    color: '#ffffff',
  },
  profitCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    borderTopWidth: 1.5,
    borderTopColor: '#d1fae5',
    paddingTop: 18,
  },
  profitFooterCol: {
    flex: 1,
    alignItems: 'center',
  },
  profitFooterColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  profitIconCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profitFooterValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
  },
  profitFooterLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#6b7280',
    marginTop: 6,
  },
  profitFooterDivider: {
    width: 1.5,
    height: 36,
    backgroundColor: '#d1fae5',
  },
  fixedExpensesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  manageFixedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#eff6ff',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  manageFixedButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: theme.colors.blue,
  },
  fixedExpensesCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  emptyFixedContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyFixedText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 10,
  },
  addFirstFixedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.blue,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#eff6ff',
  },
  addFirstFixedBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: theme.colors.blue,
  },
  fixedExpenseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  fixedExpenseLeft: {
    flex: 1,
  },
  fixedExpenseName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: theme.colors.text,
  },
  fixedExpenseStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  fixedExpenseStatusText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
  },
  fixedExpenseRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  fixedExpenseAmountText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: theme.colors.text,
  },
  payFixedBtn: {
    backgroundColor: theme.colors.red,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  payFixedBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 12,
    color: '#ffffff',
  },
  fixedExpenseForm: {
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.border,
    paddingBottom: 16,
    marginBottom: 16,
  },
  addFixedExpenseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  addFixedExpenseBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: '#ffffff',
  },
  fixedExpenseListTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: 10,
  },
  fixedExpensesListScroll: {
    maxHeight: 250,
  },
  fixedExpenseItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  fixedExpenseItemInfo: {
    flex: 1,
  },
  fixedExpenseItemName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: theme.colors.text,
  },
  fixedExpenseItemSub: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  emptyFixedListText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
    marginVertical: 20,
  },
});
