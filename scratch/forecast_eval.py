"""Baseline forecast and accuracy helpers. Mirrors src/services/forecast.ts - keep both in sync."""
from datetime import date, timedelta

BASELINE_WINDOW_DAYS = 84   # 12 weeks
MIN_AVAILABLE_DAYS = 14     # below this the stock-out exclusion is not trusted
MAX_STOCKOUT_UPLIFT = 1.25  # max rate increase from excluding stock-out days
MIN_BILLS_WORKING_DAY = 3   # a day is worked when the sector made at least this many bills
MIN_AVAILABLE_WORKING_DAYS = 10
FSN_WEEKS, FAST_WEEKS, MEDIUM_WEEKS = 26, 18, 8


def build_daily(rows):
    """[(product_id, date, qty)] -> {product_id: {date: qty}}"""
    out = {}
    for pid, d, qty in rows:
        days = out.setdefault(pid, {})
        days[d] = days.get(d, 0) + (qty or 0)
    return out


def available_days(received, sold, start, end, counts=lambda d: True):
    """Days in [start, end) on which the product could be sold.
    Stock on a day = all receipts up to that day - all sales before that day."""
    if not received:  # no stock records: cannot tell, count every day
        return sum(1 for i in range((end - start).days) if counts(start + timedelta(days=i)))
    stock = sum(q for d, q in received.items() if d < start) - sum(q for d, q in sold.items() if d < start)
    count, day = 0, start
    while day < end:
        stock += received.get(day, 0)
        sold_today = sold.get(day, 0)
        if (stock > 0 or sold_today > 0) and counts(day):
            count += 1
        stock -= sold_today
        day += timedelta(days=1)
    return count


def product_available_days(pid, sold_daily, received_daily, as_of, first_sale_date):
    start = max(as_of - timedelta(days=BASELINE_WINDOW_DAYS), first_sale_date)
    if start >= as_of:
        return start, 0
    days = available_days(received_daily.get(pid), sold_daily.get(pid, {}), start, as_of)
    if days < MIN_AVAILABLE_DAYS:
        days = (as_of - start).days
    return start, max(days, (as_of - start).days / MAX_STOCKOUT_UPLIFT)


def working_days(bills):
    """[(bill_id, date)] -> set of dates with at least MIN_BILLS_WORKING_DAY bills."""
    per_day = {}
    for bill_id, d in bills:
        per_day.setdefault(d, set()).add(bill_id)
    return {d for d, ids in per_day.items() if len(ids) >= MIN_BILLS_WORKING_DAY}


def count_working_days(worked, start, end):
    return sum(1 for d in worked if start <= d < end)


def _net(pid, sold_daily, returned_daily, start, end):
    total = sum(q for d, q in sold_daily.get(pid, {}).items() if start <= d < end)
    back = sum(q for d, q in returned_daily.get(pid, {}).items() if start <= d < end)
    return max(0, total - back)


def calendar_rate(pid, sold_daily, returned_daily, received_daily, as_of, first_sale_date):
    """OLD method: net units per calendar day (dailyRate in forecast.ts)."""
    start, days = product_available_days(pid, sold_daily, received_daily, as_of, first_sale_date)
    return _net(pid, sold_daily, returned_daily, start, as_of) / days if days else 0


def working_rate(pid, sold_daily, returned_daily, received_daily, worked, as_of, first_sale_date):
    """NEW method: net units per working day (workingRate in forecast.ts)."""
    seen = list(received_daily.get(pid, {})) + list(sold_daily.get(pid, {}))
    if not seen:
        return 0
    window_start = max(as_of - timedelta(days=BASELINE_WINDOW_DAYS), first_sale_date)
    min_start, found = as_of, 0
    while found < MIN_AVAILABLE_WORKING_DAYS and min_start > window_start:
        min_start -= timedelta(days=1)
        found += min_start in worked
    start = max(window_start, min(min(seen), min_start))
    total = count_working_days(worked, start, as_of)
    if not total:
        return 0
    days = available_days(received_daily.get(pid), sold_daily.get(pid, {}), start, as_of, lambda d: d in worked)
    if days < MIN_AVAILABLE_WORKING_DAYS:
        days = total
    days = max(days, total / MAX_STOCKOUT_UPLIFT)
    return _net(pid, sold_daily, returned_daily, start, as_of) / days


def movement_class(sale_dates, today, first_date):
    """Same as movementClass in inventory.ts."""
    weeks = {(today - d).days // 7 for d in sale_dates if 0 <= (today - d).days // 7 < FSN_WEEKS}
    if not weeks:
        return 'Non'
    age_weeks = -(-(today - first_date).days // 7) or FSN_WEEKS
    age = min(FSN_WEEKS, max(4, age_weeks))
    scaled = min(len(weeks), age) * (FSN_WEEKS / age)
    return 'Fast' if scaled >= FAST_WEEKS else 'Medium' if scaled >= MEDIUM_WEEKS else 'Slow'


def percentile(values, p):
    """Linear interpolation, like percentile_cont."""
    v = sorted(values)
    k = (len(v) - 1) * p
    low = int(k)
    high = min(low + 1, len(v) - 1)
    return v[low] + (v[high] - v[low]) * (k - low)


def rolling_backtest(sold_daily, returned_daily, received_daily, worked, first_sale_date, today, horizon=21):
    """Weekly cutoffs, Fast items only. The "plan" is the days actually worked in the horizon.
    Returns [(cutoff, product_id, old_forecast, new_forecast, actual)]."""
    rows = []
    cutoff = first_sale_date + timedelta(weeks=FSN_WEEKS)
    while cutoff + timedelta(days=horizon) <= today:
        end = cutoff + timedelta(days=horizon)
        planned = count_working_days(worked, cutoff, end)
        for pid, days in sold_daily.items():
            before = [d for d in days if d < cutoff]
            if not before:
                continue
            first = min(before + [d for d in received_daily.get(pid, {}) if d < cutoff])
            if movement_class(before, cutoff, first) != 'Fast':
                continue
            # Only what was known before the cutoff
            known_sold = {pid: {d: q for d, q in days.items() if d < cutoff}}
            known_back = {pid: {d: q for d, q in returned_daily.get(pid, {}).items() if d < cutoff}}
            known_in = {pid: {d: q for d, q in received_daily.get(pid, {}).items() if d < cutoff}}
            if not known_in[pid]:
                known_in = {}
            old = calendar_rate(pid, known_sold, known_back, known_in, cutoff, first_sale_date) * horizon
            new = working_rate(pid, known_sold, known_back, known_in, worked, cutoff, first_sale_date) * planned
            rows.append((cutoff, pid, old, new, _net(pid, sold_daily, returned_daily, cutoff, end)))
        cutoff += timedelta(days=7)
    return rows


def month_start(month):
    return date(int(month[:4]), int(month[5:7]), 1)


def next_month_start(d):
    return date(d.year + 1, 1, 1) if d.month == 12 else date(d.year, d.month + 1, 1)


def wape(pairs):
    """[(forecast, actual)] -> weighted absolute percentage error, or None without sales."""
    total = sum(a for _, a in pairs)
    return sum(abs(f - a) for f, a in pairs) / total * 100 if total > 0 else None
