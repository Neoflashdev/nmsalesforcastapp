# Run: python -B tests/test_forecast_eval.py
import os, sys
from datetime import date, timedelta
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'scratch'))
import forecast_eval as fe

d0 = date(2026, 1, 1)
sold = fe.build_daily(('p', d0 + timedelta(days=i), 1) for i in range(42))
received = {'p': {d0: 42}}
assert fe.product_available_days('p', sold, received, d0 + timedelta(days=84), d0) == (d0, 84 / 1.25)
assert fe.product_available_days('p', sold, {}, d0 + timedelta(days=84), d0) == (d0, 84)
assert fe.wape([(8, 10), (12, 10)]) == 20
assert fe.wape([(1, 0)]) is None
print('forecast_eval tests passed')
