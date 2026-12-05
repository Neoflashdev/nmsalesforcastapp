import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';
import { AccuracySummary, MODEL_STALE_DAYS, modelAgeDays } from '../services/forecast';

const pct = (v: number | null) => (v === null ? 'N/A' : `${v.toFixed(0)}%`);

export default function ForecastAccuracyCard({ summary, trainedAt }: { summary: AccuracySummary | null; trainedAt?: string }) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const age = modelAgeDays(trainedAt, today);
  const hasData = !!summary && summary.months.length > 0;

  return (
    <View style={styles.wrapper}>
      {age !== null && age > MODEL_STALE_DAYS && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>⚠️ AI model is {age} days old. Run the retraining workflow on GitHub.</Text>
        </View>
      )}
      <View style={styles.card}>
        <Text style={styles.title}>🎯 Forecast Accuracy (Pelmadulla)</Text>
        {hasData ? (
          <>
            <View style={styles.row}>
              <View style={styles.cell}>
                <Text style={styles.label}>AI error (WAPE)</Text>
                <Text style={styles.value}>{pct(summary!.aiWape)}</Text>
              </View>
              <View style={styles.cell}>
                <Text style={styles.label}>12-week average error</Text>
                <Text style={styles.value}>{pct(summary!.baselineWape)}</Text>
              </View>
            </View>
            <Text style={styles.sub}>
              Lower is better · {summary!.months[0]} to {summary!.months[summary!.months.length - 1]}
            </Text>
          </>
        ) : (
          <Text style={styles.sub}>No finished prediction months to compare yet.</Text>
        )}
        <Text style={styles.sub}>Last updated: {summary?.lastUpdated || 'N/A'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: theme.spacing.md },
  banner: {
    backgroundColor: theme.colors.orangeBg,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.orange,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  bannerText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: theme.colors.orange },
  card: { backgroundColor: theme.colors.card, borderRadius: theme.radius.md, padding: theme.spacing.md, ...theme.shadows.sm },
  title: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: theme.colors.text, marginBottom: theme.spacing.sm },
  row: { flexDirection: 'row' },
  cell: { flex: 1 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 11, color: theme.colors.textSecondary },
  value: { fontFamily: 'Inter_700Bold', fontSize: 20, color: theme.colors.text },
  sub: { fontFamily: 'Inter_400Regular', fontSize: 11, color: theme.colors.textSecondary, marginTop: 4 },
});
