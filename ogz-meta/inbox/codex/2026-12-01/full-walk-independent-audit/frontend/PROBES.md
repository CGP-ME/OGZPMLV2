Independent frontend research: isolated behavior receipts

Executed once, 2026-12-01T16:27:50.273Z:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/frontend/fixtures/surface-probes.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/frontend/fixtures/surface-probes.cjs
[helper isolation] disposable source snapshot; host runtime, credentials and network excluded
```

All assertions reached the final JSON output. These are executions of the current source or exact function fragments in a VM with synthetic inputs. They are not live browser, provider, broker, deployment, account, or payment verification. No Jest suite ran. The fixture imports only Node standard modules and the pure session-auth helper. The server is not imported or started; its actual WS callback and logout route are extracted as source and supplied mock clients, request/response objects and timers.

| Check | Observed behavior | Counterevidence included |
|---|---|---|
| Logout | A copied synthetic session cookie still authenticates immediately after the actual logout route responds `{ok:true}`. | Session expires after configured TTL; a ticket succeeds once and is rejected on reuse. |
| WS routing | Authenticated dashboard `command:pause_trading` reaches no bot and receives no rejection. | The same actual callback forwards `get_settings` to the synthetic bot; `asset_change` remains display-only. |
| Proof renderer | A failed `4C` and missing `4D` produce five checkmarks, retain “verified” labels/fallback, and replace old gate time with current health time. | Test uses the actual renderer with mocked health and gate JSON, not real proof records. |
| CSV viewer | Inert `<b>synthetic-markup</b>` from the imported strategy field survives into rendered HTML; quoted `"alpha,beta"` shifts the `netPnl` field to `beta`. | No executable payload or browser exploitation was performed. |
| Track record | Accounts sampled at interleaved times produce balances `[100,200,110,210]`, ending at 210 although combined ending balance is 320. A zero current balance renders the starting balance 100 and P&L zero. | Uses synthetic account series only. |
| Header equity | After an equity 100 snapshot, both a producer-shaped unavailable/null snapshot and a valid zero-equity snapshot leave 100 unchanged. | Producer source deliberately emits null when an open position lacks a price; the equity-curve consumer separately recognizes unavailable status. |

Exact source SHA256 identities reported by the fixture:

```text
server/dashboard-session-auth.js 75db263f518c07ae28ec9f84331daa60f7f791b92dd9388e8493ce0709722b23
ogzprime-ssl-server.js 0589e47ab9239a90e396a0764794ff1590e33ab6dbbbe146ebaacf7083874159
public/proof/index.html 4777d0f7586a6eb160eaa621c1aabfa31ca3802d9f826c3f905716b64235aa8a
public/command-center.html a197d9df126d8df03143d2c20ff3f362c1339ad01a0f8e6dfb940298aa6549e9
public/proof/track-record/app.js a0cfa41b06e16dc4c46b8a690558933f8487695671091d8b683a12cb1f10833e
public/js/panels/header-strip.js 5e93ca609b16898f0ca482eb3c543524d5df0f8b15b82dab02e96d46856301bb
```

Output was returned directly by the tool and transcribed here; this is a receipt, not a captured stdout file. The tool wrapper returned only stdout, so no separate exit-code field was retained.

Additional bounded checks (performed before parent requested no unnecessary reruns):

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/frontend/fixtures/browser-syntax.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/frontend/fixtures/browser-syntax.cjs
```

At 2026-12-01T16:36:05.073Z, exit code 0 was separately returned. The fixture compiled 100 classic-JavaScript units without executing their application code. It reported four parse failures: legal.html inline script starting line 535 (truncated string); tailscale.html script starting line 676 (unexpected EOF); ogzp-core-mind.js (top-level return); and restore-reference/dashboard-upgrade-ADDITIONS.html. The last is a regex extraction false positive: a literal script tag in an HTML instruction comment was treated as executable source. That reference fragment is not counted as a broken deployed page. Compilation success does not verify browser initialization, module linking, HTML rendering, runtime contracts or deployment. ES modules, text/x-dc components and the untracked settings bundle were excluded. This check reports observations; its exit 0 does not mean the source has no syntax defects.

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/frontend/fixtures/panel-contracts.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/frontend/fixtures/panel-contracts.cjs
```

Final run at 2026-12-01T16:41:46.394Z, separately returned exit code 0. The first version used a synthetic heartbeat constant of 15000; the fixture was corrected to the actual source value 30000 and rerun before recording this final observation. This changed only the research fixture. All assertions completed: watchlist `{symbol,broker}` becomes `[object Object]` in LiveReadouts; an unrelated TSLA RSI 77 is accepted while BTC is selected; ChainOfThought ignores that watchlist shape; a stale router with any prior state snapshot yields riskPosture `armed`; and the countdown defaults to 15m when the legacy DOM selector is absent. These execute exact selected source functions with synthetic data and DOM stubs, not a page or real feed. Current v2 selector absence and generated `cp-` selectors are separate static source observations.

The additional outputs were viewed directly, not captured as immutable stdout files. Source hashes are recorded by the fixtures and in READS.jsonl/final source identities; the final fixture hashes are frozen with the report. No successful behavioral probe was rerun merely to increase the count or improve the headline.
