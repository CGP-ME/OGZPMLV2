# Strategy system — plain-English synthesis (source review, integration still open)

This explains the16 registered builtins in actual working source at HEAD fcb1667b04dc148e31ebf53c0d2cea214988cfb5 plus inherited edits. It is not a live strategy enablement list or a profitability assessment. Detailed anchors and exact coverage are in04-STRATEGY-COVERAGE-MERGED.json,04A/B/C/D/E notes and parent verification. Runtime configurations/private trading records were not read; no code was changed or run.

## Who actually decides

Strategies propose direction, confidence and sometimes exit geometry. Shared StrategyOrchestrator decides eligibility and ranks the surviving candidates; highest qualified rank wins, not majority vote. Same-direction agreement changes sizing. Strategy confidence is originally fractional, public decision confidence is scaled to percent; some rank boosts are not calibrated probabilities. A proposed signal still faces TradingLoop/executor direction/admission/sizing and existing-symbol checks. A strategy saying it fired is not proof an order was sent or filled. The final managed exit contract, not a strategy's descriptive reason, owns the planned exits. [Source:04A-01;StrategyOrchestrator2850–2974,2990–3150;02A notes.]

## Every registered strategy

| Strategy | What actually produces its entry candidate | What matters downstream |
|---|---|---|
| EMASMACrossover | Weighted EMA/SMA pairs cross or remain aligned according to event-mode configuration. Freshness is tracked across update calls. | Velocity/elasticity/decay adjust confidence in event mode with valid ATR; no own structural exit override. |
| MADynamicSR | Close gets near entry EMA while that EMA slopes up/down; optional approach-side check. | Several conditions described as requirements actually reduce/boost confidence. Computed stop/target remain diagnostics; manager defaults drive exits on this wrapper. |
| LiquiditySweep | UTC opening box and prior daily level wick sweep/rejection, then outside-box movement and reversal candle pattern. | Requires accumulated daily ATR history. Signal is consumed before final selection. Hammer entry has no known price/validated absolute exit override; entry-style labels are nested metadata. |
| BreakRetest | Break a tested level, retest it, then confirmation plus flag-break or defensive-wick evidence. | Same candle can advance multiple setup stages. Current-inclusive flag bounds prevent strict flag-break on valid OHLC, leaving wick route. Setup can be consumed before no-trade-zone suppression. |
| RSI | RSI stays below configured threshold, optionally with price above selected MA. Long-only builtin. | Persistent oversold condition, not a recovery crossing. Confidence grows with depth; emits RSI exit hint. |
| CandlePattern | Highest-confidence pattern in combined detected/learned list supplies direction if acceptable. | It chooses maximum before checking neutral direction, so doesn't necessarily fall back to next valid directional pattern. Upstream detector/learning acceptance remains unfinished. |
| MarketRegime | Intended to turn directional regime plus trend agreement into a vote. | Direct detector emits trending_up/down while this vote checks bull/uptrend/bear/downtrend names; that route returns no directional vote. Source profiles disable it; runtime unverified. |
| OGZTPO | Normalized Two-Pole Oscillator crosses its lag, subject to strength/zone and optional legacy oscillator agreement. | Not a Time-Price-Opportunity profile. Batch replaces repeated timestamp while legacy appends. Retained TTL signal is not replayed by this entry wrapper; same-bar new computation can still repeat a crossover. |
| OpeningRangeBreakout | Session opening range breaks, followed by a directional three-candle fair-value gap. | Consumes before selection. Proposes limit entry and exits based on that entry, but main orchestrator output drops executable limit fields and inspected executor sends market. |
| SmartMoneySweep | Prior wick sweep/rejection of volume-area/initial-range/liquidity levels; seven scored conditions compete by direction. | Explicit minimum-condition gate exists. Setup freshness uses history index, not timestamp; rolling fixed-length history can collide. Emits structural stop/target. |
| NoWickImbalance | Trend-aligned wickless level forms, then later tap/rejection with trend still acceptable. | Per-symbol/frame call-count state; emitted levels are removed before admission. Twin group assembly can contain more than two candidate legs, each half-sizing; executor may refuse later legs after first opens same symbol. |
| DonchianBreakout | Current close exceeds channel built without current candle; ATR supplies risk distance. | Persistent breakout predicate. ATR stop/channel trail, fixed TP and time exit off in hint; manager/executor owns actual action. |
| PropSafeEMAPullback | Trend/fast/pullback EMA alignment and slopes, recent wick close enough to current pullback EMA, directional confirmation candle. | Recent cross only adds confidence; oldest found cross sets freshness. Current candle can provide both pullback and confirmation. Local RTH clock is not broker holiday calendar. |
| EMATrendRetest | EMA slope, extension limit, a recent touch of that candle's EMA, and current close away with confirmation. | Current candle may supply both retest and confirmation. Accepted candidates always get full slope bonus due to formula saturation. |
| RSI2MeanReversion | Configured-period RSI extreme while price is on selected side of trend SMA; shorts conditional. | No recovery/cross requirement. Name does not force actual RSI period2; config does. Shared Wilder RSI and SMA; short exit hint semantics remain downstream followup. |
| TimeSeriesMomentum | Fractional lookback return exceeds threshold while price agrees with trend SMA. | Persistent trend predicate. ATR-derived stop distance and ATR trailing; fixed TP/hold off. Other stopType interpretations still need final exit integration. |

Evidence by family: EMA/MA/BreakRetest04A-02+04B-01; four trend/reversion producers04B-02; Sweep/SMS04C-01; NoWick/Donchian04C-03; ORB/TPO04C-02/04/05; inline RSI/CandlePattern/MarketRegime04D/05A. Exact modules/ranges accompany each note. Parent independently sampled major integration claims; not every delegated line was re-read.

## Cross-strategy consequences

**Setup spent is not trade executed.** Several stateful producers consume at emission, before shared ranking or order admission. A losing/refused candidate may not be available on the next pass. Other strategies are persistent predicates and can propose again on unchanged data. Those are different semantics, not a universal retry policy.

**Update count is often treated as bar age.** Local deduplication differs among strategies. Feed/queue findings show why producer-local call counting needs actual delivery context; source alone does not establish a particular live repeated-bar incident. [01A/B/C,04B/C.]

**Hints can be altered or ignored downstream.** MADynamicSR diagnostic levels do not automatically become exits. ORB limit intent does not become limit submission in inspected main path. Structural overrides/hints can be replaced by configured ATR contract handling. Final contract ownership must be read alongside entry and exit checkpoints, not inferred from strategy output names. [04B-01;04E;StrategyOrchestrator2990–3069.]

**Supported settings edits replace frozen objects.** ConfigLoader's save path validates revision/hash, clones canonical+runtime config, persists, then publishes new frozen snapshot. Thus reference-change-based strategy refresh can work through that route; don't misreport theoretical in-place mutation as observed failure. Constructor-captured settings and endpoint application still need frontend integration. [04E.]

## What's intentionally not certified

All16 builtin names reconciled; primary external strategy producer bodies and needed signal math read. CandlePattern upstream detector/learned-bank production, secondary trend/SMA provenance, complete reset caller chain, custom registrations outside inspected core, current runtime enablement/parameter values and full exit enforcement remain explicit links to the upcoming learning/frontend/SessionRouter review. This is a usable behavioral map, not a claim strategies are healthy, profitable, or fully audited.
