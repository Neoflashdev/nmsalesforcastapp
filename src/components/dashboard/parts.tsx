import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ChevronRight, LucideIcon } from 'lucide-react-native';
import { theme } from '../../theme';
import { PressableScale } from '../ui';

export interface Delta { text: string; good: boolean | null }

/** Label, one big number, and how it compares. */
export function Tile({ label, value, delta, onPress }: { label: string; value: string; delta?: Delta; onPress?: () => void }) {
  return (
    <PressableScale style={styles.tile} onPress={onPress} disabled={!onPress}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {delta && (
        <Text style={[styles.delta, delta.good !== null && { color: delta.good ? theme.colors.green : theme.colors.red }]}>{delta.text}</Text>
      )}
    </PressableScale>
  );
}

export const Grid = ({ children }: { children: React.ReactNode }) => <View style={styles.grid}>{children}</View>;

export function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      {title && <Text style={styles.cardTitle}>{title}</Text>}
      {children}
    </View>
  );
}

/** A tappable or plain line: what it is, a detail under it, and a value on the right. */
export function Row({ icon: Icon, tone, title, detail, value, onPress }: {
  icon?: LucideIcon; tone?: 'bad' | 'warn'; title: string; detail?: string; value?: string; onPress?: () => void;
}) {
  const color = tone === 'bad' ? theme.colors.red : tone === 'warn' ? theme.colors.orange : theme.colors.textSecondary;
  return (
    <PressableScale style={styles.row} onPress={onPress} disabled={!onPress}>
      {Icon && <Icon size={18} color={color} style={{ marginRight: 10 }} />}
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle} numberOfLines={1}>{title}</Text>
        {detail && <Text style={styles.label}>{detail}</Text>}
      </View>
      {value !== undefined && <Text style={[styles.rowValue, tone && { color }]}>{value}</Text>}
      {onPress && <ChevronRight size={16} color={theme.colors.textSecondary} />}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: { width: '48.5%', backgroundColor: theme.colors.card, borderRadius: theme.radius.md, padding: 12, marginBottom: 10, ...theme.shadows.sm },
  label: { fontFamily: 'Inter_500Medium', fontSize: 11, color: theme.colors.textSecondary },
  value: { fontFamily: 'Inter_700Bold', fontSize: 22, color: theme.colors.text, marginVertical: 2 },
  delta: { fontFamily: 'Inter_500Medium', fontSize: 11, color: theme.colors.textSecondary },
  card: { backgroundColor: theme.colors.card, borderRadius: theme.radius.md, padding: theme.spacing.md, marginBottom: theme.spacing.md, ...theme.shadows.sm },
  cardTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: theme.colors.text, marginBottom: theme.spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: theme.colors.border },
  rowTitle: { fontFamily: 'Inter_500Medium', fontSize: 13, color: theme.colors.text },
  rowValue: { fontFamily: 'Inter_700Bold', fontSize: 13, color: theme.colors.text, marginLeft: 8 },
});
