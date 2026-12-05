import React, { useState } from 'react';
import { View, Text, SectionList } from 'react-native';
import { useShops } from '../src/hooks/useShops';
import { shopRecovery, localToday, RecoveryShop, SHOP_RULES } from '../src/services/shops';
import { Screen, Chips, money, ui } from '../src/components/Screen';

type Band = 'recent' | 'lost';

export default function ShopRecoveryScreen() {
  const { shops } = useShops();
  const [band, setBand] = useState<Band>('recent');

  const all = shopRecovery(shops, localToday());
  const recent = all.filter((s) => s.daysSince <= SHOP_RULES.lostDays);
  const lost = all.filter((s) => s.daysSince > SHOP_RULES.lostDays);

  const byRoute = new Map<string, RecoveryShop[]>();
  for (const s of band === 'recent' ? recent : lost) {
    byRoute.set(s.routeName, [...(byRoute.get(s.routeName) || []), s]);
  }
  const sections = Array.from(byRoute.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    // Highest average bill first: those are the shops most worth visiting
    .map(([title, data]) => ({ title, data: data.sort((a, b) => b.avgBill - a.avgBill) }));

  return (
    <Screen title="Shop Recovery">
      <SectionList
        sections={sections}
        keyExtractor={(s) => s.id}
        contentContainerStyle={ui.list}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <Chips<Band>
            value={band}
            onChange={setBand}
            options={[
              { id: 'recent', label: `${SHOP_RULES.inactiveDays}–${SHOP_RULES.lostDays} days (${recent.length})` },
              { id: 'lost', label: `Over ${SHOP_RULES.lostDays} days (${lost.length})` },
            ]}
          />
        }
        ListEmptyComponent={<Text style={ui.empty}>No shops in this group.</Text>}
        renderSectionHeader={({ section }) => (
          <Text style={ui.section}>{section.title} ({section.data.length})</Text>
        )}
        renderItem={({ item }) => (
          <View style={ui.card}>
            <View style={ui.row}>
              <Text style={ui.name}>{item.name}</Text>
              <Text style={ui.value}>{money(item.avgBill)}</Text>
            </View>
            <Text style={ui.text}>
              Last bill {item.lastBillDate} ({item.daysSince} days ago) · {item.billCount} bills
              {item.avgGapDays ? ` · usually every ${item.avgGapDays} days` : ''}
            </Text>
            {item.usualItems.length > 0 && <Text style={ui.text}>Usual items: {item.usualItems.join(', ')}</Text>}
          </View>
        )}
      />
    </Screen>
  );
}
