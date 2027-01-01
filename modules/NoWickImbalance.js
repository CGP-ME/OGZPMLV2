/**
 * NoWickImbalance.js — 100% Mechanical Wickless Candle Strategy
 *
 * Edge: Wickless candles represent price imbalances where institutional
 * order flow moved so aggressively that no pullback occurred within the
 * candle. The market seeks to fill these imbalances — price retraces to
 * the NoWick level with high probability.
 *
 * Rules (zero discretion):
 *   - Bullish NoWick: green candle with no entry-side bottom wick
 *   - Bearish NoWick: red candle with no entry-side top wick
 *   - Only trade WITH the trend (15m structure: HH/HL = buy, LH/LL = sell)
 *   - Entry: tap or rejection mode, owned by required config
 *   - Validity: maxCandleAge candles after formation
 *   - SL: structural stop beyond recent extreme plus ATR buffer
 *   - TP: configured RR from structural stop distance
 *   - News/session/FVG filters: deferred to shared context services
 *   - Color rule: green = buy only, red = sell only
 *
 * Source: xGhozt Wickless Candles concept + Trey's imbalance thesis
 * Designed for OGZPrime StrategyOrchestrator registration
 *
 * @module modules/NoWickImbalance
 */

const { t } = require('../core/CandleHelper');
const ENTRY_MODES = new Set(['tap', 'rejection']);

const REQUIRED_NUMERIC_KEYS = [
  'maxCandleAge',
  'swingLookback',
  'minBodyPercent',
  'entrySideWickMaxPct',
  'swingExtremeLookback',
  'almostTouchPct',
  'confidence',
];

const REQUIRED_INTEGER_KEYS = [
  'maxCandleAge',
  'swingLookback',
  'swingExtremeLookback',
];

function readConfig(config) {
  const cfg = config;
  const missingNumeric = REQUIRED_NUMERIC_KEYS.filter(key => !Number.isFinite(Number(cfg[key])));
  if (missingNumeric.length > 0) {
    throw new Error(`[NoWickImbalance] missing finite config key(s): ${missingNumeric.join(', ')}`);
  }
  for (const key of REQUIRED_INTEGER_KEYS) {
    if (!Number.isInteger(Number(cfg[key])) || Number(cfg[key]) <= 0) {
      throw new Error(`[NoWickImbalance] ${key} must be a positive integer (got ${cfg[key]})`);
    }
  }
  if (!ENTRY_MODES.has(cfg.entryMode)) {
    throw new Error(`[NoWickImbalance] entryMode must be tap or rejection (got ${cfg.entryMode})`);
  }
  for (const key of ['entrySideWickMaxPct', 'almostTouchPct']) {
    const value = Number(cfg[key]);
    if (value < 0 || value > 100) {
      throw new Error(`[NoWickImbalance] ${key} must be 0..100 (got ${cfg[key]})`);
    }
  }
  for (const key of ['minBodyPercent', 'confidence']) {
    const value = Number(cfg[key]);
    if (value < 0 || value > 1) {
      throw new Error(`[NoWickImbalance] ${key} must be 0..1 (got ${cfg[key]})`);
    }
  }
  const {
    confidence: _confidence,
    maxCandleAge: _maxCandleAge,
    swingLookback: _swingLookback,
    minBodyPercent: _minBodyPercent,
    entrySideWickMaxPct: _entrySideWickMaxPct,
    swingExtremeLookback: _swingExtremeLookback,
    almostTouchPct: _almostTouchPct,
    entryMode: _entryMode,
    ...normalizedConfig
  } = cfg;
  return {
    ...normalizedConfig,
    debug: cfg.debug === true,
  };
}

function readExitConfig(config) {
  const cfg = config;
  const missing = ['stopLookbackBars', 'stopBufferAtr', 'targetRR']
    .filter(key => !Number.isFinite(Number(cfg[key])));
  if (missing.length > 0) throw new Error(`[NoWickImbalance] missing finite exit config key(s): ${missing.join(', ')}`);
  if (!Number.isInteger(Number(cfg.stopLookbackBars)) || Number(cfg.stopLookbackBars) <= 0) throw new Error(`[NoWickImbalance] stopLookbackBars must be a positive integer (got ${cfg.stopLookbackBars})`);
  if (Number(cfg.stopBufferAtr) < 0) throw new Error(`[NoWickImbalance] stopBufferAtr must be non-negative (got ${cfg.stopBufferAtr})`);
  if (Number(cfg.targetRR) <= 0) throw new Error(`[NoWickImbalance] targetRR must be positive (got ${cfg.targetRR})`);
  return Object.freeze({ stopLookbackBars: Number(cfg.stopLookbackBars), stopBufferAtr: Number(cfg.stopBufferAtr), targetRR: Number(cfg.targetRR) });
}

class NoWickImbalance {
  constructor(config, confidenceProvider, detectionConfigProvider, exitConfigProvider) {
    this.name = 'NoWickImbalance';
    this.confidenceProvider = confidenceProvider;
    this.detectionConfigProvider = detectionConfigProvider;
    this.exitConfigProvider = exitConfigProvider;
    this.cfg = Object.freeze(readConfig(config));
    readExitConfig(this.exitConfigProvider());

    // Active NoWick levels waiting for retrace tap, isolated by symbol+timeframe.
    // Each scope entry: { pendingLevels, invalidatedLevels, candleCount }.
    this.scopedState = new Map();

    this.DEBUG = this.cfg.debug;
  }

  /**
   * Detect if a candle is a NoWick imbalance candle.
   *
   * Bullish NoWick: green candle, entry-side bottom wick within config
   *   → buyers dominated from open, never let price drop
   *   → the LOW (= open) becomes a support level the market wants to retest
   *
   * Bearish NoWick: red candle, entry-side top wick within config
   *   → sellers dominated from open, never let price rise
   *   → the HIGH (= open) becomes a resistance level the market wants to retest
   *
   * @param {Object} candle - { o, h, l, c, v, t }
   * @returns {Object|null} - { type: 'bullish'|'bearish', level: number } or null
   */
  _detectNoWick(candle) {
    if (!candle || typeof candle.o !== 'number') return null;

    const detectionConfig = this.detectionConfigProvider();
    const isBullish = candle.c > candle.o;  // green candle
    const isBearish = candle.c < candle.o;  // red candle

    // Filter tiny-body candles (dojis) — not real imbalances
    const bodySize = Math.abs(candle.c - candle.o);
    const totalRange = candle.h - candle.l;
    if (totalRange <= 0) return null;
    if ((bodySize / totalRange) < detectionConfig.minBodyPercent) return null;

    const bottomWickPct = Math.max(0, candle.o - candle.l) / totalRange * 100;
    const topWickPct = Math.max(0, candle.h - candle.o) / totalRange * 100;

    // Bullish: no bottom wick from open side
    if (isBullish && bottomWickPct <= detectionConfig.entrySideWickMaxPct) {
      return {
        type: 'bullish',
        level: candle.l,  // bottom of the candle — where buyers stepped in
        candleHigh: candle.h,
        candleLow: candle.l,
        entrySideWickPct: bottomWickPct,
        body: bodySize,
        timestamp: candle.t
      };
    }

    // Bearish: no top wick from open side
    if (isBearish && topWickPct <= detectionConfig.entrySideWickMaxPct) {
      return {
        type: 'bearish',
        level: candle.h,  // top of the candle — where sellers stepped in
        candleHigh: candle.h,
        candleLow: candle.l,
        entrySideWickPct: topWickPct,
        body: bodySize,
        timestamp: candle.t
      };
    }

    return null;
  }

  /**
   * Determine trend from swing structure on 15m candles.
   *
   * Uptrend: at least 2 consecutive higher lows AND higher highs
   * Downtrend: at least 2 consecutive lower highs AND lower lows
   * Otherwise: no trend (no trade)
   *
   * @param {Array} candles - recent candle history (15m)
   * @returns {'uptrend'|'downtrend'|'none'}
   */
  _detectTrend(candles) {
    const detectionConfig = this.detectionConfigProvider();
    if (!candles || candles.length < detectionConfig.swingLookback) return 'none';

    const recent = candles.slice(-detectionConfig.swingLookback);

    // Find swing highs and swing lows (simple: local max/min over 3 candles)
    const swingHighs = [];
    const swingLows = [];

    for (let i = 1; i < recent.length - 1; i++) {
      // Swing high: higher than both neighbors
      if (recent[i].h > recent[i - 1].h && recent[i].h > recent[i + 1].h) {
        swingHighs.push({ price: recent[i].h, index: i });
      }
      // Swing low: lower than both neighbors
      if (recent[i].l < recent[i - 1].l && recent[i].l < recent[i + 1].l) {
        swingLows.push({ price: recent[i].l, index: i });
      }
    }

    if (swingHighs.length < 2 || swingLows.length < 2) return 'none';

    // Check last 2 swing points for structure
    const lastSH = swingHighs.slice(-2);
    const lastSL = swingLows.slice(-2);

    const higherHighs = lastSH[1].price > lastSH[0].price;
    const higherLows = lastSL[1].price > lastSL[0].price;
    const lowerHighs = lastSH[1].price < lastSH[0].price;
    const lowerLows = lastSL[1].price < lastSL[0].price;

    if (higherHighs && higherLows) return 'uptrend';
    if (lowerHighs && lowerLows) return 'downtrend';

    return 'none';
  }

  /**
   * Main evaluation — called by StrategyOrchestrator on each candle.
   *
   * Two-phase logic:
   *   Phase 1: Scan current candle for new NoWick formation → add to pending
   *   Phase 2: Check if current price taps any pending NoWick level → signal
   *
   * @param {Object} ctx - { candles, indicators, regime }
   *   candles: array of recent 15m candles
   *   indicators: { atr, rsi, ... }
   * @returns {Object|null} - { direction, confidence, reason, overrideLevels } or null
   */
  evaluate(ctx) { return this._evaluate(ctx, true); }

  observe(ctx) { return this._evaluate(ctx, false); }

  _noEntry(reason, emitEntries) {
    return emitEntries ? { evaluation: { status: 'no_signal', reason } } : null;
  }

  _evaluate(ctx, emitEntries, observeHistory = true) {
    const candles = ctx.priceHistory;
    const indicators = ctx.indicators;
    const detectionConfig = this.detectionConfigProvider();
    if (!candles || candles.length < detectionConfig.swingLookback) return this._noEntry(`NoWick history requires ${detectionConfig.swingLookback} candles; received ${candles?.length || 0}`, emitEntries);

    const currentCandle = candles[candles.length - 1];
    const scopeKey = this._resolveScopeKey(ctx, currentCandle);
    const state = this._getScopeState(scopeKey);
    const currentPrice = currentCandle.c;
    const atr = indicators?.atr;
    if (!Number.isFinite(currentPrice) || currentPrice <= 0) return this._noEntry('NoWick candle close is not a finite positive price', emitEntries);

    const candleTime = t(currentCandle);
    if (observeHistory) {
      const restored = candles.some(prior => t(prior) < state.historyObservedThrough
        && !state.historyTimes.has(t(prior)));
      if (restored) {
        // Only formations within their existing lifetime can still be pending.
        // Re-observe that suffix, retaining actual consumption by formation id.
        const first = Math.max(detectionConfig.swingLookback - 1,
          candles.length - 1 - detectionConfig.maxCandleAge);
        const counts = new Map(state.historyObservationCounts);
        const addedTimes = [];
        for (let index = detectionConfig.swingLookback - 1; index < candles.length - 1; index++) {
          const priorTime = t(candles[index]);
          if (!counts.has(priorTime)) {
            counts.set(priorTime, 1);
            state.historyObservationCounts.set(priorTime, 1);
            addedTimes.push(priorTime);
          }
        }
        let replayCount = 0;
        for (let index = first; index < candles.length; index++) {
          replayCount += Math.min(counts.get(t(candles[index])) || 0, detectionConfig.maxCandleAge + 1);
        }
        state.candleCount += addedTimes.length - replayCount;
        const firstReplayTime = t(candles[first]);
        // A short supplied window may not contain an older formation's trend
        // prefix. Keep that already observed formation and advance its age.
        state.pendingLevels = state.pendingLevels.filter(level => level.timestamp < firstReplayTime);
        for (const level of state.pendingLevels) {
          level.formationCount += addedTimes.filter(time => time <= level.timestamp).length;
        }
        state.invalidatedLevels = state.invalidatedLevels.filter(level => level.timestamp < firstReplayTime);
        for (let index = first; index < candles.length; index++) {
          const priorTime = t(candles[index]);
          const observed = counts.get(priorTime) || 0;
          const replay = Math.min(observed, detectionConfig.maxCandleAge + 1);
          state.historyObservationCounts.set(priorTime, observed - replay);
          for (let count = 0; count < replay; count++) {
            this._evaluate({ ...ctx, priceHistory: candles.slice(0, index + 1) }, false, false);
          }
        }
      } else {
        // Prior bars observe setup state; only the requested current bar enters.
        for (let index = detectionConfig.swingLookback - 1; index < candles.length - 1; index++) {
          const priorTime = t(candles[index]);
          if (priorTime < candleTime && (state.historyObservedThrough === null || priorTime > state.historyObservedThrough)) {
            this._evaluate({ ...ctx, priceHistory: candles.slice(0, index + 1) }, false, false);
          }
        }
      }
      state.historyTimes = new Set(candles.map(t));
      for (const time of state.historyObservationCounts.keys()) {
        if (time < t(candles[0])) state.historyObservationCounts.delete(time);
      }
      const oldestFormationTime = t(candles[Math.max(0, candles.length - 1 - detectionConfig.maxCandleAge)]);
      for (const [id, formation] of state.retiredLevels) {
        if (formation.timestamp < oldestFormationTime
          || state.candleCount - formation.formationCount > detectionConfig.maxCandleAge) state.retiredLevels.delete(id);
      }
    }
    if (state.historyObservedThrough === null || candleTime > state.historyObservedThrough) state.historyObservedThrough = candleTime;
    const observationNumber = (state.historyObservationCounts.get(candleTime) || 0) + 1;
    state.historyObservationCounts.set(candleTime, observationNumber);
    state.candleCount++;
    const noEntryReasons = [];
    this._expireState(state);

    // ─── Phase 1: Detect new NoWick candle formations ───
    const nowick = this._detectNoWick(currentCandle);
    if (nowick) {
      const trend = this._detectTrend(candles);

      // Only add if NoWick aligns with trend
      // Bullish NoWick in uptrend = valid buy setup
      // Bearish NoWick in downtrend = valid sell setup
      const aligned =
        (nowick.type === 'bullish' && trend === 'uptrend') ||
        (nowick.type === 'bearish' && trend === 'downtrend');

      if (aligned && !this._isSwingExtremeFormation(nowick, candles)) {
        const pendingLevel = {
          observationId: `${candleTime}:${observationNumber}:${nowick.type}`,
          type: nowick.type,
          level: nowick.level,
          candleHigh: nowick.candleHigh,
          candleLow: nowick.candleLow,
          entrySideWickPct: nowick.entrySideWickPct,
          body: nowick.body,
          formationCount: state.candleCount,
          trend: trend,
          timestamp: nowick.timestamp
        };
        const retired = state.retiredLevels.get(pendingLevel.observationId);
        if (retired) retired.formationCount = pendingLevel.formationCount;
        else state.pendingLevels.push(pendingLevel);

        if (this.DEBUG) {
          console.log(`[NoWick] NEW ${nowick.type} imbalance @ ${nowick.level.toFixed(2)} | trend=${trend} | age=0`);
        }
      } else {
        noEntryReasons.push(aligned
          ? 'Current NoWick formation is at a swing extreme'
          : `Current ${nowick.type} NoWick formation does not align with ${trend} trend`);
      }
    } else {
      noEntryReasons.push('No qualifying NoWick formation on the current candle');
    }

    // ─── Phase 2: Check if current price taps any pending level ───
    for (let i = state.pendingLevels.length - 1; i >= 0; i--) {
      const level = state.pendingLevels[i];
      const age = state.candleCount - level.formationCount;
      if (age <= 0) {
        noEntryReasons.push(`New ${level.type} level ${level.level} must wait for a later candle`);
        continue;
      }

      const touch = this._getTouchState(level, currentCandle);
      if (!touch.touched) {
        if (this._isAlmostTouch(level, currentCandle)) {
          this._invalidatePendingLevel(state, i, 'almost_touch_reversal', currentCandle);
          noEntryReasons.push(`${level.type} level ${level.level} invalidated by an almost-touch reversal`);
        } else {
          noEntryReasons.push(`Price has not touched pending ${level.type} level ${level.level}`);
        }
        continue;
      }
      if (this.detectionConfigProvider().entryMode === 'rejection' && !touch.rejected) {
        this._invalidatePendingLevel(state, i, 'touch_without_rejection', currentCandle);
        noEntryReasons.push(`${level.type} level ${level.level} touched without the configured rejection`);
        continue;
      }

      // ─── TAPPED — generate signal ───

      // Re-verify trend is still valid at time of entry
      const currentTrend = this._detectTrend(candles);
      if (level.type === 'bullish' && currentTrend !== 'uptrend') {
        // Trend changed — invalidate this level
          state.pendingLevels.splice(i, 1);
          noEntryReasons.push(`Bullish level ${level.level} invalidated by ${currentTrend} trend`);
          if (this.DEBUG) console.log(`[NoWick] INVALIDATED bullish @ ${level.level.toFixed(2)} — trend shifted to ${currentTrend}`);
          continue;
        }
      if (level.type === 'bearish' && currentTrend !== 'downtrend') {
        state.pendingLevels.splice(i, 1);
        noEntryReasons.push(`Bearish level ${level.level} invalidated by ${currentTrend} trend`);
        if (this.DEBUG) console.log(`[NoWick] INVALIDATED bearish @ ${level.level.toFixed(2)} — trend shifted to ${currentTrend}`);
        continue;
      }

      if (!emitEntries) {
        noEntryReasons.push('NoWick entries disabled; touched level observed');
        continue;
      }

      const exit = this._computeStructuralExit(level.type, currentPrice, candles, atr);
      if (!exit) {
        state.retiredLevels.set(level.observationId, { timestamp: level.timestamp, formationCount: level.formationCount });
        state.pendingLevels.splice(i, 1);
        noEntryReasons.push(`${level.type} level ${level.level} has no valid structural exit`);
        if (this.DEBUG) console.log(`[NoWick] INVALIDATED ${level.type} @ ${level.level.toFixed(2)} — structural exit geometry invalid`);
        continue;
      }
      const { direction, stopLoss, takeProfit, structuralLevel, stopBuffer, risk, targetRR } = exit;

      // Sanity: SL must be a reasonable distance
      if (!Number.isFinite(takeProfit) || stopLoss <= 0 || takeProfit <= 0) {
        state.retiredLevels.set(level.observationId, { timestamp: level.timestamp, formationCount: level.formationCount });
        state.pendingLevels.splice(i, 1);
        noEntryReasons.push(`${level.type} level ${level.level} has invalid exit prices`);
        continue;
      }
      if (direction === 'buy' && !(stopLoss < currentPrice && takeProfit > currentPrice)) {
        state.retiredLevels.set(level.observationId, { timestamp: level.timestamp, formationCount: level.formationCount });
        state.pendingLevels.splice(i, 1);
        noEntryReasons.push(`Buy exit prices do not bracket entry ${currentPrice}`);
        continue;
      }
      if (direction === 'sell' && !(stopLoss > currentPrice && takeProfit < currentPrice)) {
        state.retiredLevels.set(level.observationId, { timestamp: level.timestamp, formationCount: level.formationCount });
        state.pendingLevels.splice(i, 1);
        noEntryReasons.push(`Sell exit prices do not bracket entry ${currentPrice}`);
        continue;
      }
      if (Math.abs(currentPrice - stopLoss) <= 0) {
        state.retiredLevels.set(level.observationId, { timestamp: level.timestamp, formationCount: level.formationCount });
        state.pendingLevels.splice(i, 1);
        noEntryReasons.push(`NoWick entry ${currentPrice} equals its stop price`);
        continue;
      }

      // Consume only the selected level; other setups remain pending.
      state.retiredLevels.set(level.observationId, { timestamp: level.timestamp, formationCount: level.formationCount });
      state.pendingLevels.splice(i, 1);
      const confidence = this.confidenceProvider();

      if (this.DEBUG) {
        console.log(`[NoWick] SIGNAL ${direction.toUpperCase()} @ ${level.level.toFixed(2)} | SL=${stopLoss.toFixed(2)} TP=${takeProfit.toFixed(2)} | age=${age} candles | trend=${currentTrend}`);
      }

      return {
        direction,
        confidence,
        entryTriggerClass: 'nowick_retrace',
        reason: `NoWick ${level.type} imbalance ${this.detectionConfigProvider().entryMode} @ ${level.level.toFixed(2)} after ${age} candles | trend=${currentTrend} | ${targetRR}:1 RR`,
        signalData: {
          type: level.type,
          level: level.level,
          age,
          trend: currentTrend,
          entryMode: this.detectionConfigProvider().entryMode,
          structuralLevel,
          stopBuffer,
          risk,
          entryPrice: currentPrice,
        },
        overrideLevels: {
          stopLoss,
          takeProfit
        }
      };
    }

    return this._noEntry(noEntryReasons.join('; '), emitEntries);
  }

  _expireState(state) {
    const detectionConfig = this.detectionConfigProvider();
    if (!Array.isArray(state.pendingLevels)) state.pendingLevels = [];
    if (!Array.isArray(state.invalidatedLevels)) state.invalidatedLevels = [];
    state.pendingLevels = state.pendingLevels.filter(level => {
      const age = state.candleCount - level.formationCount;
      if (age > detectionConfig.maxCandleAge) {
        if (this.DEBUG) {
          console.log(`[NoWick] EXPIRED ${level.type} @ ${level.level.toFixed(2)} after ${age} candles`);
        }
        return false;
      }
      return true;
    });
    state.invalidatedLevels = state.invalidatedLevels.filter(level => (
      state.candleCount - level.formationCount <= detectionConfig.maxCandleAge
    ));
  }

  _isSwingExtremeFormation(nowick, candles) {
    const detectionConfig = this.detectionConfigProvider();
    const recent = candles.slice(-detectionConfig.swingExtremeLookback);
    if (recent.length === 0) return false;
    if (nowick.type === 'bullish') {
      const lowestLow = Math.min(...recent.map(candle => candle.l));
      return nowick.candleLow <= lowestLow;
    }
    const highestHigh = Math.max(...recent.map(candle => candle.h));
    return nowick.candleHigh >= highestHigh;
  }

  _getTouchState(level, candle) {
    if (level.type === 'bullish') {
      return {
        touched: candle.l <= level.level,
        rejected: candle.c > level.level,
      };
    }
    return {
      touched: candle.h >= level.level,
      rejected: candle.c < level.level,
    };
  }

  _isAlmostTouch(level, candle) {
    const detectionConfig = this.detectionConfigProvider();
    if (detectionConfig.almostTouchPct <= 0) return false;
    const band = detectionConfig.almostTouchPct / 100;
    if (level.type === 'bullish') {
      const nearLevel = level.level * (1 + band);
      return candle.l > level.level && candle.l <= nearLevel;
    }
    const nearLevel = level.level * (1 - band);
    return candle.h < level.level && candle.h >= nearLevel;
  }

  _invalidatePendingLevel(state, index, reason, candle) {
    const [level] = state.pendingLevels.splice(index, 1);
    state.invalidatedLevels.push({
      type: level.type,
      level: level.level,
      formationCount: level.formationCount,
      invalidatedAtCount: state.candleCount,
      reason,
      timestamp: candle?.t,
    });
    if (this.DEBUG) {
      console.log(`[NoWick] INVALIDATED ${level.type} @ ${level.level.toFixed(2)} — ${reason}`);
    }
  }

  _computeStructuralExit(type, currentPrice, candles, atr) {
    const exitConfig = this.exitConfigProvider();
    if (!Number.isFinite(currentPrice) || currentPrice <= 0) return null;
    if (!Array.isArray(candles) || candles.length < exitConfig.stopLookbackBars) return null;

    const recent = candles.slice(-exitConfig.stopLookbackBars);
    const stopBuffer = Number.isFinite(atr) && atr > 0 ? atr * exitConfig.stopBufferAtr : 0;
    if (type === 'bullish') {
      const structuralLevel = Math.min(...recent.map(candle => candle.l));
      const stopLoss = structuralLevel - stopBuffer;
      const risk = currentPrice - stopLoss;
      if (!Number.isFinite(stopLoss) || !Number.isFinite(risk) || risk <= 0) return null;
      return {
        direction: 'buy',
        stopLoss,
        takeProfit: currentPrice + risk * exitConfig.targetRR,
        targetRR: exitConfig.targetRR,
        structuralLevel,
        stopBuffer,
        risk,
      };
    }

    const structuralLevel = Math.max(...recent.map(candle => candle.h));
    const stopLoss = structuralLevel + stopBuffer;
    const risk = stopLoss - currentPrice;
    if (!Number.isFinite(stopLoss) || !Number.isFinite(risk) || risk <= 0) return null;
    return {
      direction: 'sell',
      stopLoss,
      takeProfit: currentPrice - risk * exitConfig.targetRR,
      targetRR: exitConfig.targetRR,
      structuralLevel,
      stopBuffer,
      risk,
    };
  }

  /**
   * Reset state — called by SessionRouter on asset swap.
   */
  reset(scope = null) {
    if (scope && typeof scope === 'object') {
      const symbol = this._normalizeScopePart(scope.symbol, 'symbol');
      const timeframe = this._normalizeScopePart(scope.timeframe, 'timeframe');
      this.scopedState.delete(`${symbol}:${timeframe}`);
      return;
    }
    this.scopedState.clear();
  }

  _getScopeState(scopeKey) {
    if (!this.scopedState.has(scopeKey)) {
      this.scopedState.set(scopeKey, {
        pendingLevels: [], invalidatedLevels: [], candleCount: 0,
        historyObservedThrough: null, historyTimes: new Set(),
        historyObservationCounts: new Map(), retiredLevels: new Map(),
      });
    }
    return this.scopedState.get(scopeKey);
  }

  _resolveScopeKey(ctx, currentCandle) {
    const symbol = this._normalizeScopePart(
      ctx?.extras?.symbol || currentCandle?.symbol,
      'symbol'
    );
    const timeframe = this._normalizeScopePart(
      ctx?.extras?.timeframe || currentCandle?.timeframe,
      'timeframe'
    );
    return `${symbol}:${timeframe}`;
  }

  _normalizeScopePart(value, field) {
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`[STRATEGY-SCOPE] NoWickImbalance ${field} is required for scoped pending levels`);
    }
    return value.trim().toUpperCase();
  }
}

module.exports = NoWickImbalance;
