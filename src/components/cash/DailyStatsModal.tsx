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
import EditAccountModal from './EditAccountModal';

/** Moved unchanged from app/cash-management.tsx. */
export default function DailyStatsModal(props: any) {
  const { busy, formatCurrency, handleAddSales, isTodaySalesAdded, setStatsModalVisible, statsModalVisible, todayStats } = props;
  return (
    <>
    {/* Daily Stats Modal */}
    <Modal
      visible={statsModalVisible}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setStatsModalVisible(false)}
    >
      <View style={styles.modalBackdrop}>
        <MotiView
          from={{ translateY: 100, opacity: 0 }}
          animate={{ translateY: 0, opacity: 1 }}
          transition={{ type: 'spring', damping: 22 }}
          style={[styles.modalCard, styles.statsModalCard]}
        >
          <View style={styles.statsModalHeader}>
            <View style={styles.statsModalHeaderLeft}>
              <View style={styles.statsHeaderIconBg}>
                <TrendingUp size={20} color={theme.colors.blue} />
              </View>
              <View>
                <Text style={styles.statsModalTitle}>Sales Summary</Text>
                <Text style={styles.statsModalSubtitle}>Today: {todayStats.todayStr}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => setStatsModalVisible(false)} style={styles.statsCloseBtn}>
              <X size={18} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.statsScrollBody} keyboardShouldPersistTaps="handled">
            <Text style={styles.statsSectionLabel}>Key Performance Metrics</Text>

            <View style={styles.statsSummaryCard}>
              {/* Cash Sales Row */}
              <View style={styles.statsRow}>
                <View style={[styles.statsRowIconBg, { backgroundColor: theme.colors.blueBg }]}>
                  <Wallet size={18} color={theme.colors.blue} />
                </View>
                <View style={styles.statsRowInfo}>
                  <Text style={styles.statsRowLabel}>Cash Sales (Today)</Text>
                  <Text style={[styles.statsRowValue, { color: theme.colors.blue }]}>
                    {formatCurrency(todayStats.todayCashSalesAmount)}
                  </Text>
                </View>
              </View>

              {/* Profit Row */}
              <View style={[styles.statsRow, { borderBottomWidth: 0 }]}>
                <View style={[styles.statsRowIconBg, { backgroundColor: theme.colors.greenBg }]}>
                  <Banknote size={18} color={theme.colors.green} />
                </View>
                <View style={styles.statsRowInfo}>
                  <Text style={styles.statsRowLabel}>Net Profit (Today)</Text>
                  <Text style={[styles.statsRowValue, { color: theme.colors.green }]}>
                    {formatCurrency(todayStats.todayProfitAmount)}
                  </Text>
                </View>
              </View>
            </View>

            {isTodaySalesAdded ? (
              <TouchableOpacity
                style={[styles.statsDoneButton, { backgroundColor: theme.colors.border, shadowOpacity: 0, elevation: 0 }]}
                disabled={true}
                activeOpacity={1}
              >
                <Text style={[styles.statsDoneButtonText, { color: theme.colors.textSecondary }]}>Sales Already Posted</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.statsDoneButton}
                onPress={handleAddSales}
                disabled={busy !== null}
                activeOpacity={0.8}
              >
                {busy === 'add_sales'
                  ? <ActivityIndicator size="small" color="#ffffff" />
                  : <Text style={styles.statsDoneButtonText}>Add Sales</Text>}
              </TouchableOpacity>
            )}
          </ScrollView>
        </MotiView>
      </View>
    </Modal>
    </>
  );
}
