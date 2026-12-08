import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Chips, money, ui } from '../src/components/Screen';
import DrillDown from '../src/components/demand/DrillDown';
import AccuracySheet from '../src/components/demand/AccuracySheet';
import { useDemandForecast, useBacktest } from '../src/hooks/useDemand';
import { HORIZONS, HorizonId, ForecastRow, horizonRange, backtestDays, beatsNaive, percent, qty, totals, visibleProducts } from '../src/services/demand';
import { colomboToday } from '../src/services/targets';
import { theme } from '../src/theme';

export default function DemandForecastScreen() {
  const router = useRouter();
  const today = colomboToday();
  const [horizon, setHorizon] = useState<HorizonId>('14');
  const { from, to, days } = horizonRange(horizon, today);
  const { data, status, message, reload } = useDemandForecast(from, to);
  const windowDays = backtestDays(days);
  const { backtest, backtestError, backtestLoading } = useBacktest(windowDays, today);

  const [query, setQuery] = useState('');
  const [hideZero, setHideZero] = useState(true);
  const [selected, setSelected] = useState<ForecastRow | null>(null);
  const [explain, setExplain] = useState(false);

  const routes = data?.routes || [];
  const products = data?.products || [];
  const sum = totals(products);
  const noHistory = routes.filter((r) => r.visits_used === 0).length;
  const better = beatsNaive(backtest);

  const cards: [string, string][] = [
    ['Planned route days', String(routes.length)],
    ['Likely quantity', qty(sum.likely)],
    ['Likely sales', money(sum.value)],
    ['Likely profit', money(sum.profit)],
  ];

  const header = (
    <View>
      <View style={styles.chips}>
        {routes.map((r) => (
          <View key={r.plan_date} style={[ui.chip, r.visits_used === 0 && styles.chipWarn]}>
            <Text style={[ui.chipText, r.visits_used === 0 && { color: theme.colors.red }]}>
              {r.route_name || 'Removed route'} · {r.plan_date.substring(5)}{r.visits_used === 0 ? ' · no history' : ''}
            </Text>
          </View>
        ))}
      </View>
      {noHistory > 0 && (
        <Text style={[ui.text, styles.warning]}>⚠ {noHistory} planned route(s) have no history and add nothing to the forecast.</Text>
      )}

      <View style={styles.grid}>
        {cards.map(([label, value]) => (
          <View key={label} style={[ui.card, styles.cell]}>
            <Text style={ui.sub}>{label}</Text>
            <Text style={ui.value}>{value}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity style={[ui.card, better === false && { backgroundColor: theme.colors.orangeBg }]} onPress={() => backtest && setExplain(true)}>
        <Text style={ui.value}>
          {backtestLoading ? 'Testing accuracy…'
            : backtest ? `Backtest WAPE ${percent(backtest.wape)} · range hit ${percent(backtest.coverage)}`
            : `Accuracy unknown: ${backtestError}`}
        </Text>
        {backtest && (
          <Text style={ui.text}>
            {better === false ? '⚠ Not better than repeating last period. ' : ''}Treat as a rough guide. Tap for details.
          </Text>
        )}
      </TouchableOpacity>

      <TextInput
        style={styles.search}
        placeholder="Search product..."
        placeholderTextColor={theme.colors.textSecondary}
        value={query}
        onChangeText={setQuery}
      />
      <TouchableOpacity style={[ui.chip, styles.toggle, hideZero && ui.chipActive]} onPress={() => setHideZero(!hideZero)}>
        <Text style={[ui.chipText, hideZero && { color: '#fff' }]}>Hide zero likely</Text>
      </TouchableOpacity>

      <View style={styles.tableHead}>
        <Text style={[styles.head, styles.colName]}>Product</Text>
        <Text style={[styles.head, styles.colQty]}>Likely</Text>
        <Text style={[styles.head, styles.colRange]}>Low–High</Text>
        <Text style={[styles.head, styles.colValue]}>Value</Text>
      </View>
    </View>
  );

  return (
    <Screen title="Demand Forecast" subtitle="Pelmadulla">
      <View style={{ paddingHorizontal: theme.spacing.md }}>
        <Chips options={HORIZONS} value={horizon} onChange={setHorizon} />
        <Text style={ui.sub}>{from} to {to}</Text>
      </View>

      {status === 'loading' ? (
        <ActivityIndicator style={{ marginTop: 32 }} color={theme.colors.blue} />
      ) : status !== 'ready' ? (
        <View style={ui.list}>
          <Text style={[ui.empty, { color: status === 'missing' ? theme.colors.orange : theme.colors.red }]}>
            {status === 'missing'
              ? 'The forecast functions do not exist yet. Run supabase/sql/006_demand_forecast.sql in the Supabase SQL editor.'
              : `Failed to load: ${message}`}
          </Text>
          <TouchableOpacity onPress={reload} style={styles.link}>
            <Text style={styles.linkText}>Reload</Text>
          </TouchableOpacity>
        </View>
      ) : routes.length === 0 ? (
        <View style={ui.list}>
          <Text style={ui.empty}>No routes are planned between these dates. Plan them on the Target screen first.</Text>
          <TouchableOpacity onPress={() => router.push('/target' as any)} style={styles.link}>
            <Text style={styles.linkText}>Open Target screen</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={visibleProducts(products, query, hideZero)}
          keyExtractor={(r) => r.product_id}
          contentContainerStyle={ui.list}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={header}
          ListEmptyComponent={<Text style={ui.empty}>No products to show.</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity style={[ui.card, styles.item]} onPress={() => setSelected(item)}>
              <View style={styles.line}>
                <Text style={[styles.cellText, styles.colName]}>{item.product_name}</Text>
                <Text style={[styles.cellBold, styles.colQty]}>{qty(item.likely)}</Text>
                <Text style={[styles.cellText, styles.colRange]}>{qty(item.low)}–{qty(item.high)}</Text>
                <Text style={[styles.cellText, styles.colValue]}>{item.likely_value === null ? '—' : money(Number(item.likely_value))}</Text>
              </View>
              {(item.weak_data || item.routes_without_history > 0) && (
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {item.weak_data && (
                    <View style={[ui.badge, { backgroundColor: theme.colors.orangeBg }]}>
                      <Text style={[ui.badgeText, { color: theme.colors.orange }]}>Weak data</Text>
                    </View>
                  )}
                  {item.routes_without_history > 0 && (
                    <View style={ui.badge}>
                      <Text style={ui.badgeText}>{item.routes_without_history} route(s) no history</Text>
                    </View>
                  )}
                </View>
              )}
            </TouchableOpacity>
          )}
        />
      )}

      <DrillDown product={selected} from={from} to={to} onClose={() => setSelected(null)} />
      <AccuracySheet visible={explain} windowDays={windowDays} backtest={backtest} onClose={() => setExplain(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: theme.spacing.sm },
  chipWarn: { backgroundColor: theme.colors.redBg, borderColor: theme.colors.red },
  warning: { color: theme.colors.red, marginBottom: theme.spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  cell: { width: '48.5%' },
  search: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, backgroundColor: theme.colors.card, paddingHorizontal: 12, paddingVertical: 10, fontFamily: 'Inter_500Medium', fontSize: 14, color: theme.colors.text },
  toggle: { alignSelf: 'flex-start', marginVertical: theme.spacing.sm },
  tableHead: { flexDirection: 'row', paddingHorizontal: 10, marginBottom: 4, gap: 6 },
  head: { fontFamily: 'Inter_600SemiBold', fontSize: 11, color: theme.colors.textSecondary },
  item: { padding: 10, marginBottom: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  colName: { flex: 1 },
  colQty: { width: 44, textAlign: 'right' },
  colRange: { width: 68, textAlign: 'right' },
  colValue: { width: 76, textAlign: 'right' },
  cellText: { fontFamily: 'Inter_500Medium', fontSize: 12, color: theme.colors.text },
  cellBold: { fontFamily: 'Inter_700Bold', fontSize: 13, color: theme.colors.text },
  link: { alignSelf: 'center', padding: 16 },
  linkText: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: theme.colors.blue },
});
