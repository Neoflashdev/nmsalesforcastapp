import React, { useState } from 'react';
import { View, Text, FlatList } from 'react-native';
import { useShops } from '../src/hooks/useShops';
import { billSizeStats, billTrends, localToday, SHOP_RULES } from '../src/services/shops';
import { toDay } from '../src/services/forecast';
import { Screen, Chips, money, ui } from '../src/components/Screen';
import { theme } from '../src/theme';

type Period = '90' | '365';
type Show = 'dropping' | 'all';

export default function SmallBillsScreen() {
  const { bills, shops } = useShops();
  const [period, setPeriod] = useState<Period>('90');
  const [show, setShow] = useState<Show>('dropping');

  const stats = billSizeStats(bills, toDay(localToday()) - Number(period));
  const trends = billTrends(shops);
  const dropping = trends.filter((t) => t.dropping);

  return (
    <Screen title="Small Bills">
      <FlatList
        data={show === 'dropping' ? dropping : trends}
        keyExtractor={(t) => t.id}
        contentContainerStyle={ui.list}
        ListHeaderComponent={
          <>
            <Chips<Period>
              value={period}
              onChange={setPeriod}
              options={[{ id: '90', label: 'Last 90 days' }, { id: '365', label: 'Last 12 months' }]}
            />
            <View style={ui.card}>
              <Text style={ui.text}>Bills with fewer than {SHOP_RULES.smallBillItems} items</Text>
              <Text style={ui.big}>{stats.smallShare.toFixed(0)}%</Text>
              <Text style={ui.text}>
                {stats.smallCount} of {stats.billCount} bills · average bill {money(stats.avgBill)}
              </Text>
            </View>
            <View style={ui.card}>
              <Text style={ui.name}>Average bill by item count</Text>
              {stats.bands.map((b) => (
                <View key={b.label} style={[ui.row, { marginTop: 8 }]}>
                  <Text style={[ui.name, { fontFamily: 'Inter_400Regular' }]}>{b.label} ({b.count})</Text>
                  <Text style={ui.value}>{b.count ? money(b.avgBill) : '—'}</Text>
                </View>
              ))}
            </View>
            <Text style={ui.section}>Bill value trend by shop</Text>
            <Text style={[ui.text, { marginBottom: 8 }]}>
              Average of the last {SHOP_RULES.trendBills} bills against the {SHOP_RULES.trendBills} before. Dropping = more than {SHOP_RULES.dropRatio * 100}% lower.
            </Text>
            <Chips<Show>
              value={show}
              onChange={setShow}
              options={[{ id: 'dropping', label: `📉 Dropping (${dropping.length})` }, { id: 'all', label: `All shops (${trends.length})` }]}
            />
          </>
        }
        ListEmptyComponent={<Text style={ui.empty}>No shops to show.</Text>}
        renderItem={({ item }) => (
          <View style={ui.card}>
            <View style={ui.row}>
              <Text style={ui.name}>{item.name}</Text>
              <Text style={[ui.value, { color: item.changePct < 0 ? theme.colors.red : theme.colors.green }]}>
                {item.changePct > 0 ? '+' : ''}{item.changePct.toFixed(0)}%
              </Text>
            </View>
            <Text style={ui.text}>{item.routeName} · {money(item.previous)} → {money(item.recent)} · last {item.lastBillDate}</Text>
            <Text style={ui.text}>Bills (old → new): {item.values.map((v) => `${(v / 1000).toFixed(1)}k`).join(', ')}</Text>
          </View>
        )}
      />
    </Screen>
  );
}
