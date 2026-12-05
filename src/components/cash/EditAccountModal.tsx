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
import FixedExpensesModal from './FixedExpensesModal';

/** Moved unchanged from app/cash-management.tsx. */
export default function EditAccountModal(props: any) {
  const { clickedButton, editingAccountBalance, editingAccountKey, editingAccountName, handleSaveSingleAccount, setEditingAccountBalance, setEditingAccountName, setSingleAccountModalVisible, singleAccountModalVisible } = props;
  return (
    <>
    {/* Edit Single Account Modal */}
    {(() => {
      const activeTheme = editingAccountKey ? {
        cash_on_hand: { color: theme.colors.blue, bg: theme.colors.blueBg, icon: Wallet, label: 'Cash Wallet' },
        bank_1: { color: '#b8a000', bg: '#fffde7', icon: CreditCard, label: 'BOC Bank' },
        bank_2: { color: '#F37C1E', bg: '#fff3e8', icon: CreditCard, label: 'Sampath Bank' },
        ac_account: { color: '#8b5cf6', bg: '#f5f3ff', icon: Banknote, label: 'A/C Account' },
        profit_management: { color: theme.colors.green, bg: theme.colors.greenBg, icon: TrendingUp, label: 'Profit Management' },
      }[editingAccountKey as 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account' | 'profit_management'] : { color: theme.colors.blue, bg: theme.colors.blueBg, icon: Wallet, label: 'Cash Wallet' };
      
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
    </>
  );
}
