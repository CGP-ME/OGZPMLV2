# Strategy Lab Dossiers

Generated: 2026-12-01T22:04:23.263Z
Required fee profile: ttp_real
Min sample gate: 100 trades

| Strategy | Verdict | Sample | Best Net P&L | Median Net P&L | Profitable Configs | Trade Net P&L | WR |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| RSI | RENDERING_ONLY_NOT_ADMITTED | 4/100 | 3.71 | 3.71 | 1/1 | 3.71 | 100.0% |

## RSI

Verdict: RENDERING_ONLY_NOT_ADMITTED
Required next action: Fixture exercises normalization and rendering only; this is not an admitted Lab dossier.
Sample gate: 4/100 trades
Best generated trial: RSI_lockedsl0.8_def_c10 symbols=TSLA,MSFT observationFrames=1m,15m entryFrames=1m,15m datasetSha256=ec4e92dfacfaa1bde8db343ab270f969e69adf8e00286f675f54597bd9a41048 netPnl=3.71 trades=4
Configured stop input magnitude (before final trade contract): unavailable
Canonical stop baseline magnitude: 0.8%
Best generated trial source: /opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-bundle-launcher/lab-stop-display/fixtures/actual-new-matrix.json
Best generated trial worker report: /tmp/matrix-stop-receipt/results/runs/1796162663036-17-matrix-1796162660667-segv-56d3cd09-f52a-4f55-a78d-a1343d6d88ea/report-native-streams.json
Trades: 4, WR=100.0%, netPnl=3.71, fees=4.50
Hold asymmetry: winners=48.8m, losers=0.0m

Evidence:
- matrix_result: /opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-bundle-launcher/lab-stop-display/fixtures/actual-new-matrix.json (generatedTrial=RSI_lockedsl0.8_def_c10, timeframe=unavailable, workerReport=/tmp/matrix-stop-receipt/results/runs/1796162663036-17-matrix-1796162660667-segv-56d3cd09-f52a-4f55-a78d-a1343d6d88ea/report-native-streams.json, trades=4, netPnl=3.71, fees=4.50)

Exit reasons:
| Exit | Count | Wins | Losses | Net P&L | Fees |
| --- | ---: | ---: | ---: | ---: | ---: |
| profit_tier_1 | 2 | 2 | 0 | 1.36 | 2.25 |
| BACKTEST_END_CLOSE | 2 | 2 | 0 | 2.36 | 2.25 |
