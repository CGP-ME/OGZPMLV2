# Strategy-owned entry confirmation and sizing scaffold

Trey authorized building selectable mechanisms with visible provisional numbers,
then determining profitable values later through backtesting. This change attaches
an individually configured higher-frame check to each of the 16 built-in strategies,
before selection, and carries its evidence and sizing contribution to execution.
It does not certify trading profitability or close the whole Stop 3 walk.

## What changed

Each `strategies.<name>.entryConfirmation` policy lives in the canonical settings
file. Its initial minimum confirmations and score/size bonuses are zero; its base
size multiplier is one. The receipt says `provisional` and explicitly says when no
additional confirmation is required. Missing evidence remains unavailable. RSI
thresholds are provisional 40/60. The selected 1h/4h/1d frames apply only when
strictly higher than the entry frame.

The selectable checks compare existing higher-frame SMA values, MACD sign or RSI
thresholds. RSI and RSI2MeanReversion select RSI, OGZTPO selects MACD, and the other
13 select trend alignment. These check assignments are also provisional. Shared
MTF indicator periods and each strategy's original entry algorithm remain as they
were; this is not a rerun of each algorithm on every higher frame.

Configuration edits use the existing settings owner and publication mechanism.
Invalid domains, duplicate/unsupported frames or incompatible counts/RSI thresholds
are rejected before publication. A missing runtime policy is reported for the affected
strategy; it is not replaced with invented values. No new wrapper, dependency or
production throw was added.

The confirmation receipt identifies its owner, policy, cutoff, per-frame input values
and end times, status, required/actual counts, score change and size multiplier.
Unqualified candidates are recorded before selection. The selected owner's size
factor is transported with named existing confluence/regime factors to the executor
and its long/short ledgers. Existing caps and quantity rounding still apply.

**Changing the score can also affect confidence sizing and frozen exits.** The
existing system feeds bounded public confidence to those owners. The new explicit
size factor is a separate control. The operating guide documents this connection;
the default score bonus is zero. Existing four strategy-specific MTF adjustments
remain separately attributed. Exact-score tie ordering and the later upside
comparison are not changed here.

## Producer correction found during independent review

The first candidate could count a still-forming Kraken higher-frame candle as
confirmed when a shorter-frame boundary arrived first. A scheduled end time alone
did not establish completion. The MTF service also copied the forming candle, so
changing only the canonical candle's flag would leave its copy stale.

The correction publishes confirmed native bars to the existing MTF owner at both
entry-frame and observation-only completion handoffs. The decision snapshot admits
only recorded-complete candles within the existing scope and cutoff. REST, completed
Alpaca payloads and historical replay already supply completion provenance.

The actual native handler, CandleProcessor, CandleStore, frame engines and decision
capture were exercised with synthetic Kraken-shaped events. Before: a 1m close
admitted 90 hour bars, including a forming spike, and reported bullish trend. After:
it admitted the 89 completed bars and reported bearish trend. Once the hour feed
confirmed its last bar, the snapshot admitted all 90 with completion true. A daily
observation also propagated completion without creating another entry cycle. The
follow-up review found that observation-only completion also needed to accept a
later non-overlapping interval after a gap, matching the existing entry-frame rule.
The actual-handler reproduction now covers that case: completion propagates while
the existing gap recovery is still requested. No missing candle is invented.

## Actual verification

- 41 isolated observations cover all 16 owners in both directions, explicit missing
  evidence, higher-only frame selection, hot-edit ownership, invalid-edit rejection,
  qualification before winner selection, persisted/read-back attribution and real
  long/short entry planning. Non-neutral values were used only in disposable fixtures
  to establish that the controls do something.
- Three completed production-runner replays each process 256 native RIOT 15m rows
  and close 39 positions. Before versus neutral scaffold agrees on all 25 compared
  economic fields per position. Final balance is $9,981.660702500001 in both runs.
- With only CandlePattern's provisional base multiplier changed to 1.25 inside the
  disposable experiment, the first actual fill changes from 8 to 10 shares, with
  $190.25508 versus $237.81885 of notional. Its persisted receipt records the 1.25
  owner factor. All 39 completed positions reconcile to the account; this bounded
  run ends at $9,978.680777500002. That is plumbing evidence, not a recommendation.
- All three finish with zero input, execution and window-end errors. They deliberately
  have one native frame, so all three absent higher frames are recorded unavailable.
  Each logs 242 unavailable offline TrAI calls plus its initialization failure because
  the required sandbox has no provider network; zero execution errors does not imply
  whole-bot availability. Fees are omitted; existing simulation slippage remains.
  Each also retains 15 feature-vector-unavailable and 15 pattern-feature-unavailable
  messages, two `no_entry_features` outcome skips and two unhealthy-pattern notices.
  Pattern memory records 37 outcomes for 39 closed positions in every comparison;
  these existing limitations are not repaired or concealed by this scaffold.
- A separate final working-tree observation run repeats all 41 checks with the
  preserved inherited dependencies. Its completed 256-candle replay also closes 39
  positions and matches the neutral candidate's balance. This qualifies the actual
  working build without claiming independent approval of unrelated inherited edits.

The first observation fixture used the wrong adapter base frame and was corrected.
The first native receipt assertion looked in the wrong autopsy field; it was corrected
to inspect the winner's strategy signal, then the completed ledger independently.
Failed attempts are retained privately and are not counted as passed evidence.

[RESULTS.json](RESULTS.json) retains candidate identity, finite observations, closure
comparison, completed replay summaries, first fill/receipt examples and the exact
25-field comparison. Full logs and source overlays remain in `private/` and
`fixtures/`; they are not published as clean committed source or runtime evidence.
The six-file initial tree was `67d7bc4d287fd401e51d6690b268484ade434350`; the corrected
nine-file source tree is `521eb43bfcd2ab6ff3fb529662bea2791e9f7d72` against
`18e6b10195c6995b3f62921097d6bb15fd7dc5fe`. Exact changed-file hashes are in the result.
Other inherited dependencies are explicitly qualified by the 854-file manifest.
These runs overlay the nine candidate files onto that working-source snapshot;
they do not execute an otherwise wholly clean pinned tree. In particular, inherited
StateManager SHA-256 is `f401ef19dc7637fc3e4338f7b0edf9c65394379f8ff7fc20fbff38f56412febf`.
Requiring completed candles also affects existing consumers of the shared MTF
snapshot. Neutral new controls do not imply universal trading equivalence across
all feeds or strategies; the stated equality belongs to the bounded RIOT replay.

## Review and delivery boundary

[REVIEW.md](REVIEW.md) separates source review from evidence inspection. The aligned
independent Astra received one neutral production-risk question and the pinned source,
without author findings or results before its initial conclusion. Mercury was not
called under Trey's existing clean-Astra exception. No full-panel vote is claimed.

The working checkout retains ten inherited modified-file bodies. Only the authorized
producer/consumer changes and their documentation belong to this logical change;
selective three-way staging preserves unrelated changes. No position, journal, bank
or credential file was edited. Commit/push and runtime activation are separate steps;
the [paper activation receipt](activation/README.md) records delivery as `c898a22d`,
four canonical restarts, matching loaded settings, preserved state and the bounded
natural observations. No new entry proposal occurred in that window, so the new
confirmation/fill evidence remains the completed isolated/replay evidence above.

The [backtester guide](../../../../../backtester/README.md) lists the controls and
current experiment limits. [OBS-016](../../2026-12-08/bot-observability-catalog/README.md)
records what an operator can inspect. Dedicated matrix sweep axes, browser settings
interaction, profitable calibration, the full multi-year gauntlet and complete
strategy acceptance remain separate work.
