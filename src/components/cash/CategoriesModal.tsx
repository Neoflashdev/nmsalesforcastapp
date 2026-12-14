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

/** Moved unchanged from app/cash-management.tsx. */
export default function CategoriesModal(props: any) {
  const { busy, cashConfig, catModalVisible, handleAddCategory, handleDeleteCategory, newCategoryName, setCatModalVisible, setNewCategoryName } = props;
  return (
    <>
    {/* Categories Management Modal */}
    <Modal
      visible={catModalVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setCatModalVisible(false)}
    >
      <View style={styles.modalBackdrop}>
        <MotiView
          from={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          style={styles.modalCard}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Expense Categories</Text>
            <TouchableOpacity onPress={() => setCatModalVisible(false)} style={styles.modalCloseButton}>
              <X size={20} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            {/* Add New Category Row */}
            <View style={styles.addCategoryRow}>
              <TextInput
                style={[styles.formInput, { flex: 1, marginBottom: 0 }]}
                placeholder="New Category Name"
                value={newCategoryName}
                onChangeText={setNewCategoryName}
              />
              <TouchableOpacity
                style={styles.addCategoryBtn}
                onPress={handleAddCategory}
                disabled={busy !== null}
              >
                {busy === 'add_category'
                  ? <ActivityIndicator size="small" color="#ffffff" />
                  : <Plus size={20} color="#ffffff" />}
              </TouchableOpacity>
            </View>

            {/* Categories Scroll List */}
            <ScrollView style={styles.categoriesListScroll}>
              {(cashConfig?.categories || []).map((cat: string, idx: number) => (
                <View key={idx} style={styles.categoryItemRow}>
                  <Text style={styles.categoryItemName}>{cat}</Text>
                  {cat !== 'Other' && (
                    <TouchableOpacity onPress={() => handleDeleteCategory(cat)} disabled={busy !== null} hitSlop={8}>
                      {busy === `cat:${cat}`
                        ? <ActivityIndicator size="small" color={theme.colors.red} />
                        : <Trash2 size={16} color={theme.colors.red} />}
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>
        </MotiView>
      </View>
    </Modal>
    </>
  );
}
