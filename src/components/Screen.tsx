// Shared parts of the analysis screens opened from the menu.
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { theme } from '../theme';
import { useDashboardData } from '../hooks/useDashboardData';

export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const router = useRouter();
  const { selectedSector, loading, error } = useDashboardData();
  return (
    <SafeAreaView style={ui.container}>
      <View style={ui.header}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 4, marginRight: 12 }}>
          <ArrowLeft size={22} color={theme.colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={ui.title}>{title}</Text>
          <Text style={ui.sub}>{subtitle || selectedSector}</Text>
        </View>
      </View>
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={theme.colors.blue} />
      ) : error ? (
        <Text style={[ui.empty, { color: theme.colors.red }]}>Failed to load: {error}</Text>
      ) : (
        children
      )}
    </SafeAreaView>
  );
}

export function Chips<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <View style={ui.chips}>
      {options.map((o) => (
        <TouchableOpacity key={o.id} style={[ui.chip, value === o.id && ui.chipActive]} onPress={() => onChange(o.id)}>
          <Text style={[ui.chipText, value === o.id && { color: '#fff' }]}>{o.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export const money = (v: number) => `Rs. ${Math.round(v).toLocaleString('en-US')}`;

export const ui = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { flexDirection: 'row', alignItems: 'center', padding: theme.spacing.md },
  title: { fontFamily: 'Inter_700Bold', fontSize: 20, color: theme.colors.text },
  sub: { fontFamily: 'Inter_500Medium', fontSize: 12, color: theme.colors.textSecondary },
  list: { padding: theme.spacing.md, paddingBottom: 40 },
  card: { backgroundColor: theme.colors.card, borderRadius: theme.radius.md, padding: theme.spacing.md, marginBottom: theme.spacing.sm, ...theme.shadows.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 14, color: theme.colors.text },
  big: { fontFamily: 'Inter_700Bold', fontSize: 22, color: theme.colors.text },
  value: { fontFamily: 'Inter_700Bold', fontSize: 14, color: theme.colors.text },
  text: { fontFamily: 'Inter_400Regular', fontSize: 12, color: theme.colors.textSecondary, marginTop: 4 },
  section: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: theme.colors.text, marginVertical: theme.spacing.sm },
  empty: { fontFamily: 'Inter_500Medium', fontSize: 13, color: theme.colors.textSecondary, textAlign: 'center', marginTop: 32 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: theme.spacing.md },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: theme.radius.full, backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border },
  chipActive: { backgroundColor: theme.colors.blue, borderColor: theme.colors.blue },
  chipText: { fontFamily: 'Inter_500Medium', fontSize: 12, color: theme.colors.textSecondary },
  badge: { alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: theme.radius.sm, backgroundColor: theme.colors.redBg },
  badgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 11, color: theme.colors.red },
});
