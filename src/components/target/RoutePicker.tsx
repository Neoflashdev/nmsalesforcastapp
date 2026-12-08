import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, FlatList, KeyboardAvoidingView } from 'react-native';
import { X, Search } from 'lucide-react-native';
import { theme } from '../../theme';
import { ui } from '../Screen';
import { sheet } from './styles';
import { RouteStat, filterRoutes } from '../../services/targets';

interface Props {
  dayLabel: string | null; // null = closed
  routes: RouteStat[];
  /** planned days per route in this month, not counting the day being edited */
  usedElsewhere: Record<string, number>;
  onClose: () => void;
  onPick: (choice: { type: 'off' | 'poya' | 'clear' } | { type: 'route'; route: RouteStat }) => void;
}

export default function RoutePicker({ dayLabel, routes, usedElsewhere, onClose, onPick }: Props) {
  const [query, setQuery] = useState('');
  useEffect(() => { if (dayLabel) setQuery(''); }, [dayLabel]);

  const pinned = [
    { type: 'off' as const, label: '🏠 Day off' },
    { type: 'poya' as const, label: '🌕 Poya day (off)' },
    { type: 'clear' as const, label: '✖ Clear day' },
  ];

  return (
    <Modal visible={!!dayLabel} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={sheet.overlay} behavior="padding">
        <View style={[sheet.panel, sheet.tall]}>
          <View style={sheet.header}>
            <Text style={[ui.title, { flex: 1 }]}>{dayLabel}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <X size={22} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={{ paddingHorizontal: 16 }}>
            <View style={[sheet.input, { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 0 }]}>
              <Search size={16} color={theme.colors.textSecondary} />
              <TextInput
                style={{ flex: 1, paddingVertical: 10, color: theme.colors.text, fontFamily: 'Inter_500Medium' }}
                placeholder="Search route..."
                placeholderTextColor={theme.colors.textSecondary}
                value={query}
                onChangeText={setQuery}
              />
            </View>
          </View>
          <View style={{ paddingHorizontal: 16, paddingTop: 10 }}>
            {pinned.map((p) => (
              <TouchableOpacity key={p.type} style={[ui.card, { paddingVertical: 12 }]} onPress={() => onPick({ type: p.type })}>
                <Text style={sheet.optionName}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <FlatList
            data={filterRoutes(routes, query)}
            keyExtractor={(r) => r.route_id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
            ListEmptyComponent={<Text style={ui.empty}>No routes found.</Text>}
            renderItem={({ item }) => (
              <TouchableOpacity style={[ui.card, item.is_inactive && { opacity: 0.45 }]} onPress={() => onPick({ type: 'route', route: item })}>
                <Text style={sheet.optionName}>{item.route_name}</Text>
                <Text style={ui.text}>
                  {item.days_since_last_visit === null ? 'Never visited' : `Last visit ${item.days_since_last_visit} days ago`}
                  {item.is_inactive ? ' · inactive' : ''}
                </Text>
                {usedElsewhere[item.route_id] ? (
                  <View style={[ui.badge, { backgroundColor: theme.colors.orangeBg }]}>
                    <Text style={[ui.badgeText, { color: theme.colors.orange }]}>⚠ Already planned this month</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            )}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
