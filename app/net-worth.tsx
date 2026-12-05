import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, Alert, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { useDashboardData } from '../src/hooks/useDashboardData';
import { useNetWorth, loadSnapshots, saveSnapshot } from '../src/hooks/useNetWorth';
import { ASSET_FIELDS, LIABILITY_FIELDS, NetWorthField, NetWorthValues, netWorthTotals, trendPoints } from '../src/services/netWorth';
import { localToday } from '../src/services/shops';
import { Screen, money, ui } from '../src/components/Screen';
import { theme } from '../src/theme';

const LABELS: Record<NetWorthField, string> = {
  stock_value_pelmadulla: 'Stock at cost (Pelmadulla)',
  receivables_credit: 'Unpaid credit bills',
  receivables_cheques: 'Unconfirmed cheques',
  cash_on_hand: 'Cash on hand',
  bank_1: 'Bank 1',
  bank_2: 'Bank 2',
  ac_account: 'A/C account',
  other_assets: 'Other assets',
  supplier_credit: 'Supplier credit and cheques',
  lorry_finance_balance: 'Lorry finance balance',
  bank_loan_balance: 'Bank loan balance',
  other_liabilities: 'Other liabilities',
};

export default function NetWorthScreen() {
  const { netWorthAuto, cashConfig, pendingSyncCount, pendingCashSyncCount } = useDashboardData();
  const { status, snapshots, oldRows, message } = useNetWorth();
  const [typed, setTyped] = useState<Partial<Record<NetWorthField, string>>>({});
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const today = localToday();
  const saved = snapshots.find((s) => String(s.snapshot_date).startsWith(today.substring(0, 7)));
  const previous = snapshots[snapshots.length - 1];

  const names: Partial<Record<NetWorthField, string>> = {
    cash_on_hand: cashConfig?.cash_on_hand_name,
    bank_1: cashConfig?.bank_1_name,
    bank_2: cashConfig?.bank_2_name,
    ac_account: cashConfig?.ac_account_name,
  };
  const autoValue = (f: NetWorthField) => (netWorthAuto as Partial<NetWorthValues>)[f];
  const valueOf = (f: NetWorthField) => {
    const text = typed[f];
    return text === undefined ? autoValue(f) || 0 : parseFloat(text) || 0;
  };
  const values = Object.fromEntries([...ASSET_FIELDS, ...LIABILITY_FIELDS].map((f) => [f, valueOf(f)])) as NetWorthValues;
  const totals = netWorthTotals(values);

  const trend = trendPoints(snapshots, oldRows);

  const save = () => {
    Alert.alert(
      'Save this month?',
      `Assets ${money(totals.assets)}\nLiabilities ${money(totals.liabilities)}\nNet worth ${money(totals.netWorth)}\n\nA saved month cannot be changed in the app.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save',
          onPress: async () => {
            setSaving(true);
            try {
              await saveSnapshot({ ...values, snapshot_date: today, net_worth: totals.netWorth, notes: notes.trim() || null });
              Alert.alert('Saved', 'Snapshot saved.');
            } catch (e: any) {
              Alert.alert('Not saved', e.message);
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const field = (f: NetWorthField) => {
    const auto = autoValue(f);
    const edited = typed[f] !== undefined;
    return (
      <View key={f} style={styles.field}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{names[f] || LABELS[f]}</Text>
          {auto !== undefined ? (
            edited ? (
              <TouchableOpacity onPress={() => setTyped(({ [f]: _, ...rest }) => rest)}>
                <Text style={[styles.hint, { color: theme.colors.blue }]}>Changed. Tap to use {money(auto)}</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.hint}>auto</Text>
            )
          ) : previous ? (
            <Text style={styles.hint}>last saved {money(Number(previous[f] || 0))}</Text>
          ) : null}
        </View>
        <TextInput
          style={styles.input}
          keyboardType="numbers-and-punctuation"
          placeholder="0"
          placeholderTextColor={theme.colors.textSecondary}
          value={typed[f] ?? (auto === undefined ? '' : String(auto))}
          onChangeText={(text) => setTyped((prev) => ({ ...prev, [f]: text.replace(/[^0-9.-]/g, '') }))}
        />
      </View>
    );
  };

  return (
    <Screen title="Net Worth" subtitle="Pelmadulla">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={ui.list} keyboardShouldPersistTaps="handled">
          {status === 'loading' && <Text style={ui.empty}>Loading snapshots...</Text>}
          {status === 'missing' && (
            <View style={styles.warning}>
              <Text style={styles.warningText}>
                The snapshot table does not exist yet. Run supabase/sql/002_net_worth_snapshots.sql in the Supabase SQL editor, then tap Reload.
              </Text>
            </View>
          )}
          {status === 'error' && (
            <View style={styles.warning}>
              <Text style={styles.warningText}>Could not load snapshots: {message}</Text>
            </View>
          )}
          {(status === 'missing' || status === 'error') && (
            <TouchableOpacity style={styles.retry} onPress={loadSnapshots}>
              <Text style={{ color: theme.colors.blue, fontFamily: 'Inter_600SemiBold' }}>Reload</Text>
            </TouchableOpacity>
          )}
          {!cashConfig?.is_initialized && (
            <Text style={ui.text}>Cash Management is not set up, so cash and bank show 0.</Text>
          )}
          {(pendingSyncCount > 0 || pendingCashSyncCount > 0) && (
            <Text style={[ui.text, { color: theme.colors.orange }]}>Some payments are not synced yet. Check them before saving.</Text>
          )}

          <View style={ui.card}>
            <Text style={ui.text}>Net worth now</Text>
            <Text style={ui.big}>{money(totals.netWorth)}</Text>
            <Text style={ui.text}>Assets {money(totals.assets)} − liabilities {money(totals.liabilities)}</Text>
          </View>

          {trend.length > 0 && (
            <View style={ui.card}>
              <Text style={ui.name}>Trend</Text>
              <LineChart
                data={trend.map((p) => ({
                  value: p.netWorth / 1000,
                  label: `${p.month.substring(2)}${p.old ? '*' : ''}`,
                  dataPointText: `${Math.round(p.netWorth / 1000)}k`,
                }))}
                color={theme.colors.blue}
                dataPointsColor={theme.colors.blue}
                thickness={3}
                spacing={60}
                width={260}
                height={160}
                hideRules
                yAxisTextStyle={{ color: theme.colors.textSecondary, fontSize: 10 }}
                xAxisLabelTextStyle={{ color: theme.colors.textSecondary, fontSize: 10 }}
                yAxisLabelSuffix="k"
              />
              {trend.some((p) => p.old) && (
                <Text style={ui.text}>* old Capital Calculator: cash, receivables, stock and supplier credit only.</Text>
              )}
            </View>
          )}

          <Text style={ui.section}>Assets</Text>
          <View style={ui.card}>{ASSET_FIELDS.map(field)}</View>
          <Text style={ui.section}>Liabilities</Text>
          <View style={ui.card}>{LIABILITY_FIELDS.map(field)}</View>

          <TextInput
            style={[styles.input, styles.notes]}
            placeholder="Notes"
            placeholderTextColor={theme.colors.textSecondary}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          {saved ? (
            <Text style={ui.empty}>Saved for this month on {saved.snapshot_date}: {money(Number(saved.net_worth))}</Text>
          ) : (
            <TouchableOpacity
              style={[styles.saveBtn, (status !== 'ready' || saving) && { opacity: 0.4 }]}
              disabled={status !== 'ready' || saving}
              onPress={save}
            >
              <Text style={styles.saveText}>{saving ? 'Saving...' : `Save snapshot for ${today.substring(0, 7)}`}</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 13, color: theme.colors.text },
  hint: { fontFamily: 'Inter_400Regular', fontSize: 10, color: theme.colors.textSecondary },
  input: { width: 130, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, backgroundColor: theme.colors.background, paddingHorizontal: 8, paddingVertical: 6, textAlign: 'right', fontFamily: 'Inter_600SemiBold', fontSize: 13, color: theme.colors.text },
  notes: { width: '100%', minHeight: 60, textAlign: 'left', textAlignVertical: 'top', backgroundColor: theme.colors.card, marginBottom: theme.spacing.md },
  warning: { backgroundColor: theme.colors.orangeBg, borderRadius: theme.radius.sm, padding: theme.spacing.md, marginBottom: theme.spacing.sm },
  warningText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: theme.colors.orange },
  retry: { alignSelf: 'flex-start', marginBottom: theme.spacing.sm },
  saveBtn: { backgroundColor: theme.colors.blue, borderRadius: theme.radius.md, padding: 14, alignItems: 'center' },
  saveText: { color: '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});
