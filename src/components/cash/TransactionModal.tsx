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

/** Moved unchanged from app/cash-management.tsx. */
export default function TransactionModal(props: any) {
  const { cashConfig, clickedButton, getAccountLabel, handleSaveTransaction, handleSetTxType, setTxAccount, setTxAmount, setTxCategory, setTxDate, setTxDescription, setTxModalVisible, txAccount, txAmount, txCategory, txDate, txDescription, txId, txModalVisible, txType } = props;
  return (
    <>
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
                  {((cashConfig?.categories) || []).map((cat: string, idx: number) => (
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
    </>
  );
}
