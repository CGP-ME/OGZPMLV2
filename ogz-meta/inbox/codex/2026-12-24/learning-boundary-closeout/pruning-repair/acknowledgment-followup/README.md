# L-02 retained-acknowledgment follow-up — December 24, 2026

**Author verification result:** The expanded parent-authored UPM candidate passes the original rank/age/timer/persistence/sizing family and the actual affected observation/outcome consumers. The earlier comparator-only candidate remains rejected. This packet supplies author execution for a new independent review; it is not its own independent approval, delivery, or runtime activation.

Current candidate tree: `5eed7b2f19e054bdd637e0e5ccf6eb11b84eef75`, based on `8efaffb1b1c72ee1d9488009ef463824c46e5ecb`. The only production difference is `core/UnifiedPatternMemory.js`, 13 insertions and 5 deletions. The child made no production or index edits in this follow-up. [Exact candidate diff](candidate.diff) and [source manifest](source-manifest.json) remain readable.

| Executed UPM version | SHA256 |
| --- | --- |
| Original baseline | `9c8578cbea0f0951b00cfbf045e75b486703e484620f8f88d4ecf8b79c3b990d` |
| Rejected comparator-only candidate | `0b79d0eb46d330ab43029b0538315ac53a78f10ac9ebeb97c17d2a616e696097` |
| Expanded acknowledgment candidate | `6e67b3971fe8e7ca68a5bbf265ed62b9be389aa13c357bed2a6ae606bfe420ac` |

All three tests pin the same baseline StrategyOrchestrator bytes, SHA256 `23a3b3c89b0670a848ce775a2900a9a2413a458a173ed01926e172df50b4ccec`, inside isolation. The unrelated ATR change is absent. The entry fixture reports hashes from inside every executing sandbox before test settings change. Other actual caller/producer source identities are retained in the source and execution receipts.

## Why the first candidate was held

The original nineteen author checks established selected retention order and a learned-sizing consequence. They omitted the observation acknowledgment/readback and completed-outcome success-reporting consequences. Those passing checks were insufficient delivery evidence. Independent review found the actual `TradingLoop._gatherData` exception, and parent held delivery before expanding the same owner repair.

`recordObservation` previously returned the just-created signature after cap enforcement could already have removed it. `TradingLoop._gatherData` treats a returned signature as an acknowledgment, reads its exact statistics, and throws when the acknowledged pattern is absent (`core/TradingLoop.js:2084-2103`). The original baseline already reproduces this against a retained neutral bank. Correcting rank zero exposes the same acknowledgment defect against a retained promoted bank too: the rank-only candidate preserves the promoted record but returns a dangling signature for the discarded learning record.

`recordOutcome` had the corresponding false-success return and increment. Actual `OrderExecutor._recordClosedTradePatternOutcome` -> `EnhancedPatternChecker.recordPatternResult` -> `UPM.recordPattern` -> `recordOutcome` therefore could print a successful outcome receipt and increment both UPM and checker accepted-write counters even though no record remained. The original baseline reproduces that with a neutral bank; the comparator-only candidate reproduces it with promoted and neutral banks.

The expanded producer repair returns null/false only when cap enforcement did not retain the new record, logs `reason=pattern_capacity`, and increments accepted-write counters only for retained records (`core/UnifiedPatternMemory.js:302-312,389-398`). It preserves legitimate rank zero at line 641. Callers remain unchanged; no exception is suppressed, no fallback success is fabricated, and no new throw or persistence policy is added.

## Executed result

| Source | Rank family | Full affected consumer family | Command exits |
| --- | --- | --- | --- |
| Original baseline | 21 checks; 12 fail | 22 cases; 99 checks; 25 fail | 1 / 1 |
| Rejected comparator-only | 21 checks; 2 acknowledgment checks fail | 22 cases; 98 checks; 23 fail | 1 / 1 |
| Expanded candidate | **21 checks; zero fail** | **22 cases; 100 checks; zero fail** | **0 / 0** |

The consumer check count varies because maturity receipts can only be examined after `_gatherData` returns. Its exceptions are explicit failed checks, not skipped successful cases. All checks assert the corrected contract; baseline/rejected failures are reproduced defects, not harness errors.

The rank fixture preserves all original nineteen cases/checks: all four produced statuses and cap order; recency; sparse/dense age boundaries; observation/outcome/pruneAndSave callers; unchanged disabled persistence; existing unknown-status handling; actual IndicatorEngine/EMA learned-sizing consumption with disabled contrast; actual timer save; and fresh-instance readback. It replaces the now-invalid successful-seed assumption in the capacity outcome case with a direct call and adds explicit null/false acknowledgment checks. The original fixture remains untouched.

The consumer fixture executes:

- Full production `TradingLoop._gatherData`, including real FeatureExtractor, EnhancedPatternChecker, CandlePatternDetector, UPM write/readback, PatternMaturity and RegimeDetector. Indicators come from the actual IndicatorEngine on the matching 300 synthetic native 15m candles. The optional Fibonacci/TPO participants are absent. Only the pattern-analysis transport is a recording sink.
- Actual OrderExecutor completed-outcome recording, EnhancedPatternChecker recording and counters, UPM compatibility API and actual health receipt. The controlled completed-position DTO supplies complete net-result fields; the full StateManager close/accounting path is not part of this test.
- Actual compatibility observation and checker `recordTradeResult` paths, plus TRAICore's real record method, feature helper and singleton getter. TRAICore provider/LLM initialization is not invoked.

Observed contrasts:

| Trigger | Expanded candidate result |
| --- | --- |
| New learning observation, cap occupied by promoted or neutral | `_gatherData` completes and broadcasts one detected pattern; absent pattern has no invented maturity; UPM observation count and caller recorded-observation count each stay unchanged; explicit capacity refusal log. |
| New observation in empty bank, replacing older learning/quarantined record, or updating existing promoted record | Retained exact statistics; observation count and caller count each increase by one; normal broadcast. |
| New completed outcome, cap occupied by promoted or neutral | Returns false; UPM outcomes and checker tradeResults each stay unchanged; no completed outcome is invented; executor rejection counter increases by one. |
| Capacity-refused completed outcome health consumer | Existing health method emits an unhealthy receipt containing `1 pattern outcome recording rejection(s) since last health check`, then clears that rejection accumulator. This is an observed refusal, not a claimed durable success. |
| Admitted new/existing outcome | Returns true; real retained completed outcome includes its trade identity; UPM and checker counters each increase by one; no refusal count. |
| Missing features or invalid completed economics | Existing rejection and health behavior remains, with no write. |
| TEST-disabled recording or no completed position | Existing false return remains without a fabricated write or rejection-counter increment. |
| Compatibility / TRAI result | Discarded record returns false with unchanged counter; admitted existing record returns true with one increment. |

The refusal is material: preserving higher-ranked records can prevent a new learning record or outcome from entering a full bank. The existing rank/cap admission policy is retained; this repair makes the return and receipts truthful. It does not promise admission of every new outcome or calibrate the retention policy. The synthetic OrderExecutor trade DTO supplies normalized component scope fields but no explicit saved `scopeKey`; that field consequently prints `undefined` in its rejection log. UPM calculates the full scoped key and logs it. This fixture seam does not establish the formatting of a natural saved-trade receipt.

## Failed attempts preserved

Parent's `../after-acknowledgment.log` is retained: exit 2 was the original fixture's `seed()` success assertion at capacity, not a new bank exception. Its SHA256 is `51cbbc62d603facf1c234b690899374b7734ee995dc95693dad4faf94930f90f`.

The first three consumer attempts (`consumers-baseline.log`, `consumers-rejected.log`, `consumers-candidate.log`) exited 2 in the final TRAI sibling setup because the fixture attempted assignment to its getter-only `patternMemory`. [Attempt manifest](consumer-attempt-01.json) and [exact attempted fixture](fixtures/consumers-attempt-01.cjs) preserve that error. The final fixture uses the actual singleton getter; complete reruns are the `consumers-02-*` members. Incomplete attempts are not counted as completed verification.

## Reproduction and retained evidence

Commands use the required launcher. Substitute `baseline`, `rejected` or `candidate` for VERSION; substitute `rank-family` or `consumers` for LANE and its same-named fixture:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/learning-boundary-closeout/pruning-repair/acknowledgment-followup/fixtures/pinned-sources.cjs --fixture ogz-meta/inbox/codex/2026-12-24/learning-boundary-closeout/pruning-repair/acknowledgment-followup/fixtures/pinned-entry.cjs --fixture ogz-meta/inbox/codex/2026-12-24/learning-boundary-closeout/pruning-repair/acknowledgment-followup/fixtures/LANE.cjs -- node ogz-meta/inbox/codex/2026-12-24/learning-boundary-closeout/pruning-repair/acknowledgment-followup/fixtures/pinned-entry.cjs VERSION LANE
```

[Execution receipt](execution-receipt.json) retains all six complete exact commands, exits, check counts, source identities and artifact hashes. The [verified compressed evidence](raw-evidence.tar.gz) contains the six full log/result pairs, three incomplete consumer logs and parent's original-fixture attempt. [Evidence manifest](evidence-manifest.json) records member names, byte counts and hashes verified after decompression. Raw originals remain on disk; none were removed or staged by this child. Fixtures, source/diff/attempt/execution manifests and this report remain directly readable.

## Custody and scope limits

No real banks, provider requests, PM2, host configuration, branch/index changes or runtime activation were used. The host learned-sizing control remains disabled. The sizing-family fixture enables that control only in isolation for its existing consumer mechanism check and restores it there. No production-bank copy exists in these fixtures. Test caps and timestamps exercise mechanism, not profitable calibration or actual pressure at the host cap of 10,000.

The pre-existing unknown-status ordering and legacy-snapshot acceptance remain unchanged; the synthetic old-reader contrast does not repair them. L-01 feature-label matching, crash-window/durable-ack custody, old-bank migration, measurement/policy provenance, natural enabled learned sizing, and other original item 8 limits remain open. Harvest-only backtesting remains an existing boundary, not a newly proved acceptance. L-02 is not a claim that every learned input is safe for money decisions.

**WHAT I DID:** Executed the expanded parent candidate and two prior versions at actual production methods and consumers in isolation; retained failed candidate/fixture evidence and wrote this bounded author receipt.

**WHAT I DID NOT DO:** Make further production edits, change admission policy/calibration/persistence, edit shared docs, stage/commit/push, call providers or operate PM2. This author follow-up does not replace independent review.

**WHAT I ASSUMED:** Parent's pinned tree defines the proposed production source; its bytes were checked in every run. Synthetic completed accounting is input to the affected outcome consumer, not a claim that this fixture closed a broker position.
