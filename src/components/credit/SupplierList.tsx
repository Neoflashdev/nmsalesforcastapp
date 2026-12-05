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
  Switch,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useDashboardData, SupplierCredit, SupplierCheque } from '../../hooks/useDashboardData';
import { useCustomerPhones } from '../../hooks/useCustomerPhones';
import { theme } from '../../theme';
import { MotiView } from 'moti';
import {
  ArrowLeft,
  Search,
  ChevronDown,
  ChevronUp,
  Receipt,
  Users,
  CreditCard,
  Banknote,
  Calendar,
  MapPin,
  Edit2,
  Check,
  X,
  Plus,
  CheckCircle2,
  CloudLightning,
  Phone,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native';
import { styles } from './styles';
import CustomCalendarModal from './CustomCalendarModal';
import AddSupplierModal from './AddSupplierModal';
import CustomerList from './CustomerList';

/** Moved unchanged from app/credit-management.tsx. */
export default function SupplierList(props: any) {
  const { filteredSuppliers, renderSupplierItem, setActiveSupplierPayId, setAddSupplierModalVisible, setShowCleared, setSupplierActiveTab, setSupplierSearchQuery, showCleared, supplierActiveTab, supplierSearchQuery, supplierStats } = props;
  return (
    <>
    <FlatList
      data={filteredSuppliers}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContent}
      ListHeaderComponent={
        <>
          {/* ── Supplier Summary Tiles ── */}
          <View style={styles.tilesContainer}>
            {/* Supplier Credit Tile */}
            <MotiView
              from={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'timing', duration: 250 }}
              style={[styles.tile, supplierActiveTab === 'Credit' && styles.activeTileBorder]}
            >
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => {
                  setSupplierActiveTab('Credit');
                  setActiveSupplierPayId(null);
                }}
                style={styles.tileInner}
              >
                <View style={[styles.iconContainer, { backgroundColor: theme.colors.blueBg }]}>
                  <CreditCard color={theme.colors.blue} size={20} />
                </View>
                <Text style={styles.tileLabel}>Supplier Credit</Text>
                <Text style={[styles.tileValue, { color: theme.colors.blue }]}>
                  Rs. {((supplierStats.totalUnpaidAmount || 0) / 1000).toFixed(1)}k
                </Text>
                <Text style={styles.tileSub}>
                  {supplierStats.unpaidCreditsCount} bills outstanding
                </Text>
              </TouchableOpacity>
            </MotiView>

            {/* Supplier Cheques Tile */}
            <MotiView
              from={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'timing', duration: 250, delay: 50 }}
              style={[styles.tile, supplierActiveTab === 'Cheque' && styles.activeTileBorder]}
            >
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => {
                  setSupplierActiveTab('Cheque');
                  setActiveSupplierPayId(null);
                }}
                style={styles.tileInner}
              >
                <View style={[styles.iconContainer, { backgroundColor: theme.colors.orangeBg }]}>
                  <Banknote color={theme.colors.orange} size={20} />
                </View>
                <Text style={styles.tileLabel}>Cheques Given</Text>
                <Text style={[styles.tileValue, { color: theme.colors.orange }]}>
                  Rs. {((supplierStats.totalUnclearedAmount || 0) / 1000).toFixed(1)}k
                </Text>
                <Text style={styles.tileSub}>
                  {supplierStats.unclearedChequesCount} cheques pending
                </Text>
              </TouchableOpacity>
            </MotiView>
          </View>

          {/* ── Sub-tabs, Search, Cleared Toggle ── */}
          <View style={styles.searchAndTabContainer}>
            <View style={styles.tabsRow}>
              <TouchableOpacity
                style={[styles.tabButton, supplierActiveTab === 'Credit' && styles.activeTabButton]}
                onPress={() => {
                  setSupplierActiveTab('Credit');
                  setActiveSupplierPayId(null);
                }}
              >
                <Text style={[styles.tabButtonText, supplierActiveTab === 'Credit' && styles.activeTabButtonText]}>
                  Credit Bills
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabButton, supplierActiveTab === 'Cheque' && styles.activeTabButton]}
                onPress={() => {
                  setSupplierActiveTab('Cheque');
                  setActiveSupplierPayId(null);
                }}
              >
                <Text style={[styles.tabButtonText, supplierActiveTab === 'Cheque' && styles.activeTabButtonText]}>
                  Cheques Given
                </Text>
              </TouchableOpacity>
            </View>

            {/* Record Purchase / Cheque Action */}
            <TouchableOpacity
              style={[styles.addSupplierButton, { backgroundColor: supplierActiveTab === 'Credit' ? theme.colors.blue : theme.colors.orange }]}
              onPress={() => setAddSupplierModalVisible(true)}
              activeOpacity={0.8}
            >
              <Plus size={16} color="#ffffff" style={{ marginRight: 6 }} />
              <Text style={styles.addSupplierButtonText}>
                {supplierActiveTab === 'Credit' ? 'Record Credit Bill' : 'Record Given Cheque'}
              </Text>
            </TouchableOpacity>

            {/* Search Input */}
            <View style={styles.searchBar}>
              <Search color={theme.colors.textSecondary} size={20} style={styles.searchIcon} />
              <TextInput
                placeholder={`Search ${supplierActiveTab.toLowerCase()} suppliers...`}
                placeholderTextColor={theme.colors.textSecondary}
                value={supplierSearchQuery}
                onChangeText={setSupplierSearchQuery}
                style={styles.searchInput}
              />
              {supplierSearchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSupplierSearchQuery('')}>
                  <X size={16} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            {/* Cleared Toggle */}
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Show paid/cleared accounts</Text>
              <Switch
                value={showCleared}
                onValueChange={setShowCleared}
                trackColor={{ false: theme.colors.border, true: theme.colors.blueBg }}
                thumbColor={showCleared ? theme.colors.blue : '#f4f3f4'}
              />
            </View>
          </View>

          <Text style={styles.sectionTitle}>
            {supplierActiveTab === 'Credit' ? 'Supplier Credits' : 'Cheques Given'} ({filteredSuppliers.length})
          </Text>
        </>
      }
      renderItem={renderSupplierItem}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No records found matching the criteria.</Text>
        </View>
      }
    />
    </>
  );
}
