# Independent absolute-cap disposition review

Date: 2026-12-23. Reviewer: `/root/astra_stop3_delivery_review`.

**CLEAN_SCOPED.** The exact one-file candidate changes the existing absolute-position cap from `0.15` to `0.075`, plus settings revision 30 to 31. The reviewed producer and consumers enforce that value in actual simulated long and short entries and retain the selected budget and executed size in the position's decision ledger. No candidate-introduced blocker was reproduced. This is mechanism evidence, not a profitability or live-runtime verdict.

The ordinary `positionSizing.maxPositionSize=0.05` ceiling still takes precedence over the absolute cap. This candidate does not define boosted eligibility or authorize a bypass of the normal ceiling. In particular, the review does **not** establish that current default settings permit a 7.5% position. The lower 7.5% absolute ceiling becomes observable when the existing customer normal-cap setting is larger and a sufficiently large size request reaches planning. That contrast was created through actual customer-setting saves inside isolation only.

## Question and exact source

Question: How can the configured absolute-position cap fail or cost money when it reaches an actual entry and saved sizing explanation?

The source-only input was supplied before independent investigation. No author fixtures, outcomes or conclusions were read. Source reconstruction material explicitly identified by that input was read to pin exact execution bytes.

- Input pin SHA-256: `c3d778623d5be2d38daf9732f803929fb86aa54197a74692b902ec64843db1fa` (`source-input.json`).
- Published Git baseline: `a49e82988ad2b97c63eceb55d8385c904e7cf963`.
- The frozen baseline includes six separately reviewed learned-sizing dependency files on that Git baseline; those are identical between this review's base and candidate. They are reproduced by `frozen-dependencies.patch`, SHA-256 `7c6ba6141369368962eba6a9106e0475d3547012c65198a595859aa3e751ce1b`.
- Owned candidate diff SHA-256: `7c64935acfeb7e5d49ebcdef17013fdc40960789816563b90a6cd2d40c72f2a2` (`candidate.patch`). Only `config/settings.json` changes.
- Base settings SHA-256: `d26fbef5e99ecef064fc0d1cd040d77ccc4daafcb22d3a2064422353c9afd3a8`.
- Candidate settings SHA-256: `755739207ae7ab2da0f99ffb9790ded88f2d4dc34abb83e70f3d376649cb53ff`.
- Reconstructed execution payload SHA-256: `b51ced59ff291a479da37dafcafc42841979cd9cb89f538509b039235138cba3`; 181 frozen source files, verified inside every isolated invocation.

The executed `OrderExecutor.js` SHA-256 is `8b9c32859db9f84931478118120d1ec58278aa884f3b115c41f14fe61ce3eb61`; `ConfigLoader.js` is `c63879eda00bfa8cdab22be4bedd2e4b2dcfdfbd46076f26d69c07368dab66a3`. Full base/candidate hashes and Git reconstruction hashes are in `source-manifest.json`. Each parent and cold child also reports all 60 loaded project-module hashes; every one matches the applicable frozen source. These pins, rather than concurrent working-tree or HEAD changes, identify the reviewed behavior.

## Production path and independent execution

The actual path is ConfigLoader load/customer view/save -> UnifiedPatternMemory completed-outcome producer -> StrategyOrchestrator CandlePattern selection -> TradingLoop decision -> OrderExecutor sizing/planning -> OrderRouter simulated execution -> StateManager position/decision-ledger producer and ledger-schema consumer. The fixture retains the journal-entry payload at the normal journal bridge boundary.

Relevant source lines below refer to the pinned candidate bytes reconstructed by `rebuild-source.py`, not an assertion that later working-source line numbers remain identical:

- `config/settings.json:3209`: existing `entryLogic.sizing.absoluteCapPercent` value.
- `foundation/ConfigLoader.js:3059-3062`: existing editable customer descriptor, account-fraction unit, and next-entry-size effect.
- `core/OrderExecutor.js:2576-2581`: canonical absolute-cap read.
- `core/OrderExecutor.js:3685-3703`: existing normal/absolute ceilings on the base percentage and equity denominator.
- `core/OrderExecutor.js:2927-2945`: requested dollars and minimum of absolute cap, normal cap, available capital and remaining aggregate exposure.
- `core/OrderExecutor.js:2969-2981`: whole-share planning within that selected budget.
- `core/OrderExecutor.js:3019-3039`: retained budget limits, requested/planned dollars, quantity and cap values.
- `core/OrderExecutor.js:4563-4607` and `4841-4885`: long/short sizing explanation using executed dollars, with the original planning budget passed into the actual StateManager position producer.

All 24 base/candidate executions used `python3 scripts/test-isolated.py`, including their child processes. There were 40 actual simulated entries across initial, forced-reload, customer-save and cold-reload stages. All 432 retained comparison checks pass (`comparison.json`). The complete command for every execution, exit status and output digest is in `commands.json`; losslessly compressed outputs are in `evidence/`. This count is explicit comparison evidence, not a claim of exhaustive test coverage.

The synthetic account starts at $5,000 equity. Synthetic SPY observations use $10 reference price; the actual simulated market execution applies existing directional slippage, producing $10.005 long and $9.995 short prices. The existing confidence curve produces an $85 base request. Ordinary cases leave learning disabled. To reach the caps, contrast cases save learning enabled and its existing tier-three multiplier to 20 after writing ten synthetic completed profitable outcomes through the real outcome producer. The resulting $1,700 request comes from the real selected-strategy path. The fixture does not inject a computed plan or replace a strategy implementation.

| Executed contrast | Base cap 15% | Candidate cap 7.5% | Consequence established |
| --- | --- | --- | --- |
| Ordinary long/short, normal cap 5%, learning disabled | $85 selected budget; 8 shares, $80.04 long / $79.96 short | Same | Nonbinding absolute change does not change these entries. |
| $1,700 request, normal cap remains 5% | $250 budget; 24 shares/$240.12 long; 25 shares/$249.875 short | Same | Normal cap remains authoritative even for a large learned-size request. |
| $1,700 request, customer normal cap saved to 20% | $750 budget; 74 shares/$740.37 long; 75 shares/$749.625 short | $375 budget; 37 shares/$370.185 long; 37 shares/$369.815 short | Candidate halves the admitted absolute dollar budget and reduces actual simulated exposure. |
| Existing opposite-direction QQQ position occupies $1,125 of the $1,250 aggregate ceiling | $125 budget; 12 shares/$120.06 long or $119.94 short | Same | Remaining aggregate room constrains both entry directions before either absolute cap. |
| Forced ConfigLoader reload and separate cold process, with normal cap 20% | Retains .15 and $750 budget | Retains .075 and $375 budget | The chosen cap survives both reload paths and reaches another actual entry. |
| Customer saves absolute cap .06, then next entry and cold-process entry | $300 budget; 29 shares/$290.145 long or 30 shares/$299.85 short | Same | Existing customer control overrides the loaded value and persists to the next process. |

Dollar values in the table retain meaningful sub-cent execution precision; displayed formula strings use their existing two-decimal presentation. Numeric ledger fields, sizing budget, recorded quantity, actual simulated entry size and captured journal entry agree. Each saved ledger passes the real schema validator. Entry and decision configuration receipts identify the settings used for that entry, including customer saves.

## Disposition and limits

No inline repair is requested for this configuration delta. The reachable effect of tightening the cap is smaller admitted exposure when that cap is the limiting control; it does not increase sizing, change strategy direction or replace another limit in these executed paths. The request can still be smaller than the cap, or another cap can bind first. Losing or profitable performance from that smaller exposure is not established here.

The normal-versus-boosted eligibility definition remains a separate, unchanged policy gap. This review preserves the explicit 5% normal ceiling and does not invent a multiplier exemption. The 20% normal ceiling, 20x learned multiplier and .06 save are isolated contrasts using existing customer controls, not proposed production values or calibration recommendations.

Execution limits are named rather than implied away:

- Market observations, indicators and pattern features enter at the fixture's `_gatherData` boundary. Actual strategy selection, planning, execution and position consumers run afterward. These are fictional reachable inputs, not a claimed historical market or customer incident.
- Fills are produced by the real simulated route. No external broker is called; the adapter's external `placeOrder` boundary rejects any attempted call. This proves these market-fill cases, not a universal post-fill notional ceiling for external fills or LIMIT price improvement.
- The journal bridge is an acknowledgement/capture boundary. Actual StateManager records and ledger validation execute; this is not a live journal service or dashboard/UI observation.
- The cold-process proof reloads settings and the synthetic learned bank and opens a fresh synthetic account entry. It is not a crash-recovery test of an already-open position or a new audit of pending-order reservations, which are unchanged here.
- Customer saves call the actual ConfigLoader owner directly. HTTP authentication and browser controls are not exercised in this bounded review.
- No PM2 activation, account data, credentials, paid models, runtime mutation, Jest, Git/index mutation or production/shared-document edits occurred. The separately authorized parent owns composition and activation proof.

## Reproduction and preservation

From the repo root:

```bash
python3 ogz-meta/inbox/codex/2026-12-23/absolute-cap-review/rebuild-source.py
python3 ogz-meta/inbox/codex/2026-12-23/absolute-cap-review/run-review.py
python3 ogz-meta/inbox/codex/2026-12-23/absolute-cap-review/compare.py
```

The first command uses Git reads plus packet-local temporary files; it applies the retained dependency/candidate patches outside the working tree and verifies all 181 reconstructed hashes and the exact compressed payload digest. Reconstruction was executed successfully and retained in `rebuild-output.txt`. The second command invokes production only through mandatory isolation. The third checks retained receipts without importing production modules.

`preservation-before.json` and `preservation-after.json` record branch, HEAD and working-file hashes. The observed three working production paths are byte-identical before/after; HEAD advanced under the parent's separate delivery work. This reviewer wrote only this assigned packet. Full source payload and read-only inspection copies are rebuildable local material, excluded from the compact manifest rather than committed as duplicate source.

WHAT I DID: independently read the exact candidate and relevant production consumers, execute the ordinary/contrasting cases, verify the real setting/save/reload/entry/ledger chain, and retain compact reproducible evidence.

WHAT I DID NOT DO: edit production, define boosted eligibility, calibrate values, read author outcomes, alter current shared docs/Git/runtime, or claim runtime/customer proof from isolated results.

WHAT I ASSUMED: the parent's explicitly supplied six-file frozen learning dependency is part of the source version under review; fictional account/history/market inputs are test stimuli. No unstated production activation or profitability assumption is made.
