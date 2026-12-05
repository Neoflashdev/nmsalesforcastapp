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

/** Moved unchanged from app/credit-management.tsx. */
export default function AddSupplierModal(props: any) {
  const { addSupplierModalVisible, handleAddSupplierItem, newSupplierAmount, newSupplierBillNum, newSupplierDate, newSupplierName, setAddSupplierModalVisible, setNewSupplierAmount, setNewSupplierBillNum, setNewSupplierName, setSupplierDatePickerVisible, supplierActiveTab } = props;
  return (
    <>
    {/* ── Add Supplier Credit / Cheque Modal ── */}
    <Modal
      visible={addSupplierModalVisible}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setAddSupplierModalVisible(false)}
    >
      <View style={styles.modalBackdrop}>
        <MotiView
          from={{ scale: 0.92, opacity: 0, translateY: 30 }}
          animate={{ scale: 1, opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', damping: 22, stiffness: 200 }}
          style={styles.supplierModalCard}
        >
          {/* Accent Header */}
          <View style={[
            styles.supplierModalHeader,
            { backgroundColor: supplierActiveTab === 'Credit' ? theme.colors.blue : theme.colors.orange }
          ]}>
            <View>
              <Text style={styles.supplierModalHeaderLabel}>
                {supplierActiveTab === 'Credit' ? 'SUPPLIER PAYABLE' : 'CHEQUE GIVEN'}
              </Text>
              <Text style={styles.supplierModalHeaderTitle}>
                {supplierActiveTab === 'Credit' ? 'Record Credit Bill' : 'Record Given Cheque'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setAddSupplierModalVisible(false)}
              style={styles.supplierModalCloseBtn}
              activeOpacity={0.7}
            >
              <X size={20} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {/* Form Body */}
          <View style={styles.supplierModalBody}>

            {/* Supplier Name */}
            <View style={styles.formFieldGroup}>
              <Text style={styles.formFieldLabel}>Supplier Name</Text>
              <TextInput
                style={styles.formFieldInput}
                placeholder="e.g. Distributor ABC"
                placeholderTextColor={theme.colors.textSecondary}
                value={newSupplierName}
                onChangeText={setNewSupplierName}
                autoCapitalize="words"
              />
            </View>

            {/* Bill / Cheque Number */}
            <View style={styles.formFieldGroup}>
              <Text style={styles.formFieldLabel}>
                {supplierActiveTab === 'Credit' ? 'Bill Number' : 'Cheque Number'}
              </Text>
              <TextInput
                style={styles.formFieldInput}
                placeholder={supplierActiveTab === 'Credit' ? 'e.g. BILL-001' : 'e.g. CHQ-2001'}
                placeholderTextColor={theme.colors.textSecondary}
                value={newSupplierBillNum}
                onChangeText={setNewSupplierBillNum}
                autoCapitalize="characters"
              />
            </View>

            {/* Amount */}
            <View style={styles.formFieldGroup}>
              <Text style={styles.formFieldLabel}>Amount (Rs.)</Text>
              <View style={styles.formAmountRow}>
                <View style={[
                  styles.formAmountPrefix,
                  { backgroundColor: supplierActiveTab === 'Credit' ? theme.colors.blueBg : theme.colors.orangeBg }
                ]}>
                  <Text style={[
                    styles.formAmountPrefixText,
                    { color: supplierActiveTab === 'Credit' ? theme.colors.blue : theme.colors.orange }
                  ]}>Rs.</Text>
                </View>
                <TextInput
                  style={styles.formAmountInput}
                  placeholder="0.00"
                  placeholderTextColor={theme.colors.textSecondary}
                  keyboardType="numeric"
                  value={newSupplierAmount}
                  onChangeText={setNewSupplierAmount}
                />
              </View>
            </View>

            {/* Date */}
            <View style={styles.formFieldGroup}>
              <Text style={styles.formFieldLabel}>
                {supplierActiveTab === 'Credit' ? 'Due Date' : 'Cheque Date'}
              </Text>
              <TouchableOpacity
                style={styles.formDateButton}
                onPress={() => setSupplierDatePickerVisible(true)}
                activeOpacity={0.7}
              >
                <Calendar size={16} color={theme.colors.textSecondary} style={{ marginRight: 8 }} />
                <Text style={styles.formDateButtonText}>
                  {newSupplierDate
                    ? newSupplierDate
                    : `Select ${supplierActiveTab === 'Credit' ? 'due' : 'cheque'} date`}
                </Text>
                <ChevronRight size={14} color={theme.colors.textSecondary} style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>
            </View>

            {/* Submit */}
            <TouchableOpacity
              style={[
                styles.supplierModalSubmitBtn,
                { backgroundColor: supplierActiveTab === 'Credit' ? theme.colors.blue : theme.colors.orange }
              ]}
              onPress={handleAddSupplierItem}
              activeOpacity={0.8}
            >
              <Plus size={18} color="#ffffff" style={{ marginRight: 8 }} />
              <Text style={styles.supplierModalSubmitText}>
                {supplierActiveTab === 'Credit' ? 'Add Credit Bill' : 'Add Cheque Record'}
              </Text>
            </TouchableOpacity>

          </View>
        </MotiView>
      </View>
    </Modal>
    </>
  );
}
