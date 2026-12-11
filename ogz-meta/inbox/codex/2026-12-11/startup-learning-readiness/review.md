# Independent Astra review

The existing Astra reviewer completed an alignment-only refresh. The parent
verified the retained full-read coverage, current branch/dirty-work boundary and
unchanged doctrine, Mercury guide, catalog-maintenance and exported-memory hashes
before releasing the review. The reviewer received no diagnostic answer, output
or proposed fix in its first source request.
Its prior flat-candle review and required changelog reading already exposed the
remaining warmup warning. This is an independent current-source investigation,
not a claim of completely blind discovery.

The neutral question concerned how establishing learning inputs for a completed
position during cold-start historical replay can fail in production. The source
identity was `a9815f27` plus the inherited bodies qualified by the initial manifest.
The subsequent `e588759b` changes storage documentation only. All 17 captured
non-CHANGELOG hashes remained unchanged during source review.

## Source finding

The reviewer independently found one reachable defect: an entry may be selected
during the configured 15–19-candle interval while Bollinger input requires 20
closes. Candle-pattern detection can produce an eligible directional candidate;
the original entry patterns, carrying unavailable features, remain on the saved
position. Completing that position reaches `no_entry_features` and omits learning
despite successful accounting.

The evidence spans IndicatorEngine readiness, TradingLoop's independent warmup,
CandlePatternDetector and StrategyOrchestrator selection, OrderExecutor entry
custody, StateManager preservation and both completed-close consumers. The review
also distinguishes BacktestRunner's accounting/execution completion from learning
coverage. It does not establish event frequency, a quantified financial loss or a
natural live occurrence.

The reviewer was then released to read the retained artifacts independently. This
is an evidence review of an open defect, not a clean review of a production repair.

## Artifact finding and correction

The reviewer joined cold-replay decision row 19 to close decision row 21, the
completed report and the skip log through trade ID `SIM_1796998433014_ajet3q`.
It independently confirmed four completed positions with three counted outcomes,
versus four outcomes with earlier history. All first-three-position comparisons,
17 differing fourth-position fields, accounting totals, input slices and both
854-file source manifests reconcile. The comparison is not an unchanged trade
sequence. Neither the replay nor this review establishes a live-startup occurrence
or durable exactly-once outcome storage.

Review found an evidence defect in the separate selector fixture: attempt 03
supplied `complete:true`, but the native MTF consumer requires `historyComplete`.
Its 88 selections therefore came from snapshots excluding the base-frame history.
The parent corrected only the fixture to use CandleProcessor's historical-row
contract and repeated that isolated probe as attempt 04. It again records 88
selections, with zero strategy exceptions; the summarizer now verifies that every
snapshot retains all available 15m rows. Other native timeframes are not supplied
by this single-frame diagnostic. The two full production replays were unaffected
and were not rerun. Attempt 03 remains retained as rejected evidence.

The reviewer independently re-parsed attempt 04 and confirmed all 704 history
counts and original-row timestamp joins, 88 unavailable-feature selections
(86 CandlePattern and two OpeningRangeBreakout), zero strategy exceptions and
matching input/log/fixture/summarizer hashes. It found no material remaining
misstatement in the corrected diagnostic or documentation. This resolves the
fixture objection only; the completed-trade learning omission remains open.
