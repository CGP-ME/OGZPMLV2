# Nonzero Matrix acceptance

The actual Matrix native-stream worker completed and produced two natural RSI positions and four close-outcome rows. Independent reconciliation confirms the quantities, fees, net amounts, balances, report ownership and final flat positions. **The Matrix stop label/scalar is inaccurate and remains unresolved.** This packet proves the observed execution/accounting behavior; it does not clear that reporting discrepancy.

The trial reused the delivered native replay integration's exact four synthetic input files: TSLA/MSFT × 1m/15m, 114 supplied rows. The real Matrix CLI, worker helper, native runner, strategy and execution/reporting modules ran through `scripts/test-isolated.py`. Synthetic configuration exactly followed the parent-accepted plan. Production source and the original 496-artifact implementation freeze remain unchanged.

| Actual observation | Result |
| --- | --- |
| Matrix/native exits | Both 0; one parsed trial, zero failed trials |
| Supplied rows | 114 expected/validated/attempted/accepted/processed; zero rejected |
| Entries | Two successful natural RSI BUY entries: TSLA 20 shares and MSFT 8 shares |
| Close rows | Two profit-tier partials and two terminal closes; four rows are not four entries |
| Final positions | Direct observer: activeTrades empty, position 0 |
| Native execution failures | Zero candle, execution, state-mutation and window-close failures |
| Total fees / net | $4.50 / $3.7121000000005893 |
| Initial / final report balance | $10,000 / $10,003.7121 |
| Final StateManager | balance $10,000; realizedPnL $3.7121000000004187; their sum agrees with report equity within floating-point tolerance |

Each TSLA close covered 10 shares; each MSFT close covered 4 shares. The unchanged `ttp_real` profile charges max($0.75, $0.005 × order shares). Each entry order cost $0.75, allocated as $0.375 to each of its two closes; each exit order cost $0.75. Thus every row has $1.125 total fees. Independently calculated row net amounts are $0.8785000000001446, $0.4778000000001157, $0.4778000000001157 and $1.8780000000002133. Closed quantities and allocated entry fees reconcile once per position. These quantities exercise the minimum-order-fee branch, not the larger per-share-fee branch.

All four raw input hashes/counts survive the dataset receipt and native coverage. Matrix's result references the actual worker-tag-owned native report, retains null bundle timeframe, and agrees with native financial metrics. The full native configuration fingerprint matches the runtime receipt. No parity producer or integrity PASS was requested or manufactured.

## Unresolved stop presentation

The console, configuration name and aggregate CSV show `RSI_lockedsl0.8_def_c10` and stop setting/locked stop **0.8%**. The supplied/effective override and every actual native frozen contract/trade row show **-10%**. The worker honored the declared stop. Matrix's label and CSV scalar describe the unoverridden canonical setting instead. `UNRESOLVED-PRESENTATION.json` records both sides and exact evidence. Parent was notified; no source repair was made in this acceptance lane.

## Attempts and observation boundary

`acceptance-01` executed the actual Matrix/native worker successfully. Its overall fixture exited 1 because the author incorrectly asserted that a descriptor's raw-file SHA equals ConfigLoader's canonical-object hash. The copied raw bytes match the pre-spawn observation hash; ConfigLoader deliberately hashes normalized, canonically serialized content (pinned ConfigLoader lines 833–851 and 2206–2219). The raw hash is `e0d92e7a9b837fa7a629d6e6e1fc9b3f38a54668ea1a34523e45c1dfef2b255a`; the canonical hash is `a4c038e980bc638d932947b561b0dd6c3467ddda1cf605de85038917ef24ed1f`. Neither is the configuration fingerprint.

`reconciliation-01` exited 0 after correcting that fixture assertion. It verified all 29 preserved artifact byte hashes and ran 139 reconciliation checks against those actual saved outputs in isolation. It launched no new trading worker. The failed fixture, corrected fixture, exact invocations, full stdout/stderr and source identities remain intact. The completed worker was not regenerated to obtain a green wrapper exit.

The parent-approved transparent preload only added `--require observe.cjs` to the real native child command and attached output/exit listeners. It passed the unchanged environment and delegated the real spawn. The reused observer delegated every wrapped production method without altering arguments or returns, and recorded final StateManager values before Matrix cleanup. Original/effective child argv, observer/preload hashes and separate full child stdout/stderr are retained. This is explicitly observed execution.

## Warnings and limits

The actual stderr contains 20 `PATTERN_FEATURES_UNAVAILABLE` messages, one fee-threshold static-validation warning, six `contract_max_concurrent_entries` refusals (three per symbol), and one StateManager `Already in position, adding to it` message. Stdout contains four low-quality-trade warnings. These messages are preserved; this task does not establish feature/pattern readiness, audit the StateManager message or broaden concurrency policy verification.

The scenario covers sparse supplied rows, two stocks, two observation/entry frames, long RSI entries, partial profit-taking and terminal closure. It does not prove complete calendar coverage, live market parity, other strategies/assets/directions, stops being reached, larger-share fee behavior, production suitability, profitability or runtime activation. The observed stop-presentation defect remains open. No real state/credentials, provider/broker calls, PM2 actions, git writes, production edits or new Jest tests were used.

`EVIDENCE-INDEX.json` maps readable actual reports, CSV, final state, invocation, logs and reconciliation to their hashes. `ATTEMPTS.json` preserves both execution outcomes. `SOURCE-MANIFEST.json` records source/data/configuration identity. `FREEZE.json` hashes the complete packet.
