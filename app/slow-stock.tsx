import React, { useState } from 'react';
import { View, Text, FlatList } from 'react-native';
import { useDashboardData } from '../src/hooks/useDashboardData';
import { Screen, Chips, money, ui } from '../src/components/Screen';

type Filter = 'all' | 'dead' | 'overstock';

export default function SlowStockScreen() {
  const { calculations } = useDashboardData();
  const [filter, setFilter] = useState<Filter>('all');

  const slow = calculations.filter((c: any) => (c.status === 'dead' || c.status === 'overstock') && c.currentStock > 0);
  const items = slow
    .filter((c: any) => filter === 'all' || c.status === filter)
    .sort((a: any, b: any) => b.stockValue - a.stockValue);
  const total = items.reduce((s: number, c: any) => s + c.stockValue, 0);

  return (
    <Screen title="Slow Stock Clearance">
      <FlatList
        data={items}
        keyExtractor={(c: any) => c.productId}
        contentContainerStyle={ui.list}
        ListHeaderComponent={
          <>
            <View style={ui.card}>
              <Text style={ui.text}>Money tied up (at cost)</Text>
              <Text style={ui.big}>{money(total)}</Text>
              <Text style={ui.text}>{items.length} items</Text>
            </View>
            <Chips<Filter>
              value={filter}
              onChange={setFilter}
              options={[{ id: 'all', label: 'All' }, { id: 'dead', label: '🐢 Dead' }, { id: 'overstock', label: '📦 Overstock' }]}
            />
          </>
        }
        ListEmptyComponent={<Text style={ui.empty}>No slow stock in this sector.</Text>}
        renderItem={({ item }: { item: any }) => (
          <View style={ui.card}>
            <View style={ui.row}>
              <Text style={ui.name}>{item.productName}</Text>
              <Text style={ui.value}>{money(item.stockValue)}</Text>
            </View>
            <Text style={ui.text}>
              {item.statusLabel} · {item.itemClass} · stock {item.currentStock} ·{' '}
              {item.totalQty > 0 ? `last sale ${item.daysSinceLastSale} days ago` : 'never sold'}
              {item.status === 'overstock' && item.stockCoverage !== 999 ? ` · cover ${Math.round(item.stockCoverage)} days` : ''}
            </Text>
            <View style={ui.badge}>
              <Text style={ui.badgeText}>⛔ Do not reorder</Text>
            </View>
          </View>
        )}
      />
    </Screen>
  );
}
