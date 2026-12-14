import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, ScrollView, TextInput, Modal, Alert } from 'react-native';
import { useDashboardData } from '../../src/hooks/useDashboardData';
import { theme } from '../../src/theme';
import { PressableScale, Segments } from '../../src/components/ui';
import { Search, X, TrendingUp, Plus, Check, Store } from 'lucide-react-native';
import { LineChart, BarChart } from 'react-native-gifted-charts';
import { router } from 'expo-router';
import { useSuppliers } from '../../src/hooks/useSuppliers';
import { supplierIdsOf, productIdsOf } from '../../src/services/suppliers';
import { SellersModal, ProductSellersModal } from '../../src/components/planner/SellerModals';

const filters = [
  { id: 'all', label: 'All Items' },
  { id: 'urgent', label: 'Urgent' },
  { id: 'soon', label: 'Soon' },
  { id: 'healthy', label: 'Healthy' },
  { id: 'overstock', label: 'Overstock' },
  { id: 'dead', label: 'Dead stock' },
  { id: 'growing', label: 'Growing' },
  { id: 'season', label: 'Season' },
];

// The planner's earlier colours: chips are blue, stock states keep their own
const CHIP_BLUE = { color: '#2563eb', bg: '#eff6ff' };
const STATE_COLORS: Record<string, { color: string; bg: string }> = {
  urgent: { color: '#dc2626', bg: '#fef2f2' },
  soon: { color: '#d97706', bg: '#fffbeb' },
  healthy: { color: '#059669', bg: '#ecfdf5' },
  overstock: { color: '#ea580c', bg: '#fff7ed' },
  dead: { color: '#6b7280', bg: '#f3f4f6' },
  growing: { color: '#0891b2', bg: '#ecfeff' },
  season: { color: '#7c3aed', bg: '#f5f3ff' },
};

function chartData(item: any): { value: number; label: string; qty: number }[] {
  return item.monthlyHistory.map((h: any) => {
    const dateObj = new Date(h.month + '-01');
    const monthStr = dateObj.toLocaleString('en-US', { month: 'short' });
    const yearStr = dateObj.getFullYear().toString().substring(2);
    return { value: h.qty, label: `${monthStr} '${yearStr}`, qty: h.qty };
  });
}

export default function ReorderScreen() {
  const { calculations, loading, addToOrder, orderItems, selectedSector } = useDashboardData();
  const [classFilter, setClassFilter] = useState('all');
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [selectedChartItem, setSelectedChartItem] = useState<any>(null);
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
  const [orderQuantities, setOrderQuantities] = useState<Record<string, string>>({});
  const [editingQtyId, setEditingQtyId] = useState<string | null>(null);
  const sellers = useSuppliers();
  const [sellerFilter, setSellerFilter] = useState<string | null>(null);
  const [sellersOpen, setSellersOpen] = useState(false);
  const [assignItem, setAssignItem] = useState<any>(null);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.blue} />
      </View>
    );
  }

  let items = calculations;
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    items = items.filter((c: any) => c.productName.toLowerCase().includes(q));
  }
  switch (filter) {
    case 'urgent': items = items.filter((c: any) => c.status === 'urgent'); break;
    case 'overstock': items = items.filter((c: any) => c.status === 'overstock'); break;
    case 'soon': items = items.filter((c: any) => c.status === 'soon'); break;
    case 'healthy': items = items.filter((c: any) => c.status === 'healthy'); break;
    case 'dead': items = items.filter((c: any) => c.status === 'dead'); break;
    case 'growing': items = items.filter((c: any) => c.growthRate > 10 && c.totalQty > 0); break;
    case 'season': items = items.filter((c: any) => c.isSeason); break;
  }
  
  const classes = Array.from(new Set<string>(calculations.map((c: any) => c.itemClass).filter(Boolean))).sort();
  if (classFilter !== 'all') items = items.filter((c: any) => c.itemClass === classFilter);

  // a deleted seller must not keep the list filtered
  const activeSeller = sellers.suppliers.some((s) => s.id === sellerFilter) ? sellerFilter : null;
  if (activeSeller) {
    const ids = new Set(productIdsOf(sellers.links, activeSeller));
    items = items.filter((c: any) => ids.has(c.productId));
  }

  // A-Fast first, then items that need an order, each by lowest days of cover
  const rank = (c: any) => (c.itemClass === 'A-Fast' ? 0 : c.orderQty > 0 ? 1 : 2);
  items = [...items].sort((a: any, b: any) => rank(a) - rank(b) || a.stockCoverage - b.stockCoverage || b.priorityScore - a.priorityScore);

  const suggested = items.filter((c: any) => c.orderQty > 0);
  const budget = suggested.reduce((s: number, c: any) => s + c.orderQty * (c.lastPurchaseCost || 0), 0);
  const cartTotal = orderItems.reduce((s, i) => s + i.qty * i.lastCost, 0);
  const money = (v: number) => `Rs. ${Math.round(v).toLocaleString('en-US')}`;

  const renderItem = ({ item }: { item: any }) => {
    const isAdded = orderItems.some((oi) => oi.productId === item.productId);
    const sellerIds = supplierIdsOf(sellers.links, item.productId);
    const sellerNames = sellers.suppliers.filter((s) => sellerIds.includes(s.id)).map((s) => s.name).join(', ');

    return (
      <PressableScale onPress={() => setSelectedItem(item)} style={styles.itemCard}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemName}>{item.productName}</Text>
            <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
              <View style={[styles.statusBadge, { backgroundColor: item.confidenceLevel === 'High' ? theme.colors.greenBg : item.confidenceLevel === 'Medium' ? theme.colors.yellowBg : theme.colors.border }]}>
                <Text style={[styles.statusText, { color: item.confidenceLevel === 'High' ? theme.colors.green : item.confidenceLevel === 'Medium' ? theme.colors.yellow : theme.colors.textSecondary }]}>
                  {item.confidenceLevel} confidence
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: (STATE_COLORS[item.status] || STATE_COLORS.healthy).bg }]}>
                <Text style={[styles.statusText, { color: (STATE_COLORS[item.status] || STATE_COLORS.healthy).color }]}>{item.statusLabel}</Text>
              </View>
            </View>
          </View>

          <Text style={[styles.statLabel, { marginBottom: theme.spacing.sm }]}>
            {item.itemClass} · {item.forecastMethod === 'AI' ? 'AI' : 'Baseline'}
            {item.isSeason ? ` · Season, suggests ${item.seasonOrderQty}` : ''}
          </Text>

          <TouchableOpacity style={styles.sellerRow} onPress={() => setAssignItem(item)} activeOpacity={0.7}>
            <Store size={14} color={theme.colors.blue} />
            <Text style={styles.sellerText} numberOfLines={1}>{sellerNames || 'Choose seller'}</Text>
          </TouchableOpacity>

          <View style={styles.statsRow}>
            {[
              ['Weekly', item.weeklyDemand.toFixed(1), theme.colors.text],
              ['Stock', item.currentStock, item.currentStock === 0 ? theme.colors.red : theme.colors.text],
              ['Cover', item.stockCoverage === 999 ? '∞' : `${Math.round(item.stockCoverage)}d`, item.stockCoverage < 14 ? theme.colors.red : theme.colors.text],
              ['Order', item.orderQty, theme.colors.blue],
              ['Cost', item.orderQty > 0 ? money(item.orderQty * (item.lastPurchaseCost || 0)) : '-', theme.colors.text],
            ].map(([label, value, color]: any) => (
              <View key={label} style={[styles.statBox, label === 'Cost' && { flex: 1.6 }]}>
                <Text style={styles.statLabel}>{label}</Text>
                <Text style={[styles.statValue, { color, fontSize: 13 }]} numberOfLines={1}>{value}</Text>
              </View>
            ))}
          </View>

          <View style={styles.salesRow}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Total Revenue</Text>
              <Text style={[styles.salesValue, { color: theme.colors.blue }]}>Rs. {(item.revenue / 1000).toFixed(1)}k</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Total Profit</Text>
              <Text style={[styles.salesValue, { color: theme.colors.green }]}>Rs. {(item.profit / 1000).toFixed(1)}k</Text>
            </View>
          </View>

          <View style={styles.orderActionRow}>
            <Text style={styles.orderActionLabel}>Order Qty:</Text>
            {editingQtyId === item.productId ? (
              <TextInput
                style={styles.orderInput}
                inputMode="numeric"
                autoFocus={true}
                placeholder={String(item.orderQty > 0 ? item.orderQty : 0)}
                placeholderTextColor={theme.colors.textSecondary}
                value={orderQuantities[item.productId] !== undefined ? orderQuantities[item.productId] : String(item.orderQty > 0 ? item.orderQty : '')}
                onChangeText={(text) => {
                  const cleaned = text.replace(/[^0-9]/g, '');
                  setOrderQuantities(prev => ({ ...prev, [item.productId]: cleaned }));
                }}
                onBlur={() => {
                  setEditingQtyId(null);
                  if (orderQuantities[item.productId] === '') {
                    setOrderQuantities(prev => {
                      const next = { ...prev };
                      delete next[item.productId];
                      return next;
                    });
                  }
                }}
                onSubmitEditing={() => {
                  setEditingQtyId(null);
                  if (orderQuantities[item.productId] === '') {
                    setOrderQuantities(prev => {
                      const next = { ...prev };
                      delete next[item.productId];
                      return next;
                    });
                  }
                }}
              />
            ) : (
              <TouchableOpacity
                style={styles.qtyValueBtn}
                onPress={() => {
                  setEditingQtyId(item.productId);
                  setOrderQuantities(prev => ({ ...prev, [item.productId]: '' }));
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.qtyValueText}>
                  {orderQuantities[item.productId] !== undefined ? (orderQuantities[item.productId] || '0') : String(item.orderQty > 0 ? item.orderQty : '0')}
                </Text>
                <Text style={styles.qtyEditHintText}> ✎</Text>
              </TouchableOpacity>
            )}
            <PressableScale
              style={[styles.plusBtn, isAdded && { backgroundColor: theme.colors.green }]}
              accessibilityRole="button"
              onPress={() => {
                const enteredText = orderQuantities[item.productId];
                const defaultQty = item.orderQty > 0 ? item.orderQty : 0;
                const qty = enteredText !== undefined ? (parseInt(enteredText, 10) || 0) : defaultQty;
                if (qty <= 0) {
                  Alert.alert('Invalid Quantity', 'Please enter a quantity greater than 0');
                  return;
                }
                addToOrder(item, qty);
              }}
            >
              {isAdded ? <Check size={16} color="#fff" /> : <Plus size={16} color="#fff" />}
              <Text style={styles.plusText}>{isAdded ? 'Added' : 'Add'}</Text>
            </PressableScale>

            <PressableScale
              style={styles.chartIconBtn}
              onPress={() => { setChartType('bar'); setSelectedChartItem(item); }}
              accessibilityRole="button"
              accessibilityLabel="Sales chart"
            >
              <TrendingUp size={18} color={theme.colors.blue} />
            </PressableScale>
          </View>
      </PressableScale>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Purchase Planner</Text>
        <Text style={styles.headerSub}>{items.length} items · {selectedSector}</Text>
        <View style={styles.budgetBox}>
          <View style={styles.statBox}>
            <Text style={styles.headerSub}>Suggested budget ({suggested.length} items)</Text>
            <Text style={styles.budgetValue}>{money(budget)}</Text>
          </View>
          <View>
            <Text style={styles.headerSub}>In order cart</Text>
            <Text style={styles.budgetValue}>{money(cartTotal)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Search size={18} color={theme.colors.textSecondary} />
        <TextInput 
          style={styles.searchInput}
          placeholder="Search item..."
          placeholderTextColor={theme.colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={styles.filtersWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filters, { paddingBottom: 0 }]}>
          {['all', ...classes].map(c => (
            <TouchableOpacity key={c} style={[styles.filterChip, classFilter === c && styles.filterChipActive]} onPress={() => setClassFilter(c)}>
              <Text style={[styles.filterText, classFilter === c && styles.filterTextActive]}>{c === 'all' ? 'All Classes' : c}</Text>
            </TouchableOpacity>
          ))}
          {sellers.suppliers.map(s => (
            <TouchableOpacity key={s.id} style={[styles.filterChip, activeSeller === s.id && styles.filterChipActive]} onPress={() => setSellerFilter(activeSeller === s.id ? null : s.id)}>
              <Text style={[styles.filterText, activeSeller === s.id && styles.filterTextActive]}>{s.name}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.filterChip} onPress={() => setSellersOpen(true)}>
            <Text style={[styles.filterText, { color: CHIP_BLUE.color }]}>+ Sellers</Text>
          </TouchableOpacity>
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {filters.map(f => {
            const tone = STATE_COLORS[f.id];
            const on = filter === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[styles.filterChip, tone && { backgroundColor: tone.bg, borderColor: tone.bg }, on && (tone ? { backgroundColor: tone.color, borderColor: tone.color } : styles.filterChipActive)]}
                onPress={() => setFilter(f.id)}
              >
                <Text style={[styles.filterText, tone && { color: tone.color }, on && styles.filterTextActive]}>{f.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={items}
        keyExtractor={item => item.productId}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={[styles.emptyText, { textAlign: 'center' }]}>No items for these filters</Text>}
      />

      {sellersOpen && <SellersModal store={sellers} products={calculations} onClose={() => setSellersOpen(false)} />}
      {assignItem && <ProductSellersModal store={sellers} product={assignItem} onClose={() => setAssignItem(null)} />}

      <Modal visible={!!selectedItem} transparent animationType="slide">
        {selectedItem && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setSelectedItem(null)} style={[styles.closeBtn, { marginRight: 12 }]}>
                  <X size={24} color={theme.colors.textSecondary} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>{selectedItem.productName}</Text>
                  <Text style={styles.modalSubtitle}>Class: {selectedItem.itemClass} ● Sold: {selectedItem.totalQty} ● Rev: Rs.{(selectedItem.revenue / 1000).toFixed(0)}k ● Last Cost: Rs.{selectedItem.lastPurchaseCost.toFixed(2)}</Text>
                </View>
              </View>

              <ScrollView style={styles.modalScroll}>
                <View style={styles.recBox}>
                  <View style={styles.recItem}>
                    <Text style={styles.recLabel}>Stock</Text>
                    <Text style={[styles.recVal, { color: selectedItem.currentStock === 0 ? theme.colors.red : selectedItem.currentStock <= selectedItem.lowStockQty ? theme.colors.yellow : theme.colors.green }]}>{selectedItem.currentStock}</Text>
                  </View>
                  <View style={styles.recItem}>
                    <Text style={styles.recLabel}>Need Order</Text>
                    <Text style={[styles.recVal, { color: theme.colors.blue, fontSize: 22 }]}>{selectedItem.orderQty}</Text>
                  </View>
                  <View style={styles.recItem}>
                    <Text style={styles.recLabel}>Method</Text>
                    <Text style={[styles.recVal, { color: theme.colors.green, fontSize: 16 }]}>{selectedItem.forecastMethod === 'AI' ? 'AI' : '12-wk avg'}</Text>
                  </View>
                  <View style={styles.recItem}>
                    <Text style={styles.recLabel}>Status</Text>
                    <Text style={[styles.recVal, { fontSize: 14, color: theme.colors.text }]}>{selectedItem.statusLabel}</Text>
                  </View>
                  <View style={{ width: '100%', marginTop: 8 }}>
                    <Text style={styles.recDetails}>Last 30d: {selectedItem.last30} · Route avg: {selectedItem.routeAvgAll} · {selectedItem.growthRate>0?'+':''}{selectedItem.growthRate}% · {selectedItem.routeCoverage} routes · {selectedItem.trendScore}</Text>
                  </View>
                </View>

                <View style={styles.metricGrid}>
                  {[
                    ['Total Qty', selectedItem.totalQty, 'all time'], 
                    ['Daily Avg', selectedItem.dailyAvg.toFixed(1), 'per day'], 
                    ['Monthly Avg', selectedItem.monthlyAvg, 'last months'],
                    ['Last 7 Days', selectedItem.last7, 'recent'], 
                    ['Last 30 Days', selectedItem.last30, ''], 
                    ['Last 90 Days', selectedItem.last90, ''],
                    ['Route Avg', selectedItem.routeAvgAll, selectedItem.routeCoverage+' routes'], 
                    ['Last 3 Visits', selectedItem.last3RouteAvg, 'avg'],
                    ['Growth Rate', selectedItem.growthRate+'%', selectedItem.growthRate>0?'Rising':selectedItem.growthRate<0?'Falling':'Stable'],
                    ['Frequency', selectedItem.frequency+'%', ''], 
                    ['Customer Coverage', selectedItem.customerCoverage, ''], 
                    ['Route Coverage', selectedItem.routeCoverage, 'routes'],
                    ['Days Since Sale', selectedItem.daysSinceLastSale+'d', selectedItem.daysSinceLastSale>90?'Very old':selectedItem.daysSinceLastSale>30?'Old':'Recent'],
                    ['Lead Time Demand', selectedItem.leadTimeDemand, '7 days'], 
                    ['Safety Stock', selectedItem.safetyStock, 'by class'], 
                    ['Reorder Point', selectedItem.reorderPoint, ''],
                    ['Stock Coverage', selectedItem.stockCoverage===999?'∞':selectedItem.stockCoverage+'d', ''], 
                    ['Revenue', 'Rs.'+(selectedItem.revenue/1000).toFixed(1)+'k', ''],
                    ['Last Purchase Cost', 'Rs.'+selectedItem.lastPurchaseCost.toFixed(2), 'per unit'],
                    ['Profit', 'Rs.'+(selectedItem.profit/1000).toFixed(1)+'k', selectedItem.revenue?'Margin '+((selectedItem.profit/selectedItem.revenue)*100).toFixed(1)+'%':''],
                    ['Stock Value', 'Rs.'+(selectedItem.stockValue/1000).toFixed(1)+'k', ''], 
                    ['GMROI', selectedItem.gmroi === null ? 'N/A' : selectedItem.gmroi+'x', 'yearly profit / stock'],
                    ['Weekly Demand', selectedItem.weeklyDemand.toFixed(1), selectedItem.activeWeeks+'/26 weeks sold'],
                    ['Last Year Window', selectedItem.lastYearSameWindowQty, 'next 4 weeks'],
                    ['Season Order', selectedItem.seasonOrderQty, selectedItem.isSeason ? 'season' : 'no season'],
                    ['Seasonal Index', selectedItem.seasonalIndex.toFixed(2), selectedItem.seasonalIndex>1.2?'High':selectedItem.seasonalIndex<0.8?'Low':'Normal'],
                    ['Next Month', selectedItem.nextMonthForecast, 'forecast'], 
                    ['AI Next Month', selectedItem.aiNextMonthForecast, 'AI forecast'],
                    ['NM Score', selectedItem.smartScore+'/100', selectedItem.smartScore>70?'Strong':selectedItem.smartScore>40?'Fair':''],
                    ['Health', selectedItem.healthScore+'/100', selectedItem.healthScore>70?'Good':selectedItem.healthScore>40?'Watch':'Poor'],
                    ['Priority', selectedItem.priorityScore, 'rank'], 
                    ['Best Forecast', selectedItem.forecastQty, selectedItem.forecastMethod === 'AI' ? 'method: AI' : 'method: 12-wk avg'],
                    ['AI Error', selectedItem.aiWape === null ? 'N/A' : Math.round(selectedItem.aiWape)+'%', 'WAPE, last 3 months'],
                    ['Avg Error', selectedItem.baselineWape === null ? 'N/A' : Math.round(selectedItem.baselineWape)+'%', 'WAPE, last 3 months'],
                    ['Confidence', selectedItem.confidenceLevel, 'forecast'],
                    ['Stockout Date', selectedItem.stockoutDate || 'N/A', selectedItem.stockCoverage !== 999 ? Math.round(selectedItem.stockCoverage)+'d left' : 'Infinite'],
                    ['Lost Sales Est', selectedItem.lostSalesEstimate > 0 ? '~'+selectedItem.lostSalesEstimate : '0', selectedItem.lostSalesEstimate > 0 ? 'Est. missed units' : 'OK'],
                  ].map((m: any, i) => (
                    <View key={i} style={styles.metricItem}>
                      <Text style={styles.metricLabel}>{m[0]}</Text>
                      <Text style={styles.metricVal}>{m[1]}</Text>
                      <Text style={styles.metricSub}>{m[2]}</Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>

      <Modal visible={!!selectedChartItem} transparent animationType="slide">
        {selectedChartItem && (
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { height: '65%' }]}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setSelectedChartItem(null)} style={[styles.closeBtn, { marginRight: 12 }]}>
                  <X size={24} color={theme.colors.textSecondary} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle} numberOfLines={1}>{selectedChartItem.productName}</Text>
                  <Text style={styles.modalSubtitle}>Monthly Sales Qty (Last 12 Months)</Text>
                </View>
              </View>

              <ScrollView style={{ padding: 20 }}>
                {selectedChartItem.monthlyHistory && selectedChartItem.monthlyHistory.some((h: any) => h.qty > 0) ? (
                  <View style={styles.chartWrapper}>
                    <Segments
                      options={[{ id: 'bar', label: 'Bar chart' }, { id: 'line', label: 'Line chart' }]}
                      value={chartType}
                      onChange={setChartType}
                      style={styles.chartTypes}
                    />
                    {chartType === 'bar' ? (
                      <BarChart
                        data={chartData(selectedChartItem).map((d) => ({
                          ...d,
                          topLabelComponent: () => <Text style={styles.barValue}>{d.qty > 0 ? d.qty : ''}</Text>,
                        }))}
                        frontColor={theme.colors.blue}
                        barWidth={24}
                        spacing={18}
                        initialSpacing={10}
                        barBorderTopLeftRadius={4}
                        barBorderTopRightRadius={4}
                        // headroom so the number above the tallest bar is not cut off
                        maxValue={Math.max(4, Math.ceil((Math.max(...chartData(selectedChartItem).map((d) => d.value)) * 1.2) / 4) * 4)}
                        noOfSections={4}
                        hideRules
                        yAxisTextStyle={{ color: theme.colors.textSecondary, fontSize: 10 }}
                        xAxisLabelTextStyle={{ color: theme.colors.textSecondary, fontSize: 9 }}
                        yAxisLabelSuffix=" u"
                        width={280}
                        height={180}
                        isAnimated
                      />
                    ) : (
                    <LineChart
                      data={chartData(selectedChartItem)}
                      color={theme.colors.blue}
                      thickness={3}
                      dataPointsColor={theme.colors.blue}
                      pointerConfig={{
                        pointerStripColor: 'rgba(15, 110, 86, 0.2)',
                        pointerStripWidth: 2,
                        pointerColor: theme.colors.blue,
                        radius: 8,
                        pointerLabelWidth: 120,
                        pointerLabelHeight: 60,
                        activatePointersOnLongPress: true,
                        activatePointersDelay: 50,
                        autoAdjustPointerLabelPosition: true,
                        pointerLabelComponent: (items: any) => {
                          const item = items[0];
                          return (
                            <View style={{
                              height: 50,
                              width: 120,
                              justifyContent: 'center',
                              backgroundColor: theme.colors.card,
                              borderRadius: theme.radius.sm,
                              padding: 8,
                              borderWidth: 1,
                              borderColor: theme.colors.border,
                              ...theme.shadows.sm,
                              marginLeft: -15
                            }}>
                              <Text style={{ color: theme.colors.textSecondary, fontSize: 10, fontFamily: 'Inter_600SemiBold', marginBottom: 2 }}>{item.label}</Text>
                              <Text style={{ color: theme.colors.blue, fontSize: 13, fontFamily: 'Inter_700Bold' }}>{item.qty} units</Text>
                            </View>
                          );
                        },
                      }}
                      hideRules
                      hideYAxisText={false}
                      yAxisTextStyle={{ color: theme.colors.textSecondary, fontSize: 10 }}
                      xAxisLabelTextStyle={{ color: theme.colors.textSecondary, fontSize: 10 }}
                      yAxisLabelSuffix=" u"
                      spacing={32}
                      width={280}
                      height={180}
                      curved
                      isAnimated
                    />
                    )}
                  </View>
                ) : (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>No sales history available for this product</Text>
                  </View>
                )}
                
                <View style={styles.historyTable}>
                  <Text style={styles.tableTitle}>Sales History Breakdown</Text>
                  <View style={styles.historyTableHeader}>
                    <Text style={styles.historyTh}>Month</Text>
                    <Text style={[styles.historyTh, { textAlign: 'right' }]}>Qty Sold</Text>
                  </View>
                  {selectedChartItem.monthlyHistory && [...selectedChartItem.monthlyHistory]
                    .reverse()
                    .filter((h: any) => h.qty > 0)
                    .map((h: any, idx: number) => {
                      const dateObj = new Date(h.month + '-01');
                      const monthName = dateObj.toLocaleString('en-US', { month: 'long', year: 'numeric' });
                      return (
                        <View key={h.month} style={[styles.historyRow, idx > 0 && styles.historyRowBorder]}>
                          <Text style={styles.historyTd}>{monthName}</Text>
                          <Text style={[styles.historyTd, { textAlign: 'right', fontFamily: 'Inter_600SemiBold' }]}>{h.qty} units</Text>
                        </View>
                      );
                    })}
                </View>
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  chartTypes: { alignSelf: 'stretch', marginBottom: 16 },
  barValue: { fontFamily: 'Inter_600SemiBold', fontSize: 9, color: theme.colors.text, textAlign: 'center', width: 36, marginLeft: -6, marginBottom: 2 },
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { backgroundColor: theme.colors.brand, paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.md, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, marginBottom: theme.spacing.md },
  title: { fontSize: 20, fontFamily: 'Inter_700Bold', color: '#ffffff' },
  headerSub: { fontSize: 11, fontFamily: 'Inter_500Medium', color: theme.colors.brandSub },
  budgetValue: { fontSize: 18, fontFamily: 'Inter_700Bold', color: '#ffffff', fontVariant: ['tabular-nums'] },
  countText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: theme.colors.textSecondary },
  filtersWrapper: { borderBottomWidth: 1, borderBottomColor: theme.colors.border, backgroundColor: theme.colors.card },
  filters: { padding: theme.spacing.md, gap: theme.spacing.sm },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterChipActive: {
    backgroundColor: CHIP_BLUE.color,
    borderColor: CHIP_BLUE.color,
  },
  filterText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  filterTextActive: {
    color: '#fff',
  },
  budgetBox: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: theme.radius.md, padding: 12, marginTop: theme.spacing.sm },
  list: { padding: theme.spacing.md, paddingBottom: 100 },
  itemCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: theme.spacing.md },
  itemName: { fontFamily: 'Inter_600SemiBold', fontSize: 16, color: theme.colors.text, flex: 1, marginRight: 8 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: theme.radius.sm },
  statusText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  sellerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingBottom: theme.spacing.sm },
  sellerText: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 12, color: theme.colors.blue },
  statsRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: theme.spacing.sm },
  salesRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: theme.spacing.sm, marginTop: theme.spacing.sm },
  statBox: { flex: 1 },
  statLabel: { fontFamily: 'Inter_500Medium', fontSize: 11, color: theme.colors.textSecondary, marginBottom: 2 },
  statValue: { fontFamily: 'Inter_700Bold', fontSize: 15, color: theme.colors.text },
  salesValue: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: theme.colors.text },
  orderActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  orderActionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginRight: 8,
  },
  orderInput: {
    flex: 1,
    height: 36,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 4,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    textAlign: 'center',
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
  },
  qtyValueBtn: {
    flex: 1,
    height: 36,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.blueBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValueText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: theme.colors.blue,
  },
  qtyEditHintText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    color: theme.colors.blue,
    opacity: 0.8,
  },
  plusBtn: { height: 36, paddingHorizontal: 14, flexDirection: 'row', gap: 4, borderRadius: theme.radius.full, backgroundColor: theme.colors.blue, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  plusText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: '#fff' },
  chartIconBtn: { width: 36, height: 36, borderRadius: theme.radius.full, backgroundColor: theme.colors.blueBg, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  chartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.xl,
    ...theme.shadows.sm,
  },
  historyTable: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 40,
  },
  tableTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  historyTableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  historyTh: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
  },
  historyRowBorder: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  historyTd: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: theme.colors.text,
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: theme.colors.textSecondary,
  },

  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.full, marginHorizontal: theme.spacing.md, marginBottom: theme.spacing.md, paddingHorizontal: 12, height: 40 },
  searchInput: { flex: 1, marginLeft: 8, fontFamily: 'Inter_500Medium', fontSize: 13, color: theme.colors.text },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: theme.colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, height: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  modalTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', color: theme.colors.text },
  modalSubtitle: { fontSize: 12, fontFamily: 'Inter_500Medium', color: theme.colors.textSecondary, marginTop: 4 },
  closeBtn: { padding: 4 },
  modalScroll: { padding: 20 },
  recBox: { backgroundColor: theme.colors.blueBg, borderRadius: theme.radius.md, padding: 16, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
  recItem: { },
  recLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', color: theme.colors.textSecondary, marginBottom: 4 },
  recVal: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  recDetails: { fontSize: 11, fontFamily: 'Inter_500Medium', color: theme.colors.textSecondary },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingBottom: 40 },
  metricItem: { width: '31%', backgroundColor: theme.colors.card, borderRadius: theme.radius.sm, padding: 10, marginBottom: 10 },
  metricLabel: { fontSize: 9, fontFamily: 'Inter_600SemiBold', textTransform: 'uppercase', color: theme.colors.textSecondary, marginBottom: 4 },
  metricVal: { fontSize: 14, fontFamily: 'Inter_700Bold', color: theme.colors.text },
  metricSub: { fontSize: 10, fontFamily: 'Inter_400Regular', color: theme.colors.textSecondary, marginTop: 2 },
  stockoutWarningRow: {
    backgroundColor: theme.colors.orangeBg,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: theme.spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.orange,
  },
  stockoutWarningText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: theme.colors.orange,
  },
  lostSalesRow: {
    backgroundColor: theme.colors.redBg,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: theme.spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.red,
  },
  lostSalesText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: theme.colors.red,
  },
});
