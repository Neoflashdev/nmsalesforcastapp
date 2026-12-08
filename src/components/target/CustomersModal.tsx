import React from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, FlatList, ActivityIndicator, KeyboardAvoidingView } from 'react-native';
import { X } from 'lucide-react-native';
import { theme } from '../../theme';
import { ui, money } from '../Screen';
import { sheet } from './styles';
import { RouteCustomer, useRouteCustomers } from '../../hooks/useTargets';
import { roundTo100, customerAmount } from '../../services/targets';

interface Props {
  routeId: string | null; // null = closed
  routeName: string;
  cache: Map<string, RouteCustomer[]>;
  amounts: Record<string, number | null>; // typed for this day
  canSave: boolean;
  onAmounts: (values: Record<string, number | null>) => void;
  onClose: () => void;
  onUseTarget: (value: number) => void;
}

export default function CustomersModal({ routeId, routeName, cache, amounts, canSave, onAmounts, onClose, onUseTarget }: Props) {
  const { rows, error } = useRouteCustomers(routeId, cache);
  const total = (rows || []).reduce((s, r) => s + Number(r.expected || 0), 0);
  const planTotal = (rows || []).reduce((s, r) => s + customerAmount(amounts, r), 0);
  const edited = (rows || []).some((r) => amounts[r.customer_id] !== undefined);

  return (
    <Modal visible={!!routeId} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={sheet.overlay} behavior="padding">
        <View style={[sheet.panel, sheet.tall]}>
          <View style={sheet.header}>
            <View style={{ flex: 1 }}>
              <Text style={ui.title}>{routeName}</Text>
              <Text style={ui.sub}>{rows ? `${rows.length} customers` : 'Customers'}</Text>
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
            <>
              <FlatList
                data={rows}
                keyExtractor={(r) => r.customer_id}
                extraData={amounts}
                keyboardShouldPersistTaps="handled"
                removeClippedSubviews={false}
                contentContainerStyle={{ paddingHorizontal: 16 }}
                ListEmptyComponent={<Text style={ui.empty}>No customers for this route.</Text>}
                renderItem={({ item }) => (
                  <View style={ui.card}>
                    <View style={ui.row}>
                      <Text style={ui.name}>{item.customer_name}</Text>
                    </View>
                    <Text style={ui.text}>
                      {item.last_bill_date ? `Last billed ${item.last_bill_date} · day total ${money(Number(item.last_bill_value))}` : 'No bill on this route yet'}
                    </Text>
                    <Text style={ui.text}>
                      Avg of last visits {money(Number(item.avg_last3_visits))} · Bought {item.bought_visits}/{item.total_visits_considered}
                    </Text>
                    <View style={[ui.row, { marginTop: 8, justifyContent: 'flex-end' }]}>
                      <Text style={ui.sub}>Plan Rs.</Text>
                      <TextInput
                        style={sheet.amount}
                        inputMode="numeric"
                        placeholder="0"
                        placeholderTextColor={theme.colors.textSecondary}
                        selectTextOnFocus
                        value={amounts[item.customer_id] === null ? '' : String(customerAmount(amounts, item))}
                        onChangeText={(t) => {
                          const digits = t.replace(/[^0-9]/g, '');
                          onAmounts({ ...amounts, [item.customer_id]: digits === '' ? null : Number(digits) });
                        }}
                      />
                    </View>
                  </View>
                )}
              />
              <View style={{ paddingHorizontal: 16, paddingTop: 10, gap: 8 }}>
                <View style={ui.row}>
                  <Text style={ui.name}>Total expected</Text>
                  <Text style={ui.value}>{money(total)}</Text>
                </View>
                <View style={ui.row}>
                  <Text style={ui.name}>Your plan total</Text>
                  <Text style={[ui.value, { color: theme.colors.blue }]}>{money(planTotal)}</Text>
                </View>
                {edited && (
                  <TouchableOpacity onPress={() => onAmounts({})} hitSlop={8}>
                    <Text style={[ui.sub, { color: theme.colors.blue }]}>Reset to averages</Text>
                  </TouchableOpacity>
                )}
                {!canSave && (
                  <Text style={[ui.sub, { color: theme.colors.orange }]}>
                    Typed amounts are not saved yet. Run supabase/sql/005_customer_targets.sql.
                  </Text>
                )}
                <TouchableOpacity style={sheet.button} onPress={() => onUseTarget(roundTo100(planTotal))}>
                  <Text style={sheet.buttonText}>Use as target ({money(roundTo100(planTotal))})</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
