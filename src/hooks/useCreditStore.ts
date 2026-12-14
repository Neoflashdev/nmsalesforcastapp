import { useRef, useState } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../services/supabase';
import { getLocalISODate } from '../services/dashboardHelpers';
import { SYNC_QUEUE_FILE } from './storageFiles';

type AddCashTransaction = (date: string, type: any, account: any, amount: number, category?: string, description?: string, reference_id?: string) => Promise<void>;

/** Credit/cheque payment overrides and their offline sync queue. Moved unchanged from useDashboardData.tsx. */
export function useCreditStore(rawData: any, addCashTransaction: AddCashTransaction) {
  const [trackingOverrides, setTrackingOverrides] = useState<Record<string, any>>({});
  const [pendingSyncQueue, setQueueState] = useState<any[]>([]);
  // The latest queue, also for a sync or a tap that started before a re-render
  const queueRef = useRef<any[]>([]);
  const setPendingSyncQueue = (queue: any[]) => {
    queueRef.current = queue;
    setQueueState(queue);
  };
  const [chequeReturns, setChequeReturns] = useState<Record<string, string>>({});

  // Saved straight to the database (no offline queue): the caller shows the error
  const markChequeReturned = async (billNumber: string) => {
    const returnedDate = getLocalISODate();
    const { error } = await supabase
      .from('cheque_returns')
      .upsert({ bill_number: billNumber, returned_date: returnedDate }, { onConflict: 'bill_number' });
    if (error) throw error;
    setChequeReturns(prev => ({ ...prev, [billNumber]: returnedDate }));
  };

  const undoChequeReturn = async (billNumber: string) => {
    const { error } = await supabase.from('cheque_returns').delete().eq('bill_number', billNumber);
    if (error) throw error;
    setChequeReturns(prev => {
      const next = { ...prev };
      delete next[billNumber];
      return next;
    });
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
          const isCheque = rawData?.salesHeaders?.find((h: any) => h.bill_number === billNumber)?.payment_type === 'Cheque';
          addCashTransaction(
            getLocalISODate(),
            'credit_payment',
            cashAccount,
            paymentAmount,
            'Credit Payment',
            chequeReturns[billNumber]
              ? `Returned cheque payment for bill #${billNumber}`
              : isCheque
                ? `Cash part of cheque bill #${billNumber}`
                : `Credit payment for bill #${billNumber}`,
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
        const billAmount = bill ? Math.max(0, Number(bill.grand_total || 0) - currentPaidInState) : 0;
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
    let currentQueue: any[] = [...queueRef.current];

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
      currentQueue = [...queueRef.current];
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

    // Keep payments recorded while this sync was running; a newer one for a bill replaces its failed one
    const handled = new Set(currentQueue.map(item => JSON.stringify(item)));
    const newer = queueRef.current.filter(item => !handled.has(JSON.stringify(item)));
    const queue = [...remainingQueue.filter(item => !newer.some(n => n.billNumber === item.billNumber)), ...newer];

    try {
      await FileSystem.writeAsStringAsync(SYNC_QUEUE_FILE, JSON.stringify(queue, null, 2));
    } catch (e) {
      console.error('Failed to save updated sync queue:', e);
    }
    
    setPendingSyncQueue(queue);

    if (remainingQueue.length > 0) {
      throw new Error(`${remainingQueue.length} items failed to synchronize.`);
    }
  };

  return {
    trackingOverrides, setTrackingOverrides, pendingSyncQueue, setPendingSyncQueue, updateBillOverride, syncOfflineQueue,
    chequeReturns, setChequeReturns, markChequeReturned, undoChequeReturn,
  };
}
