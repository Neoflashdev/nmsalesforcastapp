// Receivables per customer and cash balances. Pure (no React Native imports).
import { addDays, getAgeInDays } from './dashboardHelpers';

export function creditAndCheques(
  filteredHeaders: any[], rawData: any, trackingOverrides: Record<string, any>, pendingSyncQueue: any[],
  chequeReturns: Record<string, string> = {} // bill number -> date the cheque came back
) {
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
    routeName: string;
    totalValue: number;
    bills: Array<{
      billNumber: string;
      date: string;
      amount: number;
      route: string;
      chequeDate: string;
      isConfirmed: boolean;
      paidAmount: number;
      remainingAmount: number;
      isFullyPaid: boolean;
    }>;
  }>();

  const returnedCustomerMap = new Map<string, {
    customerId: string;
    customerName: string;
    routeName: string;
    totalValue: number;
    bills: Array<{
      billNumber: string;
      date: string;
      amount: number;
      route: string;
      returnedDate: string;
      paidAmount: number;
      remainingAmount: number;
      isFullyPaid: boolean;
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
      } else if (chequeReturns[billNum]) {
        const paidAmount = Number(override.paidAmount || 0);
        const isFullyPaid = Boolean(override.isFullyPaid);
        const remainingAmount = isFullyPaid ? 0 : Math.max(0, billVal - paidAmount);

        if (!returnedCustomerMap.has(cid)) {
          returnedCustomerMap.set(cid, { customerId: cid, customerName: custName, routeName, totalValue: 0, bills: [] });
        }

        const entry = returnedCustomerMap.get(cid)!;
        entry.totalValue += remainingAmount;
        entry.bills.push({
          billNumber: billNum,
          date: billDate,
          amount: billVal,
          route: routeName,
          returnedDate: chequeReturns[billNum],
          paidAmount,
          remainingAmount,
          isFullyPaid
        });
      } else {
        const defaultChequeDate = addDays(billDate, 30);
        const chequeDate = override.chequeDate || defaultChequeDate;
        const isConfirmed = Boolean(override.isConfirmed);
        // Cash received on the bill; the cheque covers only what is left
        const paidAmount = Number(override.paidAmount || 0);
        const isFullyPaid = Boolean(override.isFullyPaid);
        const remainingAmount = isConfirmed || isFullyPaid ? 0 : Math.max(0, billVal - paidAmount);

        if (!chequeCustomerMap.has(cid)) {
          chequeCustomerMap.set(cid, {
            customerId: cid,
            customerName: custName,
            routeName: routeName,
            totalValue: 0,
            bills: []
          });
        }

        const entry = chequeCustomerMap.get(cid)!;
        entry.totalValue += remainingAmount;
        entry.bills.push({
          billNumber: billNum,
          date: billDate,
          amount: billVal,
          route: routeName,
          chequeDate,
          isConfirmed,
          paidAmount,
          remainingAmount,
          isFullyPaid
        });
      }
    }
  }

  const creditCustomers = Array.from(creditCustomerMap.values()).sort((a, b) => b.totalValue - a.totalValue);
  // Nearest pending cheque date first (overdue ones lead); customers with nothing pending go last
  const nextChequeDate = (c: { bills: Array<{ chequeDate: string; remainingAmount: number }> }) =>
    c.bills.filter(b => b.remainingAmount > 0).map(b => b.chequeDate).sort()[0] || '9999-99-99';
  const chequeCustomers = Array.from(chequeCustomerMap.values())
    .sort((a, b) => nextChequeDate(a).localeCompare(nextChequeDate(b)) || b.totalValue - a.totalValue);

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

  const returnedCustomers = Array.from(returnedCustomerMap.values()).sort((a, b) => b.totalValue - a.totalValue);
  const returnedSummary = {
    totalValue: returnedCustomers.reduce((sum, c) => sum + c.totalValue, 0),
    count: returnedCustomers.reduce((sum, c) => sum + c.bills.filter(b => b.remainingAmount > 0).length, 0)
  };

  return { activeOverrides, creditCustomers, chequeCustomers, returnedCustomers, creditSummary, chequeSummary, returnedSummary };
}

export function cashBalances(cashConfig: any, cashTransactions: any[]) {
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
        if (t.type === 'income' || t.type === 'credit_payment' || t.type === 'adjustment') {
          balanceBank1 += amt;
        } else if (t.type === 'expense' || t.type === 'purchase') {
          balanceBank1 -= amt;
        }
      } else if (t.account === 'bank_2') {
        if (t.type === 'income' || t.type === 'credit_payment' || t.type === 'adjustment') {
          balanceBank2 += amt;
        } else if (t.type === 'expense' || t.type === 'purchase') {
          balanceBank2 -= amt;
        }
      } else if (t.account === 'ac_account') {
        if (t.type === 'income' || t.type === 'credit_payment' || t.type === 'cheque_clear' || t.type === 'adjustment') {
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

  return { balanceCash, balanceBank1, balanceBank2, balanceAC, balanceProfit };
}
