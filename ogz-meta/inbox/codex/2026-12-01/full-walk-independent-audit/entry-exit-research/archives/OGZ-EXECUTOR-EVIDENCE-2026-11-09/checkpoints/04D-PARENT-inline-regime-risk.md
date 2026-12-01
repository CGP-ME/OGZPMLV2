# 04D / 05 parent seam checkpoint — inline strategies and reconciliation consumer

Static actual source at last verified HEAD fcb1667b04dc148e31ebf53c0d2cea214988cfb5 plus inherited working changes. No app execution, runtime state or private bank/corpus access. Concurrent workers04B/04C own disjoint external strategy modules; parent owns these inline/upstream seams.

## Actual source read

StrategyOrchestrator1890–2009,380–484,1117–1159; IndicatorCalculator1–135; TradingLoop1947–2108; RegimeDetector1–300 (tail continuation pending at this checkpoint); RiskManager1–145 whole. Prior registry/selector notes reused.

## RSI builtin

It is long-only mean reversion: enough history, finite Wilder RSI BELOW configured buyBelow, optional above-MA filter, confidence depth scaling capped to maxConfidence and minimum strategy threshold. Returned exit hint copies manager RSI defaults and adds rsiPeriod/rsiExitLong. MA filter can use trading frame (sma200 snapshot shortcut) or delivered1h/4h stored candles; current corresponding close must exceed SMA, unavailable evidence refuses only this candidate. RSI configuration validates period, numeric bounds, MA filter boolean/timeframe and buyBelow<exitAbove. IndicatorCalculator applies Wilder seed then smoothing over supplied closes; missing seed returns null, no-loss branch returns100 (includes completely flat closes). Threshold values were not guessed and no numerical result tested.

## CandlePattern and upstream ownership

Builtin chooses highest confidence of ctx.patterns before direction/minimum checks; it does not search next-best if the maximum is neutral. Bullish/bearish mapped to buy/sell, otherwise producer direction retained. TradingLoop constructs list from CandlePatternDetector.detect filtered by candlePatternMinConfidence plus patternChecker.analyzePatterns memory results. It supplies scoped candles/indicator trend/MACD/RSI and marketData volume. Conditional learning observation happens BEFORE orchestration; it extracts missing feature arrays, records observation, reads stats and stamps maturity, then broadcasts. A recording-success/no-stats mismatch throws. Full candle detector and learned-pattern production/acceptance remain learning-worker dependencies; inline selection itself is understood.

## MarketRegime semantic mismatch in this source path

TradingLoop directly passes RegimeDetector.detect output.regime as currentRegime. Detector classification emits trending_up, trending_down, volatile or ranging (insufficient data also ranging with zero confidence). Builtin MarketRegime detects direction using substrings bull/uptrend/accumulation or bear/downtrend/distribution. Those predicates do not recognize trending_up/trending_down. Thus this direct producer/consumer path cannot produce the intended directional MarketRegime vote; it returns null at the directional gate. This concerns the independent builtin vote, NOT every use of regime for ranking/sizing. Source profiles reportedly disable this builtin; actual runtime enablement unverified. No blanket claim regime detection is broken.

Detector derives normalized regression slope, close-move consistency, ATR/price volatility and high/low directional dominance; trend takes priority over volatility. Returned confidence is fraction. TradingLoop trend input separately aliases snapshot.superTrendDirection. Exact IndicatorSnapshot trend naming/producer remains followup rather than assume compatible strings.

## Shared timeframe provenance

resolveSignalTimeframe priority: result.timeframe, sourceTimeframe, signalData.timeframe, caller extras.timeframe, latest candle.timeframe, else null. This is priority selection, not equality proof across every supplied field. requireOptionalTimeframe implementation remains next short read if invalid-format policy matters.

## RiskManager is reporter, not a generic entry veto

Whole current RiskManager read. recordTradeResult forwards to PnLTracker and updates DrawdownTracker only on recorded=true. getPositionSizeMultiplier returns null. reportExternalLedgerDelta is report_only: compares only live broker/local modes, broker-verified account identity, USD cash and flat local/broker accounts. First valid observation is baseline; subsequent matched nonsimulated same-account fills sum reconciliationPnl (fee-allocated value from executor). Unknown post-baseline fill scope/net PnL makes report noncomparable. Optional discrepancy threshold emits console alert, not order halt or position veto in this file. Bounded reports/alerts live in memory. PnLTracker's main pnl preference, dedup/persistence still next seam; do not conflate report-only reconciliation value with tracker balance.

No full strategy or records section certification. This note closes concrete producer/consumer seams and preserves remaining ones.
