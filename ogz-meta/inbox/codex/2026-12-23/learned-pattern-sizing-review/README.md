# Independent learned-pattern sizing review

Question: How can a customer-configured learned-pattern sizing adjustment fail or cost money between retained historical outcomes, strategy selection, order sizing and its recorded explanation?

**Scoped disposition: CLEAN. No blocker reproduced in the frozen six-file candidate.** Thirty-two distinct isolated cases and 587 retained receipt checks establish the tested configuration, history, selection, sizing and saved-ledger behavior. The shipped control remains `enabled=false`; enabled values and all market/history inputs below exist only in disposable isolation. The provisional values have not been calibrated for profitability.

The change uses completed, relevant historical outcomes to request a size adjustment after the strategy winner is selected. The existing Executor still applies its normal, absolute, available-capital and aggregate limits. The saved ledger contains the qualifying population, selected tier, requested budget, limiting budgets, rounded plan and actual simulated position size. The review did not observe learning changing direction or candidate ranking.

## Source and authority

The governing clarification is `ogz-meta/GRAND-SCHEME.md:7–33`, dated December 7: customer-configurable history may inform strategy-proposed size, never invent direction or silently affect both ranking and size. This review did not invent a new eligibility policy or change the account ceilings.

Exact source-only input SHA-256: `2ccc12a07765cb4e364531901335eeea431bdd59eac895fd4b6eb32b4a4a32fb`. Exact candidate patch: `533d6e15e76ae2fe9a9ab8057ae5e1ac6cd2902ed8cdee3485ee7d76a6f1997f`. The source is based on Git `d1d5b201c28d93bdfb1525721e325fba33c5a4e2` with explicitly frozen dependencies. It is not a claim that the source equals pure Git HEAD or today's working directory. The six-file change alone is the reviewed delta.

| Candidate file | SHA-256 |
| --- | --- |
| `core/UnifiedPatternMemory.js` | `9c8578cbea0f0951b00cfbf045e75b486703e484620f8f88d4ecf8b79c3b990d` |
| `core/StrategyOrchestrator.js` | `23a3b3c89b0670a848ce775a2900a9a2413a458a173ed01926e172df50b4ccec` |
| `core/dto/DecisionLedgerSchema.js` | `c23ec0947f4bf19b8eb5c3ddfd8948627b43c024eb1b3f4bb3d276fe5675a6ac` |
| `foundation/ConfigLoader.js` | `a3482daa9feaed90b89818b442d18fe43d74d7ec04949f574e2ab59b9ca1d9c3` |
| `config/settings.json` | `f4fc03d49c99372db7cc10fd1311986fcb31b671f3ae7774002a8c95a46d8803` |
| `core/OrderExecutor.js` | `2d6b536d2d0bec5480e9dd2e47e24c6d4915cd1fd2a9a54f6b1e0f7e34d0e613` |

Every case restored and verified the 181 supplied source files inside mandatory isolation. Every project module actually imported by the successful cases was also hashed and matched to those frozen files. Base hashes, loaded dependency hashes and the 14 dependency differences from Git are retained in `source-manifest.json` and the receipts. Source-only input bytes were used; author fixtures, assertions, outcomes and conclusions were not read.

## Tested producer and consumer chain

Actual `UnifiedPatternMemory.recordOutcome` at frozen line 319 writes fictional completed and legacy outcomes. `_getPatternStats` at line 1001 selects retained completed outcomes with finite net PnL, matching scope, and the chosen direction/strategy filters. Breakeven outcomes remain in the denominator. This is the identified retained population, not lifetime win rate or the probability that the next trade will win.

Actual `StrategyOrchestrator` evaluates the built-in CandlePattern and EMA strategies from supplied candles, indicators and pattern observations. Its qualifier at line 455 selects the configured tier, and its sizing stage at line 2820 applies that tier only after selecting the winner. `TradingLoop.js:1402` supplies the real memory owner and scope; lines 1851–1895 create the actual decision-ledger attribution. No strategy-evaluation function was replaced.

Actual Executor planning at line 3023 records `sizingBudget`; the long/short entry writers at lines 4579 and 4857 carry it into StateManager's saved decision ledger. The actual ledger, learning-snapshot and position-sizing schemas validate every resulting SPY entry. The entry route is `simulated`, and broker placement is forbidden by the fixture.

The disclosed upstream boundary is the supplied pattern/indicator observation set: `_gatherData` returns those fictional observations so the review can independently vary historical relevance without pretending to detect a real market opportunity. Strategy evaluation, memory lookup, selection, execution, StateManager persistence and schema consumers execute as frozen production code. A capture fixture acknowledges the journal handoff; this is not proof of a live external journal or broker.

## Concrete results

All ordinary examples use 5000 equity, an 80% CandlePattern signal and a supplied price of 10. The existing confidence curve produces an 85 base-dollar request before the learned multiplier. Long whole-share planning includes the configured simulated slippage, giving a budget price of 10.005.

| Retained completed population / control | Learned multiplier | Requested dollars | Actual simulated entry |
| --- | ---: | ---: | --- |
| 9 wins / 10, shipped disabled control | 1 | 85 | 8 shares, 80.04 |
| 7 wins / 10, enabled | 1.2 | 102 | 10 shares, 100.05 |
| 8 wins / 10, enabled | 1.6 | 136 | 13 shares, 130.065 |
| 9 wins / 10, enabled | 2 | 170 | 16 shares, 160.08 |
| 7 wins + 3 breakevens, enabled | 1.2 | 102 | 10 shares, 100.05 |
| Customer saves tier-three multiplier 1.7; cold reload | 1.7 | 144.50 | 14 shares, 140.07 |
| Customer saves multiplier 20 | 20 | 1700 | Normal 250 ceiling limits plan; 24 shares, 240.12 |
| Existing short uses 1200 of 1250 aggregate budget | 2 | 170 | Remaining 50 limits plan; 4 shares, 40.02 |
| Existing short uses all 1250 aggregate budget | 2 | No executable plan | Refused `max_total_exposure`; no entry |

The default disabled candidate matches the frozen base's ordinary size. The base remains unboosted with the same tier-two historical inputs. The candidate's short direction also consumes short history and opens a real simulated short; the resulting 17-share notional is 169.915. Planning and actual execution amounts are reported separately. These market-fill tests do not claim a universal post-fill limit for different order types or improved limit prices.

Other executed contrasts:

- Six wins out of ten, nine samples against the required ten, legacy-only history, and the latest retained 100 losing outcomes all produce multiplier one with the specific reason and population. Ten earlier wins dropped from the retained window do not qualify the next entry.
- An empty bank, a different account scope, a different feature schema, missing features and missing memory produce no invented supporting history. Each has a named qualification reason.
- Opposite-direction history does not qualify by default. Saving `sameDirectionOnly=false` makes that same shared history eligible. History from another strategy qualifies under the default shared policy; saving `sameStrategyOnly=true` excludes it.
- Actual fuzzy matching produced similarity `0.9764799940502752`. It qualifies at 0.8 and stops qualifying after saving minimum similarity 1. The underlying match and its sample population remain unchanged.
- Actual EMA at 80%, bullish, remains the winner over bearish CandlePattern at 70%, even when the bearish candidate has eligible 2× history. The losing candidate retains `applied=false`; the actual entry remains a bullish EMA entry at multiplier one. Base and candidate select the same winner.
- Customer enable and tier-multiplier saves report saved/applied success and change the same in-memory selector. Forced configuration reload preserves 1.7. A fresh child loads the persisted synthetic history and saved configuration, then opens the 140.07 position with its actual ledger.
- Eleven scalar customer descriptors expose values, provisional labels and the retained-window capacity. Six invalid saves are refused without changing settings bytes. Missing enable value, inverted tier thresholds and sample requirements beyond retention capacity are refused at boot; the same capacity violation is refused through a descriptor.

The new settings remain provisional: disabled by default, ten minimum samples, 0.8 minimum similarity, same direction required, shared strategy history allowed, and tiers 0.7→1.2×, 0.8→1.6×, 0.9→2×. The review verifies those mechanisms and their labels; it does not recommend those numbers.

## Explicit limitations and unchanged behavior

Backtest descriptors accept all eleven new scalar leaves and expose their selected values. However, the existing `UnifiedPatternMemory.js:264` and line 753 harvest-only policy disables learned decision reads in backtest mode. An actual descriptor-driven entry remains unboosted despite enabled learning settings because no completed-history evidence is returned. That policy is unchanged by this candidate. This review therefore does not establish learned-sizing calibration through the backtester or authorize altering that policy.

The existing normal 5% ceiling continues to apply alongside the 7.5% absolute ceiling and 25% aggregate ceiling in these frozen dependencies. This change requests a learned multiplier; it does not create a separate rule permitting a boosted entry to bypass the normal ceiling. Account-cap composition itself was not reauthored here.

Historical outcomes were fictional but written through the actual memory API. The review starts at retained outcome production and does not repeat the separate completed-position eligibility audit, prove profitability, establish independent statistical validity, or audit every history-ingestion/matching path. The cold reload is a real fresh process within isolation, not a claimed production crash/recovery incident. No live feed, broker order, webhook, dashboard browser, external customer save request, PM2 process or runtime activation was exercised.

## Reproduction and preservation

From repository root:

```sh
python3 ogz-meta/inbox/codex/2026-12-23/learned-pattern-sizing-review/rebuild-source.py
python3 ogz-meta/inbox/codex/2026-12-23/learned-pattern-sizing-review/run-review.py
python3 ogz-meta/inbox/codex/2026-12-23/learned-pattern-sizing-review/compare.py
```

Every production invocation uses `python3 scripts/test-isolated.py` with the three explicit fixtures. `commands.json` records all final commands and complete output hashes. `evidence/` contains losslessly compressed full logs and parsed receipts. `comparison.json` retains all 587 checks; the decoded final receipt digest is `b49387173b18fab57a5c3b2de8434f367def7de660423ca359a292da4d3e02d0`.

Initial fixture attempts are retained separately. One cold-child JSON receipt was truncated on a pipe; the fixture now writes that child receipt to a sandbox file. The initial descriptor execution correctly refused a missing replay event clock; adding the explicit synthetic event instant yielded a successful actual entry. Only that case was rerun after this conditional fixture correction. `fixture-identity.json` identifies both fixture versions and their precise evidence boundary. These were fixture corrections, not production defects or hidden source changes.

`rebuild-source.py` was executed and reproduced the exact 181-file source payload SHA-256 `a0480936e715ae70ac56b741915fede2cfdb3126d55be751a3aa88e83cc4485d` using Git reads, retained dependency/candidate patches and temporary packet-local files. The large encoded source payload and reading copies under `frozen-source/` are excluded from the compact delivery set; their exact contents are regenerable. IDs can change on re-execution; pinned source and behavior comparisons are the reproducibility contracts.

WHAT I DID: independently inspected the six-file delta, executed the actual retained-history/configuration/selection/entry/ledger chain and contrasting paths, verified exact imported source, and preserved this bounded clean disposition.

WHAT I DID NOT DO: change production or shared documents, stage/commit/push, activate runtime, call paid models, use author outcomes, calibrate values, or expand into unrelated trading policy.

WHAT I ASSUMED: synthetic market observations and completed outcomes are deliberate test inputs. User-selected qualifications and limits remain authoritative. A satisfied receipt comparison establishes the named isolated behavior, not production acceptance.
