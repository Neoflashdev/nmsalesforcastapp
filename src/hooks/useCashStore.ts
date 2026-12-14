import { useRef, useState } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../services/supabase';
import { generateUUID } from '../services/dashboardHelpers';
import { CASH_CONFIG_FILE, CASH_TRANSACTIONS_FILE, CASH_SYNC_QUEUE_FILE } from './storageFiles';
import type { CashConfig, CashTransaction, FixedExpense, SupplierCredit, SupplierCheque } from './dashboardTypes';

/** Cash Management state, writes and offline sync queue. Moved unchanged from useDashboardData.tsx. */
export function useCashStore() {
  const [cashConfig, setCashConfig] = useState<CashConfig | null>(null);
  const [cashTransactions, setCashTransactions] = useState<CashTransaction[]>([]);
  const [pendingCashSyncQueue, setQueueState] = useState<any[]>([]);
  // Two writes in one tap (mark a bill paid, then log the payment) run before
  // React re-renders, so the next one has to read the queue from here
  const queueRef = useRef<any[]>([]);
  const setPendingCashSyncQueue = (queue: any[]) => {
    queueRef.current = queue;
    setQueueState(queue);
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

    let currentQueue = [...queueRef.current].filter(item => item.table !== 'cash_config');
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

    const currentQueue = [...queueRef.current, queueItem];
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

    const currentQueue = [...queueRef.current, ...queueItems];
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

    let currentQueue = queueRef.current.filter(item => !(item.id === id && item.action === 'update'));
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

    let currentQueue = queueRef.current.filter(item => !(item.id === id && item.action === 'insert'));
    const wasInsertedOffline = queueRef.current.some(item => item.id === id && item.action === 'insert');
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

    let currentQueue = queueRef.current.filter(item => item.id !== 'categories');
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

    let currentQueue = queueRef.current.filter(item => item.id !== 'fixed_expenses');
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

    let currentQueue = queueRef.current.filter(item => item.id !== 'supplier_credits');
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

    let currentQueue = queueRef.current.filter(item => item.id !== 'supplier_cheques');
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

    let currentQueue = queueRef.current.filter(item => item.id !== 'config_names');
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
      currentQueue = [...queueRef.current];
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

    // Keep anything queued while this sync was running
    const handled = new Set(currentQueue.map(item => JSON.stringify(item)));
    remainingQueue.push(...queueRef.current.filter(item => !handled.has(JSON.stringify(item))));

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

  return {
    cashConfig, setCashConfig, cashTransactions, setCashTransactions, pendingCashSyncQueue, setPendingCashSyncQueue,
    initializeCashConfig, addCashTransaction, addCashTransactions, updateCashTransaction, deleteCashTransaction,
    updateExpenseCategories, updateFixedExpenses, updateSupplierCredits, updateSupplierCheques, renameAccounts, syncCashOfflineQueue,
  };
}
