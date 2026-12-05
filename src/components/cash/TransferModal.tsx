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

/** Moved unchanged from app/cash-management.tsx. */
export default function TransferModal(props: any) {
  const { clickedButton, getAccountLabel, handleSaveTransfer, setTransferAmount, setTransferDate, setTransferDescription, setTransferFromAccount, setTransferModalVisible, setTransferToAccount, transferAmount, transferDate, transferDescription, transferFromAccount, transferModalVisible, transferToAccount } = props;
  return (
    <>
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
    </>
  );
}
