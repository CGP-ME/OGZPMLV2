# Independent native replay artifact review — 2026-12-03

Reviewer: `astra_backtest_commands`. Question: do this replay's money, count and closure claims agree with its execution records, ledger, CSV and installed-browser artifacts?

**Result: the claims below are supported for this finite replay. No money/count/closure mismatch was found.** This was independent, read-only artifact reconciliation, not another replay. I did not use `reconciliation.json` or `fixtures/reconcile.py` to derive the answer, change production, launch a browser, call a provider, or change runtime. The only new file is this review.

Source was pinned to `d72f1d19f7c0170bdff33f6659913dd7962bfb9c`, tree `605acf18cdc33a95ee2e4b05f8c6bc5b4cfee4df`. I compared all 853 source-manifest entries against Git bytes and all 20 restored files against that commit: zero mismatches. All 35 history files match their declared byte lengths and hashes. The captured source/input verification arrays match those manifests. All 21 capture-receipt file identities match, and all 14 archived files match the extracted bytes. I read the original child stdout and classified every line of child stderr; `transport.stdout` was hashed as bytes, never displayed as text.

The capture wrapper invokes `scripts/test-isolated.py`; its child invokes actual `node run-empire-v2.js`. The fixture selects `backtest-all`, `feeProfile: zero`, five symbols and seven supplied native frames, with synthetic credentials and isolated state. Child/fixture/launcher exit codes are zero and extraction reports no error. These facts describe the captured run, not the operator's running process.

Independent calculations and joins:

- All 42 report trade IDs are unique and exactly equal the 42 CSV IDs and 42 decision-ledger IDs. Every position has one unique exit fill, `lifecycleState: full_fill`, `exitFraction: 1`, zero remaining quantity/size and `outcomeStatus: complete`. Every report/CSV partial flag is false. Entry, remaining-before-exit, closed and exit quantities agree. Frozen policy hashes and symbol/direction/timeframe identities agree.
- For every position I recomputed `(exitPrice - entryPrice) × closedQuantity × directionSign - entryFee - exitFee` using decimal arithmetic. Raw/net money, fees, report balance transitions, ledger exit/outcome money and CSV money agree within `1e-8`; maximum observed floating-point difference was `1.854e-12`. The independently derived final balance is `$10034.276157500000908` from `$10000`, net `$34.276157500000908`; the report/browser net `$34.27615750000112` is the same result within floating-point precision.
- There are 14 winners, 28 losers, no breakevens; win rate `33.33333333333333%`, profit factor `1.80315405696850`, mean win `$5.49664982142860`, mean loss `-$1.52417642857141`, maximum closed-balance drawdown `$35.5798525` / `0.35578941821404%`, longest winning/losing streaks 4/10, and total recorded commissions `$0`. These independently derived values match both browser summaries before and after reopening. Report/browser displayed rounding is consistent.
- All 41 ordinary exit decisions in the autopsy match the corresponding trade IDs, symbols and raw exit reasons. The remaining NVDA position is a separately identified `BACKTEST_END_CLOSE`: two long shares, entry `139.67980500000002`, terminal mark `144.42`, modeled exit `144.34779`, net `+$9.33597`, execution time `2025-01-04T05:00:00.000Z`. It appears once among the 42 trades. The window-end object contains exactly that trade plus four closure metadata fields; it is not a 43rd trade.
- Report execution, processing, window-end and position-result error arrays are empty; pending positions are empty. Pinned `core/BacktestRunner.js:421-426` checks successful execution, absence from active state and a full-close record before labeling the final close; lines 544-547 would record leftover active positions as a window-end failure. No overlapping same-symbol entry/exit intervals exist among the 42 positions.
- The autopsy contains 4,765 decision records: 4,074 HOLDs, 650 entry intents and 41 exit intents. The 650 entry intents reconcile to 42 entry receipts, 441 `asset_already_open` refusals and 167 impossible-share-range refusals. Its `status: execute` is not a fill count. Its `candleTimestamp` is context time, not transaction time: the 41 exit fills match ledger/report execution timestamps, while 36 autopsy context timestamps precede them by one minute and five exit-only contexts precede them by longer intervals. This follows `core/TradingLoop.js:567,1102-1120` and `core/OrderExecutor.js:3469-3473`; do not present autopsy context timestamps as execution receipts. Ledger normalized `max_hold` reasons retain matching `rawExitReason` values.
- The run accepted/processed all 4,831 supplied rows across 35 streams, with zero rejected rows. `coverageBasis` is `provided_rows`. Report counts are consistent with every stream's actual file length. The 42 completed positions comprise MARA 21, RIOT 15, NVDA 6; 25 long and 17 short; 1m 9, 5m 26, 15m 7. TSLA and COIN produced no filled positions in this run.
- Published compressed JSON expands to the exact native report; the published CSV and browser input string equal the exact exported CSV. The browser artifact reports installed Chrome `158.0.8127.107`, no JavaScript exceptions, successful import/save/reload/reopen, and rejection of a malformed `net_pnl_dollars` input without changing current data or storage. I viewed the actual screenshot and verified its PNG bytes against the raw browser artifact. The page hash equals pinned `public/command-center.html`; its completed-position calculation is at lines 498-505 and 586-644. Browser entry-date labels correctly span January 2–3; the final forced close occurs January 4.

Concrete limitations remain:

- This is one short historical fixture window with declared Alpaca/IEX/raw provenance, not proof of complete market history, a full matrix, all strategies, or future profitability. Five strategies generated fills: CandlePattern 33, DonchianBreakout 4, NoWickImbalance 2, PropSafeEMAPullback 2 and OpeningRangeBreakout 1. No partial close occurred, so this replay does not exercise partial-close accounting.
- The explicit zero-commission profile does not prove broker commission behavior. Frozen policies retain modeled slippage `0.0005`; prices are simulated, not broker fills. Drawdown here is computed from realized trade balances, not mark-to-market account equity. One position's gain includes the declared end-of-window close.
- Stderr contains 4,374 repeated TRAI network errors, initialization failures, 210 `FEATURE_VECTOR_UNAVAILABLE` and 79 `PATTERN_FEATURES_UNAVAILABLE` messages. The fatal-event record is `optionalServiceInitializationFailed` for TRAI with `continued: true` and `EAI_AGAIN api.inceptionlabs.ai`. Stdout also contains 42 low-quality-trade warnings. This was not a warning-free run and does not prove TRAI/service or complete feature-input operation. The 20 StateManager “Already in position” warnings use aggregate `state.position > 0` at pinned `core/StateManager.js:1488-1489`; they are not evidence of 20 extra positions.
- Browser proof is the captured installed headless browser and local import/storage behavior; this review did not repeat it or verify a user's browser or public deployment. Replay source is the delivered `d72f1d19` version and excludes the later CLI membership correction. No PM2, live broker or paper-runtime activation claim follows.

Exact examined artifacts follow. Paths are relative to this review's directory. `R` means `attempt-01/generated/run/reports/runs/1796309855966-10-delivered-native-closeout-029c4426-f3d4-4998-acc0-906a346a57a6/`; `L` means `attempt-01/generated/run/reports/ledger/`. Large manifests/raw records remain support evidence; this review does not authorize their publication.

| Artifact | SHA-256 |
| --- | --- |
| `attempt-01/capture-inputs.json` | `aa055feaadcf6dc3f2c4c37c39234a42c095a68bea3c8d20381d99f0487384e8` |
| `attempt-01/capture-receipt.json` | `3e5f049b5b87b3271daf4ff577358ae351e520f55bcee1a445c9760a3a2a5a67` |
| `attempt-01/child.stdout` | `9610cb7e3beb95f93249ee2bebbce105ca979b5d17564470c8066e7dae89ccbc` |
| `attempt-01/child.stderr` | `8561159bc2c58364bff4bf90c220c0ffbb8acb42b63874785349f26a3f2d1d11` |
| `attempt-01/generated.tar.gz` | `eed4c34f2c06ce7521c83fb69fb8c82d3cf385224b25ee18938b2ee32577f497` |
| `attempt-01/generated/run/run-descriptor.json` | `9d57fe3848630d84ffeffdb665e42a07b017b19115a293c54672b19ab2dd7ab2` |
| `attempt-01/generated/run/fixture-receipt.json` | `eddbfed83025b0e6b95fca2663c4bfb8f98d9cd57f36ffe352c17290da8226c0` |
| `attempt-01/generated/run/source-verification.json` | `a37718cd8dc0a90d57fb70ce5d1a083483f18ee57799ad0fc08258cbae17a66b` |
| `attempt-01/generated/run/input-verification.json` | `8a27dd5874dd2796f5107a455d50e6b89a97dca72807d0bfa28c53a200195413` |
| `R/report-native-streams.json` | `70a76572b19e6f2e13ace9e4656db63354583598720179d33d21585c39ec695c` |
| `R/trades.csv`, `receipts/trades.csv` | `ced6e4e57c3e70f59249dfba7e84f2e195f114e27767caeaef77de0212f496e9` |
| `L/decisions_2026-12-03.jsonl` | `7ce0f57d85cb064537baab554e284ca173665216524622ff689866fe013645cc` |
| `L/autopsy_2026-12-03.jsonl` | `cd7b35d78a87c297bf5ec7c06c2ee13a52c6db6056a4e7f27dca4f0fb874ed4d` |
| `attempt-01/generated/run/state/runtime-audit/fatal-events.jsonl` | `eb6014c7409ba5e4d64be591bd83d7215a133885f4c6ee2c3df631a67b0cbf3a` |
| `fixtures/source-manifest.json` | `7a19c68e20f097cd37f6acca0a6283beec6ac0ecea1428d489b6655a7fe41277` |
| `fixtures/candidate-files.private.json` | `47a82209090e716c56408a0f071eefdb5eec8e480330c1c6f6965fe77389495d` |
| `fixtures/working-source-manifest.json` | `f2d80981c0898707a67f6d41498dac6621009944968f696dd50f58cee951b6cd` |
| `fixtures/history-manifest.json` | `b6a5f0f9a73947a7c3dda2894d28257e3e6e38dd0dea71e0a646a4794cb1125f` |
| `fixtures/run-native.py` | `94468b5859e5fc268377637ed8c893cdcf26ccd8f8ea2904a7f084a558c10874` |
| `fixtures/capture-native.py` | `fb19671504d4d4ae99c2a074e468410e3c5510fa5a76a6c71d68f2722cd53b2e` |
| `fixtures/real-browser.cjs` | `93f4ba6ba979a0f63748b1ad129e2a11a2c2464c4508332c7ce6b94a6116f575` |
| `fixtures/native-input.json` | `3a85ff4b0041e1e2e0321128ba5389cdd26b3e6402ccc18f691e33f7c1fd84b8` |
| `receipts/native-report.json.gz` | `0d75fdc8bf87a7ead4267ca97922bb2b67e23612dbb86d56d03ba0049abd678d` |
| `receipts/browser-raw.json` | `ca9b44f98a126c7b6bd762dace83f9e0e70ce15f0e79b43756e80dc0ab41bb53` |
| `receipts/browser.json` | `1f319fe1695725b5b8588ff4b2ca42b28c50b18db587dfe053f39e6f8a38d86f` |
| `receipts/browser-native.png` | `e8b8b1560c6a0f886475dab124c7b94e5f802b2577d3f37afe92d6c58a4b3269` |

Pinned source excerpts were read from Git, not the dirty checkout. Exact identities (also present among the verified 853 entries):

| Source at `d72f1d19` | SHA-256 |
| --- | --- |
| `core/BacktestRunner.js` | `28e8ffdac968bb723e4f2506ac15916140cde3cd4f7dcddadf94e81eb013a96d` |
| `core/BacktestRecorder.js` | `4dd0b30709e877ddd50b39b7019afaa48b90243139900f03ad2d0744f749cab9` |
| `core/StateManager.js` | `3dfa449c965baa5cd16f59d1891a72ff8565e77260aacac922a3b2b5ac823e92` |
| `core/TradingLoop.js` | `e89bf1aadc997de404af06db6a3cc7bc14eb6027a702351b5e0316877b7b7f58` |
| `core/OrderExecutor.js` | `07933a01e499cb0eb49945dcabf0314c4a715b0270ce5e4fd2d35725e16da3fc` |
| `public/command-center.html` | `f6de9758a79740ba5f4178cd333f2bf0f31688ec2f9953f5f5884d48ba4c1cdc` |
