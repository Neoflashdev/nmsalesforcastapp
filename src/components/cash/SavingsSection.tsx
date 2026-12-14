// Money put aside: the owner adds as many pots as needed, under any names.
import React, { useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { PiggyBank, Plus, X } from 'lucide-react-native';
import { useDashboardData } from '../../hooks/useDashboardData';
import { generateUUID } from '../../services/dashboardHelpers';
import { POT_CATEGORY, POT_ROW, SAVINGS_CATEGORY, SavingsPot, potNameError, savingsPots } from '../../services/savings';
import { Button } from '../ui';
import { theme } from '../../theme';

type Account = 'cash_on_hand' | 'bank_1' | 'bank_2' | 'ac_account';
type Form = { mode: 'new' } | { mode: 'edit' | 'save' | 'take'; pot: SavingsPot };

const QUICK_AMOUNTS = [100, 500, 1000, 2000, 5000];
const money = (value: number) => `Rs. ${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

export default function SavingsSection({ onDone }: { onDone: (message: string) => void }) {
  const { cashConfig, cashTransactions, addCashTransaction, updateCashTransaction, deleteCashTransaction } = useDashboardData();
  const [form, setForm] = useState<Form | null>(null);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [account, setAccount] = useState<Account>('cash_on_hand');

  const pots = savingsPots(cashTransactions || []);
  const total = pots.reduce((sum, p) => sum + p.balance, 0);
  const accounts: { id: Account; label: string }[] = [
    { id: 'cash_on_hand', label: cashConfig?.cash_on_hand_name || 'Cash on Hand' },
    { id: 'bank_1', label: cashConfig?.bank_1_name || 'Bank Account 1' },
    { id: 'bank_2', label: cashConfig?.bank_2_name || 'Bank Account 2' },
    { id: 'ac_account', label: cashConfig?.ac_account_name || 'A/C Account' },
  ];
  const moving = form?.mode === 'save' || form?.mode === 'take';

  const open = (next: Form) => {
    setForm(next);
    setName(next.mode === 'edit' ? next.pot.name : '');
    setAmount(next.mode === 'edit' ? String(next.pot.opening) : '');
    setAccount('cash_on_hand');
  };

  const today = () => new Date().toLocaleDateString('en-CA');

  const submit = () => {
    if (!form) return;
    const value = amount.trim() ? Number(amount) : 0;
    if (!Number.isFinite(value) || value < 0 || (moving && value === 0)) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }

    if (form.mode === 'new' || form.mode === 'edit') {
      const problem = potNameError(name, pots, form.mode === 'edit' ? form.pot.id : undefined);
      if (problem) {
        Alert.alert('Name', problem);
        return;
      }
      if (form.mode === 'new') {
        addCashTransaction(today(), POT_ROW.type, POT_ROW.account, value, POT_CATEGORY, name.trim(), generateUUID());
      } else {
        updateCashTransaction(form.pot.rowId, form.pot.date, POT_ROW.type, POT_ROW.account, value, POT_CATEGORY, name.trim());
      }
      onDone(form.mode === 'new' ? `${name.trim()} added` : 'Saved');
    } else {
      const { pot } = form;
      const taking = form.mode === 'take';
      if (taking && value > pot.balance) {
        Alert.alert('Not enough', `${pot.name} has only ${money(pot.balance)}.`);
        return;
      }
      addCashTransaction(today(), 'adjustment', account, taking ? value : -value, SAVINGS_CATEGORY,
        taking ? `Taken from ${pot.name}` : `Saved to ${pot.name}`, pot.id);
      onDone(taking ? `${money(value)} taken from ${pot.name}` : `${money(value)} saved to ${pot.name}`);
    }
    setForm(null);
  };

  const remove = (pot: SavingsPot) => {
    if (pot.balance !== 0) {
      Alert.alert('Not empty', `Take out ${money(pot.balance)} first, then remove it.`);
      return;
    }
    Alert.alert('Remove', `Remove "${pot.name}"? Its past entries stay in the history.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => { deleteCashTransaction(pot.rowId); setForm(null); onDone(`${pot.name} removed`); } },
    ]);
  };

  const title = !form ? '' : form.mode === 'new' ? 'Add savings' : form.mode === 'edit' ? 'Edit savings'
    : form.mode === 'save' ? `Save to ${form.pot.name}` : `Take from ${form.pot.name}`;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <PiggyBank size={20} color={theme.colors.blue} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Savings</Text>
          <Text style={styles.total}>{money(total)}</Text>
        </View>
        <Button label="Add" icon={Plus} variant="secondary" onPress={() => open({ mode: 'new' })} />
      </View>

      {pots.length === 0 && <Text style={styles.empty}>Add a name for money you put aside. It is not counted as an expense.</Text>}

      {pots.map((pot) => (
        <View key={pot.id} style={styles.pot}>
          <TouchableOpacity onPress={() => open({ mode: 'edit', pot })} accessibilityLabel={`Edit ${pot.name}`}>
            <View style={styles.potRow}>
              <Text style={styles.potName} numberOfLines={1}>{pot.name}</Text>
              <Text style={styles.potBalance}>{money(pot.balance)}</Text>
            </View>
            <Text style={styles.hint}>Tap to edit</Text>
          </TouchableOpacity>
          <View style={styles.actions}>
            <Button label="Save money" onPress={() => open({ mode: 'save', pot })} style={{ flex: 1 }} />
            <Button label="Take out" variant="secondary" disabled={pot.balance <= 0} onPress={() => open({ mode: 'take', pot })} style={{ flex: 1 }} />
          </View>
        </View>
      ))}

      <Modal visible={form !== null} transparent animationType="slide" onRequestClose={() => setForm(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.header}>
              <Text style={[styles.sheetTitle, { flex: 1 }]} numberOfLines={1}>{title}</Text>
              <TouchableOpacity onPress={() => setForm(null)} hitSlop={10} accessibilityLabel="Close">
                <X size={22} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}>
              {!moving && (
                <>
                  <Text style={styles.label}>Name</Text>
                  <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Type any name" placeholderTextColor={theme.colors.textSecondary} />
                  <Text style={styles.label}>Already saved (leave empty if nothing)</Text>
                </>
              )}
              {moving && <Text style={styles.label}>Amount (Rs.)</Text>}
              <TextInput style={styles.input} value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="0" placeholderTextColor={theme.colors.textSecondary} />

              {moving && (
                <>
                  <View style={styles.chips}>
                    {QUICK_AMOUNTS.map((q) => (
                      <TouchableOpacity key={q} style={[styles.chip, amount === String(q) && styles.chipOn]} onPress={() => setAmount(String(q))}>
                        <Text style={[styles.chipText, amount === String(q) && styles.chipTextOn]}>{q.toLocaleString('en-US')}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Text style={styles.label}>{form?.mode === 'take' ? 'Put the money into' : 'Take the money from'}</Text>
                  <View style={styles.chips}>
                    {accounts.map((a) => (
                      <TouchableOpacity key={a.id} style={[styles.chip, account === a.id && styles.chipOn]} onPress={() => setAccount(a.id)}>
                        <Text style={[styles.chipText, account === a.id && styles.chipTextOn]}>{a.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

              <Button label={form?.mode === 'take' ? 'Take out' : form?.mode === 'new' ? 'Add' : 'Save'} onPress={submit} />
              {form?.mode === 'edit' && <Button label="Remove" variant="danger" onPress={() => remove(form.pot)} />}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: theme.spacing.md, padding: theme.spacing.md, gap: 10, backgroundColor: theme.colors.card, borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.colors.border },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: 'Inter_500Medium', fontSize: 12, color: theme.colors.textSecondary },
  total: { fontFamily: 'Inter_700Bold', fontSize: 20, color: theme.colors.text },
  empty: { fontFamily: 'Inter_400Regular', fontSize: 13, color: theme.colors.textSecondary },
  pot: { gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.colors.border },
  potRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  potName: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 15, color: theme.colors.text },
  potBalance: { fontFamily: 'Inter_700Bold', fontSize: 15, color: theme.colors.text },
  hint: { fontFamily: 'Inter_400Regular', fontSize: 11, color: theme.colors.textSecondary },
  actions: { flexDirection: 'row', gap: 8 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '85%', padding: theme.spacing.md, paddingBottom: 28, gap: 12, backgroundColor: theme.colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  sheetTitle: { fontFamily: 'Inter_700Bold', fontSize: 17, color: theme.colors.text },
  label: { fontFamily: 'Inter_500Medium', fontSize: 12, color: theme.colors.textSecondary },
  input: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, paddingHorizontal: 14, paddingVertical: 11, fontFamily: 'Inter_500Medium', fontSize: 15, color: theme.colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: theme.radius.full, backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border },
  chipOn: { backgroundColor: theme.colors.blue, borderColor: theme.colors.blue },
  chipText: { fontFamily: 'Inter_500Medium', fontSize: 13, color: theme.colors.text },
  chipTextOn: { color: '#ffffff' },
});
