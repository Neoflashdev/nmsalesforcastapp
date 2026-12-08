import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, KeyboardAvoidingView, Alert } from 'react-native';
import { X } from 'lucide-react-native';
import { theme } from '../../theme';
import { ui } from '../Screen';
import { sheet } from './styles';
import type { MonthlyTarget } from '../../hooks/useTargets';

interface Props {
  visible: boolean;
  monthName: string;
  target: MonthlyTarget | null;
  onClose: () => void;
  onSave: (amount: number, note: string | null) => Promise<void>;
}

/** Add or edit the month's sales target. */
export default function TargetSheet({ visible, monthName, target, onClose, onSave }: Props) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setAmount(target ? String(target.sales_target) : '');
    setNote(target?.note || '');
  }, [visible, target]);

  const save = async () => {
    const value = parseFloat(amount);
    if (!Number.isFinite(value) || value < 0) {
      Alert.alert('Check the amount', 'Enter the sales target in rupees.');
      return;
    }
    setSaving(true);
    try {
      await onSave(value, note.trim() || null);
      onClose();
    } catch (e: any) {
      Alert.alert('Not saved', e.message || 'No connection');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={sheet.overlay} behavior="padding">
        <View style={sheet.panel}>
          <View style={sheet.header}>
            <Text style={ui.title}>{target ? 'Edit target' : 'Add target'}</Text>
            <Text style={[ui.sub, { flex: 1 }]}>{monthName}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <X size={22} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={{ paddingHorizontal: 20, gap: 10 }}>
            <TextInput
              style={sheet.input}
              inputMode="decimal"
              placeholder="Sales target (Rs.)"
              placeholderTextColor={theme.colors.textSecondary}
              value={amount}
              onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))}
              autoFocus
            />
            <TextInput
              style={sheet.input}
              placeholder="Note (optional)"
              placeholderTextColor={theme.colors.textSecondary}
              value={note}
              onChangeText={setNote}
            />
            <TouchableOpacity style={[sheet.button, saving && { opacity: 0.5 }]} disabled={saving} onPress={save}>
              <Text style={sheet.buttonText}>{saving ? 'Saving...' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
