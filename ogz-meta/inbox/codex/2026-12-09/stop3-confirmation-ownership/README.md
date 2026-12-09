# Stop 3: natural ties and confirmation ownership

December 9, 2026, Pacific. Read-only investigation at `f0469abf` on
`codex/archive-legacy-env`, with the ten inherited modified files preserved.

## Observed coverage

Read a fixed 43,605,465-byte prefix of `logs/decisions/autopsy_2026-12-09.jsonl`:
10,551 parsed paper rows, comprising 3,345 `trading_loop` and 7,206 `exit_only`
rows. Of those, 738 contain candidate records. Three distinct trace IDs contain
the producer's exact-score/candidate-order rejection reason; their recorded
selection scores independently agree. This is a bounded observation of saved
records, not every decision ever made by the bot.

| Pacific time | Asset / frame | Exact tied score | Recorded winner | Other tied candidate | Entry outcome |
| --- | --- | --- | --- | --- | --- |
| 07:15:03 | RIOT / 15m | 0.8599999999999999 | PropSafeEMAPullback | EMATrendRetest | skipped: asset_already_open |
| 11:05:03 | RIOT / 5m | 0.8599999999999999 | PropSafeEMAPullback | EMATrendRetest | skipped: asset_already_open |
| 12:05:02 | RIOT / 5m | 0.8599999999999999 | PropSafeEMAPullback | EMATrendRetest | skipped: asset_already_open |

Both candidates propose long entries in all three cases. The receipts explicitly
name existing candidate order as the deciding reason. These cases demonstrate
natural selection ties, not an executed losing trade or a profitable alternative.
The one-trade-per-asset refusal is retained as an observed outcome, not a new fix.

The curated [observations](observations.json) retain line numbers, row hashes,
timestamps, exact scores, candidate attribution, MTF summaries and configuration
identities. Original selected rows remain local under `private/`; account fields
and unrelated raw evidence are not published. The source log's fixed prefix hash
is recorded, so subsequent appends do not silently change the observation window.

## Producer and consumer trace

The bounded strategy trace covers both of the two naturally tied producers:

- `modules/PropSafeEMAPullback.js:179-206,267-327`: the entry logic consumes its
  entry-frame history, computes EMA/pullback/cross conditions, then forms its
  configured confidence from those conditions. The signal owns its ATR-based exit
  hint at `:340-346`.
- `modules/EMATrendRetest.js:196-220,231-307`: the entry logic examines configured
  EMA periods on its entry-frame history and scores slope/retest/confirmation.
  Its selected EMA period and geometry are recorded at `:315-331`.
- `core/StrategyOrchestrator.js:1931-1976`: separate symbol/frame module instances
  and separate configuration owners register those two strategies. They are
  distinct setup implementations, not two registrations of one module.
- `core/StrategyOrchestrator.js:1159-1345`: existing special MTF handling delegates
  to a strategy hook or handles EMA crossover, MA support/resistance and TPO.
  `modules/RSIStrategy.js:165-191` owns RSI's hook. Neither of the naturally tied
  producers has that hook or a switch branch. Their shared MTF boost opt-ins in
  `config/settings.json` are both disabled. This does not authorize enabling them.
- `modules/MultiTimeframeAdapter.js:270-287,389-447`: the common service captures
  same-scope candles closed by the decision cutoff, then calculates per-frame
  mixed-indicator signals. Its combined value includes ready entry/lower frames;
  it is not already a strategy-specific, higher-frame-only confirmation measure.
- `core/StrategyOrchestrator.js:2613-2627`: qualification selects `qualified[0]`
  and records candidate order for exact ties. `:2667-2676` counts same-direction
  strategies only after selection for sizing. That count is a different meaning
  of confluence and does not currently select the winner.
- `core/TradingLoop.js:360-418,569-608`: strategy directions, original scores,
  selection attribution and rejection reasons reach the saved decision. The
  common MTF summary is available, but these records do not preserve the full
  original per-frame inputs needed to reconstruct alternate confirmation checks.

## Consequence for the next repair

A common market-direction value gives the same directional support to two buys
on the same asset, frame and decision. It cannot distinguish these three pairs
without an additional strategy-specific difference. Reusing that score alone
would therefore leave this observed class of ties unresolved.

The next design decision is strategy-owned higher-frame confirmation evidence,
with the checks and weights visible in the canonical configuration. The two
observed producers do not already emit such evidence: this requires defined
producer behavior, not simply connecting an existing confirmation count.
No particular check, weighting formula, missing-evidence rule or new live default
has been selected by this investigation. The approval question is pending.

Any subsequent implementation must keep primary confidence ranking ahead of the
tie comparison, preserve each strategy's entry/exit ownership, and name equal or
unavailable evidence honestly. It must carry the chosen candidate consistently
to the narrator, supporting-strategy explanation, exit contract and persisted
decision. Existing narrator-before-selection and `agreeing.slice(1)` assumptions
at `core/StrategyOrchestrator.js:2599-2607,2755-2758` need consideration in that
same logical change. The upside comparison remains open under Trey's separate
exit-gauntlet direction.

## Verification and limits

All three raw rows and exact score ties were checked directly. The current
selector, the two complete entry paths and their registered consumers were read;
the existing synthetic selector reproduction remains separately identified in
[the earlier packet](../stop3-winner-selection/README.md). No new execution,
fixture replay, broker request, paid review or PM2 operation was performed.

The receipt pins current inspected source hashes, including inherited working
dependencies. It does not recapture the running process's full loaded-source
manifest or claim that HEAD alone identifies every runtime input. Canonical
configuration hashes stored by ConfigLoader are distinct from file-byte hashes;
both representations remain labeled. No higher-frame counterfactual winner,
strategy profitability, all-strategy confirmation audit or Stop 3 completion is
claimed. No production, configuration, position, journal or learned bank was
changed. The already-recorded null-target debug-formatting defect remains open.

The documentation and curated observations were checked against the retained
rows and current source; no new independent model review is claimed. Changelog
is the primary record. This investigation is delivered as one documentation
change while production comparison approval remains pending.
