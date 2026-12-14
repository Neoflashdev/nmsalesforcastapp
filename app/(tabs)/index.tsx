import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Pressable } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { router } from 'expo-router';
import { RefreshCw, PackageX, Banknote, Undo2, Store, Truck } from 'lucide-react-native';
import { useDashboardData } from '../../src/hooks/useDashboardData';
import { useShops } from '../../src/hooks/useShops';
import { useNetWorth } from '../../src/hooks/useNetWorth';
import { useMonthTarget } from '../../src/hooks/useMonthTarget';
import { weeklyKpis, shopRecovery, localToday, SHOP_RULES } from '../../src/services/shops';
import { Period, periodRanges, periodMetrics, growthPct, compactMoney, reorderList, dueBy, chequesDue, addIsoDays } from '../../src/services/overview';
import { money } from '../../src/components/Screen';
import { Tile, Grid, Card, Row, Delta } from '../../src/components/dashboard/parts';
import { Segments, Button, PressableScale } from '../../src/components/ui';
import { theme } from '../../src/theme';

type Tab = 'overview' | 'stock' | 'sales' | 'money';
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'stock', label: 'Stock' },
  { id: 'sales', label: 'Sales' },
  { id: 'money', label: 'Money' },
];
const PERIODS: { id: Period; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'month', label: 'This month' },
];
const DUE_DAYS = 7;

const shortDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
const monthLabel = (month: string) => new Date(month + '-01T00:00:00').toLocaleDateString('en-US', { month: 'short' });

/** Arrow and size of a change; green when it is good news. */
function delta(change: number | null, unit: '%' | ' pts', higherIsGood = true): Delta {
  if (change === null) return { text: 'nothing to compare', good: null };
  if (Math.abs(change) < 0.05) return { text: 'no change', good: null };
  return { text: `${change > 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(1)}${unit}`, good: change > 0 === higherIsGood };
}
const points = (now: number | null, before: number | null | undefined) =>
  now === null || before === null || before === undefined ? null : now - before;

export default function DashboardScreen() {
  const {
    kpis, salesTrend, loading, error, calculations, lastSynced, refresh,
    selectedSector, setSelectedSector, sectorData,
    cashConfig, cashBalances, creditSummary, chequeSummary, returnedSummary, chequeCustomers,
  } = useDashboardData();
  const { bills, shops } = useShops();
  const { snapshots } = useNetWorth();
  const [tab, setTab] = useState<Tab>('overview');
  const [period, setPeriod] = useState<Period>('month');
  const today = localToday();
  const target = useMonthTarget(today.substring(0, 7));

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.blue} />
        <Text style={styles.note}>Loading Dashboard Data...</Text>
      </View>
    );
  }

  if (error || !kpis) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Failed to load: {error}</Text>
        <TouchableOpacity onPress={refresh}><Text style={styles.link}>Try again</Text></TouchableOpacity>
      </View>
    );
  }

  const { headers, details } = sectorData;
  const metricsFor = (p: Period) => {
    const ranges = periodRanges(p, today, headers);
    return {
      now: periodMetrics(headers, details, ranges.current),
      before: ranges.previous ? periodMetrics(headers, details, ranges.previous) : null,
      against: ranges.previous,
    };
  };
  const { now, before, against } = metricsFor(period);
  const month = metricsFor('month');
  const compareNote = !against ? 'No earlier bills to compare with.'
    : period === 'today' ? `Compared with ${shortDate(against.from)}, the last day with bills.`
    : `1–${Number(today.substring(8, 10))} this month against ${shortDate(against.from)} – ${shortDate(against.to)}.`;

  // no bills yet today is not a 100% fall
  const compare = (value: number, old: number | undefined) => (now.bills === 0 ? null : growthPct(value, old));

  const heroChange = compare(now.sales, before?.sales);
  const heroDelta = delta(heroChange, '%');
  const small = [
    { label: 'Profit', value: compactMoney(now.profit), delta: delta(compare(now.profit, before?.profit), '%') },
    { label: 'Margin', value: now.margin === null ? '—' : `${now.margin.toFixed(1)}%`, delta: delta(points(now.margin, before?.margin), ' pts') },
    { label: 'Discount', value: now.discountPct === null ? '—' : `${now.discountPct.toFixed(1)}%`, delta: delta(points(now.discountPct, before?.discountPct), ' pts', false) },
  ];

  const toOrder = reorderList(calculations);
  const urgentA = toOrder.filter((c: any) => c.status === 'urgent' && c.abcClass === 'A').length;
  const orderValue = toOrder.reduce((s: number, c: any) => s + c.orderQty * (c.lastPurchaseCost || 0), 0);
  const lostShops = shopRecovery(shops, today).length;
  const limit = addIsoDays(today, DUE_DAYS);
  const cheques = chequesDue(chequeCustomers, limit);
  const supplierCheques = dueBy(cashConfig?.supplier_cheques, 'cheque_date', 'is_cleared', limit);
  const supplierCredits = dueBy(cashConfig?.supplier_credits, 'due_date', 'is_paid', limit);
  const supplierDue = { count: supplierCheques.count + supplierCredits.count, amount: supplierCheques.amount + supplierCredits.amount };

  const hasCash = Boolean(cashConfig?.is_initialized);
  const cashTotal = cashBalances.cash_on_hand + cashBalances.bank_1 + cashBalances.bank_2 + cashBalances.ac_account;
  const receivable = creditSummary.totalValue + chequeSummary.totalValue + returnedSummary.totalValue;
  const owed = [...(cashConfig?.supplier_credits || []).filter((c) => !c.is_paid), ...(cashConfig?.supplier_cheques || []).filter((c) => !c.is_cleared)]
    .reduce((s, c) => s + Number(c.amount || 0), 0);
  const snapshot = snapshots[snapshots.length - 1];
  const activity = weeklyKpis(bills, shops, today);

  const openCredit = () => router.push('/credit-management');
  const actions = [
    urgentA > 0 && <Row key="stock" icon={PackageX} tone="bad" title="A-class items to order now" detail="Below the reorder level" value={String(urgentA)} onPress={() => router.push('/(tabs)/reorder')} />,
    returnedSummary.count > 0 && <Row key="returned" icon={Undo2} tone="bad" title="Returned cheques not collected" detail={`${returnedSummary.count} bill(s)`} value={compactMoney(returnedSummary.totalValue)} onPress={openCredit} />,
    cheques.count > 0 && <Row key="cheques" icon={Banknote} tone="warn" title="Customer cheques to bank" detail={`${cheques.count} dated up to ${shortDate(limit)}`} value={compactMoney(cheques.amount)} onPress={openCredit} />,
    supplierDue.count > 0 && <Row key="supplier" icon={Truck} tone="warn" title="Supplier payments due" detail={`${supplierDue.count} due up to ${shortDate(limit)}`} value={compactMoney(supplierDue.amount)} onPress={openCredit} />,
    lostShops > 0 && <Row key="shops" icon={Store} tone="warn" title="Shops to win back" detail={`No bill for ${SHOP_RULES.inactiveDays} days or more`} value={String(lostShops)} onPress={() => router.push('/shop-recovery')} />,
  ].filter(Boolean);

  const trend = salesTrend.map((t: any) => {
    const partial = t.month === today.substring(0, 7);
    return {
      value: t.sales / 1000,
      label: monthLabel(t.month) + (partial ? '*' : ''),
      frontColor: partial ? theme.colors.amber : theme.colors.blue,
      topLabelComponent: () => <Text style={styles.barValue}>{Math.round(t.sales / 1000)}</Text>,
    };
  });

  const range = periodRanges(period, today, headers).current;
  const rangeLabel = period === 'today' ? `Sales today, ${shortDate(today)}` : `Sales, ${shortDate(range.from)} – ${shortDate(range.to)}`;
  const spark = salesTrend.map((t: any) => t.sales);
  const sparkMax = Math.max(1, ...spark);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.sectors}>
            {['All', 'Pelmadulla', 'Balangoda'].map((s) => (
              <Pressable key={s} style={[styles.sector, selectedSector === s && styles.sectorOn]} onPress={() => setSelectedSector(s)}>
                <Text style={[styles.sectorText, selectedSector === s && styles.sectorTextOn]}>{s === 'All' ? 'All sectors' : s}</Text>
              </Pressable>
            ))}
          </View>
          <PressableScale style={styles.refreshBtn} onPress={refresh} accessibilityLabel="Refresh">
            <RefreshCw size={18} color="#ffffff" />
          </PressableScale>
        </View>

        {tab === 'overview' && (
          <>
            <Text style={styles.heroLabel}>{rangeLabel}</Text>
            <Text style={styles.heroValue}>{compactMoney(now.sales)}</Text>
            <Text style={[styles.heroDelta, heroDelta.good !== null && { color: heroDelta.good ? theme.colors.upOnBrand : theme.colors.downOnBrand }]}>
              {heroDelta.text}
            </Text>
            <View style={styles.spark}>
              {spark.map((v: number, i: number) => (
                <View key={i} style={[styles.sparkBar, { height: 4 + (v / sparkMax) * 36 }, salesTrend[i].month === today.substring(0, 7) && styles.sparkNow]} />
              ))}
            </View>
            {salesTrend.length > 0 && (
              <Text style={styles.sparkCaption}>
                Sales by month, {monthLabel(salesTrend[0].month)} {salesTrend[0].month.substring(0, 4)} – {monthLabel(salesTrend[salesTrend.length - 1].month)} {salesTrend[salesTrend.length - 1].month.substring(0, 4)}
              </Text>
            )}
          </>
        )}

        <Segments onDark options={TABS} value={tab} onChange={setTab} />
      </View>

      <View style={styles.body}>
        <Text style={[styles.note, styles.under]}>Updated {lastSynced}</Text>

      {tab === 'overview' && (
        <>
          <Segments options={PERIODS} value={period} onChange={setPeriod} style={styles.under} />
          <Card>
            <View style={styles.trio}>
              {small.map((m) => (
                <View key={m.label} style={{ flex: 1 }}>
                  <Text style={styles.note}>{m.label}</Text>
                  <Text style={styles.trioValue} numberOfLines={1} adjustsFontSizeToFit>{m.value}</Text>
                  <Text style={[styles.note, m.delta.good !== null && { color: m.delta.good ? theme.colors.green : theme.colors.red }]}>{m.delta.text}</Text>
                </View>
              ))}
            </View>
            <Text style={[styles.note, { marginTop: 8 }]}>{compareNote}</Text>
          </Card>

          {target !== null && selectedSector !== 'Balangoda' && (
            <Card title="Month target">
              <Row title={`${compactMoney(month.now.sales)} of ${compactMoney(target)}`} value={`${Math.round((month.now.sales / target) * 100)}%`} onPress={() => router.push('/target')} />
              <View style={styles.barBg}><View style={[styles.barFill, { width: `${Math.min(100, (month.now.sales / target) * 100)}%` }]} /></View>
            </Card>
          )}

          <Card title="Action needed">
            {actions.length ? actions : <Text style={styles.note}>Nothing needs action.</Text>}
          </Card>

          <Card title="Money">
            <Row title="Cash and bank" value={hasCash ? compactMoney(cashTotal) : '—'} onPress={() => setTab('money')} />
            <Row title="Customers owe us" value={compactMoney(receivable)} onPress={() => setTab('money')} />
            <Row title="We owe suppliers" value={compactMoney(owed)} onPress={() => setTab('money')} />
          </Card>

          <Button label="Open purchase planner" onPress={() => router.push('/(tabs)/reorder')} />
        </>
      )}

      {tab === 'stock' && (
        <>
          <Grid>
            <Tile label="Stock value (cost)" value={compactMoney(kpis.totalStockValue)} />
            <Tile label="Dead stock (90 days)" value={compactMoney(kpis.totalDeadValue)} delta={{ text: `${kpis.deadCount} items`, good: null }} onPress={() => router.push('/slow-stock')} />
            <Tile label="Suggested order" value={compactMoney(orderValue)} delta={{ text: `${toOrder.length} items`, good: null }} onPress={() => router.push('/(tabs)/reorder')} />
            <Tile label="Out of stock" value={String(kpis.zeroStockCount)} delta={{ text: `of ${kpis.productCount} products`, good: null }} />
          </Grid>
          <Card title="Order these first">
            {toOrder.length === 0 && <Text style={styles.note}>Nothing to order.</Text>}
            {toOrder.slice(0, 10).map((c: any) => (
              <Row
                key={c.productId}
                title={c.productName}
                detail={`${c.itemClass} · stock ${c.currentStock}${c.stockCoverage === 999 ? '' : ` · ${Math.round(c.stockCoverage)} days left`}`}
                value={`Order ${c.orderQty}`}
                tone={c.status === 'urgent' ? 'bad' : undefined}
              />
            ))}
            {toOrder.length > 10 && <Row title={`See all ${toOrder.length} in Purchase Planner`} onPress={() => router.push('/(tabs)/reorder')} />}
          </Card>
        </>
      )}

      {tab === 'sales' && (
        <>
          <Grid>
            <Tile label="Sales this month" value={compactMoney(month.now.sales)} delta={delta(growthPct(month.now.sales, month.before?.sales), '%')} />
            <Tile label="Average bill" value={month.now.avgBill === null ? '—' : compactMoney(month.now.avgBill)} delta={delta(growthPct(month.now.avgBill || 0, month.before?.avgBill), '%')} />
            <Tile label="Working days" value={String(month.now.workingDays)} delta={{ text: `${month.before?.workingDays ?? 0} same dates last month`, good: null }} />
            <Tile label={`Active shops (${SHOP_RULES.inactiveDays}d)`} value={String(activity.activeShops)} delta={{ text: `${activity.activeShopsBefore} a week ago`, good: null }} onPress={() => router.push('/shop-recovery')} />
          </Grid>
          <Card title="Sales by month (Rs. thousands)">
            <BarChart data={trend} barWidth={22} spacing={16} initialSpacing={8} width={270} height={180} noOfSections={4}
              isAnimated animationDuration={500}
              maxValue={Math.max(4, Math.ceil((Math.max(0, ...trend.map((t) => t.value)) * 1.2) / 4) * 4)}
              hideRules barBorderTopLeftRadius={4} barBorderTopRightRadius={4} scrollToEnd
              yAxisTextStyle={styles.axis} xAxisLabelTextStyle={styles.axis} />
            <Text style={styles.note}>* month not finished yet</Text>
          </Card>
        </>
      )}

      {tab === 'money' && (
        <>
          <Card title="Cash and bank">
            {hasCash ? (
              <>
                <Row title="Cash on hand" value={money(cashBalances.cash_on_hand)} />
                <Row title={cashConfig?.bank_1_name || 'Bank 1'} value={money(cashBalances.bank_1)} />
                <Row title={cashConfig?.bank_2_name || 'Bank 2'} value={money(cashBalances.bank_2)} />
                <Row title={cashConfig?.ac_account_name || 'A/C account'} value={money(cashBalances.ac_account)} />
                <Row title="Total" value={money(cashTotal)} onPress={() => router.push('/cash-management')} />
              </>
            ) : (
              <Row title="Cash accounts are not set up" onPress={() => router.push('/cash-management')} />
            )}
          </Card>
          <Card title="Customers owe us">
            <Row title="Credit bills" value={money(creditSummary.totalValue)} detail={`Over 30 days: ${money(creditSummary.overdueValue)}`} onPress={openCredit} />
            <Row title="Cheques not yet banked" value={money(chequeSummary.totalValue)} onPress={openCredit} />
            <Row title="Returned cheques" value={money(returnedSummary.totalValue)} tone={returnedSummary.totalValue > 0 ? 'bad' : undefined} onPress={openCredit} />
          </Card>
          <Card title="We owe suppliers">
            <Row title="Total outstanding" value={money(owed)} onPress={openCredit} />
            <Row title={`Due up to ${shortDate(limit)}`} value={money(supplierDue.amount)} onPress={openCredit} />
          </Card>
          <Card title="Net worth (Pelmadulla)">
            <Row
              title={snapshot ? `Saved for ${String(snapshot.snapshot_date).substring(0, 7)}` : 'No snapshot yet'}
              value={snapshot ? money(Number(snapshot.net_worth)) : '—'}
              onPress={() => router.push('/net-worth')}
            />
          </Card>
        </>
      )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.background, gap: 12 },
  errorText: { color: theme.colors.red, fontFamily: 'Inter_500Medium', paddingHorizontal: 24, textAlign: 'center' },
  link: { color: theme.colors.blue, fontFamily: 'Inter_600SemiBold' },
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingBottom: 100 },
  hero: { backgroundColor: theme.colors.brand, paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.md, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: theme.spacing.md },
  sectors: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sector: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: theme.radius.full, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  sectorOn: { backgroundColor: '#ffffff', borderColor: '#ffffff' },
  sectorText: { fontFamily: 'Inter_500Medium', fontSize: 11, color: theme.colors.brandSub },
  sectorTextOn: { color: theme.colors.brand, fontFamily: 'Inter_600SemiBold' },
  heroLabel: { fontFamily: 'Inter_500Medium', fontSize: 12, color: theme.colors.brandSub },
  heroValue: { fontFamily: 'Inter_700Bold', fontSize: 40, color: '#ffffff', fontVariant: ['tabular-nums'] },
  heroDelta: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: theme.colors.brandSub },
  spark: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 40, marginVertical: 12 },
  sparkBar: { flex: 1, borderRadius: 2, backgroundColor: 'rgba(168,205,191,0.45)' },
  sparkNow: { backgroundColor: theme.colors.amber },
  sparkCaption: { fontFamily: 'Inter_400Regular', fontSize: 10, color: theme.colors.brandSub, marginTop: -6, marginBottom: 12 },
  refreshBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  body: { padding: theme.spacing.md },
  trio: { flexDirection: 'row', gap: 8 },
  trioValue: { fontFamily: 'Inter_700Bold', fontSize: 18, color: theme.colors.text, marginVertical: 2 },
  note: { fontFamily: 'Inter_400Regular', fontSize: 11, color: theme.colors.textSecondary },
  under: { marginBottom: theme.spacing.md },
  barBg: { height: 10, borderRadius: 5, backgroundColor: theme.colors.background },
  barFill: { height: 10, borderRadius: 5, backgroundColor: theme.colors.blue },
  barValue: { fontFamily: 'Inter_600SemiBold', fontSize: 9, color: theme.colors.text, textAlign: 'center', width: 36, marginLeft: -7, marginBottom: 2 },
  axis: { color: theme.colors.textSecondary, fontSize: 9 },
});
