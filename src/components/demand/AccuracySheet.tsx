import React from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { X } from 'lucide-react-native';
import { theme } from '../../theme';
import { ui } from '../Screen';
import { sheet } from '../target/styles';
import { BacktestRow, beatsNaive, percent } from '../../services/demand';

interface Props {
  visible: boolean;
  windowDays: number;
  backtest: BacktestRow | null;
  onClose: () => void;
}

export default function AccuracySheet({ visible, windowDays, backtest, onClose }: Props) {
  const better = beatsNaive(backtest);
  const bias = backtest?.bias === null || backtest?.bias === undefined ? null : Number(backtest.bias);
  const lines: [string, string, string][] = [
    ['WAPE', percent(backtest?.wape), 'Total size of the errors compared with what was actually sold. Lower is better.'],
    ['Bias', bias === null ? '—' : `${bias > 0 ? '+' : ''}${percent(bias)}`, 'Plus means the forecast was usually too high, minus too low.'],
    ['Range hit', percent(backtest?.coverage), 'How often the actual quantity fell between Low and High.'],
    ['Simple guess WAPE', percent(backtest?.naive_wape), 'Error of just repeating the previous period’s sales.'],
    ['Route by route WAPE', percent(backtest?.route_product_wape), 'Much worse than totals: do not read the drill-down as exact.'],
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={sheet.overlay}>
        <View style={sheet.panel}>
          <View style={sheet.header}>
            <Text style={[ui.title, { flex: 1 }]}>How accurate is this?</Text>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <X size={22} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16 }}>
            <Text style={[ui.text, { marginBottom: 8 }]}>
              Past {windowDays}-day periods of the last 4 months were forecast using only older bills, then compared with the real sales of the routes visited.
            </Text>
            {better !== null && (
              <Text style={[ui.value, { marginBottom: 8, color: better ? theme.colors.green : theme.colors.red }]}>
                {better
                  ? 'Better than the simple guess for this period length.'
                  : 'NOT better than the simple guess for this period length.'}
              </Text>
            )}
            {lines.map(([label, value, help]) => (
              <View key={label} style={ui.card}>
                <View style={ui.row}>
                  <Text style={ui.name}>{label}</Text>
                  <Text style={ui.value}>{value}</Text>
                </View>
                <Text style={ui.text}>{help}</Text>
              </View>
            ))}
            <Text style={ui.text}>
              The test treats the routes really visited as the plan, so a plan that changes will do worse. Stock-outs and seasons are not considered.
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
