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
Best config: RSI_lockedsl0.8_def_c10 symbols=TSLA,MSFT observationFrames=1m,15m entryFrames=1m,15m datasetSha256=bfe1be6ed60794b7869b1df4cc91ee8ca57cad76236a7c0c38b376504ee39837 netPnl=3.71 trades=4
Configured stop input magnitude (before final trade contract): unavailable
Canonical stop baseline magnitude: unavailable
Best config source: /opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-bundle-launcher/lab-stop-display/fixtures/actual-legacy-matrix.json
Best config worker report: /tmp/matrix-nonzero/results/runs/1796161359465-17-matrix-1796161357072-pbgm-1a95e9e1-3a14-4036-a47d-be9643913ddf/report-native-streams.json
Trades: 4, WR=100.0%, netPnl=3.71, fees=4.50
Hold asymmetry: winners=48.8m, losers=0.0m

Evidence:
- matrix_result: /opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-bundle-launcher/lab-stop-display/fixtures/actual-legacy-matrix.json (config=RSI_lockedsl0.8_def_c10, timeframe=unavailable, workerReport=/tmp/matrix-nonzero/results/runs/1796161359465-17-matrix-1796161357072-pbgm-1a95e9e1-3a14-4036-a47d-be9643913ddf/report-native-streams.json, trades=4, netPnl=3.71, fees=4.50)

Exit reasons:
| Exit | Count | Wins | Losses | Net P&L | Fees |
| --- | ---: | ---: | ---: | ---: | ---: |
| profit_tier_1 | 2 | 2 | 0 | 1.36 | 2.25 |
| BACKTEST_END_CLOSE | 2 | 2 | 0 | 2.36 | 2.25 |
