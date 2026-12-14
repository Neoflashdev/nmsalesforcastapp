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
import { isMissingTable } from '../src/services/dbErrors';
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
import { styles } from '../src/components/credit/styles';
import CustomCalendarModal from '../src/components/credit/CustomCalendarModal';
import AddSupplierModal from '../src/components/credit/AddSupplierModal';
import CustomerList from '../src/components/credit/CustomerList';
import SupplierList from '../src/components/credit/SupplierList';
import { Toast, nextFrame } from '../src/components/ui';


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
    returnedCustomers,
    returnedSummary,
    markChequeReturned,
    undoChequeReturn,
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
  const [activeTab, setActiveTab] = useState<'Credit' | 'Cheque' | 'Return'>('Credit');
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

  // Feedback while a supplier record is being written
  const [saving, setSaving] = useState(false);
  const [busySupplierId, setBusySupplierId] = useState<string | null>(null);
  const [busyBill, setBusyBill] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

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

    // without the cash records nothing would be saved, so say so
    if (!cashConfig) {
      Alert.alert('Not ready', 'Cash records are not loaded yet. Please try again in a moment.');
      return;
    }
    setSaving(true);
    await nextFrame();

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
    setSaving(false);
    setNotice(supplierActiveTab === 'Credit' ? 'Credit bill added' : 'Cheque added');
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
            setBusySupplierId(id);
            await nextFrame();
            if (type === 'Credit') {
              const currentList = cashConfig?.supplier_credits || [];
              const updated = currentList.filter(item => item.id !== id);
              await updateSupplierCredits(updated);
            } else {
              const currentList = cashConfig?.supplier_cheques || [];
              const updated = currentList.filter(item => item.id !== id);
              await updateSupplierCheques(updated);
            }
            setBusySupplierId(null);
            setNotice('Record deleted');
          }
        }
      ]
    );
  };

  const handleConfirmSupplierPayment = async (id: string, type: 'Credit' | 'Cheque') => {
    const todayStr = new Date().toLocaleDateString('en-CA');
    const selectedAcc = supplierPaymentAccount;
    setBusySupplierId(id);
    await nextFrame();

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
    setBusySupplierId(null);
    setNotice(type === 'Credit' ? 'Bill marked as paid' : 'Cheque cleared');
  };

  const getFilteredCustomers = () => {
    let customers = activeTab === 'Credit' ? creditCustomers : activeTab === 'Cheque' ? chequeCustomers : returnedCustomers;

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
    setClickedButtons(prev => ({ ...prev, [billNumber + '_pay']: false }));
    setTimeout(() => {
      setActivePaymentEditBillNum(null);
      setPaymentAmountInput('');
    }, 120);

    // updateBillOverride with chosen cash account
    const newPaid = currentPaid + amt;
    const isFullyPaid = Math.abs(originalAmount - newPaid) < 0.01;
    updateBillOverride(billNumber, { paidAmount: newPaid, isFullyPaid }, paymentAccount);
    setNotice('Payment saved');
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
            setNotice('Full payment saved');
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

  const handleConfirmCheque = (billNumber: string, chequeAmount: number) => {
    Alert.alert(
      'Confirm Cheque Cleared',
      `Mark this cheque (Rs. ${chequeAmount.toLocaleString()}) as cleared/confirmed?`,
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
              isFullyPaid: true,
            });
            setNotice('Cheque cleared');
          },
        },
      ]
    );
  };

  const showReturnError = (e: any) => {
    Alert.alert(
      'Could not save',
      isMissingTable(e)
        ? 'The cheque_returns table does not exist yet. Run supabase/sql/007_cheque_returns.sql in the Supabase SQL Editor, then try again.'
        : 'Check your internet connection and try again.'
    );
  };

  // Returns are written straight to the database, so they can take a moment
  const saveReturn = async (billNumber: string, work: (billNumber: string) => Promise<void>, done: string) => {
    setBusyBill(billNumber);
    try {
      await work(billNumber);
      setNotice(done);
    } catch (e) {
      showReturnError(e);
    } finally {
      setBusyBill(null);
    }
  };

  const handleReturnCheque = (billNumber: string, billAmount: number, customerName: string) => {
    Alert.alert(
      'Cheque Returned',
      `Mark the cheque for ${customerName} as returned?\nBill #${billNumber}  |  Rs. ${billAmount.toLocaleString()}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Mark Returned', style: 'destructive', onPress: () => { saveReturn(billNumber, markChequeReturned, 'Cheque marked as returned'); } },
      ]
    );
  };

  const handleUndoReturn = (billNumber: string) => {
    Alert.alert(
      'Undo Return',
      `Move bill #${billNumber} back to pending cheques?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Undo Return', onPress: () => { saveReturn(billNumber, undoChequeReturn, 'Return undone'); } },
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
                disabled={busySupplierId !== null}
                hitSlop={8}
                accessibilityLabel="Delete record"
              >
                {busySupplierId === item.id
                  ? <ActivityIndicator size="small" color={theme.colors.red} />
                  : <X size={16} color={theme.colors.red} />}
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
                  { backgroundColor: theme.colors.green }
                ]}
                disabled={busySupplierId !== null}
                onPress={() => handleConfirmSupplierPayment(item.id, supplierActiveTab)}
              >
                {busySupplierId === item.id
                  ? <ActivityIndicator size="small" color="#ffffff" />
                  : <Text style={styles.confirmPayBtnText}>Confirm</Text>}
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
        <CustomerList {...{ busyBill, activePaymentEditBillNum, activeTab, cashConfig, chequeSummary, clickedButtons, creditSummary, customerPhones, expandedCustomerId, filteredData, getBillAgeInDays, handleConfirmCheque, handleFinishCredit, handleReturnCheque, handleUndoReturn, returnedSummary, handleSavePayment, markClicked, paymentAccount, paymentAmountInput, searchQuery, setActiveDateEditBillNum, setActivePaymentEditBillNum, setActiveTab, setClickedButtons, setCustomerDatePickerVisible, setDateInput, setExpandedCustomerId, setPaymentAccount, setPaymentAmountInput, setSearchQuery, setShowCleared, showCleared, toggleExpandCustomer }} />
      ) : (
        <SupplierList {...{ filteredSuppliers, renderSupplierItem, setActiveSupplierPayId, setAddSupplierModalVisible, setShowCleared, setSupplierActiveTab, setSupplierSearchQuery, showCleared, supplierActiveTab, supplierSearchQuery, supplierStats }} />
      )}

      <AddSupplierModal {...{ saving, addSupplierModalVisible, handleAddSupplierItem, newSupplierAmount, newSupplierBillNum, newSupplierDate, newSupplierName, setAddSupplierModalVisible, setNewSupplierAmount, setNewSupplierBillNum, setNewSupplierName, setSupplierDatePickerVisible, supplierActiveTab }} />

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
            setNotice('Cheque date saved');
          }
          setCustomerDatePickerVisible(false);
          setActiveDateEditBillNum(null);
        }}
      />

      <Toast message={notice} onHide={() => setNotice('')} />
    </SafeAreaView>
  );
}
