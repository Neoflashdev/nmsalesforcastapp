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
import { useDashboardData, CashTransaction, FixedExpense } from '../../hooks/useDashboardData';
import { theme } from '../../theme';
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
import { styles } from './styles';
import SavingsSection from './SavingsSection';
import CategoryDonutChart from './CategoryDonutChart';
import CustomCalendarModal from './CustomCalendarModal';
import TransactionModal from './TransactionModal';
import TransferModal from './TransferModal';
import CategoriesModal from './CategoriesModal';
import FixedExpensesModal from './FixedExpensesModal';
import EditAccountModal from './EditAccountModal';
import DailyStatsModal from './DailyStatsModal';

/** Moved unchanged from app/cash-management.tsx. */
export default function CashMainList(props: any) {
  const { busy, onSavingsDone, activeTxPage, allFilteredTx, cashBalances, cashTransactions, categoryExpenses, currentMonthFixedExpenses, formatCurrency, getAccountLabel, getTxTypeColor, getTxTypeLabel, handleDeleteTransaction, handleOpenDailyStats, handlePayFixedExpense, openEditModal, openSingleAccountModal, paginatedTransactions, prevMonthEndBalance, profitStats, selectedAccountFilter, selectedDateFilter, selectedTypeFilter, setDatePickerVisible, setFixedModalVisible, setSelectedAccountFilter, setSelectedDateFilter, setSelectedTypeFilter, setStatsDatePickerVisible, setTxCurrentPage, statsDate, totalExpensesSum, totalTxPages } = props;
  return (
    <>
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
                <View style={[styles.balanceCardIconBg, { backgroundColor: '#eff6ff' }]}>
                  <Wallet size={18} color="#2563eb" />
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
                  <ChevronRight size={16} color="#059669" />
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

          <SavingsSection onDone={onSavingsDone} />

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
                currentMonthFixedExpenses.map((expense: any) => {
                  const now = new Date();
                  const currentMonthDescPrefix = `[Fixed Expense] ${expense.name} -`;
                  const isPaid = cashTransactions.some((t: any) => 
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
                    statusBg = theme.colors.orangeBg;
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
          <View>
            <TouchableOpacity
              style={styles.txCard}
              activeOpacity={0.7}
              onPress={() => {
                if (item.category === 'Savings') {
                  Alert.alert('Savings entry', 'To correct it, long press to delete it, then enter it again.');
                } else if (isAuto) {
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
                {busy === `tx:${item.id}` ? (
                  <ActivityIndicator size="small" color={theme.colors.textSecondary} />
                ) : item.type === 'expense' ? (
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
                    {item.type === 'expense' || item.type === 'purchase' || item.amount < 0 ? '-' : '+'}
                    {formatCurrency(Math.abs(item.amount))}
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
          </View>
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
              onPress={() => setTxCurrentPage((prev: number) => Math.max(1, prev - 1))}
              disabled={activeTxPage === 1}
              activeOpacity={0.7}
            >
              <ChevronLeft size={16} color={activeTxPage === 1 ? theme.colors.border : theme.colors.text} />
              <Text style={[styles.paginationButtonText, activeTxPage === 1 && styles.paginationButtonTextDisabled]}>Prev</Text>
            </TouchableOpacity>

            <Text style={styles.paginationInfoText}>
              Page {activeTxPage} of {totalTxPages}
            </Text>

            <TouchableOpacity
              style={[styles.paginationButton, activeTxPage === totalTxPages && styles.paginationButtonDisabled]}
              onPress={() => setTxCurrentPage((prev: number) => Math.min(totalTxPages, prev + 1))}
              disabled={activeTxPage === totalTxPages}
              activeOpacity={0.7}
            >
              <Text style={[styles.paginationButtonText, activeTxPage === totalTxPages && styles.paginationButtonTextDisabled]}>Next</Text>
              <ChevronRight size={16} color={activeTxPage === totalTxPages ? theme.colors.border : theme.colors.text} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ height: 20 }} />
        )
      }
    />
    </>
  );
}
