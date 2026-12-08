import React from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, ActivityIndicator } from 'react-native';
import { X } from 'lucide-react-native';
import { theme } from '../../theme';
import { ui } from '../Screen';
import { sheet } from '../target/styles';
import { useRouteBreakdown } from '../../hooks/useDemand';
import { ForecastRow, qty } from '../../services/demand';

interface Props {
  product: ForecastRow | null; // null = closed
  from: string;
  to: string;
  onClose: () => void;
}

/** Where a product's forecast comes from, route by route. */
export default function DrillDown({ product, from, to, onClose }: Props) {
  const { rows, error } = useRouteBreakdown(from, to, product?.product_id || null);

  return (
    <Modal visible={!!product} transparent animationType="slide" onRequestClose={onClose}>
      <View style={sheet.overlay}>
        <View style={[sheet.panel, sheet.tall]}>
          <View style={sheet.header}>
            <View style={{ flex: 1 }}>
              <Text style={ui.title}>{product?.product_name}</Text>
              <Text style={ui.sub}>
                {product ? `Likely ${qty(product.likely)} · range ${qty(product.low)}–${qty(product.high)}` : ''}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <X size={22} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {error ? (
            <Text style={[ui.empty, { color: theme.colors.red }]}>Failed to load: {error}</Text>
          ) : !rows ? (
            <ActivityIndicator style={{ marginTop: 32 }} color={theme.colors.blue} />
          ) : (
            <FlatList
              data={rows}
              keyExtractor={(r) => r.plan_date}
              contentContainerStyle={{ paddingHorizontal: 16 }}
              ListHeaderComponent={<Text style={[ui.text, { marginBottom: 8 }]}>A route's average over its last visits. It is not a promise for any one shop or day.</Text>}
              renderItem={({ item }) => (
                <View style={ui.card}>
                  <View style={ui.row}>
                    <Text style={ui.name}>{item.route_name || 'Removed route'}</Text>
                    <Text style={ui.value}>{qty(item.mean_rp)}</Text>
                  </View>
                  <Text style={ui.text}>Planned {item.plan_date}</Text>
                  {item.visits_used === 0 ? (
                    <View style={ui.badge}><Text style={ui.badgeText}>No history: counted as 0</Text></View>
                  ) : (
                    <Text style={ui.text}>
                      Last {item.visits_used} visit(s), latest first: {(item.last_qty || []).map((v) => qty(v)).join(', ')}
                    </Text>
                  )}
                </View>
              )}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}
