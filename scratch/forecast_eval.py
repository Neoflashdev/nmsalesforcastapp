"""Baseline forecast and accuracy helpers. Mirrors src/services/forecast.ts - keep both in sync."""
from datetime import date, timedelta

BASELINE_WINDOW_DAYS = 84   # 12 weeks
MIN_AVAILABLE_DAYS = 14     # below this the stock-out exclusion is not trusted
MAX_STOCKOUT_UPLIFT = 1.25  # max rate increase from excluding stock-out days


def build_daily(rows):
    """[(product_id, date, qty)] -> {product_id: {date: qty}}"""
    out = {}
    for pid, d, qty in rows:
        days = out.setdefault(pid, {})
        days[d] = days.get(d, 0) + (qty or 0)
    return out


def available_days(received, sold, start, end):
    """Days in [start, end) on which the product could be sold.
    Stock on a day = all receipts up to that day - all sales before that day."""
    if not received:  # no stock records: cannot tell, count every day
        return (end - start).days
    stock = sum(q for d, q in received.items() if d < start) - sum(q for d, q in sold.items() if d < start)
    count, day = 0, start
    while day < end:
        stock += received.get(day, 0)
        sold_today = sold.get(day, 0)
        if stock > 0 or sold_today > 0:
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


def month_start(month):
    return date(int(month[:4]), int(month[5:7]), 1)


def next_month_start(d):
    return date(d.year + 1, 1, 1) if d.month == 12 else date(d.year, d.month + 1, 1)


def wape(pairs):
    """[(forecast, actual)] -> weighted absolute percentage error, or None without sales."""
    total = sum(a for _, a in pairs)
    return sum(abs(f - a) for f, a in pairs) / total * 100 if total > 0 else None
