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
  Switch,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useDashboardData, SupplierCredit, SupplierCheque } from '../src/hooks/useDashboardData';
import { useCustomerPhones } from '../src/hooks/useCustomerPhones';
import { theme } from '../src/theme';
import { MotiView } from 'moti';
import {
  ArrowLeft,
  Search,
  ChevronDown,
  ChevronUp,
  Receipt,
  Users,
  CreditCard,
  Banknote,
  Calendar,
  MapPin,
  Edit2,
  Check,
  X,
  Plus,
  CheckCircle2,
  CloudLightning,
  Phone,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native';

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

  const getDaysGrid = () => {
    const cells = [];
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const currentMonthDays = new Date(currentYear, currentMonth + 1, 0).getDate();
    const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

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

    for (let i = 1; i <= currentMonthDays; i++) {
      cells.push({
        day: i,
        isCurrentMonth: true,
        dateString: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`
      });
    }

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

export default function CreditManagementScreen() {
  const router = useRouter();

  const getBillAgeInDays = (dateStr: string) => {
    if (!dateStr || dateStr === 'N/A') return 0;
    try {
      const cleanDate = dateStr.substring(0, 10);
      const parts = cleanDate.split('-');
      if (parts.length !== 3) return 0;
      const yyyy = parseInt(parts[0], 10);
      const mm = parseInt(parts[1], 10) - 1;
      const dd = parseInt(parts[2], 10);
      const billDate = new Date(yyyy, mm, dd);
      const today = new Date();
      
      billDate.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      
      const diffTime = today.getTime() - billDate.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    } catch (e) {
      return 0;
    }
  };

  const {
    creditCustomers,
    chequeCustomers,
    creditSummary,
    chequeSummary,
    loading,
    error,
    refresh,
    updateBillOverride,
    pendingSyncCount,
    syncOfflineQueue,
    cashConfig,
    updateSupplierCredits,
    updateSupplierCheques,
    addCashTransaction,
  } = useDashboardData();
  const customerPhones = useCustomerPhones();

  // Segment state: Customers vs Suppliers
  const [userCategory, setUserCategory] = useState<'Customers' | 'Suppliers'>('Customers');

  // Customer states
  const [activeTab, setActiveTab] = useState<'Credit' | 'Cheque'>('Credit');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCleared, setShowCleared] = useState(false);
  const [expandedCustomerId, setExpandedCustomerId] = useState<string | null>(null);

  // Customer Partial Payment State
  const [activePaymentEditBillNum, setActivePaymentEditBillNum] = useState<string | null>(null);
  const [paymentAmountInput, setPaymentAmountInput] = useState('');
  const [paymentAccount, setPaymentAccount] = useState<'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account'>('cash_on_hand');

  // Customer Cheque Date State
  const [activeDateEditBillNum, setActiveDateEditBillNum] = useState<string | null>(null);
  const [dateInput, setDateInput] = useState('');
  const [customerDatePickerVisible, setCustomerDatePickerVisible] = useState(false);

  // Supplier states
  const [supplierActiveTab, setSupplierActiveTab] = useState<'Credit' | 'Cheque'>('Credit');
  const [supplierSearchQuery, setSupplierSearchQuery] = useState('');
  const [addSupplierModalVisible, setAddSupplierModalVisible] = useState(false);
  
  // Add Supplier form inputs
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierBillNum, setNewSupplierBillNum] = useState('');
  const [newSupplierAmount, setNewSupplierAmount] = useState('');
  const [newSupplierDate, setNewSupplierDate] = useState<string>(
    new Date().toLocaleDateString('en-CA')
  );
  const [supplierDatePickerVisible, setSupplierDatePickerVisible] = useState(false);

  // Supplier inline payment/clear states
  const [activeSupplierPayId, setActiveSupplierPayId] = useState<string | null>(null);
  const [supplierPaymentAccount, setSupplierPaymentAccount] = useState<'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account'>('cash_on_hand');

  // Syncing State
  const [isSyncing, setIsSyncing] = useState(false);

  // Clicked Buttons Tracking State
  const [clickedButtons, setClickedButtons] = useState<Record<string, boolean>>({});
  const markClicked = (key: string) => {
    setClickedButtons(prev => ({ ...prev, [key]: true }));
    setTimeout(() => setClickedButtons(prev => ({ ...prev, [key]: false })), 1500);
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await syncOfflineQueue();
      Alert.alert('Sync Complete', 'Offline updates successfully synchronized with Supabase.');
    } catch (err: any) {
      Alert.alert('Sync Failed', 'Synchronization failed. Please check your internet connection.');
    } finally {
      setIsSyncing(false);
    }
  };

  const toggleExpandCustomer = (customerId: string) => {
    setExpandedCustomerId(expandedCustomerId === customerId ? null : customerId);
  };

  const handleAddSupplierItem = async () => {
    const name = newSupplierName.trim();
    const amountVal = parseFloat(newSupplierAmount);
    const codeVal = newSupplierBillNum.trim();

    if (!name) {
      Alert.alert('Empty Name', 'Please enter supplier name.');
      return;
    }
    if (isNaN(amountVal) || amountVal <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }
    if (!codeVal) {
      Alert.alert('Empty ID', `Please enter a ${supplierActiveTab === 'Credit' ? 'Bill Number' : 'Cheque Number'}.`);
      return;
    }
    if (!newSupplierDate) {
      Alert.alert('Empty Date', 'Please select a date from the calendar.');
      return;
    }

    if (supplierActiveTab === 'Credit') {
      const currentList = cashConfig?.supplier_credits || [];
      const newItem: SupplierCredit = {
        id: Math.random().toString(36).substring(2, 11),
        supplier_name: name,
        bill_number: codeVal,
        amount: amountVal,
        due_date: newSupplierDate,
        is_paid: false
      };
      await updateSupplierCredits([...currentList, newItem]);
    } else {
      const currentList = cashConfig?.supplier_cheques || [];
      const newItem: SupplierCheque = {
        id: Math.random().toString(36).substring(2, 11),
        supplier_name: name,
        cheque_number: codeVal,
        amount: amountVal,
        cheque_date: newSupplierDate,
        is_cleared: false
      };
      await updateSupplierCheques([...currentList, newItem]);
    }

    setNewSupplierName('');
    setNewSupplierBillNum('');
    setNewSupplierAmount('');
    setNewSupplierDate(new Date().toLocaleDateString('en-CA'));
    setAddSupplierModalVisible(false);
  };

  const handleDeleteSupplierItem = (id: string, type: 'Credit' | 'Cheque') => {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this supplier transaction record?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (type === 'Credit') {
              const currentList = cashConfig?.supplier_credits || [];
              const updated = currentList.filter(item => item.id !== id);
              await updateSupplierCredits(updated);
            } else {
              const currentList = cashConfig?.supplier_cheques || [];
              const updated = currentList.filter(item => item.id !== id);
              await updateSupplierCheques(updated);
            }
          }
        }
      ]
    );
  };

  const handleConfirmSupplierPayment = async (id: string, type: 'Credit' | 'Cheque') => {
    const todayStr = new Date().toLocaleDateString('en-CA');
    const selectedAcc = supplierPaymentAccount;

    if (type === 'Credit') {
      const currentList = cashConfig?.supplier_credits || [];
      const item = currentList.find(i => i.id === id);
      if (!item) return;

      const updated = currentList.map(i => {
        if (i.id === id) {
          return {
            ...i,
            is_paid: true,
            paid_date: todayStr,
            paid_account: selectedAcc
          };
        }
        return i;
      });

      await updateSupplierCredits(updated);
      
      // Log cash transaction to reduce cash
      await addCashTransaction(
        todayStr,
        'purchase',
        selectedAcc,
        item.amount,
        'Supplier Payment',
        `[Supplier Payment] ${item.supplier_name} (Bill #${item.bill_number})`
      );
    } else {
      const currentList = cashConfig?.supplier_cheques || [];
      const item = currentList.find(i => i.id === id);
      if (!item) return;

      const updated = currentList.map(i => {
        if (i.id === id) {
          return {
            ...i,
            is_cleared: true,
            cleared_date: todayStr,
            cleared_account: selectedAcc
          };
        }
        return i;
      });

      await updateSupplierCheques(updated);

      // Log cash transaction to reduce cash
      await addCashTransaction(
        todayStr,
        'purchase',
        selectedAcc,
        item.amount,
        'Supplier Payment',
        `[Supplier Cheque Cleared] ${item.supplier_name} (Cheque #${item.cheque_number})`
      );
    }

    setActiveSupplierPayId(null);
    setSupplierPaymentAccount('cash_on_hand');
  };

  const getFilteredCustomers = () => {
    let customers = activeTab === 'Credit' ? creditCustomers : chequeCustomers;

    // Filter out fully cleared customers if showCleared is false
    if (!showCleared) {
      customers = customers.filter((c) => c.totalValue > 0);
    }

    if (!searchQuery.trim()) return customers;

    const query = searchQuery.toLowerCase();
    return customers.filter(
      (c) =>
        c.customerName.toLowerCase().includes(query) ||
        c.routeName.toLowerCase().includes(query)
    );
  };

  const getFilteredSupplierItems = () => {
    if (supplierActiveTab === 'Credit') {
      let credits = cashConfig?.supplier_credits || [];
      if (!showCleared) {
        credits = credits.filter(c => !c.is_paid);
      }
      if (!supplierSearchQuery.trim()) return credits;
      const q = supplierSearchQuery.toLowerCase();
      return credits.filter(c => 
        c.supplier_name.toLowerCase().includes(q) || 
        (c.bill_number && c.bill_number.toLowerCase().includes(q))
      );
    } else {
      let cheques = cashConfig?.supplier_cheques || [];
      if (!showCleared) {
        cheques = cheques.filter(c => !c.is_cleared);
      }
      if (!supplierSearchQuery.trim()) return cheques;
      const q = supplierSearchQuery.toLowerCase();
      return cheques.filter(c => 
        c.supplier_name.toLowerCase().includes(q) || 
        (c.cheque_number && c.cheque_number.toLowerCase().includes(q))
      );
    }
  };

  const getSupplierStats = () => {
    const credits = cashConfig?.supplier_credits || [];
    const cheques = cashConfig?.supplier_cheques || [];

    const unpaidCredits = credits.filter(c => !c.is_paid);
    const unclearedCheques = cheques.filter(c => !c.is_cleared);

    const totalUnpaidAmount = unpaidCredits.reduce((sum, c) => sum + c.amount, 0);
    const totalUnclearedAmount = unclearedCheques.reduce((sum, c) => sum + c.amount, 0);

    return {
      unpaidCreditsCount: unpaidCredits.length,
      totalUnpaidAmount,
      unclearedChequesCount: unclearedCheques.length,
      totalUnclearedAmount
    };
  };

  const handleSavePayment = (billNumber: string, originalAmount: number, currentPaid: number) => {
    const amt = parseFloat(paymentAmountInput);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive number.');
      return;
    }

    const remaining = originalAmount - currentPaid;
    if (amt > remaining) {
      Alert.alert('Amount Exceeds', `Payment cannot exceed the remaining balance of Rs. ${remaining.toFixed(2)}`);
      return;
    }

    // Visual confirmation on the save button, then hide editor
    markClicked(billNumber + '_save_payment');
    setTimeout(() => {
      setActivePaymentEditBillNum(null);
      setPaymentAmountInput('');
    }, 120);

    // updateBillOverride with chosen cash account
    const newPaid = currentPaid + amt;
    const isFullyPaid = Math.abs(originalAmount - newPaid) < 0.01;
    updateBillOverride(billNumber, { paidAmount: newPaid, isFullyPaid }, paymentAccount);
  };

  const handleFinishCredit = (billNumber: string, originalAmount: number, customerName: string) => {
    const accountNames = [
      cashConfig?.cash_on_hand_name || 'Cash on Hand',
      cashConfig?.bank_1_name || 'Bank Account 1',
      cashConfig?.bank_2_name || 'Bank Account 2',
      cashConfig?.ac_account_name || 'A/C Account',
    ];
    const accountKeys: Array<'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account'> =
      ['cash_on_hand', 'bank_1', 'bank_2', 'ac_account'];

    Alert.alert(
      `Receive Full Payment`,
      `Mark full payment for ${customerName}\nBill #${billNumber}  |  Rs. ${originalAmount.toLocaleString()}\n\nWhich account did the money come into?`,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => setClickedButtons(prev => ({ ...prev, [billNumber + '_finish']: false })) },
        ...accountNames.map((name, i) => ({
          text: name,
          onPress: () => {
            markClicked(billNumber + '_finish');
            updateBillOverride(billNumber, { isFullyPaid: true, paidAmount: originalAmount }, accountKeys[i]);
          },
        })),
      ]
    );
  };

  const handleSaveChequeDate = (billNumber: string) => {
    if (!dateInput.trim()) {
      Alert.alert('Invalid Date', 'Date cannot be empty.');
      return;
    }

    // Close and reset editor state FIRST — instant UI feedback
    setActiveDateEditBillNum(null);
    setDateInput('');

    // updateBillOverride is now instant — persists/syncs in background
    updateBillOverride(billNumber, {
      chequeDate: dateInput,
    });
  };

  const handleConfirmCheque = (billNumber: string, billAmount: number) => {
    Alert.alert(
      'Confirm Cheque Cleared',
      'Mark this cheque as cleared/confirmed?',
      [
        { 
          text: 'Cancel', 
          style: 'cancel',
          onPress: () => {
            setClickedButtons(prev => ({ ...prev, [billNumber + '_confirm']: false }));
          }
        },
        {
          text: 'Confirm',
          onPress: () => {
            markClicked(billNumber + '_confirm');
            updateBillOverride(billNumber, {
              isConfirmed: true,
              paidAmount: billAmount,
              isFullyPaid: true,
            });
          },
        },
      ]
    );
  };

  const renderSupplierItem = ({ item }: { item: SupplierCredit | SupplierCheque }) => {
    const isCredit = supplierActiveTab === 'Credit';
    
    const isFinished = isCredit ? (item as SupplierCredit).is_paid : (item as SupplierCheque).is_cleared;
    const itemDate = isCredit ? (item as SupplierCredit).due_date : (item as SupplierCheque).cheque_date;
    const itemCode = isCredit ? (item as SupplierCredit).bill_number : (item as SupplierCheque).cheque_number;
    
    const daysRemaining = (() => {
      if (!itemDate) return 0;
      try {
        const parts = itemDate.split('-');
        if (parts.length !== 3) return 0;
        const target = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        const today = new Date();
        target.setHours(0,0,0,0);
        today.setHours(0,0,0,0);
        const diff = target.getTime() - today.getTime();
        return Math.round(diff / (1000 * 60 * 60 * 24));
      } catch (e) {
        return 0;
      }
    })();

    const dateDisplay = itemDate && itemDate.length >= 10 ? itemDate.substring(5) : itemDate;
    
    let statusText = '';
    let statusColor = '';
    let statusBg = '';
    
    if (isFinished) {
      statusText = isCredit ? 'Paid' : 'Cleared';
      statusColor = theme.colors.green;
      statusBg = theme.colors.greenBg;
    } else if (daysRemaining < 0) {
      statusText = isCredit ? `Overdue (due: ${dateDisplay})` : `Overdue (cheque: ${dateDisplay})`;
      statusColor = theme.colors.red;
      statusBg = theme.colors.redBg;
    } else if (daysRemaining === 0) {
      statusText = 'Due Today';
      statusColor = theme.colors.orange;
      statusBg = '#fff3e8';
    } else {
      statusText = isCredit ? `Due in ${daysRemaining}d (due: ${dateDisplay})` : `Pending (cheque: ${dateDisplay})`;
      statusColor = isCredit ? theme.colors.blue : theme.colors.orange;
      statusBg = isCredit ? theme.colors.blueBg : theme.colors.orangeBg;
    }

    const isPaying = activeSupplierPayId === item.id;

    return (
      <MotiView
        from={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'timing', duration: 250 }}
        style={styles.supplierCard}
      >
        <View style={styles.supplierRow}>
          <View style={styles.supplierInfo}>
            <Text style={styles.supplierName}>{item.supplier_name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 }}>
              <Text style={styles.supplierCodeLabel}>
                {isCredit ? 'Bill #' : 'Cheque #'}{itemCode}
              </Text>
              <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
                <Text style={[styles.statusBadgeText, { color: statusColor }]}>{statusText}</Text>
              </View>
            </View>
          </View>
          <View style={styles.supplierRight}>
            <Text style={styles.supplierAmount}>
              Rs. {item.amount.toLocaleString('en-IN')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4, alignItems: 'center' }}>
              {!isFinished && !isPaying && (
                <TouchableOpacity
                  style={[styles.payButtonSmall, { backgroundColor: isCredit ? theme.colors.blue : theme.colors.orange }]}
                  onPress={() => {
                    setActiveSupplierPayId(item.id);
                    setSupplierPaymentAccount('cash_on_hand');
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.payButtonSmallText}>
                    {isCredit ? 'Pay' : 'Clear'}
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => handleDeleteSupplierItem(item.id, supplierActiveTab)}
                style={styles.deleteSupplierBtn}
              >
                <X size={16} color={theme.colors.red} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {isPaying && (
          <MotiView
            from={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            style={styles.supplierPaySection}
          >
            <Text style={styles.paySectionTitle}>Draw payment from:</Text>
            <View style={styles.accountPillRow}>
              {[
                { key: 'cash_on_hand', label: cashConfig?.cash_on_hand_name || 'Cash Wallet' },
                { key: 'bank_1', label: cashConfig?.bank_1_name || 'BOC Bank' },
                { key: 'bank_2', label: cashConfig?.bank_2_name || 'Sampath Bank' },
                { key: 'ac_account', label: cashConfig?.ac_account_name || 'A/C Account' }
              ].map(({ key, label }) => (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.accountPill,
                    supplierPaymentAccount === key && styles.accountPillActive,
                  ]}
                  onPress={() => setSupplierPaymentAccount(key as any)}
                >
                  <Text style={[
                    styles.accountPillText,
                    supplierPaymentAccount === key && styles.accountPillTextActive,
                  ]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.payActionButtons}>
              <TouchableOpacity
                style={[
                  styles.confirmPayBtn,
                  { backgroundColor: clickedButtons[item.id + '_confirm'] ? '#22c55e' : theme.colors.green }
                ]}
                disabled={clickedButtons[item.id + '_confirm']}
                onPress={() => {
                  markClicked(item.id + '_confirm');
                  handleConfirmSupplierPayment(item.id, supplierActiveTab);
                }}
              >
                <Text style={styles.confirmPayBtnText}>Confirm</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cancelPayBtn}
                onPress={() => setActiveSupplierPayId(null)}
              >
                <Text style={styles.cancelPayBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </MotiView>
        )}
      </MotiView>
    );
  };

  const filteredData = getFilteredCustomers();
  const filteredSuppliers = getFilteredSupplierItems();
  const supplierStats = getSupplierStats();

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.blue} />
          <Text style={styles.loadingText}>Loading Credit Records...</Text>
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
          <Text style={styles.headerTitle}>Credit Management</Text>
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft color={theme.colors.text} size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Credit Management</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* ── Offline Sync Banner ── */}
      {pendingSyncCount > 0 && (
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
              {isSyncing
                ? 'Syncing offline payments with database...'
                : `⚠️ Offline payments pending: ${pendingSyncCount} changes. Tap to Sync.`}
            </Text>
          </TouchableOpacity>
        </MotiView>
      )}

      {/* ── Segment Selector ── */}
      <View style={styles.segmentContainer}>
        <TouchableOpacity
          style={[styles.segmentButton, userCategory === 'Customers' && styles.activeSegmentButton]}
          onPress={() => setUserCategory('Customers')}
          activeOpacity={0.8}
        >
          <Text style={[styles.segmentButtonText, userCategory === 'Customers' && styles.activeSegmentButtonText]}>
            Customers (Receivable)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentButton, userCategory === 'Suppliers' && styles.activeSegmentButton]}
          onPress={() => setUserCategory('Suppliers')}
          activeOpacity={0.8}
        >
          <Text style={[styles.segmentButtonText, userCategory === 'Suppliers' && styles.activeSegmentButtonText]}>
            Suppliers (Payable)
          </Text>
        </TouchableOpacity>
      </View>

      {userCategory === 'Customers' ? (
        <FlatList
        data={filteredData}
        keyExtractor={(item) => item.customerId}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            {/* ── Summary Tiles ── */}
            <View style={styles.tilesContainer}>
              {/* Credit Tile */}
              <MotiView
                from={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'timing', duration: 250 }}
                style={[styles.tile, activeTab === 'Credit' && styles.activeTileBorder]}
              >
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => {
                    setActiveTab('Credit');
                    setExpandedCustomerId(null);
                  }}
                  style={styles.tileInner}
                >
                  <View style={[styles.iconContainer, { backgroundColor: theme.colors.blueBg }]}>
                    <CreditCard color={theme.colors.blue} size={20} />
                  </View>
                  <Text style={styles.tileLabel}>Pending Credit</Text>
                  <Text style={[styles.tileValue, { color: theme.colors.blue }]}>
                    Rs. {((creditSummary?.totalValue || 0) / 1000).toFixed(1)}k
                  </Text>
                  <Text style={styles.tileSub}>
                    {creditSummary?.count || 0} customers outstanding
                  </Text>
                  <Text style={[styles.tileSub, { color: theme.colors.red, marginTop: 2, fontFamily: 'Inter_600SemiBold' }]}>
                    Rs. {((creditSummary?.overdueValue || 0) / 1000).toFixed(1)}k overdue
                  </Text>
                </TouchableOpacity>
              </MotiView>

              {/* Cheque Tile */}
              <MotiView
                from={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'timing', duration: 250, delay: 50 }}
                style={[styles.tile, activeTab === 'Cheque' && styles.activeTileBorder]}
              >
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => {
                    setActiveTab('Cheque');
                    setExpandedCustomerId(null);
                  }}
                  style={styles.tileInner}
                >
                  <View style={[styles.iconContainer, { backgroundColor: theme.colors.orangeBg }]}>
                    <Banknote color={theme.colors.orange} size={20} />
                  </View>
                  <Text style={styles.tileLabel}>Pending Cheques</Text>
                  <Text style={[styles.tileValue, { color: theme.colors.orange }]}>
                    Rs. {((chequeSummary?.totalValue || 0) / 1000).toFixed(1)}k
                  </Text>
                  <Text style={styles.tileSub}>
                    {chequeSummary?.count || 0} cheques pending
                  </Text>
                </TouchableOpacity>
              </MotiView>
            </View>

            {/* ── Tab Selector, Search, Cleared Toggle ── */}
            <View style={styles.searchAndTabContainer}>
              <View style={styles.tabsRow}>
                <TouchableOpacity
                  style={[styles.tabButton, activeTab === 'Credit' && styles.activeTabButton]}
                  onPress={() => {
                    setActiveTab('Credit');
                    setExpandedCustomerId(null);
                  }}
                >
                  <Text style={[styles.tabButtonText, activeTab === 'Credit' && styles.activeTabButtonText]}>
                    Credit Bills
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.tabButton, activeTab === 'Cheque' && styles.activeTabButton]}
                  onPress={() => {
                    setActiveTab('Cheque');
                    setExpandedCustomerId(null);
                  }}
                >
                  <Text style={[styles.tabButtonText, activeTab === 'Cheque' && styles.activeTabButtonText]}>
                    Cheque Bills
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.searchBar}>
                <Search color={theme.colors.textSecondary} size={20} style={styles.searchIcon} />
                <TextInput
                  placeholder={`Search ${activeTab.toLowerCase()} customers or routes...`}
                  placeholderTextColor={theme.colors.textSecondary}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  style={styles.searchInput}
                />
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Show Cleared / Paid Bills</Text>
                <Switch
                  value={showCleared}
                  onValueChange={setShowCleared}
                  trackColor={{ false: theme.colors.border, true: theme.colors.blueBg }}
                  thumbColor={showCleared ? theme.colors.blue : '#f4f3f4'}
                />
              </View>
            </View>

            <Text style={styles.sectionTitle}>
              {activeTab} Customers ({filteredData.length})
            </Text>
          </>
        }
        renderItem={({ item, index }) => {
          const isExpanded = expandedCustomerId === item.customerId;
          
          let cardHighlightStyle: any = null;

          if (activeTab === 'Credit') {
            const pendingBills = item.bills.filter((b: any) => !b.isFullyPaid);
            let maxAge = 0;
            for (const b of pendingBills) {
              const age = getBillAgeInDays(b.date);
              if (age > maxAge) maxAge = age;
            }

            if (maxAge > 30) {
              cardHighlightStyle = {
                borderColor: theme.colors.red,
                backgroundColor: theme.colors.redBg,
              };
            } else if (maxAge > 21) {
              cardHighlightStyle = {
                borderColor: theme.colors.orange,
                backgroundColor: theme.colors.orangeBg,
              };
            }
          }

          return (
            <MotiView
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 250, delay: Math.min(index * 30, 300) }}
              style={[styles.customerCard, isExpanded && styles.expandedCustomerCard, cardHighlightStyle]}
            >
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => toggleExpandCustomer(item.customerId)}
                style={styles.cardHeader}
              >
                <View style={styles.cardHeaderLeft}>
                  <View style={[styles.avatar, { backgroundColor: activeTab === 'Credit' ? theme.colors.blueBg : theme.colors.orangeBg }]}>
                    <Users color={activeTab === 'Credit' ? theme.colors.blue : theme.colors.orange} size={20} />
                  </View>
                  <View style={styles.customerInfo}>
                    <Text style={styles.customerName}>{item.customerName}</Text>
                    <View style={styles.routeRow}>
                      <MapPin size={12} color={theme.colors.textSecondary} />
                      <Text style={styles.routeName}>{item.routeName}</Text>
                    </View>
                    {customerPhones[item.customerId] ? (
                      <View style={styles.phoneRow}>
                        <Phone size={12} color={theme.colors.textSecondary} />
                        <Text style={styles.phoneText}>{customerPhones[item.customerId]}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <View style={styles.cardHeaderRight}>
                  <Text style={[styles.totalValueText, { color: activeTab === 'Credit' ? theme.colors.blue : theme.colors.orange }]}>
                    Rs. {item.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <View style={styles.chevronContainer}>
                    {isExpanded ? (
                      <ChevronUp color={theme.colors.textSecondary} size={18} />
                    ) : (
                      <ChevronDown color={theme.colors.textSecondary} size={18} />
                    )}
                  </View>
                </View>
              </TouchableOpacity>

              {isExpanded && (
                <MotiView
                  from={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  transition={{ type: 'timing', duration: 200 }}
                  style={styles.billsListContainer}
                >
                  <View style={styles.divider} />
                  <Text style={styles.billsHeader}>INVOICES & TRANSACTIONS</Text>
                  {item.bills.map((bill: any, idx: number) => {
                    // Skip cleared bills if showCleared is false
                    if (!showCleared && (bill.isFullyPaid || bill.isConfirmed)) {
                      return null;
                    }

                    const isCredit = activeTab === 'Credit';
                    return (
                      <View key={bill.billNumber + idx} style={[styles.billItemCard, (bill.isFullyPaid || bill.isConfirmed) && styles.clearedBillItem]}>
                        <View style={styles.billItemHeader}>
                          <View style={styles.billItemHeaderLeft}>
                            <Receipt size={14} color={theme.colors.textSecondary} />
                            <Text style={styles.billNumberText}>No: {bill.billNumber}</Text>
                          </View>
                          {bill.isFullyPaid || bill.isConfirmed ? (
                            <View style={styles.clearedBadge}>
                              <CheckCircle2 size={12} color={theme.colors.green} />
                              <Text style={styles.clearedText}>Cleared</Text>
                            </View>
                          ) : (
                            <View style={styles.pendingBadge}>
                              <Text style={styles.pendingText}>Pending</Text>
                            </View>
                          )}
                        </View>

                        <View style={styles.billDetailsRow}>
                          <View style={styles.billDetailCol}>
                            <Text style={styles.detailLabel}>Invoice Date</Text>
                            <View style={styles.iconTextRow}>
                              <Calendar size={12} color={theme.colors.textSecondary} />
                              <Text style={styles.detailValue}>{bill.date}</Text>
                            </View>
                          </View>
                          
                          <View style={styles.billDetailCol}>
                            <Text style={styles.detailLabel}>Total Amount</Text>
                            <Text style={styles.detailValueBold}>
                              Rs. {bill.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </Text>
                          </View>
                        </View>

                        {/* ── Credit Specific Payments UI ── */}
                        {isCredit && (
                          <View style={styles.creditStatsContainer}>
                            <View style={styles.progressBarBg}>
                              <View 
                                style={[
                                  styles.progressBarFill, 
                                  { width: `${Math.min(100, (bill.paidAmount / bill.amount) * 100)}%` }
                                ]} 
                              />
                            </View>
                            <View style={styles.statsTextRow}>
                              <Text style={styles.statsText}>Paid: Rs. {bill.paidAmount.toLocaleString()}</Text>
                              <Text style={[styles.statsText, { fontFamily: 'Inter_600SemiBold', color: theme.colors.blue }]}>
                                Remaining: Rs. {bill.remainingAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </Text>
                            </View>

                            <View style={styles.creditActionsRow}>
                              {bill.isFullyPaid ? (
                                <View style={[styles.finishButton, { backgroundColor: theme.colors.green, borderColor: theme.colors.green, opacity: 0.9 }]}>
                                  <Check size={14} color="#ffffff" style={{ marginRight: 4 }} />
                                  <Text style={[styles.finishButtonText, { color: '#ffffff' }]}>
                                    Finish Credit (Paid)
                                  </Text>
                                </View>
                              ) : (
                                <View style={{ flex: 1 }}>
                                  <View style={{ flexDirection: 'row', justifyContent: 'flex-start' }}>
                                    <TouchableOpacity
                                      style={[
                                        styles.payButton, 
                                        (clickedButtons[bill.billNumber + '_pay'] || activePaymentEditBillNum === bill.billNumber) && { backgroundColor: theme.colors.green }
                                      ]}
                                      disabled={clickedButtons[bill.billNumber + '_pay'] || activePaymentEditBillNum === bill.billNumber}
                                      onPress={() => {
                                        setClickedButtons(prev => ({ ...prev, [bill.billNumber + '_pay']: true }));
                                        setActivePaymentEditBillNum(bill.billNumber);
                                        setPaymentAmountInput('');
                                      }}
                                    >
                                      <Plus size={14} color="#ffffff" style={{ marginRight: 4 }} />
                                      <Text style={styles.payButtonText}>Pay Partial</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                      style={[
                                        styles.finishButton,
                                        clickedButtons[bill.billNumber + '_finish'] && { backgroundColor: theme.colors.green, borderColor: theme.colors.green }
                                      ]}
                                      disabled={clickedButtons[bill.billNumber + '_finish']}
                                      onPress={() => {
                                        markClicked(bill.billNumber + '_finish');
                                        handleFinishCredit(bill.billNumber, bill.amount, item.customerName);
                                      }}
                                    >
                                      <Check 
                                        size={14} 
                                        color={clickedButtons[bill.billNumber + '_finish'] ? '#ffffff' : theme.colors.green} 
                                        style={{ marginRight: 4 }} 
                                      />
                                      <Text style={[styles.finishButtonText, clickedButtons[bill.billNumber + '_finish'] && { color: '#ffffff' }]}>
                                        Finish Credit
                                      </Text>
                                    </TouchableOpacity>
                                  </View>

                                  {activePaymentEditBillNum === bill.billNumber && (
                                    <View style={{ marginTop: 8 }}>
                                      {/* Customer name label */}
                                      <Text style={styles.paymentCustomerLabel}>
                                        Receiving from: <Text style={{ color: theme.colors.blue }}>{item.customerName}</Text>
                                      </Text>

                                      {/* Account selector pills */}
                                      <View style={styles.accountPillRow}>
                                        {([
                                          { key: 'cash_on_hand', label: cashConfig?.cash_on_hand_name || 'Cash' },
                                          { key: 'bank_1',       label: cashConfig?.bank_1_name || 'Bank 1' },
                                          { key: 'bank_2',       label: cashConfig?.bank_2_name || 'Bank 2' },
                                          { key: 'ac_account',   label: cashConfig?.ac_account_name || 'A/C' },
                                        ] as const).map(({ key, label }) => (
                                          <TouchableOpacity
                                            key={key}
                                            style={[
                                              styles.accountPill,
                                              paymentAccount === key && styles.accountPillActive,
                                            ]}
                                            onPress={() => setPaymentAccount(key)}
                                          >
                                            <Text style={[
                                              styles.accountPillText,
                                              paymentAccount === key && styles.accountPillTextActive,
                                            ]}>
                                              {label}
                                            </Text>
                                          </TouchableOpacity>
                                        ))}
                                      </View>

                                      {/* Amount input + confirm/cancel */}
                                      <View style={styles.inlineEditRow}>
                                        <TextInput
                                          placeholder="Payment Amount"
                                          placeholderTextColor={theme.colors.textSecondary}
                                          keyboardType="numeric"
                                          value={paymentAmountInput}
                                          onChangeText={setPaymentAmountInput}
                                          style={styles.paymentInput}
                                          autoFocus
                                        />
                                        <TouchableOpacity
                                          style={[
                                            styles.actionIconButton, 
                                            { backgroundColor: clickedButtons[bill.billNumber + '_save_payment'] ? '#22c55e' : theme.colors.green },
                                          ]}
                                          disabled={clickedButtons[bill.billNumber + '_save_payment']}
                                          onPress={() => handleSavePayment(bill.billNumber, bill.amount, bill.paidAmount)}
                                        >
                                          <Check size={16} color="#ffffff" />
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                          style={[styles.actionIconButton, { backgroundColor: theme.colors.red }]}
                                          onPress={() => {
                                            setActivePaymentEditBillNum(null);
                                            setPaymentAmountInput('');
                                            setPaymentAccount('cash_on_hand');
                                            setClickedButtons(prev => ({ ...prev, [bill.billNumber + '_pay']: false }));
                                          }}
                                        >
                                          <X size={16} color="#ffffff" />
                                        </TouchableOpacity>
                                      </View>
                                    </View>
                                  )}
                                </View>
                              )}
                            </View>
                          </View>
                        )}

                        {/* ── Cheque Specific Date & Clearance UI ── */}
                        {!isCredit && (
                          <View style={styles.chequeContainer}>
                            <View style={styles.chequeDateRow}>
                              <Text style={styles.detailLabel}>Cheque Date</Text>
                              <View style={styles.dateDisplayRow}>
                                <Text style={styles.chequeDateText}>
                                  {bill.chequeDate && bill.chequeDate.length >= 10 
                                    ? `Cheque: ${bill.chequeDate.substring(5)}` 
                                    : bill.chequeDate || 'Not Set'}
                                </Text>
                                {!bill.isConfirmed && (
                                  <TouchableOpacity
                                    onPress={() => {
                                      setActiveDateEditBillNum(bill.billNumber);
                                      setDateInput(bill.chequeDate || new Date().toLocaleDateString('en-CA'));
                                      setCustomerDatePickerVisible(true);
                                    }}
                                    style={styles.pencilButton}
                                    activeOpacity={0.7}
                                  >
                                    <Edit2 size={12} color={theme.colors.textSecondary} />
                                  </TouchableOpacity>
                                )}
                              </View>
                            </View>

                            {bill.isConfirmed ? (
                              <View
                                style={[
                                  styles.confirmChequeButton,
                                  { backgroundColor: theme.colors.green }
                                ]}
                              >
                                <CheckCircle2 size={14} color="#ffffff" style={{ marginRight: 6 }} />
                                <Text style={styles.confirmChequeButtonText}>Confirm Cleared (Cleared)</Text>
                              </View>
                            ) : (
                              <TouchableOpacity
                                style={[
                                  styles.confirmChequeButton,
                                  clickedButtons[bill.billNumber + '_confirm'] && { backgroundColor: theme.colors.green }
                                ]}
                                disabled={clickedButtons[bill.billNumber + '_confirm']}
                                onPress={() => {
                                  setClickedButtons(prev => ({ ...prev, [bill.billNumber + '_confirm']: true }));
                                  handleConfirmCheque(bill.billNumber, bill.amount);
                                }}
                              >
                                <CheckCircle2 size={14} color="#ffffff" style={{ marginRight: 6 }} />
                                <Text style={styles.confirmChequeButtonText}>Confirm Cleared</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </MotiView>
              )}
            </MotiView>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No customers found matching the criteria.</Text>
          </View>
        }
      />
      ) : (
        <FlatList
          data={filteredSuppliers}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <>
              {/* ── Supplier Summary Tiles ── */}
              <View style={styles.tilesContainer}>
                {/* Supplier Credit Tile */}
                <MotiView
                  from={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'timing', duration: 250 }}
                  style={[styles.tile, supplierActiveTab === 'Credit' && styles.activeTileBorder]}
                >
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => {
                      setSupplierActiveTab('Credit');
                      setActiveSupplierPayId(null);
                    }}
                    style={styles.tileInner}
                  >
                    <View style={[styles.iconContainer, { backgroundColor: theme.colors.blueBg }]}>
                      <CreditCard color={theme.colors.blue} size={20} />
                    </View>
                    <Text style={styles.tileLabel}>Supplier Credit</Text>
                    <Text style={[styles.tileValue, { color: theme.colors.blue }]}>
                      Rs. {((supplierStats.totalUnpaidAmount || 0) / 1000).toFixed(1)}k
                    </Text>
                    <Text style={styles.tileSub}>
                      {supplierStats.unpaidCreditsCount} bills outstanding
                    </Text>
                  </TouchableOpacity>
                </MotiView>

                {/* Supplier Cheques Tile */}
                <MotiView
                  from={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'timing', duration: 250, delay: 50 }}
                  style={[styles.tile, supplierActiveTab === 'Cheque' && styles.activeTileBorder]}
                >
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => {
                      setSupplierActiveTab('Cheque');
                      setActiveSupplierPayId(null);
                    }}
                    style={styles.tileInner}
                  >
                    <View style={[styles.iconContainer, { backgroundColor: theme.colors.orangeBg }]}>
                      <Banknote color={theme.colors.orange} size={20} />
                    </View>
                    <Text style={styles.tileLabel}>Cheques Given</Text>
                    <Text style={[styles.tileValue, { color: theme.colors.orange }]}>
                      Rs. {((supplierStats.totalUnclearedAmount || 0) / 1000).toFixed(1)}k
                    </Text>
                    <Text style={styles.tileSub}>
                      {supplierStats.unclearedChequesCount} cheques pending
                    </Text>
                  </TouchableOpacity>
                </MotiView>
              </View>

              {/* ── Sub-tabs, Search, Cleared Toggle ── */}
              <View style={styles.searchAndTabContainer}>
                <View style={styles.tabsRow}>
                  <TouchableOpacity
                    style={[styles.tabButton, supplierActiveTab === 'Credit' && styles.activeTabButton]}
                    onPress={() => {
                      setSupplierActiveTab('Credit');
                      setActiveSupplierPayId(null);
                    }}
                  >
                    <Text style={[styles.tabButtonText, supplierActiveTab === 'Credit' && styles.activeTabButtonText]}>
                      Credit Bills
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.tabButton, supplierActiveTab === 'Cheque' && styles.activeTabButton]}
                    onPress={() => {
                      setSupplierActiveTab('Cheque');
                      setActiveSupplierPayId(null);
                    }}
                  >
                    <Text style={[styles.tabButtonText, supplierActiveTab === 'Cheque' && styles.activeTabButtonText]}>
                      Cheques Given
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Record Purchase / Cheque Action */}
                <TouchableOpacity
                  style={[styles.addSupplierButton, { backgroundColor: supplierActiveTab === 'Credit' ? theme.colors.blue : theme.colors.orange }]}
                  onPress={() => setAddSupplierModalVisible(true)}
                  activeOpacity={0.8}
                >
                  <Plus size={16} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.addSupplierButtonText}>
                    {supplierActiveTab === 'Credit' ? 'Record Credit Bill' : 'Record Given Cheque'}
                  </Text>
                </TouchableOpacity>

                {/* Search Input */}
                <View style={styles.searchBar}>
                  <Search color={theme.colors.textSecondary} size={20} style={styles.searchIcon} />
                  <TextInput
                    placeholder={`Search ${supplierActiveTab.toLowerCase()} suppliers...`}
                    placeholderTextColor={theme.colors.textSecondary}
                    value={supplierSearchQuery}
                    onChangeText={setSupplierSearchQuery}
                    style={styles.searchInput}
                  />
                  {supplierSearchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSupplierSearchQuery('')}>
                      <X size={16} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Cleared Toggle */}
                <View style={styles.toggleRow}>
                  <Text style={styles.toggleLabel}>Show paid/cleared accounts</Text>
                  <Switch
                    value={showCleared}
                    onValueChange={setShowCleared}
                    trackColor={{ false: theme.colors.border, true: theme.colors.blueBg }}
                    thumbColor={showCleared ? theme.colors.blue : '#f4f3f4'}
                  />
                </View>
              </View>

              <Text style={styles.sectionTitle}>
                {supplierActiveTab === 'Credit' ? 'Supplier Credits' : 'Cheques Given'} ({filteredSuppliers.length})
              </Text>
            </>
          }
          renderItem={renderSupplierItem}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No records found matching the criteria.</Text>
            </View>
          }
        />
      )}

      {/* ── Add Supplier Credit / Cheque Modal ── */}
      <Modal
        visible={addSupplierModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setAddSupplierModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <MotiView
            from={{ scale: 0.92, opacity: 0, translateY: 30 }}
            animate={{ scale: 1, opacity: 1, translateY: 0 }}
            transition={{ type: 'spring', damping: 22, stiffness: 200 }}
            style={styles.supplierModalCard}
          >
            {/* Accent Header */}
            <View style={[
              styles.supplierModalHeader,
              { backgroundColor: supplierActiveTab === 'Credit' ? theme.colors.blue : theme.colors.orange }
            ]}>
              <View>
                <Text style={styles.supplierModalHeaderLabel}>
                  {supplierActiveTab === 'Credit' ? 'SUPPLIER PAYABLE' : 'CHEQUE GIVEN'}
                </Text>
                <Text style={styles.supplierModalHeaderTitle}>
                  {supplierActiveTab === 'Credit' ? 'Record Credit Bill' : 'Record Given Cheque'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setAddSupplierModalVisible(false)}
                style={styles.supplierModalCloseBtn}
                activeOpacity={0.7}
              >
                <X size={20} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Form Body */}
            <View style={styles.supplierModalBody}>

              {/* Supplier Name */}
              <View style={styles.formFieldGroup}>
                <Text style={styles.formFieldLabel}>Supplier Name</Text>
                <TextInput
                  style={styles.formFieldInput}
                  placeholder="e.g. Distributor ABC"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={newSupplierName}
                  onChangeText={setNewSupplierName}
                  autoCapitalize="words"
                />
              </View>

              {/* Bill / Cheque Number */}
              <View style={styles.formFieldGroup}>
                <Text style={styles.formFieldLabel}>
                  {supplierActiveTab === 'Credit' ? 'Bill Number' : 'Cheque Number'}
                </Text>
                <TextInput
                  style={styles.formFieldInput}
                  placeholder={supplierActiveTab === 'Credit' ? 'e.g. BILL-001' : 'e.g. CHQ-2001'}
                  placeholderTextColor={theme.colors.textSecondary}
                  value={newSupplierBillNum}
                  onChangeText={setNewSupplierBillNum}
                  autoCapitalize="characters"
                />
              </View>

              {/* Amount */}
              <View style={styles.formFieldGroup}>
                <Text style={styles.formFieldLabel}>Amount (Rs.)</Text>
                <View style={styles.formAmountRow}>
                  <View style={[
                    styles.formAmountPrefix,
                    { backgroundColor: supplierActiveTab === 'Credit' ? theme.colors.blueBg : theme.colors.orangeBg }
                  ]}>
                    <Text style={[
                      styles.formAmountPrefixText,
                      { color: supplierActiveTab === 'Credit' ? theme.colors.blue : theme.colors.orange }
                    ]}>Rs.</Text>
                  </View>
                  <TextInput
                    style={styles.formAmountInput}
                    placeholder="0.00"
                    placeholderTextColor={theme.colors.textSecondary}
                    keyboardType="numeric"
                    value={newSupplierAmount}
                    onChangeText={setNewSupplierAmount}
                  />
                </View>
              </View>

              {/* Date */}
              <View style={styles.formFieldGroup}>
                <Text style={styles.formFieldLabel}>
                  {supplierActiveTab === 'Credit' ? 'Due Date' : 'Cheque Date'}
                </Text>
                <TouchableOpacity
                  style={styles.formDateButton}
                  onPress={() => setSupplierDatePickerVisible(true)}
                  activeOpacity={0.7}
                >
                  <Calendar size={16} color={theme.colors.textSecondary} style={{ marginRight: 8 }} />
                  <Text style={styles.formDateButtonText}>
                    {newSupplierDate
                      ? newSupplierDate
                      : `Select ${supplierActiveTab === 'Credit' ? 'due' : 'cheque'} date`}
                  </Text>
                  <ChevronRight size={14} color={theme.colors.textSecondary} style={{ marginLeft: 'auto' }} />
                </TouchableOpacity>
              </View>

              {/* Submit */}
              <TouchableOpacity
                style={[
                  styles.supplierModalSubmitBtn,
                  { backgroundColor: supplierActiveTab === 'Credit' ? theme.colors.blue : theme.colors.orange }
                ]}
                onPress={handleAddSupplierItem}
                activeOpacity={0.8}
              >
                <Plus size={18} color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={styles.supplierModalSubmitText}>
                  {supplierActiveTab === 'Credit' ? 'Add Credit Bill' : 'Add Cheque Record'}
                </Text>
              </TouchableOpacity>

            </View>
          </MotiView>
        </View>
      </Modal>

      <CustomCalendarModal
        visible={supplierDatePickerVisible}
        onClose={() => setSupplierDatePickerVisible(false)}
        selectedDate={newSupplierDate}
        onSelectDate={(date) => {
          if (date) {
            setNewSupplierDate(date);
          }
          setSupplierDatePickerVisible(false);
        }}
      />

      <CustomCalendarModal
        visible={customerDatePickerVisible}
        onClose={() => {
          setCustomerDatePickerVisible(false);
          setActiveDateEditBillNum(null);
        }}
        selectedDate={dateInput}
        onSelectDate={(date) => {
          if (date && activeDateEditBillNum) {
            updateBillOverride(activeDateEditBillNum, {
              chequeDate: date,
            });
          }
          setCustomerDatePickerVisible(false);
          setActiveDateEditBillNum(null);
        }}
      />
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
    padding: theme.spacing.lg,
  },
  loadingText: {
    marginTop: theme.spacing.md,
    fontFamily: 'Inter_500Medium',
    color: theme.colors.textSecondary,
    fontSize: 15,
  },
  errorText: {
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.red,
    textAlign: 'center',
    fontSize: 16,
    marginBottom: theme.spacing.md,
  },
  retryButton: {
    backgroundColor: theme.colors.blue,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: theme.radius.md,
  },
  retryText: {
    color: '#ffffff',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: 6,
    borderRadius: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.text,
  },
  listContent: {
    padding: theme.spacing.md,
    paddingBottom: 40,
  },
  tilesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  tile: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginHorizontal: 4,
    ...theme.shadows.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  activeTileBorder: {
    borderColor: theme.colors.border,
  },
  tileInner: {
    alignItems: 'flex-start',
  },
  iconContainer: {
    padding: 8,
    borderRadius: theme.radius.sm,
    marginBottom: theme.spacing.sm,
  },
  tileLabel: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  tileValue: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    marginBottom: 2,
  },
  tileSub: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: theme.colors.textSecondary,
  },
  searchAndTabContainer: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.sm,
    padding: 4,
    marginBottom: theme.spacing.md,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: theme.radius.sm - 2,
  },
  activeTabButton: {
    backgroundColor: theme.colors.card,
    ...theme.shadows.sm,
  },
  tabButtonText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: theme.colors.textSecondary,
  },
  activeTabButtonText: {
    color: theme.colors.text,
    fontFamily: 'Inter_600SemiBold',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
    height: 40,
    marginBottom: theme.spacing.sm,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: theme.colors.text,
    paddingVertical: 0,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    paddingHorizontal: 4,
  },
  toggleLabel: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: theme.colors.text,
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    paddingHorizontal: 4,
  },
  customerCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing.sm,
    ...theme.shadows.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  expandedCustomerCard: {
    borderColor: theme.colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customerInfo: {
    marginLeft: theme.spacing.sm,
    marginRight: 12,
    flex: 1,
  },
  customerName: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.text,
    marginBottom: 3,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  routeName: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: theme.colors.textSecondary,
    marginLeft: 4,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  phoneText: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: theme.colors.textSecondary,
    marginLeft: 4,
  },
  cardHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  totalValueText: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
    marginRight: 8,
  },
  chevronContainer: {
    padding: 2,
  },
  billsListContainer: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  billsHeader: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: theme.colors.textSecondary,
    letterSpacing: 1,
    marginBottom: theme.spacing.sm,
  },
  billItemCard: {
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
    borderRadius: theme.radius.sm,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  clearedBillItem: {
    opacity: 0.75,
    backgroundColor: '#f9fafb',
  },
  billItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  billItemHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  billNumberText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.text,
    marginLeft: 6,
  },
  clearedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.greenBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  clearedText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.green,
    marginLeft: 3,
  },
  pendingBadge: {
    backgroundColor: theme.colors.yellowBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  pendingText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.yellow,
  },
  billDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  billDetailCol: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 10,
    fontFamily: 'Inter_500Medium',
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  iconTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailValue: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: theme.colors.text,
    marginLeft: 4,
  },
  detailValueBold: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.text,
  },
  creditStatsContainer: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.sm,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: theme.colors.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.blue,
  },
  statsTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  statsText: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: theme.colors.textSecondary,
  },
  creditActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginTop: 4,
  },
  payButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.blue,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: theme.radius.sm,
    marginRight: theme.spacing.sm,
  },
  payButtonText: {
    color: '#ffffff',
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  finishButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.green,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: theme.radius.sm,
    backgroundColor: 'transparent',
  },
  finishButtonText: {
    color: theme.colors.green,
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  inlineEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  paymentInput: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    height: 32,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: theme.colors.text,
    marginRight: 6,
  },
  actionIconButton: {
    backgroundColor: theme.colors.blue,
    width: 32,
    height: 32,
    borderRadius: theme.radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  chequeContainer: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.sm,
  },
  chequeDateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  inlineDateEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 0.75,
  },
  dateInput: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    height: 32,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: theme.colors.text,
    marginRight: 6,
  },
  dateDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chequeDateText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.text,
    marginRight: 6,
  },
  pencilButton: {
    padding: 4,
  },
  confirmChequeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.orange,
    paddingVertical: 8,
    borderRadius: theme.radius.sm,
  },
  confirmChequeButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Inter_400Regular',
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontSize: 14,
  },
  syncBanner: {
    backgroundColor: theme.colors.orangeBg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  syncBannerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: theme.spacing.md,
  },
  syncBannerText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.orange,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginRight: 8,
  },
  statusBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontFamily: 'Inter_700Bold',
    textTransform: 'uppercase',
  },
  paymentCustomerLabel: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: theme.colors.textSecondary,
    marginBottom: 6,
  },
  accountPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  accountPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  accountPillActive: {
    backgroundColor: theme.colors.blue,
    borderColor: theme.colors.blue,
  },
  accountPillText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.textSecondary,
  },
  accountPillTextActive: {
    color: '#ffffff',
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#e2e8f0',
    marginHorizontal: 16,
    marginVertical: 10,
    borderRadius: theme.radius.md,
    padding: 3,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: theme.radius.sm,
  },
  activeSegmentButton: {
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 1.5,
    elevation: 2,
  },
  segmentButtonText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  activeSegmentButtonText: {
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.text,
  },
  addSupplierButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.blue,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: theme.radius.md,
    marginVertical: theme.spacing.sm,
  },
  addSupplierButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  supplierCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    marginBottom: theme.spacing.md,
  },
  supplierRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  supplierInfo: {
    flex: 1,
  },
  supplierName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: theme.colors.text,
  },
  supplierCodeLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  supplierRight: {
    alignItems: 'flex-end',
  },
  supplierAmount: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: theme.colors.text,
  },
  payButtonSmall: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  payButtonSmallText: {
    color: '#ffffff',
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  deleteSupplierBtn: {
    padding: 4,
    marginLeft: 4,
  },
  supplierPaySection: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 10,
  },
  paySectionTitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: theme.colors.text,
    marginBottom: 6,
  },
  payActionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  confirmPayBtn: {
    flex: 1,
    height: 34,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmPayBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  cancelPayBtn: {
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelPayBtnText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  supplierFormGroup: {
    width: '100%',
    marginBottom: 12,
  },
  // ── Premium Supplier Modal Styles ──────────────────────────────────
  supplierModalCard: {
    width: '100%',
    backgroundColor: theme.colors.card,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 12,
  },
  supplierModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  supplierModalHeaderLabel: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: 'rgba(255,255,255,0.75)',
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  supplierModalHeaderTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: '#ffffff',
  },
  supplierModalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  supplierModalBody: {
    padding: 20,
  },
  formFieldGroup: {
    marginBottom: 16,
  },
  formFieldLabel: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 7,
  },
  formFieldInput: {
    backgroundColor: theme.colors.background,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: theme.colors.text,
  },
  formAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  formAmountPrefix: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    minWidth: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1.5,
    borderRightColor: theme.colors.border,
  },
  formAmountPrefixText: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
  },
  formAmountInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: theme.colors.text,
  },
  formDateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  formDateButtonText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: theme.colors.text,
  },
  supplierModalSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 5,
  },
  supplierModalSubmitText: {
    color: '#ffffff',
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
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
  modalBody: {
    padding: 16,
  },
});
