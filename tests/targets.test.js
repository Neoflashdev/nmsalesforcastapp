const assert = require('assert');
const t = require('../.test-build/targets.js');

// Colombo is UTC+5:30: 20:00 UTC is already the next day there
assert.strictEqual(t.colomboToday(new Date('2026-12-06T20:00:00Z')), '2026-12-07');
assert.strictEqual(t.colomboToday(new Date('2026-12-06T18:00:00Z')), '2026-12-06');

assert.strictEqual(t.shiftMonth('2026-12', 1), '2027-01');
assert.strictEqual(t.shiftMonth('2026-01', -1), '2025-12');
assert.strictEqual(t.monthLabel('2026-12'), 'December 2026');

const days = t.monthDays('2026-12');
assert.strictEqual(days.length, 31);
assert.deepStrictEqual(days[6], { date: '2026-12-07', label: 'Mon 7' });
assert.strictEqual(t.monthDays('2028-02').length, 29);

assert.strictEqual(t.defaultTarget(48614), 48600);
assert.strictEqual(t.defaultTarget(48650), 48700);
assert.strictEqual(t.defaultTarget(null), null);

const plan = {
  '2026-12-01': { plan_date: '2026-12-01', day_type: 'route', route_id: 'a', target_value: 1000 },
  '2026-12-02': { plan_date: '2026-12-02', day_type: 'poya', route_id: null, target_value: null },
  '2026-12-09': { plan_date: '2026-12-09', day_type: 'route', route_id: 'a', target_value: 500 },
};
const summary = t.monthSummary('2026-12', plan, { '2026-12-01': 1200, '2026-12-02': 50 }, 5000, '2026-12-07', new Set(['2026-12-01', '2026-12-09']));
assert.deepStrictEqual(summary, { planned: 1500, gap: 3500, actualToDate: 1250, plannedToDate: 1000, gapToDate: 250, plannedDaysToDate: 1, actualDays: 1, plannedDays: 2, offDays: 1, unplannedDays: 28 });
assert.strictEqual(t.monthSummary('2026-12', {}, {}, null, '2026-12-07', new Set()).gap, null);

assert.deepStrictEqual(t.dayResult(plan['2026-12-01'], '2026-12-01', 1200, '2026-12-07'), { sales: 1200, met: true, difference: 200 });
assert.strictEqual(t.dayResult(plan['2026-12-01'], '2026-12-01', undefined, '2026-12-07').met, false);
assert.strictEqual(t.dayResult(plan['2026-12-09'], '2026-12-09', 100, '2026-12-07'), null); // future
assert.strictEqual(t.dayResult(plan['2026-12-02'], '2026-12-02', 100, '2026-12-07'), null); // off

assert.deepStrictEqual(t.routeUse(plan), { a: 2 });

const routes = [
  { route_name: 'Beta', is_inactive: false },
  { route_name: 'Alpha', is_inactive: true },
  { route_name: 'Gamma', is_inactive: false },
];
assert.deepStrictEqual(t.filterRoutes(routes, '').map((r) => r.route_name), ['Beta', 'Gamma', 'Alpha']);
assert.deepStrictEqual(t.filterRoutes(routes, 'AM').map((r) => r.route_name), ['Gamma']);

const day = { route_id: 'a', customer_targets: { route_id: 'a', values: { x: 500, y: null } } };
const amounts = t.typedAmounts(day);
assert.strictEqual(t.customerAmount(amounts, { customer_id: 'x', expected: 100 }), 500);
assert.strictEqual(t.customerAmount(amounts, { customer_id: 'y', expected: 100 }), 0);
assert.strictEqual(t.customerAmount(amounts, { customer_id: 'z', expected: 100 }), 100);
assert.deepStrictEqual(t.typedAmounts({ ...day, route_id: 'b' }), {}); // route changed
assert.deepStrictEqual(t.typedAmounts(undefined), {});

const r = (date, route_id) => ({ plan_date: date, day_type: 'route', route_id, target_value: 100 });
const off = (date) => ({ plan_date: date, day_type: 'poya', route_id: null, target_value: null });
const asList = (rows) => rows.map((x) => `${x.plan_date.slice(8)}:${x.route_id || x.day_type}`);

// poya day is skipped, the empty day takes the last route, later days stay
let shifted = t.shiftRoutes({ '2026-12-08': r('2026-12-08', 'a'), '2026-12-09': off('2026-12-09'), '2026-12-10': r('2026-12-10', 'b'), '2026-12-12': r('2026-12-12', 'c') }, '2026-12-08', 'off');
assert.deepStrictEqual(asList(shifted.rows), ['08:off', '10:a', '11:b']);
assert.strictEqual(shifted.dropped, null);
assert.strictEqual(shifted.moved, 2);

// month end: nothing moves into January
shifted = t.shiftRoutes({ '2026-12-30': r('2026-12-30', 'a'), '2026-12-31': r('2026-12-31', 'b') }, '2026-12-30', 'off');
assert.deepStrictEqual(asList(shifted.rows), ['30:off', '31:a']);
assert.strictEqual(shifted.dropped.route_id, 'b');
shifted = t.shiftRoutes({ '2026-12-31': r('2026-12-31', 'b') }, '2026-12-31', 'poya');
assert.deepStrictEqual(asList(shifted.rows), ['31:poya']);
assert.strictEqual(shifted.dropped.route_id, 'b');

// pull back: poya skipped, stops at the empty day
let pulled = t.pullRoutes({ '2026-12-08': off('2026-12-08'), '2026-12-09': r('2026-12-09', 'a'), '2026-12-10': off('2026-12-10'), '2026-12-11': r('2026-12-11', 'b'), '2026-12-13': r('2026-12-13', 'c') }, '2026-12-08');
assert.deepStrictEqual(asList(pulled.rows), ['08:a', '09:b']);
assert.strictEqual(pulled.vacated, '2026-12-11');
assert.deepStrictEqual(t.pullRoutes({ '2026-12-08': off('2026-12-08'), '2026-12-10': r('2026-12-10', 'a') }, '2026-12-08'), { rows: [], vacated: null });

const ics = [
  'BEGIN:VCALENDAR',
  'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20261223', 'SUMMARY:Unduvap Full Moon Poya Day', 'END:VEVENT',
  'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20261225', 'SUMMARY:Christmas Day', 'END:VEVENT',
  'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20260531', 'SUMMARY:Day after Vesak Full Moon Poya Day', 'END:VEVENT',
  'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20260530', 'SUMMARY:Vesak Full Moon Po', ' ya Day', 'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');
assert.deepStrictEqual(t.parsePoyaDays(ics), { '2026-12-23': 'Unduvap Full Moon Poya Day', '2026-05-30': 'Vesak Full Moon Poya Day' });

const view = t.withPoya({ '2026-12-01': r('2026-12-01', 'a') }, '2026-12', { '2026-12-01': 'x', '2026-12-23': 'y', '2027-01-22': 'z' });
assert.deepStrictEqual(Object.keys(view).sort(), ['2026-12-01', '2026-12-23']);
assert.strictEqual(view['2026-12-01'].route_id, 'a'); // a saved plan wins
assert.strictEqual(view['2026-12-23'].day_type, 'poya');

const bill = (route, customer_id) => ({ date: '2026-12-01', route, customer_id });
const byDay = t.customersByDay([bill('A', '1'), bill('A', '1'), bill('A', '2'), bill('B', '3'), bill('B', '4'), bill('B', '5'), bill('B', null)]);
assert.deepStrictEqual(byDay, { '2026-12-01': { A: 2, B: 3 } }); // repeat bills of one customer count once
const planned = { day_type: 'route', route_id: 'a' };
assert.strictEqual(t.workingCustomers(planned, byDay['2026-12-01'], 'A'), 2); // only the planned route counts
assert.strictEqual(t.workingCustomers(undefined, byDay['2026-12-01'], undefined), 3);
assert.strictEqual(t.workingCustomers(planned, undefined, 'A'), 0);

console.log('targets tests passed');
