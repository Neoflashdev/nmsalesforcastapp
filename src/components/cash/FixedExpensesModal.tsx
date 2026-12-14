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
import CategoryDonutChart from './CategoryDonutChart';
import CustomCalendarModal from './CustomCalendarModal';
import TransactionModal from './TransactionModal';
import TransferModal from './TransferModal';
import CategoriesModal from './CategoriesModal';

/** Moved unchanged from app/cash-management.tsx. */
export default function FixedExpensesModal(props: any) {
  const { busy, currentMonthFixedExpenses, fixedExpenseAmount, fixedExpenseName, fixedExpensePayDate, fixedModalVisible, handleAddFixedExpense, handleDeleteFixedExpense, setFixedDatePickerVisible, setFixedExpenseAmount, setFixedExpenseName, setFixedModalVisible } = props;
  return (
    <>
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
                disabled={busy !== null}
              >
                {busy === 'add_fixed' ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Plus size={16} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.addFixedExpenseBtnText}>Add Fixed Expense</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.fixedExpenseListTitle}>Current Fixed Expenses</Text>

            {/* Scroll list */}
            <ScrollView style={styles.fixedExpensesListScroll} keyboardShouldPersistTaps="handled">
              {currentMonthFixedExpenses.length === 0 ? (
                <Text style={styles.emptyFixedListText}>No fixed expenses added yet for this month.</Text>
              ) : (
                currentMonthFixedExpenses.map((expense: any) => (
                  <View key={expense.id} style={styles.fixedExpenseItemRow}>
                    <View style={styles.fixedExpenseItemInfo}>
                      <Text style={styles.fixedExpenseItemName}>{expense.name}</Text>
                      <Text style={styles.fixedExpenseItemSub}>
                        Rs. {expense.amount.toLocaleString('en-IN')} • Due: {expense.pay_date && expense.pay_date.length >= 10 ? expense.pay_date.substring(5) : expense.pay_date}
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => handleDeleteFixedExpense(expense.id)} disabled={busy !== null} hitSlop={8}>
                      {busy === `fixed:${expense.id}`
                        ? <ActivityIndicator size="small" color={theme.colors.red} />
                        : <Trash2 size={16} color={theme.colors.red} />}
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </MotiView>
      </View>
    </Modal>
    </>
  );
}
