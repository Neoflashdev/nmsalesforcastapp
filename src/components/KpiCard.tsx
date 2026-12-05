import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { theme } from '../theme';
import { useDashboardData } from '../hooks/useDashboardData';
import { useShops } from '../hooks/useShops';
import { weeklyKpis, lowCoverAFast, localToday, LOW_COVER_DAYS, SHOP_RULES } from '../services/shops';
import { toDay } from '../services/forecast';
import { money } from './Screen';
import { useNetWorth } from '../hooks/useNetWorth';

// Past stock cover cannot be rebuilt from sales data, so the count is remembered on the phone
const HISTORY_FILE = FileSystem.documentDirectory + 'kpi_low_cover_history.json';
type History = Record<string, Record<string, number>>; // sector -> date -> count

function useLowCoverBefore(sector: string, today: string, count: number | null) {
  const [before, setBefore] = useState<number | null>(null);
  useEffect(() => {
    if (count === null) return;
    let cancelled = false;
    (async () => {
      try {
        const info = await FileSystem.getInfoAsync(HISTORY_FILE);
        const history: History = info.exists ? JSON.parse(await FileSystem.readAsStringAsync(HISTORY_FILE)) : {};
        const days = { ...history[sector], [today]: count };
        const older = Object.keys(days).filter((d) => toDay(today) - toDay(d) >= 7).sort().pop();
        if (!cancelled) setBefore(older ? days[older] : null);
        const kept = Object.fromEntries(Object.entries(days).filter(([d]) => toDay(today) - toDay(d) <= 60));
        await FileSystem.writeAsStringAsync(HISTORY_FILE, JSON.stringify({ ...history, [sector]: kept }));
      } catch {
        if (!cancelled) setBefore(null); // no file storage (web): show no comparison
      }
    })();
    return () => { cancelled = true; };
  }, [sector, today, count]);
  return before;
}

interface Change { text: string; good: boolean | null }

function change(now: number | null, before: number | null, format: (d: number) => string, higherIsGood = true): Change {
  if (now === null || before === null) return { text: 'no earlier data', good: null };
  const d = now - before;
  if (d === 0) return { text: 'no change', good: null };
  return { text: `${d > 0 ? '▲' : '▼'} ${format(Math.abs(d))}`, good: d > 0 === higherIsGood };
}

export default function KpiCard() {
  const { calculations, sectorData } = useDashboardData();
  // The sector the figures were computed for (selectedSector changes one render earlier)
  const sector = sectorData.sector;
  const { bills, shops } = useShops();
  const today = localToday();
  const k = weeklyKpis(bills, shops, today);
  const lowCover = calculations.length ? lowCoverAFast(calculations) : null;
  const lowCoverBefore = useLowCoverBefore(sector, today, lowCover);

  const { status, snapshots } = useNetWorth();
  const [previousSnapshot, lastSnapshot] = [snapshots[snapshots.length - 2], snapshots[snapshots.length - 1]];
  const netWorth = lastSnapshot ? Number(lastSnapshot.net_worth) : null;

  const percentOf = (before: number | null) => (d: number) => (before ? `${((d / before) * 100).toFixed(0)}%` : money(d));
  const rows: { label: string; value: string; delta: Change }[] = [
    { label: 'Sales this month', value: money(k.current.sales), delta: change(k.current.sales, k.previous.sales || null, percentOf(k.previous.sales)) },
    { label: 'Margin', value: k.current.margin === null ? '—' : `${k.current.margin.toFixed(1)}%`, delta: change(k.current.margin, k.previous.margin, (d) => `${d.toFixed(1)} pts`) },
    { label: 'Average bill', value: k.current.avgBill === null ? '—' : money(k.current.avgBill), delta: change(k.current.avgBill, k.previous.avgBill, percentOf(k.previous.avgBill)) },
    { label: `Active shops (${SHOP_RULES.inactiveDays}d)`, value: String(k.activeShops), delta: change(k.activeShops, k.activeShopsBefore, String) },
    { label: `A-Fast cover < ${LOW_COVER_DAYS}d`, value: lowCover === null ? '—' : String(lowCover), delta: change(lowCover, lowCoverBefore, String, false) },
    {
      label: lastSnapshot ? `Net worth (${String(lastSnapshot.snapshot_date).substring(0, 7)})` : 'Net worth',
      value: netWorth === null ? '—' : money(netWorth),
      delta: netWorth === null
        ? { text: status === 'missing' ? 'run SQL file 002' : 'no snapshot yet', good: null }
        : change(netWorth, previousSnapshot ? Number(previousSnapshot.net_worth) : null, money),
    },
  ];

  return (
    <View style={styles.card}>
      <Text style={styles.title}>📌 Weekly KPIs ({sector})</Text>
      <View style={styles.grid}>
        {rows.map((r) => (
          <View key={r.label} style={styles.cell}>
            <Text style={styles.label}>{r.label}</Text>
            <Text style={styles.value}>{r.value}</Text>
            <Text style={[styles.delta, r.delta.good !== null && { color: r.delta.good ? theme.colors.green : theme.colors.red }]}>
              {r.delta.text}
            </Text>
          </View>
        ))}
      </View>
      <Text style={styles.delta}>
        Month figures: day 1 to today, against the same days last month. Shops and cover: against 7 days ago.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: theme.colors.card, borderRadius: theme.radius.md, padding: theme.spacing.md, marginBottom: theme.spacing.md, ...theme.shadows.sm },
  title: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: theme.colors.text, marginBottom: theme.spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '50%', marginBottom: theme.spacing.sm },
  label: { fontFamily: 'Inter_500Medium', fontSize: 11, color: theme.colors.textSecondary },
  value: { fontFamily: 'Inter_700Bold', fontSize: 18, color: theme.colors.text },
  delta: { fontFamily: 'Inter_500Medium', fontSize: 11, color: theme.colors.textSecondary },
});
