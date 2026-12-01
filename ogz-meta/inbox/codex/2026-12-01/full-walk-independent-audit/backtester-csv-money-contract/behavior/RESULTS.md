# Observed current-page behavior

One isolated diagnostic executed the unchanged complete inline page script and its real import, calculation, rendering, save/list and reopen functions. The launcher and Node child exited 0; ten cases completed and nine checks matched the source predictions. Those checks confirm the current behavior, including defects. They are not approval of the monetary contract.

| Input case | Observed import → save/reopen result |
| --- | --- |
| Plain finite money, 25 and -5 | P&L 20 and PF 5 survive. The viewer creates capital 10000, final balance 10020, fees zero and return 0.2%. |
| `return_pct=2` preceding `net_profit_usd=50` | P&L is selected as 2 and displayed `+$2.00` before and after reopen; displayed capital return is 0.02%. |
| `profit=$25` | P&L becomes zero, one loss is counted, and both values persist. |
| Quoted amount `"1,234.50",100,110` | P&L becomes 1, entry becomes 234.5 and exit becomes 100. These corrupted values are saved. |
| Same-ID entry/buy/0 and exit/sell/25 rows | Two trades, one win/one loss and 50% win rate; the exit row is classified short. Reopen retains these classifications. |
| Gross 100, fees 3, balance 5097 | P&L labelled net 100, fees zero and generated final balance 10100. |
| Net 97, fees 3, balance 5097 | P&L remains 97, fees zero and generated final balance 10097. No second fee deduction occurs. |
| Non-finite `Infinity` | Import displays `+$Infinity`. Actual saved JSON contains null for P&L; list and reopened metrics display `+$0.00`. Imported start capital is NaN and is also serialized to null. |
| Genuine native-format control | Net **3.7121000000005893**, fees **4.5**, final balance **10003.712100000002**, and all four normalized rows survive unchanged through save/reopen. Two distinct trade IDs and two partial-close flags remain present. The summary's `totalTrades=4` counts these outcome rows; this is not proof of four independently opened positions. |
| Synthetic legacy-null record | Old-shape null money displays `+$0.00` in list and details, while null PF displays `N/A`. Other already-derived fields are reused without normalization; no lost original meaning is recovered. |

The native control is the exact previously generated synthetic Recorder CSV, SHA-256 `1e74ac88a3fbb92625315d9a0c5a49aadd7d9016010e4a6be18c26d65b11bde6`, rather than a hand-imitated native format. No trading worker was rerun. It demonstrates that this explicit native money/fee/balance example is retained and prevents treating every CSV path as the same defect.

The complete immutable output is in [OBSERVATIONS.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-csv-money-contract/behavior/runs/current-01/OBSERVATIONS.json): exact synthetic CSV strings, actual normalized data, rendered HTML strings, storage calls and exact saved strings, then data/rendering after a fresh script context reopens them. Diagnostic JSON uses an explicit `nonFiniteNumber` tag to preserve the *observation* of Infinity/NaN; it does not alter the actual page's saved JSON, which remains included verbatim.

[COMMAND.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-csv-money-contract/behavior/runs/current-01/COMMAND.json) records the exact `python3 scripts/test-isolated.py --fixture … --fixture … -- node …` invocation and fixture/source hashes. [STATUS.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-csv-money-contract/behavior/runs/current-01/STATUS.json) records the actual launcher result and child's reported exit, which the successful launcher forwarded. Complete stdout/stderr are preserved beside them. There were no failed executions, retries or timeouts. No successful check was rerun for counts.

The browser interfaces were synthetic: a synchronous FileReader, a small DOM interface retaining rendered strings, and an in-memory localStorage map. The full inline script itself was unchanged (SHA-256 `0733eabf1d468a051188eead77d9599aad70b484a5246bcb700dd21ade07dfe8`). No actual browser, storage quotas, file encoding/asynchronous timing, layout, PostHog or font request was exercised. No prior page fixture/conclusion was reused. The explicitly disclosed native CSV reuse and accidental post-freeze tracked filename search are recorded in PLAN.md.

All six original source-report artifacts remain unchanged under their original freeze. Production page SHA-256 stayed `f04a5c2a895fc07b4861bc0d179782443c7dfcea477958eecf8d90bc8a8f5021`. No production/configuration edits, providers, real state/storage, Jest, git mutation, runtime activation or review claim occurred. The intended generic schema, fee basis, supported units/outcomes and legacy-record policy remain a user contract decision; the diagnostic chooses none of them. Other examples in the source report that are not listed above remain source predictions only.
