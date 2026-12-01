"""One synthetic real-runner observation of an end-of-data open position.

Execute only through scripts/test-isolated.py. No production methods are mocked.
The -1 percent stop is a synthetic experiment value, not a trading-policy edit.
"""
import datetime
import importlib.util
import json
import math
from pathlib import Path

root = Path.cwd()
spec = importlib.util.spec_from_file_location("matrix", root / "tools/backtest-matrix.py")
matrix = importlib.util.module_from_spec(spec)
spec.loader.exec_module(matrix)
plan = {
    "confidence": [0.4],
    "atrMinPercent": [0.1],
    "stopLoss": {
        "values": [-1],
        "paths": ["exitContracts.EMASMACrossover.stopLossPercent"],
        "unit": "percent",
    },
    "baseProfile": "paper",
    "strategies": ["EMASMACrossover"],
    "identity": {
        "broker": "alpaca",
        "assetClass": "stocks",
        "tradingPair": "TSLA",
        "symbols": ["TSLA"],
        "candleTimeframe": "15m",
    },
    "feeProfile": "ttp_real",
}
candles = []
day = datetime.datetime(2026, 11, 2, 14, 30, tzinfo=datetime.timezone.utc)
previous = 10.0
while len(candles) < 320:
    if day.weekday() < 5:
        for bar in range(26):
            i = len(candles)
            close = 10 + 0.55 * math.sin(i / 8) + 0.002 * i
            candles.append({
                "timestamp": int((day + datetime.timedelta(minutes=15 * bar)).timestamp() * 1000),
                "open": previous,
                "high": max(previous, close) + 0.06,
                "low": min(previous, close) - 0.06,
                "close": close,
                "volume": 10000 + 73 * (i % 17),
                "symbol": "TSLA",
                "timeframe": "15m",
            })
            previous = close
            if len(candles) == 320:
                break
    day += datetime.timedelta(days=1)

cell = matrix.expand_grid(plan)[0]
outcome = matrix.run_cell({"plan": plan, "cell": cell, "candles": candles})
print("NATIVE_WINDOW_END " + json.dumps(outcome))
