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

/** Moved unchanged from app/credit-management.tsx. */
export default function CustomerList(props: any) {
  const { busyBill, activePaymentEditBillNum, activeTab, cashConfig, chequeSummary, clickedButtons, creditSummary, customerPhones, expandedCustomerId, filteredData, getBillAgeInDays, handleConfirmCheque, handleFinishCredit, handleReturnCheque, handleUndoReturn, returnedSummary, handleSavePayment, markClicked, paymentAccount, paymentAmountInput, searchQuery, setActiveDateEditBillNum, setActivePaymentEditBillNum, setActiveTab, setClickedButtons, setCustomerDatePickerVisible, setDateInput, setExpandedCustomerId, setPaymentAccount, setPaymentAmountInput, setSearchQuery, setShowCleared, showCleared, toggleExpandCustomer } = props;
  return (
    <>
    <FlatList
    data={filteredData}
    keyExtractor={(item) => item.customerId}
    contentContainerStyle={styles.listContent}
    ListHeaderComponent={
      <>
        {/* ── Total Outstanding ── */}
        <MotiView
          from={{ opacity: 0, translateY: -8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300 }}
          style={styles.totalTile}
        >
          <Text style={styles.totalLabel}>TOTAL OUTSTANDING</Text>
          <Text style={styles.totalValue} numberOfLines={1} adjustsFontSizeToFit>
            Rs. {((creditSummary?.totalValue || 0) + (chequeSummary?.totalValue || 0) + (returnedSummary?.totalValue || 0))
              .toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
        </MotiView>

        {/* ── Summary Tiles ── */}
        <View style={styles.tilesContainer}>
          {/* Credit Tile */}
          <MotiView
            from={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'timing', duration: 250 }}
            style={[styles.tile, activeTab === 'Credit' && styles.activeTileBorder]}
          >
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => {
                setActiveTab('Credit');
                setExpandedCustomerId(null);
              }}
              style={styles.tileInner}
            >
              <View style={[styles.iconContainer, { backgroundColor: theme.colors.blueBg }]}>
                <CreditCard color={theme.colors.blue} size={20} />
              </View>
              <Text style={styles.tileLabel}>Pending Credit</Text>
              <Text style={[styles.tileValue, { color: theme.colors.blue }]}>
                Rs. {((creditSummary?.totalValue || 0) / 1000).toFixed(1)}k
              </Text>
              <Text style={styles.tileSub}>
                {creditSummary?.count || 0} customers outstanding
              </Text>
              <Text style={[styles.tileSub, { color: theme.colors.red, marginTop: 2, fontFamily: 'Inter_600SemiBold' }]}>
                Rs. {((creditSummary?.overdueValue || 0) / 1000).toFixed(1)}k overdue
              </Text>
            </TouchableOpacity>
          </MotiView>

          {/* Cheque Tile */}
          <MotiView
            from={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'timing', duration: 250, delay: 50 }}
            style={[styles.tile, activeTab === 'Cheque' && styles.activeTileBorder]}
          >
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => {
                setActiveTab('Cheque');
                setExpandedCustomerId(null);
              }}
              style={styles.tileInner}
            >
              <View style={[styles.iconContainer, { backgroundColor: theme.colors.orangeBg }]}>
                <Banknote color={theme.colors.orange} size={20} />
              </View>
              <Text style={styles.tileLabel}>Pending Cheques</Text>
              <Text style={[styles.tileValue, { color: theme.colors.orange }]}>
                Rs. {((chequeSummary?.totalValue || 0) / 1000).toFixed(1)}k
              </Text>
              <Text style={styles.tileSub}>
                {chequeSummary?.count || 0} cheques pending
              </Text>
            </TouchableOpacity>
          </MotiView>

          {/* Returned Cheque Tile */}
          <MotiView
            from={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'timing', duration: 250, delay: 100 }}
            style={[styles.tile, activeTab === 'Return' && styles.activeTileBorder]}
          >
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => {
                setActiveTab('Return');
                setExpandedCustomerId(null);
              }}
              style={styles.tileInner}
            >
              <View style={[styles.iconContainer, { backgroundColor: theme.colors.redBg }]}>
                <X color={theme.colors.red} size={20} />
              </View>
              <Text style={styles.tileLabel}>Rtn Cheques</Text>
              <Text style={[styles.tileValue, { color: theme.colors.red }]}>
                Rs. {((returnedSummary?.totalValue || 0) / 1000).toFixed(1)}k
              </Text>
              <Text style={styles.tileSub}>
                {returnedSummary?.count || 0} to collect
              </Text>
            </TouchableOpacity>
          </MotiView>
        </View>

        {/* ── Tab Selector, Search, Cleared Toggle ── */}
        <View style={styles.searchAndTabContainer}>
          <View style={styles.tabsRow}>
            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'Credit' && styles.activeTabButton]}
              onPress={() => {
                setActiveTab('Credit');
                setExpandedCustomerId(null);
              }}
            >
              <Text style={[styles.tabButtonText, activeTab === 'Credit' && styles.activeTabButtonText]}>
                Credit Bills
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'Cheque' && styles.activeTabButton]}
              onPress={() => {
                setActiveTab('Cheque');
                setExpandedCustomerId(null);
              }}
            >
              <Text style={[styles.tabButtonText, activeTab === 'Cheque' && styles.activeTabButtonText]}>
                Cheque Bills
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'Return' && styles.activeTabButton]}
              onPress={() => {
                setActiveTab('Return');
                setExpandedCustomerId(null);
              }}
            >
              <Text style={[styles.tabButtonText, activeTab === 'Return' && styles.activeTabButtonText]}>
                Rtn Cheques
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.searchBar}>
            <Search color={theme.colors.textSecondary} size={20} style={styles.searchIcon} />
            <TextInput
              placeholder={`Search ${activeTab === 'Return' ? 'returned cheque' : activeTab.toLowerCase()} customers or routes...`}
              placeholderTextColor={theme.colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={styles.searchInput}
            />
          </View>

          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Show Cleared / Paid Bills</Text>
            <Switch
              value={showCleared}
              onValueChange={setShowCleared}
              trackColor={{ false: theme.colors.border, true: theme.colors.blueBg }}
              thumbColor={showCleared ? theme.colors.blue : '#f4f3f4'}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          {activeTab === 'Return' ? 'Returned Cheque' : activeTab} Customers ({filteredData.length})
        </Text>
      </>
    }
    renderItem={({ item, index }) => {
      const isExpanded = expandedCustomerId === item.customerId;
      
      let cardHighlightStyle: any = null;

      if (activeTab === 'Return' && item.totalValue > 0) {
        cardHighlightStyle = { borderColor: theme.colors.red, backgroundColor: theme.colors.redBg };
      }

      if (activeTab === 'Credit') {
        const pendingBills = item.bills.filter((b: any) => !b.isFullyPaid);
        let maxAge = 0;
        for (const b of pendingBills) {
          const age = getBillAgeInDays(b.date);
          if (age > maxAge) maxAge = age;
        }

        if (maxAge > 30) {
          cardHighlightStyle = {
            borderColor: theme.colors.red,
            backgroundColor: theme.colors.redBg,
          };
        } else if (maxAge > 21) {
          cardHighlightStyle = {
            borderColor: theme.colors.orange,
            backgroundColor: theme.colors.orangeBg,
          };
        }
      }

      return (
        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 250, delay: Math.min(index * 30, 300) }}
          style={[styles.customerCard, isExpanded && styles.expandedCustomerCard, cardHighlightStyle]}
        >
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => toggleExpandCustomer(item.customerId)}
            style={styles.cardHeader}
          >
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.avatar, { backgroundColor: activeTab === 'Credit' ? theme.colors.blueBg : activeTab === 'Cheque' ? theme.colors.orangeBg : theme.colors.redBg }]}>
                <Users color={activeTab === 'Credit' ? theme.colors.blue : activeTab === 'Cheque' ? theme.colors.orange : theme.colors.red} size={20} />
              </View>
              <View style={styles.customerInfo}>
                <Text style={styles.customerName}>{item.customerName}</Text>
                <View style={styles.routeRow}>
                  <MapPin size={12} color={theme.colors.textSecondary} />
                  <Text style={styles.routeName}>{item.routeName}</Text>
                </View>
                {activeTab === 'Cheque' && item.bills.some((b: any) => b.remainingAmount > 0) ? (
                  <View style={styles.phoneRow}>
                    <Calendar size={12} color={theme.colors.orange} />
                    <Text style={[styles.phoneText, { color: theme.colors.orange, fontFamily: 'Inter_600SemiBold' }]}>
                      Cheque: {item.bills.filter((b: any) => b.remainingAmount > 0).map((b: any) => b.chequeDate).sort().join(', ')}
                    </Text>
                  </View>
                ) : null}
                {customerPhones[item.customerId] ? (
                  <View style={styles.phoneRow}>
                    <Phone size={12} color={theme.colors.textSecondary} />
                    <Text style={styles.phoneText}>{customerPhones[item.customerId]}</Text>
                  </View>
                ) : null}
              </View>
            </View>

            <View style={styles.cardHeaderRight}>
              <Text style={[styles.totalValueText, { color: activeTab === 'Credit' ? theme.colors.blue : activeTab === 'Cheque' ? theme.colors.orange : theme.colors.red }]}>
                Rs. {item.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
              <View style={styles.chevronContainer}>
                {isExpanded ? (
                  <ChevronUp color={theme.colors.textSecondary} size={18} />
                ) : (
                  <ChevronDown color={theme.colors.textSecondary} size={18} />
                )}
              </View>
            </View>
          </TouchableOpacity>

          {isExpanded && (
            <MotiView
              from={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ type: 'timing', duration: 200 }}
              style={styles.billsListContainer}
            >
              <View style={styles.divider} />
              <Text style={styles.billsHeader}>INVOICES & TRANSACTIONS</Text>
              {item.bills.map((bill: any, idx: number) => {
                // Skip cleared bills if showCleared is false
                if (!showCleared && (bill.isFullyPaid || bill.isConfirmed)) {
                  return null;
                }

                const isCredit = activeTab !== 'Cheque';
                const isReturn = activeTab === 'Return';
                return (
                  <View key={bill.billNumber + idx} style={[styles.billItemCard, (bill.isFullyPaid || bill.isConfirmed) && styles.clearedBillItem]}>
                    <View style={styles.billItemHeader}>
                      <View style={styles.billItemHeaderLeft}>
                        <Receipt size={14} color={theme.colors.textSecondary} />
                        <Text style={styles.billNumberText}>No: {bill.billNumber}</Text>
                      </View>
                      {bill.isFullyPaid || bill.isConfirmed ? (
                        <View style={styles.clearedBadge}>
                          <CheckCircle2 size={12} color={theme.colors.green} />
                          <Text style={styles.clearedText}>Cleared</Text>
                        </View>
                      ) : (
                        <View style={styles.pendingBadge}>
                          <Text style={styles.pendingText}>Pending</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.billDetailsRow}>
                      <View style={styles.billDetailCol}>
                        <Text style={styles.detailLabel}>Invoice Date</Text>
                        <View style={styles.iconTextRow}>
                          <Calendar size={12} color={theme.colors.textSecondary} />
                          <Text style={styles.detailValue}>{bill.date}</Text>
                        </View>
                      </View>
                      
                      <View style={styles.billDetailCol}>
                        <Text style={styles.detailLabel}>Total Amount</Text>
                        <Text style={styles.detailValueBold}>
                          Rs. {bill.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </Text>
                      </View>
                    </View>

                    {isReturn && (
                      <View style={[styles.statsTextRow, { marginBottom: 8 }]}>
                        <Text style={[styles.statsText, { color: theme.colors.red, fontFamily: 'Inter_600SemiBold' }]}>
                          Cheque returned: {bill.returnedDate}
                        </Text>
                        {!bill.isFullyPaid && (
                          <TouchableOpacity onPress={() => handleUndoReturn(bill.billNumber)} disabled={busyBill !== null} hitSlop={8}>
                            {busyBill === bill.billNumber
                              ? <ActivityIndicator size="small" color={theme.colors.textSecondary} />
                              : <Text style={[styles.statsText, { textDecorationLine: 'underline' }]}>Undo return</Text>}
                          </TouchableOpacity>
                        )}
                      </View>
                    )}

                    {/* ── Credit Specific Payments UI ── */}
                    {isCredit && (
                      <View style={styles.creditStatsContainer}>
                        <View style={styles.progressBarBg}>
                          <View 
                            style={[
                              styles.progressBarFill, 
                              { width: `${Math.min(100, (bill.paidAmount / bill.amount) * 100)}%` }
                            ]} 
                          />
                        </View>
                        <View style={styles.statsTextRow}>
                          <Text style={styles.statsText}>Paid: Rs. {bill.paidAmount.toLocaleString()}</Text>
                          <Text style={[styles.statsText, { fontFamily: 'Inter_600SemiBold', color: theme.colors.blue }]}>
                            Remaining: Rs. {bill.remainingAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </Text>
                        </View>

                        <View style={styles.creditActionsRow}>
                          {bill.isFullyPaid ? (
                            <View style={[styles.finishButton, { backgroundColor: theme.colors.green, borderColor: theme.colors.green, opacity: 0.9 }]}>
                              <Check size={14} color="#ffffff" style={{ marginRight: 4 }} />
                              <Text style={[styles.finishButtonText, { color: '#ffffff' }]}>
                                {isReturn ? 'Finish Rtn Bill (Paid)' : 'Finish Credit (Paid)'}
                              </Text>
                            </View>
                          ) : (
                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', justifyContent: 'flex-start' }}>
                                <TouchableOpacity
                                  style={[
                                    styles.payButton, 
                                    (clickedButtons[bill.billNumber + '_pay'] || activePaymentEditBillNum === bill.billNumber) && { backgroundColor: theme.colors.green }
                                  ]}
                                  disabled={clickedButtons[bill.billNumber + '_pay'] || activePaymentEditBillNum === bill.billNumber}
                                  onPress={() => {
                                    setClickedButtons((prev: Record<string, boolean>) => ({ ...prev, [bill.billNumber + '_pay']: true }));
                                    setActivePaymentEditBillNum(bill.billNumber);
                                    setPaymentAmountInput('');
                                  }}
                                >
                                  <Plus size={14} color="#ffffff" style={{ marginRight: 4 }} />
                                  <Text style={styles.payButtonText}>Pay Partial</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={[
                                    styles.finishButton,
                                    clickedButtons[bill.billNumber + '_finish'] && { backgroundColor: theme.colors.green, borderColor: theme.colors.green }
                                  ]}
                                  disabled={clickedButtons[bill.billNumber + '_finish']}
                                  onPress={() => {
                                    markClicked(bill.billNumber + '_finish');
                                    handleFinishCredit(bill.billNumber, bill.amount, item.customerName);
                                  }}
                                >
                                  <Check 
                                    size={14} 
                                    color={clickedButtons[bill.billNumber + '_finish'] ? '#ffffff' : theme.colors.green} 
                                    style={{ marginRight: 4 }} 
                                  />
                                  <Text style={[styles.finishButtonText, clickedButtons[bill.billNumber + '_finish'] && { color: '#ffffff' }]}>
                                    {isReturn ? 'Finish Rtn Bill' : 'Finish Credit'}
                                  </Text>
                                </TouchableOpacity>
                              </View>

                              {activePaymentEditBillNum === bill.billNumber && (
                                <View style={{ marginTop: 8 }}>
                                  {/* Customer name label */}
                                  <Text style={styles.paymentCustomerLabel}>
                                    Receiving from: <Text style={{ color: theme.colors.blue }}>{item.customerName}</Text>
                                  </Text>

                                  {/* Account selector pills */}
                                  <View style={styles.accountPillRow}>
                                    {([
                                      { key: 'cash_on_hand', label: cashConfig?.cash_on_hand_name || 'Cash' },
                                      { key: 'bank_1',       label: cashConfig?.bank_1_name || 'Bank 1' },
                                      { key: 'bank_2',       label: cashConfig?.bank_2_name || 'Bank 2' },
                                      { key: 'ac_account',   label: cashConfig?.ac_account_name || 'A/C' },
                                    ] as const).map(({ key, label }) => (
                                      <TouchableOpacity
                                        key={key}
                                        style={[
                                          styles.accountPill,
                                          paymentAccount === key && styles.accountPillActive,
                                        ]}
                                        onPress={() => setPaymentAccount(key)}
                                      >
                                        <Text style={[
                                          styles.accountPillText,
                                          paymentAccount === key && styles.accountPillTextActive,
                                        ]}>
                                          {label}
                                        </Text>
                                      </TouchableOpacity>
                                    ))}
                                  </View>

                                  {/* Amount input + confirm/cancel */}
                                  <View style={styles.inlineEditRow}>
                                    <TextInput
                                      placeholder="Payment Amount"
                                      placeholderTextColor={theme.colors.textSecondary}
                                      keyboardType="numeric"
                                      value={paymentAmountInput}
                                      onChangeText={setPaymentAmountInput}
                                      style={styles.paymentInput}
                                      autoFocus
                                    />
                                    <TouchableOpacity
                                      style={[
                                        styles.actionIconButton, 
                                        { backgroundColor: clickedButtons[bill.billNumber + '_save_payment'] ? '#22c55e' : theme.colors.green },
                                      ]}
                                      disabled={clickedButtons[bill.billNumber + '_save_payment']}
                                      onPress={() => handleSavePayment(bill.billNumber, bill.amount, bill.paidAmount)}
                                    >
                                      <Check size={16} color="#ffffff" />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                      style={[styles.actionIconButton, { backgroundColor: theme.colors.red }]}
                                      onPress={() => {
                                        setActivePaymentEditBillNum(null);
                                        setPaymentAmountInput('');
                                        setPaymentAccount('cash_on_hand');
                                        setClickedButtons((prev: Record<string, boolean>) => ({ ...prev, [bill.billNumber + '_pay']: false }));
                                      }}
                                    >
                                      <X size={16} color="#ffffff" />
                                    </TouchableOpacity>
                                  </View>
                                </View>
                              )}
                            </View>
                          )}
                        </View>
                      </View>
                    )}

                    {/* ── Cheque Specific Date & Clearance UI ── */}
                    {!isCredit && (
                      <View style={styles.chequeContainer}>
                        {bill.paidAmount > 0 && bill.paidAmount < bill.amount && (
                          <View style={[styles.statsTextRow, { marginBottom: 8 }]}>
                            <Text style={styles.statsText}>Cash: Rs. {bill.paidAmount.toLocaleString()}</Text>
                            <Text style={[styles.statsText, { fontFamily: 'Inter_600SemiBold', color: theme.colors.orange }]}>
                              Cheque: Rs. {(bill.amount - bill.paidAmount).toLocaleString()}
                            </Text>
                          </View>
                        )}

                        {!bill.isFullyPaid && !bill.isConfirmed && (
                          <View style={{ marginBottom: 8 }}>
                            {activePaymentEditBillNum !== bill.billNumber ? (
                              <TouchableOpacity
                                style={[styles.payButton, { alignSelf: 'flex-start' }]}
                                onPress={() => {
                                  setActivePaymentEditBillNum(bill.billNumber);
                                  setPaymentAmountInput('');
                                  setPaymentAccount('cash_on_hand');
                                }}
                              >
                                <Plus size={14} color="#ffffff" style={{ marginRight: 4 }} />
                                <Text style={styles.payButtonText}>Partial Cash</Text>
                              </TouchableOpacity>
                            ) : (
                              <View>
                                <View style={styles.accountPillRow}>
                                  {([
                                    { key: 'cash_on_hand', label: cashConfig?.cash_on_hand_name || 'Cash' },
                                    { key: 'bank_1',       label: cashConfig?.bank_1_name || 'Bank 1' },
                                    { key: 'bank_2',       label: cashConfig?.bank_2_name || 'Bank 2' },
                                    { key: 'ac_account',   label: cashConfig?.ac_account_name || 'A/C' },
                                  ] as const).map(({ key, label }) => (
                                    <TouchableOpacity
                                      key={key}
                                      style={[styles.accountPill, paymentAccount === key && styles.accountPillActive]}
                                      onPress={() => setPaymentAccount(key)}
                                    >
                                      <Text style={[styles.accountPillText, paymentAccount === key && styles.accountPillTextActive]}>
                                        {label}
                                      </Text>
                                    </TouchableOpacity>
                                  ))}
                                </View>
                                <View style={styles.inlineEditRow}>
                                  <TextInput
                                    placeholder="Cash Amount"
                                    placeholderTextColor={theme.colors.textSecondary}
                                    keyboardType="numeric"
                                    value={paymentAmountInput}
                                    onChangeText={setPaymentAmountInput}
                                    style={styles.paymentInput}
                                    autoFocus
                                  />
                                  <TouchableOpacity
                                    style={[styles.actionIconButton, { backgroundColor: theme.colors.green }]}
                                    disabled={clickedButtons[bill.billNumber + '_save_payment']}
                                    onPress={() => handleSavePayment(bill.billNumber, bill.amount, bill.paidAmount)}
                                  >
                                    <Check size={16} color="#ffffff" />
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    style={[styles.actionIconButton, { backgroundColor: theme.colors.red }]}
                                    onPress={() => {
                                      setActivePaymentEditBillNum(null);
                                      setPaymentAmountInput('');
                                    }}
                                  >
                                    <X size={16} color="#ffffff" />
                                  </TouchableOpacity>
                                </View>
                              </View>
                            )}
                          </View>
                        )}

                        <View style={styles.chequeDateRow}>
                          <Text style={styles.detailLabel}>Cheque Date</Text>
                          <View style={styles.dateDisplayRow}>
                            <Text style={styles.chequeDateText}>
                              {bill.chequeDate && bill.chequeDate.length >= 10 
                                ? `Cheque: ${bill.chequeDate.substring(5)}` 
                                : bill.chequeDate || 'Not Set'}
                            </Text>
                            {!bill.isConfirmed && !bill.isFullyPaid && (
                              <TouchableOpacity
                                onPress={() => {
                                  setActiveDateEditBillNum(bill.billNumber);
                                  setDateInput(bill.chequeDate || new Date().toLocaleDateString('en-CA'));
                                  setCustomerDatePickerVisible(true);
                                }}
                                style={styles.pencilButton}
                                activeOpacity={0.7}
                              >
                                <Edit2 size={12} color={theme.colors.textSecondary} />
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>

                        {bill.isConfirmed || bill.isFullyPaid ? (
                          <View
                            style={[
                              styles.confirmChequeButton,
                              { backgroundColor: theme.colors.green }
                            ]}
                          >
                            <CheckCircle2 size={14} color="#ffffff" style={{ marginRight: 6 }} />
                            <Text style={styles.confirmChequeButtonText}>
                              {bill.isConfirmed ? 'Confirm Cleared (Cleared)' : 'Paid in Cash'}
                            </Text>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={[
                              styles.confirmChequeButton,
                              clickedButtons[bill.billNumber + '_confirm'] && { backgroundColor: theme.colors.green }
                            ]}
                            disabled={clickedButtons[bill.billNumber + '_confirm']}
                            onPress={() => {
                              setClickedButtons((prev: Record<string, boolean>) => ({ ...prev, [bill.billNumber + '_confirm']: true }));
                              handleConfirmCheque(bill.billNumber, bill.remainingAmount);
                            }}
                          >
                            <CheckCircle2 size={14} color="#ffffff" style={{ marginRight: 6 }} />
                            <Text style={styles.confirmChequeButtonText}>Confirm Cleared</Text>
                          </TouchableOpacity>
                        )}

                        {!bill.isConfirmed && !bill.isFullyPaid && (
                          <TouchableOpacity
                            style={[styles.confirmChequeButton, { backgroundColor: theme.colors.red, marginTop: 8 }]}
                            disabled={busyBill !== null}
                            onPress={() => handleReturnCheque(bill.billNumber, bill.remainingAmount, item.customerName)}
                          >
                            {busyBill === bill.billNumber ? (
                              <ActivityIndicator size="small" color="#ffffff" />
                            ) : (
                              <>
                                <X size={14} color="#ffffff" style={{ marginRight: 6 }} />
                                <Text style={styles.confirmChequeButtonText}>Cheque Returned</Text>
                              </>
                            )}
                          </TouchableOpacity>
                        )}
                      </View>
                    )}
                  </View>
                );
              })}
            </MotiView>
          )}
        </MotiView>
      );
    }}
    ListEmptyComponent={
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No customers found matching the criteria.</Text>
      </View>
    }
  />
    </>
  );
}
