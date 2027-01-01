/**
 * BreakAndRetest.js — Desi Trades Strategy
 * ==========================================
 * SOURCE: Chart Fanatics podcast — Vincent Desano (Desi Trades)
 *         "$400K+ year using Break & Retest"
 *
 * CORE CONCEPT:
 *   Don't buy breakouts. Wait for price to break a key level,
 *   pull back to retest it, confirm it holds, THEN enter.
 *
 * THE MECHANICAL RULES:
 *   1. Identify key levels (session high/low, tested S/R zones)
 *   2. Define No Trade Zone (NTZ) between upper and lower boundary
 *   3. Wait for decisive BREAK through key level
 *   4. Wait for RETEST — price returns to broken level (Battle Zone)
 *   5. Read 3-5 candles at retest: wicks defending? flag forming?
 *   6. Enter on engulfing/confirmation candle that breaks the flag
 *   7. Stop below retest level (longs) or above (shorts)
 *   8. PT1 = previous breakout high (1:1), scale 50%, let rest run
 *
 * INTEGRATION:
 *   const br = new BreakAndRetest(
 *     () => ConfigLoader.get('strategies.BreakRetest'),
 *     () => ConfigLoader.get('exitContracts.BreakRetest')
 *   );
 *   const signal = br.update(candle, priceHistory);
 *   // signal = { direction, confidence, reason, stopLoss, takeProfit, ... }
 *
 * WIRING:
 *   Registers as strategy #5 in StrategyOrchestrator via:
 *     ctx.extras.breakRetestSignal = signal
 *
 * @module modules/BreakAndRetest
 */

'use strict';

const { c, o, h, l, t } = require('../core/CandleHelper');

function isFinitePositivePrice(value) {
  return Number.isFinite(value) && value > 0;
}

function hasValidExitGeometry(direction, entry, stopLoss, takeProfit) {
  if (![entry, stopLoss, takeProfit].every(isFinitePositivePrice)) return false;
  if (direction === 'buy') return stopLoss < entry && takeProfit > entry;
  if (direction === 'sell') return stopLoss > entry && takeProfit < entry;
  return false;
}

class BreakAndRetest {
  constructor(configProvider, exitConfigProvider) {
    this.configProvider = configProvider;
    this.exitConfigProvider = exitConfigProvider;

    // ─── INTERNAL STATE ───
    this.keyLevels = [];         // { price, type: 'high'|'low', tests, source }
    this.activeBreak = null;     // { level, direction, breakBar, breakoutHigh/Low }
    this.battleZone = null;      // { enteredBar, candles[], level, direction }
    this.ntz = null;             // { upper, lower } — No Trade Zone
    this.barCount = 0;
    this.lastCandleTime = null;
    this.atr = 0;
    this.recentCandles = [];     // Bounded at sessionLookback + 50
    this.initialHistoryPrefix = [];
    this.activeBreakTime = null;
    this.lastSetupResetTime = null;

    // Signal log for debugging
    this.signalLog = [];         // Bounded at 30
  }

  // ═══════════════════════════════════════════════════════════════
  //  CORE API
  // ═══════════════════════════════════════════════════════════════

  /**
   * @param {Object} candle       — { c/close, o/open, h/high, l/low, v/volume, t/timestamp }
   * @param {Array}  priceHistory  — candles array, newest LAST
   * @returns {Object} signal
   */
  update(candle, priceHistory) { return this._update(candle, priceHistory, true); }

  observe(candle, priceHistory) { return this._update(candle, priceHistory, false); }

  _update(candle, priceHistory, emitEntries) {
    const config = this.configProvider();
    if (!priceHistory || priceHistory.length < config.minimumHistoryBars) {
      return this._emptySignal(`Break/retest history requires ${config.minimumHistoryBars} candles; received ${priceHistory?.length || 0}`);
    }

    // The caller supplies completed candles to a symbol/timeframe-owned instance.
    // Re-evaluation or an older event must not advance or replay its setup.
    const candleTime = t(candle);
    if (this.lastCandleTime !== null && candleTime <= this.lastCandleTime) {
      return this._emptySignal(`Candle ${candleTime} does not advance the last evaluated candle ${this.lastCandleTime}`);
    }
    if (this.barCount === 0) this.initialHistoryPrefix = priceHistory.slice(0, config.minimumHistoryBars - 1);
    const observationHistory = this._restoreMissingObservations(priceHistory, config);
    // Reconstruct only unseen prior setup observations. Each observation sees
    // its own history prefix and cannot emit an entry for a historical candle.
    for (let index = config.minimumHistoryBars - 1; index < observationHistory.length - 1; index++) {
      const prior = observationHistory[index];
      const priorTime = t(prior);
      if (priorTime < candleTime && (this.lastCandleTime === null || priorTime > this.lastCandleTime)) {
        this._update(prior, observationHistory.slice(0, index + 1), false);
      }
    }
    this.lastCandleTime = candleTime;
    this.barCount++;
    const price = c(candle);
    const candleHigh = h(candle);
    const candleLow = l(candle);
    const candleOpen = o(candle);
    const body = Math.abs(price - candleOpen);
    const totalRange = candleHigh - candleLow;

    // Update recent candles buffer
    this.recentCandles.push(candle);
    if (this.recentCandles.length > config.sessionLookback + config.recentBufferExtraBars) {
      this.recentCandles = this.recentCandles.slice(-config.sessionLookback - config.recentBufferExtraBars);
      this.initialHistoryPrefix = [];
    }

    // Calculate ATR
    this.atr = this._calcATR(priceHistory, config.atrPeriod);
    if (this.atr === 0) return this._emptySignal('Break/retest ATR is zero; no setup evaluated');

    // ─── PHASE 1: Update key levels ───
    this._updateKeyLevels(priceHistory);

    // ─── PHASE 2: Define NTZ ───
    this._updateNTZ(price);

    // ─── PHASE 3: Check if we're in NTZ (suppress signals) ───
    const inNTZ = this._isInNTZ(price);

    // ─── PHASE 4: Detect new break ───
    let noEntryReason;
    if (!this.activeBreak) {
      this._detectBreak(candle, priceHistory);
      noEntryReason = this.activeBreak
        ? `Waiting for a later retest of broken level ${this.activeBreak.level}`
        : 'No qualifying break of a key level';
    } else if (!this.battleZone) {
      // ─── PHASE 5: A later candle can retest an unexpired break ───
      const barsWaiting = this.barCount - this.activeBreak.breakBar;
      if (barsWaiting > config.maxRetestWait) {
        this._logSignal('RETEST_TIMEOUT', `No retest after ${barsWaiting} bars — break expired`);
        this._resetState();
        noEntryReason = `Retest wait expired after ${barsWaiting} bars`;
      } else {
        this._detectRetest(candle);
        noEntryReason = `Waiting for a later retest of broken level ${this.activeBreak.level}`;
      }
    }

    // ─── PHASE 6: Read Battle Zone price action ───
    let signal = this._emptySignal(this.battleZone
      ? `Battle zone requires ${config.minBattleCandles} candles before entry evaluation`
      : noEntryReason);

    if (this.battleZone) {
      this.battleZone.candles.push(candle);
      const battleCount = this.battleZone.candles.length;

      // Expire if too many candles without confirmation
      if (battleCount > config.maxBattleCandles) {
        this._logSignal('BATTLE_EXPIRED', `Battle zone expired after ${battleCount} candles`);
        this._resetState();
        return this._emptySignal(`Battle zone expired after ${battleCount} candles`);
      }

      // Check if level was invalidated (price closed back through decisively)
      if (this._isInvalidated(candle)) {
        this._logSignal('INVALIDATED', `Level ${this.battleZone.level.toFixed(2)} reclaimed — setup dead`);
        this._resetState();
        return this._emptySignal('Battle-zone level was reclaimed; setup invalidated');
      }

      // Need minimum candles before we look for entry
      if (emitEntries && battleCount >= config.minBattleCandles) {
        signal = this._readBattleZone(candle, priceHistory);
      }
    }

    // ─── NTZ OVERRIDE: suppress if signal would fire inside NTZ ───
    if (inNTZ && signal.direction !== 'neutral') {
      this._logSignal('NTZ_SUPPRESSED', `Signal suppressed — inside No Trade Zone`);
      return this._emptySignal('Confirmed entry is inside the no-trade zone');
    }

    return signal.direction === 'neutral'
      ? this._emptySignal(emitEntries ? signal.reason : 'Break/retest entries disabled; setup state observed')
      : signal;
  }

  _restoreMissingObservations(priceHistory, config) {
    if (!this.recentCandles.length) return priceHistory;
    const observed = new Set(this.recentCandles.map(t));
    const available = new Map([...this.initialHistoryPrefix, ...this.recentCandles].map(row => [t(row), row]));
    for (const row of priceHistory) available.set(t(row), row);
    const history = [...available.values()].sort((left, right) => t(left) - t(right));
    const completeObservedPrefix = this.barCount === this.recentCandles.length;
    const firstIndex = completeObservedPrefix ? config.minimumHistoryBars - 1
      : history.findIndex(row => t(row) === t(this.recentCandles[0]));
    const firstBar = completeObservedPrefix ? 1 : this.barCount - this.recentCandles.length + 1;
    const missingIndex = history.findIndex((row, index) => index >= firstIndex
      && t(row) <= this.lastCandleTime && !observed.has(t(row)));
    if (missingIndex === -1) return priceHistory;

    // Revisit only the affected setup. A real entry, expiry or invalidation
    // remains a completed lifecycle boundary, even when older bars arrive late.
    const affectedTime = this.activeBreakTime === null ? t(history[missingIndex])
      : Math.min(t(history[missingIndex]), this.activeBreakTime);
    const replayIndex = history.findIndex((row, index) => index >= firstIndex
      && t(row) >= affectedTime
      && (this.lastSetupResetTime === null || t(row) > this.lastSetupResetTime));
    this.barCount = firstBar + replayIndex - firstIndex - 1;
    this.lastCandleTime = replayIndex > 0 ? t(history[replayIndex - 1]) : null;
    this.recentCandles = history.slice(firstIndex, replayIndex)
      .slice(-config.sessionLookback - config.recentBufferExtraBars);
    this.activeBreak = null;
    this.activeBreakTime = null;
    this.battleZone = null;

    // Key levels refresh on the configured observation count. Restore the
    // preceding refresh from its own prefix, not from the newest candle.
    this.keyLevels = [];
    const refreshBar = this.barCount < config.keyLevelRefreshBars ? 1
      : this.barCount - this.barCount % config.keyLevelRefreshBars;
    const refreshIndex = firstIndex + refreshBar - firstBar;
    if (this.barCount > 0 && refreshIndex >= 0) {
      this._updateKeyLevels(history.slice(0, refreshIndex + 1));
    }
    return history;
  }

  // ═══════════════════════════════════════════════════════════════
  //  KEY LEVEL DETECTION
  // ═══════════════════════════════════════════════════════════════

  _updateKeyLevels(priceHistory) {
    const config = this.configProvider();
    if (this.barCount % config.keyLevelRefreshBars !== 0 && this.keyLevels.length > 0) return;

    // The newest candle is being tested for a break, so its OHLC must not
    // create or confirm the prior levels against which that break is measured.
    const candles = priceHistory.slice(-config.sessionLookback - 1, -1);
    if (candles.length < config.minimumLevelHistoryBars) return;

    // Find swing highs and lows
    const swings = [];
    for (let i = config.swingLookback; i < candles.length - config.swingLookback; i++) {
      const cHigh = h(candles[i]);
      const cLow = l(candles[i]);

      let isSwingHigh = true;
      let isSwingLow = true;

      for (let j = 1; j <= config.swingLookback; j++) {
        if (h(candles[i - j]) >= cHigh || h(candles[i + j]) >= cHigh) isSwingHigh = false;
        if (l(candles[i - j]) <= cLow || l(candles[i + j]) <= cLow) isSwingLow = false;
      }

      if (isSwingHigh) swings.push({ price: cHigh, type: 'high', bar: i });
      if (isSwingLow) swings.push({ price: cLow, type: 'low', bar: i });
    }

    // Group swings into zones
    const levels = [];
    const used = new Set();

    for (let i = 0; i < swings.length; i++) {
      if (used.has(i)) continue;

      const zone = { price: swings[i].price, type: swings[i].type, tests: 1, bars: [swings[i].bar] };
      const zoneTolerance = swings[i].price * (config.srZonePct / 100);

      for (let j = i + 1; j < swings.length; j++) {
        if (used.has(j)) continue;
        if (Math.abs(swings[j].price - zone.price) <= zoneTolerance) {
          zone.tests++;
          zone.price = (zone.price * (zone.tests - 1) + swings[j].price) / zone.tests; // running avg
          zone.bars.push(swings[j].bar);
          used.add(j);
        }
      }
      used.add(i);

      if (zone.tests >= config.minLevelTests) {
        levels.push(zone);
      }
    }

    // Also add session high/low as key levels (always relevant)
    const sessionHigh = Math.max(...candles.map(cd => h(cd)));
    const sessionLow = Math.min(...candles.map(cd => l(cd)));

    // Check if session high/low already covered by a zone
    const highCovered = levels.some(lv => Math.abs(lv.price - sessionHigh) / sessionHigh < config.srZonePct / 100);
    const lowCovered = levels.some(lv => Math.abs(lv.price - sessionLow) / sessionLow < config.srZonePct / 100);

    if (!highCovered) levels.push({ price: sessionHigh, type: 'high', tests: 1, source: 'session_high' });
    if (!lowCovered) levels.push({ price: sessionLow, type: 'low', tests: 1, source: 'session_low' });

    // Sort by proximity to current price (most relevant first)
    const currentPrice = c(priceHistory[priceHistory.length - 1]);
    levels.sort((a, b) => Math.abs(a.price - currentPrice) - Math.abs(b.price - currentPrice));

    this.keyLevels = levels.slice(0, config.maxKeyLevels);
  }

  // ═══════════════════════════════════════════════════════════════
  //  NO TRADE ZONE
  // ═══════════════════════════════════════════════════════════════

  _updateNTZ(price) {
    const config = this.configProvider();
    if (this.keyLevels.length < 2) {
      this.ntz = null;
      return;
    }

    // Find nearest level above and below current price
    let upper = null;
    let lower = null;

    for (const level of this.keyLevels) {
      if (level.price > price && (!upper || level.price < upper.price)) {
        upper = level;
      }
      if (level.price < price && (!lower || level.price > lower.price)) {
        lower = level;
      }
    }

    if (upper && lower) {
      const rangePct = ((upper.price - lower.price) / lower.price) * 100;
      if (rangePct <= config.ntzMaxRangePct) {
        this.ntz = { upper: upper.price, lower: lower.price, rangePct };
      } else {
        this.ntz = null; // Range too wide to be NTZ
      }
    } else {
      this.ntz = null;
    }
  }

  _isInNTZ(price) {
    if (!this.ntz) return false;
    return price > this.ntz.lower && price < this.ntz.upper;
  }

  // ═══════════════════════════════════════════════════════════════
  //  BREAK DETECTION
  // ═══════════════════════════════════════════════════════════════

  _detectBreak(candle, priceHistory) {
    const config = this.configProvider();
    const price = c(candle);
    const candleOpen = o(candle);
    const body = Math.abs(price - candleOpen);

    // Need a candle with decent body (not a doji)
    if (body < this.atr * config.minBreakerBodyRatio) return;

    for (const level of this.keyLevels) {
      const breakThreshold = level.price * (config.breakConfirmPct / 100);

      // BULLISH BREAK: price closes above a resistance level
      if (price > level.price + breakThreshold && candleOpen < level.price) {
        // Candle opened below, closed above = breaker candle
        this.activeBreak = {
          level: level.price,
          direction: 'bullish',
          breakBar: this.barCount,
          breakoutHigh: h(candle),
          levelTests: level.tests,
          source: level.source || 'sr_zone',
        };
        this.activeBreakTime = t(candle);
        this._logSignal('BREAK_BULLISH', `Broke above ${level.price.toFixed(2)} (${level.tests}x tested)`);
        return;
      }

      // BEARISH BREAK: price closes below a support level
      if (price < level.price - breakThreshold && candleOpen > level.price) {
        this.activeBreak = {
          level: level.price,
          direction: 'bearish',
          breakBar: this.barCount,
          breakoutLow: l(candle),
          levelTests: level.tests,
          source: level.source || 'sr_zone',
        };
        this.activeBreakTime = t(candle);
        this._logSignal('BREAK_BEARISH', `Broke below ${level.price.toFixed(2)} (${level.tests}x tested)`);
        return;
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════
  //  RETEST DETECTION (Battle Zone Entry)
  // ═══════════════════════════════════════════════════════════════

  _detectRetest(candle) {
    const config = this.configProvider();
    if (!this.activeBreak) return;

    const price = c(candle);
    const level = this.activeBreak.level;
    const retestZone = level * (config.retestZonePct / 100);

    if (this.activeBreak.direction === 'bullish') {
      // For bullish: retest = price pulls back DOWN to the broken level
      // Price should still be above or near the level
      if (Math.abs(price - level) <= retestZone || l(candle) <= level + retestZone) {
        this.battleZone = {
          enteredBar: this.barCount,
          candles: [], // _update appends this retest once, like each later candle.
          level: level,
          direction: 'bullish',
          breakoutHigh: this.activeBreak.breakoutHigh,
          flagHigh: h(candle),
          flagLow: l(candle),
        };
        this._logSignal('RETEST_BULLISH', `Price returned to ${level.toFixed(2)} — entering Battle Zone`);
      }
    } else {
      // For bearish: retest = price rallies back UP to the broken level
      if (Math.abs(price - level) <= retestZone || h(candle) >= level - retestZone) {
        this.battleZone = {
          enteredBar: this.barCount,
          candles: [], // _update appends this retest once, like each later candle.
          level: level,
          direction: 'bearish',
          breakoutLow: this.activeBreak.breakoutLow,
          flagHigh: h(candle),
          flagLow: l(candle),
        };
        this._logSignal('RETEST_BEARISH', `Price returned to ${level.toFixed(2)} — entering Battle Zone`);
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════
  //  BATTLE ZONE READING
  // ═══════════════════════════════════════════════════════════════

  _readBattleZone(candle, priceHistory) {
    const config = this.configProvider();
    const exitConfig = this.exitConfigProvider();
    const bz = this.battleZone;
    if (!bz) return this._emptySignal('No active battle zone');

    const price = c(candle);
    const candleOpen = o(candle);
    const candleHigh = h(candle);
    const candleLow = l(candle);
    const body = Math.abs(price - candleOpen);
    const isBullishCandle = price > candleOpen;
    const isBearishCandle = price < candleOpen;

    // Compare this close with the preceding battle range. The current candle
    // is already the final list entry, but cannot define its own flag breakout.
    for (const cd of bz.candles.slice(0, -1)) {
      if (h(cd) > bz.flagHigh) bz.flagHigh = h(cd);
      if (l(cd) < bz.flagLow) bz.flagLow = l(cd);
    }
    const precedingFlagHigh = bz.flagHigh;
    const precedingFlagLow = bz.flagLow;
    // Keep the confirmation candle's wick in the structural stop geometry.
    bz.flagHigh = Math.max(bz.flagHigh, candleHigh);
    bz.flagLow = Math.min(bz.flagLow, candleLow);

    // ─── BULLISH ENTRY: Break & Retest Long ───
    if (bz.direction === 'bullish') {
      // Check for defending wicks: lows dip near/below level but close above
      const defendingWicks = bz.candles.filter(cd => {
        return l(cd) <= bz.level * (1 + config.wickProximityFraction) && c(cd) > bz.level;
      }).length;

      // Check for engulfing / strong bullish candle breaking flag
      const isEngulfing = this._isBullishEngulfing(candle, bz.candles);
      const isStrongBullish = isBullishCandle && body > this.atr * config.strongCandleAtrMultiplier;
      const breaksFlagHigh = price > precedingFlagHigh && isBullishCandle;

      // ENTRY CONDITION: Defending wicks + bullish confirmation + flag break
      if ((isEngulfing || isStrongBullish) && (breaksFlagHigh || defendingWicks >= config.minimumDefendingWicks)) {
        const stopLoss = Math.min(bz.level, bz.flagLow) - (this.atr * exitConfig.stopBufferAtrMultiplier);
        const risk = price - stopLoss;
        const takeProfit = price + (risk * exitConfig.rewardRiskRatio);
        const pt2 = bz.breakoutHigh || (price + risk * config.secondaryTargetRiskMultiplier);
        if (!hasValidExitGeometry('buy', price, stopLoss, takeProfit)) {
          this._logSignal('INVALID_EXIT_GEOMETRY', `Long setup produced invalid exits: entry=${price}, stop=${stopLoss}, target=${takeProfit}`);
          this._resetState();
          return this._emptySignal('Long break/retest exit geometry is invalid');
        }

        // Confidence based on quality
        let confidence = config.baseConfidence;
        confidence += Math.min(config.wickConfidenceMax, defendingWicks * config.wickConfidencePerCount);
        confidence += isEngulfing ? config.engulfingConfidenceBoost : config.strongCandleConfidenceBoost;
        confidence += Math.min(
          config.battleConfidenceMax,
          (bz.candles.length - config.battleConfidenceOffsetBars) * config.battleConfidencePerBar
        );
        confidence += Math.min(
          config.levelTestConfidenceMax,
          (this.activeBreak?.levelTests || 1) * config.levelTestConfidencePerCount
        );
        confidence = Math.min(config.maxConfidence, confidence);

        const reason = `BREAK_RETEST LONG: Broke ${bz.level.toFixed(0)}, retested ${bz.candles.length} bars, ` +
          `${defendingWicks} defending wicks, ${isEngulfing ? 'engulfing' : 'strong_bullish'}, ` +
          `S/R tested ${this.activeBreak?.levelTests || '?'}x`;

        this._logSignal('ENTRY_LONG', reason);
        this._resetState();

        return {
          direction: 'buy',
          confidence,
          reason,
          stopLoss,
          takeProfit,
          pt2,
          overrideLevels: { stopLoss, takeProfit, pt2 },
          riskReward: risk > 0 ? (takeProfit - price) / risk : 0,
          entryType: 'break_retest_long',
          levelPrice: bz.level,
          battleCandles: bz.candles.length,
          defendingWicks,
        };
      }
    }

    // ─── BEARISH ENTRY: Break & Retest Short ───
    if (bz.direction === 'bearish') {
      // Check for rejection wicks: highs poke near/above level but close below
      const rejectionWicks = bz.candles.filter(cd => {
        return h(cd) >= bz.level * (1 - config.wickProximityFraction) && c(cd) < bz.level;
      }).length;

      // Check for engulfing / strong bearish candle breaking flag
      const isEngulfing = this._isBearishEngulfing(candle, bz.candles);
      const isStrongBearish = isBearishCandle && body > this.atr * config.strongCandleAtrMultiplier;
      const breaksFlagLow = price < precedingFlagLow && isBearishCandle;

      // ENTRY CONDITION: Rejection wicks + bearish confirmation + flag break
      if ((isEngulfing || isStrongBearish) && (breaksFlagLow || rejectionWicks >= config.minimumDefendingWicks)) {
        const stopLoss = Math.max(bz.level, bz.flagHigh) + (this.atr * exitConfig.stopBufferAtrMultiplier);
        const risk = stopLoss - price;
        const takeProfit = price - (risk * exitConfig.rewardRiskRatio);
        const pt2 = bz.breakoutLow || (price - risk * config.secondaryTargetRiskMultiplier);
        if (!hasValidExitGeometry('sell', price, stopLoss, takeProfit)) {
          this._logSignal('INVALID_EXIT_GEOMETRY', `Short setup produced invalid exits: entry=${price}, stop=${stopLoss}, target=${takeProfit}`);
          this._resetState();
          return this._emptySignal('Short break/retest exit geometry is invalid');
        }

        let confidence = config.baseConfidence;
        confidence += Math.min(config.wickConfidenceMax, rejectionWicks * config.wickConfidencePerCount);
        confidence += isEngulfing ? config.engulfingConfidenceBoost : config.strongCandleConfidenceBoost;
        confidence += Math.min(
          config.battleConfidenceMax,
          (bz.candles.length - config.battleConfidenceOffsetBars) * config.battleConfidencePerBar
        );
        confidence += Math.min(
          config.levelTestConfidenceMax,
          (this.activeBreak?.levelTests || 1) * config.levelTestConfidencePerCount
        );
        confidence = Math.min(config.maxConfidence, confidence);

        const reason = `BREAK_RETEST SHORT: Broke ${bz.level.toFixed(0)}, retested ${bz.candles.length} bars, ` +
          `${rejectionWicks} rejection wicks, ${isEngulfing ? 'engulfing' : 'strong_bearish'}, ` +
          `S/R tested ${this.activeBreak?.levelTests || '?'}x`;

        this._logSignal('ENTRY_SHORT', reason);
        this._resetState();

        return {
          direction: 'sell',
          confidence,
          reason,
          stopLoss,
          takeProfit,
          pt2,
          overrideLevels: { stopLoss, takeProfit, pt2 },
          riskReward: risk > 0 ? (price - takeProfit) / risk : 0,
          entryType: 'break_retest_short',
          levelPrice: bz.level,
          battleCandles: bz.candles.length,
          rejectionWicks,
        };
      }
    }

    return this._emptySignal(`Battle-zone ${bz.direction} candle lacks entry confirmation or defending-wick/flag-break qualification`);
  }

  // ═══════════════════════════════════════════════════════════════
  //  INVALIDATION
  // ═══════════════════════════════════════════════════════════════

  _isInvalidated(candle) {
    const config = this.configProvider();
    if (!this.battleZone) return false;
    const price = c(candle);
    const level = this.battleZone.level;
    const invalidateThreshold = level * (
      config.breakConfirmPct * config.invalidationThresholdMultiplier / 100
    );

    if (this.battleZone.direction === 'bullish') {
      // Invalidated if price closes decisively BELOW the level
      return price < level - invalidateThreshold;
    } else {
      // Invalidated if price closes decisively ABOVE the level
      return price > level + invalidateThreshold;
    }
  }

  // ═══════════════════════════════════════════════════════════════
  //  CANDLE PATTERN HELPERS
  // ═══════════════════════════════════════════════════════════════

  _isBullishEngulfing(candle, previousCandles) {
    if (previousCandles.length < 2) return false;
    const prev = previousCandles[previousCandles.length - 2];
    if (!prev) return false;

    const currClose = c(candle);
    const currOpen = o(candle);
    const prevClose = c(prev);
    const prevOpen = o(prev);

    // Current candle is bullish
    if (currClose <= currOpen) return false;
    // Previous candle was bearish (or small)
    if (prevClose > prevOpen) return false;
    // Current body engulfs previous body
    return currClose > prevOpen && currOpen < prevClose;
  }

  _isBearishEngulfing(candle, previousCandles) {
    if (previousCandles.length < 2) return false;
    const prev = previousCandles[previousCandles.length - 2];
    if (!prev) return false;

    const currClose = c(candle);
    const currOpen = o(candle);
    const prevClose = c(prev);
    const prevOpen = o(prev);

    // Current candle is bearish
    if (currClose >= currOpen) return false;
    // Previous candle was bullish (or small)
    if (prevClose < prevOpen) return false;
    // Current body engulfs previous body
    return currClose < prevOpen && currOpen > prevClose;
  }

  // ═══════════════════════════════════════════════════════════════
  //  UTILITIES
  // ═══════════════════════════════════════════════════════════════

  _calcATR(priceHistory, period) {
    if (priceHistory.length < period + 1) return 0;
    const recent = priceHistory.slice(-period - 1);
    let sum = 0;
    for (let i = 1; i < recent.length; i++) {
      const tr = Math.max(
        h(recent[i]) - l(recent[i]),
        Math.abs(h(recent[i]) - c(recent[i - 1])),
        Math.abs(l(recent[i]) - c(recent[i - 1]))
      );
      sum += tr;
    }
    return sum / period;
  }

  _resetState() {
    if (this.lastSetupResetTime === null || this.lastCandleTime > this.lastSetupResetTime) {
      this.lastSetupResetTime = this.lastCandleTime;
    }
    this.activeBreak = null;
    this.activeBreakTime = null;
    this.battleZone = null;
  }

  _logSignal(type, msg) {
    const entry = { bar: this.barCount, type, msg, ts: Date.now() };
    this.signalLog.push(entry);
    if (this.signalLog.length > 30) this.signalLog = this.signalLog.slice(-30);
    console.log(`[BreakRetest] Bar ${this.barCount}: ${type} - ${msg}`);
  }

  _emptySignal(reason) {
    return {
      direction: 'neutral',
      confidence: 0,
      reason,
      stopLoss: null,
      takeProfit: null,
      entryType: null,
      ntz: this.ntz,
      activeBreak: this.activeBreak ? {
        level: this.activeBreak.level,
        direction: this.activeBreak.direction,
        barsWaiting: this.barCount - (this.activeBreak?.breakBar || 0),
      } : null,
      battleZone: this.battleZone ? {
        level: this.battleZone.level,
        candles: this.battleZone.candles.length,
        direction: this.battleZone.direction,
      } : null,
      keyLevels: this.keyLevels.slice(0, 5).map(lv => ({
        price: lv.price,
        tests: lv.tests,
        type: lv.type,
      })),
    };
  }

  /**
   * Get current state for dashboard/debugging
   */
  getState() {
    return {
      barCount: this.barCount,
      keyLevels: this.keyLevels,
      ntz: this.ntz,
      activeBreak: this.activeBreak,
      battleZone: this.battleZone ? {
        level: this.battleZone.level,
        direction: this.battleZone.direction,
        candleCount: this.battleZone.candles.length,
      } : null,
      recentSignals: this.signalLog.slice(-5),
    };
  }
}

module.exports = BreakAndRetest;
