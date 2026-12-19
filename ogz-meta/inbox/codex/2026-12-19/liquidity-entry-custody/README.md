# LiquiditySweep limit-order instruction custody

**Delivered and activated in paper:** `16d68346`. See the [runtime receipt](RUNTIME.md)
for the actual restart, configuration/source checks and observation limits. A natural
LiquiditySweep fill was not observed; the hammer timing question remains open.

Trey authorized the next LiquiditySweep repair with “send it” after the executable
Hermes handoff. Source identity: [review-source.json](review-source.json). The
working tree contains eleven inherited tracked modifications; those remain separate.

## Reproduced behavior

The actual detector, native daily history, IndicatorEngine, decision capture,
TradingLoop, OrderExecutor, StateManager, TradeJournalBridge and TradeJournal ran
through the mandatory helper isolation launcher. Synthetic input and account scope
were used; no operator state, credentials or broker network entered the helper.

- Bullish engulfing requested a 127.7 limit. Selection dropped the instruction and
  paper execution bought at 127.6638, using its market-order slippage calculation.
- The mirrored bearish setup similarly lost its 112.3 limit and sold at 112.3438.
- Hammer and inverted-hammer setups also executed immediately, before any next
  candle was supplied. **That timing defect remains open in this limit-only repair.**

The four `before-*-summary.json` files preserve commands and results; their paired
compressed receipts contain loaded source hashes and actual consumers. Hermes's
original source is [BLOCKER-03](../../../hermes/2026-12-19/stop3-strategy-entry/BLOCKER-03-liquidity-entry-dispatch.md).

## Repair

The detector produces the executor's existing LIMIT instruction beside its known
entry price. Selection carries it without reinterpretation. The existing broker/
simulated-limit lifecycle owns dispatch, pending custody, matching and expiry.
There is no new order manager, wrapper, fee rule, strategy score or numeric setting.

Structural-level conversion uses the requested LIMIT entry as its price reference,
not the signal close. The existing percentage exit contract is still applied to the
actual fill: at a fill equal to the requested limit, it reproduces the strategy
levels; a favorable fill retains the percentage distance and can shift the absolute
stop/target. This does not introduce a new absolute-price exit policy.

The entry plan records requested order type/price and resolved order type/price,
including the broker's price increment and order lifetime. Both direction writers
preserve that record in the actual position. Journal entry/completed-trade records
and the dashboard trade payload carry it. The same missing-field path affected ORB;
its ordinary LIMIT cases now retain these fields too. Older positions receive no
invented instruction history. Absent historical evidence remains null/unavailable.

A marketable limit may fill immediately at a favorable price. The corrected bullish
case fills at 127.6 with a 127.7 limit, and the short at 112.4 with a 112.3 limit.
An unfavorable current mark leaves the limit pending until actual subsequent candle
evidence qualifies under the existing simulator. This is an OHLC fill model, not a
claim about real exchange fills or profitability.

## Executed verification

- [Qualified working cases](CASES-working-v3.json): 13 cases, 156 named comparisons.
- [Exact staged-candidate cases](CASES-exact-candidate-v3.json): the same 13 cases
  and 156 comparisons, with inherited source differences removed only inside the
  disposable sandbox. Every selected source hash was checked before imports.
- Buy/sell marketable, resting, no-touch, expiry and no-entry contrasts; pending
  orders reloaded from disk; repeated evidence creates no duplicate position;
  actual position, journal and dashboard-payload instruction comparisons.
- Existing ORB LIMIT long/short and TimeSeriesMomentum MARKET contrasts.
- [Production-runner control](REPLAY-COMPARISON.json): base and candidate both
  process 256 bars, complete 40 CandlePattern positions and reconcile accounting;
  all 25 compared economic/identity fields match. This control is not a full
  LiquiditySweep replay or strategy acceptance.

Commands are retained per case. `fixtures/run-cases.py working` runs the qualified
source; `fixtures/run-cases.py exact candidate` selects the pinned candidate inside
isolation. Run these with Python from the repository root; the script launches each
trading probe through `scripts/test-isolated.py`. It never imports trading modules
on the host. The full-runner commands are in `replay-*-v2.json`.

The initial no-touch/expiry fixture accidentally supplied the ORB follow-up bar;
four expectation failures were fixture errors, retained in `CASES.json`. Corrected
inputs and reruns are distinct. The initial exact-source manifest also included
files intentionally excluded by isolation, so those attempts stopped before
production imports. [Manifest correction](source-pin-setup-omissions.json) records
the use of the launcher's actual eligibility function. Neither failed setup was
counted as verification. The scoped index patch initially encountered inherited
adjacent context; reducing context to unchanged lines preserved those inherited edits.

## Rejected candidate and causal correction

Independent Astra reproduced a material exit-reference error in the first LIMIT
candidate `b88f18b3`: a long limit at 98.05 with requested stop 97.25135
was saved with stop 96.51310594635628, nearly doubling the requested risk per share.
The mirrored short also widened risk. The conversion already existed; carrying
the actual LIMIT made the signal-close reference wrong. That candidate was not
shipped. The correction belongs at the existing structural-level conversion, where
LIMIT candidates now use their requested entry. Its diagnostic names that same
reference. Initial v2 case coverage did not compare these exit levels; v3 adds
those checks. Rejected source pins and receipts are retained as v2, with fresh
verification against `cb7a4a324d62f65190a7c11ea09bc3ad95e9115e`.

The unchanged-base replay is `replay-base-v2.json`; final candidate replay is
`replay-candidate-v3.json`. The earlier v2 results are not final acceptance evidence.

## Review, activation and remaining limits

[Independent Astra review](../liquidity-entry-review/REVIEW.md) is complete under
Trey's Mercury exception: no remaining candidate-specific defect was reproduced
for the revised LIMIT behavior. The reviewer ran the real paths on the exact
candidate (65 structured observations) and qualified working source (63), including
real stop checks, journal lifecycle/reload, pending/cancel/expiry and synthetic
broker partial/full-fill contrasts. Those counts are observations, not independent
tests. No paid model was called. Commit/push and activation receipts follow
separately; this source packet alone does not establish runtime activation.

The hammer timing question is pending with Trey: the current Alpaca candle path
delivers completed bars, while Kraken can expose a forming next candle. A first
fresh update after close and an actual opening-candle event are different contracts.
This patch does not silently choose between them or claim an exact opening fill.
The hammer path is not repaired by merely preserving a LIMIT instruction elsewhere.

The separate `TradeReplayCapture` entry schema still omits `entryInstructions`;
this repair proves the position, journal and dashboard trade payload only. The
review also records a working-only ORB refusal caused by inherited share-minimum
sizing; it is distinguished from the exact-candidate ORB fill contrast.

The isolated checks do not establish real broker fills, webhook execution, browser
rendering, whole-strategy acceptance, profitability calibration, historical record
rewrites or learned-pattern custody repair. Actual paper activation and its bounded
observations are recorded separately in [RUNTIME.md](RUNTIME.md).

## Retained outputs

[ARTIFACTS.json](ARTIFACTS.json) indexes the lossless [execution archive](artifacts.tar.gz),
including full synthetic receipts/logs, original failures, rejected-candidate pins
and runner outputs. The final case indexes and current fixtures remain directly
readable. Archived paths are relative to this packet; to replay from a fresh Git
checkout, extract the archive into this packet before following a retained command.
Private runtime/state/credential material is excluded.
