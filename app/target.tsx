import React, { useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, ActivityIndicator, KeyboardAvoidingView, StyleSheet, Alert } from 'react-native';
import { ChevronLeft, ChevronRight, ChevronDown, Plus, Users } from 'lucide-react-native';
import { Screen, money, ui } from '../src/components/Screen';
import TargetSheet from '../src/components/target/TargetSheet';
import RoutePicker from '../src/components/target/RoutePicker';
import CustomersModal from '../src/components/target/CustomersModal';
import { useTargets, RouteCustomer } from '../src/hooks/useTargets';
import { usePoyaDays } from '../src/hooks/usePoyaDays';
import { colomboToday, monthDays, monthLabel, monthSummary, shiftMonth, dayResult, routeUse, defaultTarget, workingCustomers, MIN_WORKING_CUSTOMERS, typedAmounts, shiftRoutes, pullRoutes, withPoya, PlanRow, RouteStat } from '../src/services/targets';
import { theme } from '../src/theme';

const rs = (v: number | null | undefined) => (v === null || v === undefined ? '—' : money(Number(v)));

export default function TargetScreen() {
  const today = colomboToday();
  const [month, setMonth] = useState(today.substring(0, 7));
  const { routes, target, plan: saved, actuals, billed, status, message, saveError, canSaveCustomers, setDay, setDays, setDayTarget, clearDay, saveTarget, reload } = useTargets(month);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pickerDay, setPickerDay] = useState<{ date: string; label: string } | null>(null);
  const [customersFor, setCustomersFor] = useState<string | null>(null); // plan date
  const customerCache = useRef(new Map<string, RouteCustomer[]>()).current;

  const { poyaDays, poyaStatus, retryPoya } = usePoyaDays();
  const plan = withPoya(saved, month, poyaDays); // Poya dates are off unless something is saved

  const routeById = new Map(routes.map((r) => [r.route_id, r]));
  const customersOn = (date: string) => {
    const routeId = plan[date]?.route_id;
    return workingCustomers(plan[date], billed[date], routeId ? routeById.get(routeId)?.route_name : undefined);
  };
  const worked = new Set(monthDays(month).map((d) => d.date).filter((d) => customersOn(d) >= MIN_WORKING_CUSTOMERS));
  const summary = monthSummary(month, plan, actuals, target ? target.sales_target : null, today, worked);
  const use = routeUse(plan);

  const usedElsewhere = { ...use };
  const editing = pickerDay ? plan[pickerDay.date]?.route_id : null;
  if (editing) usedElsewhere[editing] -= 1;

  const pick = (choice: { type: 'off' | 'poya' | 'clear' } | { type: 'route'; route: RouteStat }) => {
    const date = pickerDay!.date;
    const customer_targets = plan[date]?.customer_targets; // ignored while another route is set
    setPickerDay(null);
    if (choice.type === 'clear') {
      clearDay(date);
    } else if (choice.type === 'route') {
      // Picking the same route again keeps the typed target
      if (plan[date]?.route_id === choice.route.route_id) return;
      const row: PlanRow = { plan_date: date, day_type: 'route', route_id: choice.route.route_id, target_value: defaultTarget(choice.route.suggested_target), customer_targets };
      const wasOff = plan[date] && plan[date].day_type !== 'route';
      const pull = wasOff ? pullRoutes(plan, date) : null;
      if (pull?.rows[0]?.route_id === choice.route.route_id) askToPull(row, pull);
      else setDay(row);
    } else if (plan[date]?.day_type === 'route') {
      askToMove(date, choice.type, customer_targets);
    } else {
      setDay({ plan_date: date, day_type: choice.type, route_id: null, target_value: null, customer_targets });
    }
  };

  /** A planned day turns into a day off: offer to push this and the later routes forward. */
  const askToMove = (date: string, type: 'off' | 'poya', customer_targets: PlanRow['customer_targets']) => {
    const { rows, moved, dropped } = shiftRoutes(plan, date, type);
    const name = (id: string | null | undefined) => (id && routeById.get(id)?.route_name) || 'The route';
    const lines = [
      moved > 0
        ? `${name(plan[date].route_id)} and the routes after it move to the next working days (${moved} day(s) change).`
        : 'There is no later working day in this month.',
    ];
    if (dropped) lines.push(`${name(dropped.route_id)} will drop out of ${monthLabel(month)}. It is not moved to next month.`);
    Alert.alert('Move routes forward?', lines.join('\n\n'), [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Only day off', onPress: () => setDay({ plan_date: date, day_type: type, route_id: null, target_value: null, customer_targets }) },
      { text: moved > 0 ? 'Move routes' : 'Remove route', onPress: () => setDays(rows) },
    ]);
  };

  /** An off day is worked with the next planned route: offer to bring the later routes back. */
  const askToPull = (row: PlanRow, pull: ReturnType<typeof pullRoutes>) => {
    Alert.alert(
      'Move routes back?',
      `${routeById.get(row.route_id!)?.route_name || 'The route'} and the routes after it each move one working day earlier (${pull.rows.length} day(s) change). The last of those days becomes empty.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Only this day', onPress: () => setDay(row) },
        { text: 'Move back', onPress: () => setDays(pull.rows, pull.vacated) },
      ]
    );
  };

  const customerRow: PlanRow | undefined = customersFor ? plan[customersFor] : undefined;

  const renderDay = ({ item }: { item: { date: string; label: string } }) => {
    const row = plan[item.date];
    const route = row?.route_id ? routeById.get(row.route_id) : undefined;
    const result = dayResult(row, item.date, actuals[item.date], today);
    const choice = !row ? 'Select route...'
      : row.day_type === 'off' ? '🏠 Day off'
      : row.day_type === 'poya' ? '🌕 Poya day (off)'
      : route?.route_name || 'Removed route';

    return (
      <View style={[ui.card, item.label.startsWith('Sun') && styles.sunday, item.date === today && styles.today]}>
        <View style={ui.row}>
          <Text style={[styles.day, item.date === today && { color: theme.colors.blue }]}>{item.label}</Text>
          <TouchableOpacity style={styles.dropdown} onPress={() => setPickerDay(item)}>
            <Text style={[styles.dropdownText, !row && { color: theme.colors.textSecondary }]} numberOfLines={1}>{choice}</Text>
            <ChevronDown size={16} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {poyaDays[item.date] && (
          <Text style={[ui.text, { color: theme.colors.orange }]}>
            🌕 {poyaDays[item.date]}{row?.day_type === 'route' ? ' — a route is planned' : ''}
          </Text>
        )}

        {row?.day_type === 'route' && (
          <>
            {row.route_id && use[row.route_id] > 1 && (
              <Text style={[ui.text, { color: theme.colors.orange }]}>⚠ This route is planned on {use[row.route_id]} days this month</Text>
            )}
            <Text style={ui.text}>
              Last visit {route?.last_visit_date || '—'} · {rs(route?.last_visit_total)}
            </Text>
            <Text style={ui.text}>
              Last 3 avg {rs(route?.last3_avg)} · Suggested {rs(route?.suggested_target)}
            </Text>
            <View style={[ui.row, { marginTop: 8 }]}>
              <TouchableOpacity style={styles.customers} onPress={() => setCustomersFor(item.date)}>
                <Users size={18} color={theme.colors.blue} />
                <Text style={styles.customersText}>Customers{route ? ` (${route.customer_count})` : ''}</Text>
              </TouchableOpacity>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={ui.text}>Target Rs.</Text>
                <TextInput
                  style={styles.input}
                  inputMode="numeric"
                  placeholder="0"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={row.target_value === null ? '' : String(row.target_value)}
                  onChangeText={(t) => {
                    const digits = t.replace(/[^0-9]/g, '');
                    setDayTarget({ ...row, target_value: digits === '' ? null : Number(digits) });
                  }}
                />
              </View>
            </View>
          </>
        )}

        {row?.day_type === 'route' && !row.target_value && item.date < today && (
          <Text style={ui.text}>Sales that day {money(actuals[item.date] || 0)} (no target set)</Text>
        )}

        {row?.day_type === 'route' && item.date < today && !worked.has(item.date) && (
          <Text style={[ui.text, { color: theme.colors.red }]}>
            Not a working day: {customersOn(item.date)} customer(s) billed on this route (needs {MIN_WORKING_CUSTOMERS})
          </Text>
        )}

        {result && (
          <View style={[styles.result, { backgroundColor: result.met ? theme.colors.greenBg : theme.colors.redBg }]}>
            <Text style={[styles.resultText, { color: result.met ? theme.colors.green : theme.colors.red }]}>
              {result.met ? '✓' : '✗'} Sales that day {money(result.sales)} ({result.difference >= 0 ? '+' : '−'}{money(Math.abs(result.difference))})
            </Text>
          </View>
        )}
      </View>
    );
  };

  const summaryRows: [string, string, string?][] = [
    ['Monthly target', target ? money(target.sales_target) : 'Not set'],
    ['Planned', money(summary.planned)],
    ['Gap (target − planned)', summary.gap === null ? '—' : money(summary.gap), summary.gap === null ? undefined : summary.gap > 0 ? theme.colors.red : theme.colors.green],
    ['Actual sales to date', money(summary.actualToDate)],
    ['Planned sales to date', money(summary.plannedToDate)],
    [
      'Gap to date (actual − plan)',
      `${summary.gapToDate < 0 ? '−' : '+'}${money(Math.abs(summary.gapToDate))}`,
      summary.gapToDate < 0 ? theme.colors.red : theme.colors.green,
    ],
    ['Working days in month (plan)', String(summary.plannedDays)],
    ['Working days to date (plan / actual)', `${summary.plannedDaysToDate} / ${summary.actualDays}`],
  ];

  return (
    <Screen title="Target" subtitle="Pelmadulla">
      <View style={styles.monthBar}>
        <TouchableOpacity style={styles.arrow} onPress={() => setMonth(shiftMonth(month, -1))}>
          <ChevronLeft size={22} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.month}>{monthLabel(month)}</Text>
        <TouchableOpacity style={styles.arrow} onPress={() => setMonth(shiftMonth(month, 1))}>
          <ChevronRight size={22} color={theme.colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.arrow, styles.add, status !== 'ready' && { opacity: 0.4 }]}
          disabled={status !== 'ready'}
          onPress={() => setSheetOpen(true)}
          accessibilityLabel="Add or edit monthly target"
        >
          <Plus size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {status === 'loading' ? (
        <ActivityIndicator style={{ marginTop: 32 }} color={theme.colors.blue} />
      ) : status !== 'ready' ? (
        <View style={ui.list}>
          <Text style={[ui.empty, { color: status === 'missing' ? theme.colors.orange : theme.colors.red }]}>
            {status === 'missing'
              ? 'The target tables do not exist yet. Run supabase/sql/004_target_screen.sql in the Supabase SQL editor.'
              : `Failed to load: ${message}`}
          </Text>
          <TouchableOpacity onPress={reload} style={{ alignSelf: 'center', padding: 16 }}>
            <Text style={styles.customersText}>Reload</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          {!!saveError && (
            <TouchableOpacity style={styles.error} onPress={reload}>
              <Text style={[styles.resultText, { color: theme.colors.red }]}>{saveError}. Tap to reload.</Text>
            </TouchableOpacity>
          )}
          <FlatList
            data={monthDays(month)}
            keyExtractor={(d) => d.date}
            renderItem={renderDay}
            extraData={[plan, actuals, billed, routes, poyaDays]}
            contentContainerStyle={ui.list}
            keyboardShouldPersistTaps="handled"
            removeClippedSubviews={false}
            ListHeaderComponent={
              <View style={ui.card}>
                {summaryRows.map(([label, value, color]) => (
                  <View key={label} style={[ui.row, { marginBottom: 6 }]}>
                    <Text style={ui.text}>{label}</Text>
                    <Text style={[ui.value, color ? { color } : null]}>{value}</Text>
                  </View>
                ))}
                {!!target?.note && <Text style={ui.text}>Note: {target.note}</Text>}
                <Text style={ui.text}>
                  {summary.plannedDays} planned · {summary.offDays} off · {summary.unplannedDays} unplanned days
                </Text>
                {poyaStatus !== 'loading' && !monthDays(month).some((d) => poyaDays[d.date]) && (
                  <TouchableOpacity onPress={retryPoya}>
                    <Text style={[ui.text, { color: theme.colors.orange }]}>
                      {poyaStatus === 'error'
                        ? 'Poya days could not be loaded. Tap to retry.'
                        : 'No Poya date is published for this month yet.'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            }
          />
        </KeyboardAvoidingView>
      )}

      <TargetSheet visible={sheetOpen} monthName={monthLabel(month)} target={target} onClose={() => setSheetOpen(false)} onSave={saveTarget} />
      <RoutePicker dayLabel={pickerDay?.label || null} routes={routes} usedElsewhere={usedElsewhere} onClose={() => setPickerDay(null)} onPick={pick} />
      <CustomersModal
        routeId={customerRow?.route_id || null}
        routeName={(customerRow?.route_id && routeById.get(customerRow.route_id)?.route_name) || 'Route'}
        cache={customerCache}
        amounts={typedAmounts(customerRow)}
        canSave={canSaveCustomers}
        onAmounts={(values) => {
          if (customerRow?.route_id) setDayTarget({ ...customerRow, customer_targets: { route_id: customerRow.route_id, values } });
        }}
        onClose={() => setCustomersFor(null)}
        onUseTarget={(value) => {
          if (customerRow) setDay({ ...customerRow, target_value: value });
          setCustomersFor(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  monthBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: theme.spacing.md, gap: 4 },
  arrow: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  month: { flex: 1, textAlign: 'center', fontFamily: 'Inter_600SemiBold', fontSize: 16, color: theme.colors.text },
  add: { backgroundColor: theme.colors.blue },
  sunday: { backgroundColor: '#FDECEC' },
  today: { borderWidth: 2, borderColor: theme.colors.blue },
  day: { width: 56, fontFamily: 'Inter_700Bold', fontSize: 14, color: theme.colors.text },
  dropdown: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, paddingHorizontal: 12, minHeight: 42 },
  dropdownText: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 13, color: theme.colors.text },
  customers: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, paddingRight: 12 },
  customersText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: theme.colors.blue },
  input: { width: 110, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.sm, backgroundColor: theme.colors.background, paddingHorizontal: 8, paddingVertical: 6, textAlign: 'right', fontFamily: 'Inter_700Bold', fontSize: 14, color: theme.colors.text },
  result: { marginTop: 8, borderRadius: theme.radius.sm, padding: 8 },
  resultText: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  error: { marginHorizontal: theme.spacing.md, backgroundColor: theme.colors.redBg, borderRadius: theme.radius.sm, padding: 10 },
});
