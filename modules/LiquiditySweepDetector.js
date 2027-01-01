/**
 * LiquiditySweepDetector.js — Timeframe-Agnostic
 * ==================================================
 * Detects institutional liquidity grabs.
 * 7-step system: ATR filter → manip candle → box → exit → reversal → entry → SL/TP
 *
 * FIX 2026-03-10: TIMEFRAME AGNOSTIC
 *   • Accepts ANY candle interval — 1m, 5m, 15m, 1h, whatever
 *   • Auto-detects candle interval from timestamps
 *   • All time-based config is in MINUTES, converted to bars at runtime
 *   • No hardcoded timeframe assumptions anywhere
 *
 * Integration:
 *   const sweep = new LiquiditySweepDetector(config.strategies.LiquiditySweep, null, selectedCandleIntervalMs);
 *   // Supply the same-scope completed native daily rows captured for this decision.
 *   sweep.updateDailyHistory(decisionMtf.candles['1d']);
 *   const signal = sweep.feedCandle(candle);
 */

'use strict';

const { c, o, h, l, v, t } = require('../core/CandleHelper');
const ConfigLoader = require('../foundation/ConfigLoader');
function positiveConfigNumber(config, key) {
  if (!Object.prototype.hasOwnProperty.call(config, key) || config[key] == null) {
    throw new Error(`[LiquiditySweep] ${key} is required`);
  }

  const value = Number(config[key]);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`[LiquiditySweep] ${key} must be a finite positive number; got ${config[key]}`);
  }
  return value;
}

function requiredConfigNumber(config, key, { min = 0, exclusiveMin = false } = {}) {
  if (!Object.prototype.hasOwnProperty.call(config, key) || config[key] == null) {
    throw new Error(`[LiquiditySweep] ${key} is required`);
  }

  const value = Number(config[key]);
  if (!Number.isFinite(value) || (exclusiveMin ? value <= min : value < min)) {
    const comparator = exclusiveMin ? `greater than ${min}` : `at least ${min}`;
    throw new Error(`[LiquiditySweep] ${key} must be a finite number ${comparator}; got ${config[key]}`);
  }
  return value;
}

function isFinitePositivePrice(value) {
  return Number.isFinite(value) && value > 0;
}

function buildKnownEntryOverrideLevels(direction, entry, stopLoss, takeProfit) {
  if (![entry, stopLoss, takeProfit].every(isFinitePositivePrice)) return null;
  if (direction === 'bullish' && stopLoss < entry && takeProfit > entry) {
    return { stopLoss, takeProfit };
  }
  if (direction === 'bearish' && stopLoss > entry && takeProfit < entry) {
    return { stopLoss, takeProfit };
  }
  return null;
}

function buildDetectorConfig(config) {
  const weightConfig = config.weights;
  const weights = Object.freeze({
    manipCandle: requiredConfigNumber(weightConfig, 'manipCandle'),
    wickSweep: requiredConfigNumber(weightConfig, 'wickSweep'),
    sweepReject: requiredConfigNumber(weightConfig, 'sweepReject'),
    hammerPattern: requiredConfigNumber(weightConfig, 'hammerPattern'),
    engulfPattern: requiredConfigNumber(weightConfig, 'engulfPattern'),
  });

  return Object.freeze({
    atrMultiplier: positiveConfigNumber(config, 'atrMultiplier'),
    atrPeriod: requiredConfigNumber(config, 'atrPeriod', { min: 0, exclusiveMin: true }),
    entryWindowMinutes: requiredConfigNumber(config, 'entryWindowMinutes', { min: 0, exclusiveMin: true }),
    openingRangeMinutes: requiredConfigNumber(config, 'openingRangeMinutes', { min: 0, exclusiveMin: true }),
    hammerBodyMaxPct: requiredConfigNumber(config, 'hammerBodyMaxPct'),
    hammerWickMinRatio: requiredConfigNumber(config, 'hammerWickMinRatio'),
    engulfMinRatio: requiredConfigNumber(config, 'engulfMinRatio'),
    stopBufferPct: requiredConfigNumber(config, 'stopBufferPct'),
    sweepMinExtensionPct: requiredConfigNumber(config, 'sweepMinExtensionPct'),
    sweepExtensionBandMult: requiredConfigNumber(config, 'sweepExtensionBandMult', { min: 0, exclusiveMin: true }),
    sweepLookbackBars: requiredConfigNumber(config, 'sweepLookbackBars', { min: 0, exclusiveMin: true }),
    weights,
    sessionOpenHour: requiredConfigNumber(config, 'sessionOpenHour'),
    sessionOpenMinute: requiredConfigNumber(config, 'sessionOpenMinute'),
    verbose: config.verbose === true,
  });
}

class LiquiditySweepDetector {
  #dailyATR = null;

  constructor(config, configProvider = null, candleIntervalMs) {
    this.config = buildDetectorConfig(config);
    this.configProvider = configProvider;
    this._entryWindowIntervalMin = candleIntervalMs / 60000;

    this._candleIntervalMs = null;
    this._candleIntervalMin = null;
    this._lastCandleTs = null;
    this._entryWindowBars = Math.max(1, Math.round(this.config.entryWindowMinutes / this._entryWindowIntervalMin));
    this._openingRangeBars = null;
    this._nativeDailyHistory = [];
    this._currentDay = null;
    this._openingCandleFed = false;
    this._openingBuffer = [];

    this.reset();

    this.stats = {
      totalSessionsAnalyzed: 0,
      manipCandlesDetected: 0,
      manipCandlesValidated: 0,
      signalsGenerated: 0,
      hammersDetected: 0,
      engulfingsDetected: 0,
      lastSignalTime: null,
      detectedIntervalMin: null,
    };
  }

  reset() {
    this._lastObservedCandleTime = null;
    this._sessionCandles = new Map();
    this._sessionStatsAtStart = null;
    this._entryConsumed = false;
    this.state = {
      phase: 'waiting_for_open',
      noEntryReason: `Waiting for configured session open ${this.config.sessionOpenHour}:${String(this.config.sessionOpenMinute).padStart(2, '0')} UTC`,
      sessionDate: null,
      dailyCandles: this.state?.dailyCandles || [],
      manipThreshold: this.state?.manipThreshold || null,
      box: null,
      priorHighs: this.state?.priorHighs || [],
      priorLows: this.state?.priorLows || [],
      barsAfterOpen: 0,
      exitSide: null,
      exitBar: null,
      prevBar: null,
      signal: null,
    };
    this._installStateAccessors();
    this._openingCandleFed = false;
    this._openingBuffer = [];
  }

  _installStateAccessors() {
    Object.defineProperty(this.state, 'dailyATR', {
      enumerable: true,
      configurable: false,
      get: () => this.#dailyATR,
      set: () => {
        throw new Error('[LiquiditySweep] state.dailyATR is read-only; ATR must come from detector candle history');
      },
    });
  }

  #setDailyATR(value) {
    if (value == null) {
      this.#dailyATR = null;
      this.state.manipThreshold = null;
      return;
    }

    const atr = Number(value);
    if (!Number.isFinite(atr) || atr <= 0) {
      throw new Error(`[LiquiditySweep] computed dailyATR must be a finite positive number; got ${value}`);
    }

    this.#dailyATR = atr;
    this.state.manipThreshold = this.config.atrMultiplier * atr;
  }

  _detectInterval(candle) {
    const ts = t(candle);
    if (!ts) return;
    if (this._lastCandleTs && !this._candleIntervalMs) {
      const diff = ts - this._lastCandleTs;
      if (!Number.isFinite(diff) || diff <= 0) return;
      if (diff < 60000) {
        if (!this._subMinuteIntervalWarned) {
          this._subMinuteIntervalWarned = true;
          console.warn(`[LiquiditySweep] Ignoring sub-minute candle interval (${diff}ms) while waiting for a closed candle boundary`);
        }
        return;
      }
      if (diff > 0) {
        this._candleIntervalMs = diff;
        this._candleIntervalMin = Math.max(1, Math.round(diff / 60000));
        this._openingRangeBars = Math.max(1, Math.round(this.config.openingRangeMinutes / this._candleIntervalMin));
        this.stats.detectedIntervalMin = this._candleIntervalMin;
        console.log(`[LiquiditySweep] Auto-detected ${this._candleIntervalMin}m candles -> entryWindow: ${this._entryWindowBars} bars, openingRange: ${this._openingRangeBars} bars`);
      }
    }
    this._lastCandleTs = ts;
  }

  updateDailyHistory(dailyCandles) {
    this._refreshConfig();
    // Repeated decision snapshots must not advance daily history or apply a new
    // daily lookback before native daily evidence changes.
    const unchanged = dailyCandles.length === this._nativeDailyHistory.length
      && dailyCandles.every((candle, index) => {
        const previous = this._nativeDailyHistory[index];
        return t(candle) === previous.t && candle.etime === previous.etime
          && h(candle) === previous.high && l(candle) === previous.low
          && c(candle) === previous.close;
      });
    if (unchanged) return;

    this._nativeDailyHistory = dailyCandles.map(candle => ({
      t: t(candle), etime: candle.etime, high: h(candle), low: l(candle), close: c(candle),
    }));
    this.state.dailyCandles = this._nativeDailyHistory.slice(-(this.config.atrPeriod + 1));
    const sweepHistory = this._nativeDailyHistory.slice(-this.config.sweepLookbackBars);
    this.state.priorHighs = sweepHistory.map(candle => candle.high);
    this.state.priorLows = sweepHistory.map(candle => candle.low);
    this._computeDailyATR();
  }

  feedCandle(candle, priceHistory = [], dailyCandles, minimumHistory = 1) {
    return this._feedCandle(candle, true, priceHistory, dailyCandles, minimumHistory);
  }

  observe(candle, priceHistory = [], dailyCandles, minimumHistory = 1) {
    this._feedCandle(candle, false, priceHistory, dailyCandles, minimumHistory);
  }

  _refreshConfig() {
    if (!this.configProvider) return;

    this.config = buildDetectorConfig(this.configProvider());
    this._entryWindowBars = Math.max(1, Math.round(this.config.entryWindowMinutes / this._entryWindowIntervalMin));
    if (this._candleIntervalMin) {
      this._openingRangeBars = Math.max(1, Math.round(this.config.openingRangeMinutes / this._candleIntervalMin));
    }
    if (Number.isFinite(this.#dailyATR) && this.#dailyATR > 0) {
      this.state.manipThreshold = this.config.atrMultiplier * this.#dailyATR;
    }
  }

  _feedCandle(candle, emitEntries, priceHistory = [], dailyCandles, minimumHistory = 1) {
    // Session and signal state use entry candles; ATR and prior levels use
    // only the completed native daily history supplied by the decision producer.
    this._refreshConfig();
    if (!candle || c(candle) == null) return this._emptySignal('Entry candle close is unavailable');
    const ts = t(candle);
    const date = new Date(ts);
    const dayStr = date.toISOString().split('T')[0];
    let observationHistory = priceHistory.slice(minimumHistory - 1);
    const restoredSessionBar = this._currentDay === dayStr
      && !this.state.signal && !this._entryConsumed
      && observationHistory.some(prior => t(prior) < ts
        && t(prior) <= this._lastObservedCandleTime
        && new Date(t(prior)).toISOString().split('T')[0] === dayStr
        && !this._sessionCandles.has(t(prior)));
    if (restoredSessionBar) {
      // REST may fill an opening/session bar after later bars were observed.
      // Rebuild observation state from this session only; executed entries
      // and pending signals remain owned by their existing consume lifecycle.
      const sessionCandles = new Map(this._sessionCandles);
      for (const prior of observationHistory) {
        if (t(prior) < ts && new Date(t(prior)).toISOString().split('T')[0] === dayStr) {
          sessionCandles.set(t(prior), prior);
        }
      }
      for (const key of ['totalSessionsAnalyzed', 'manipCandlesDetected', 'manipCandlesValidated', 'hammersDetected', 'engulfingsDetected']) {
        this.stats[key] = this._sessionStatsAtStart[key];
      }
      this._newSession(this.state.sessionDate);
      observationHistory = [...sessionCandles.values()].sort((left, right) => t(left) - t(right));
    }
    // Resume the same observation-only session path that eligible earlier
    // decisions would have taken. Daily levels must be available at that bar.
    for (const prior of observationHistory) {
      const priorTime = t(prior);
      if (priorTime >= t(candle) || (this._lastObservedCandleTime != null && priorTime <= this._lastObservedCandleTime)) continue;
      if (dailyCandles) this.updateDailyHistory(dailyCandles.filter(row => row.etime <= prior.etime));
      this._feedCandle(prior, false);
    }
    if (dailyCandles) this.updateDailyHistory(dailyCandles.filter(row => row.etime <= candle.etime));
    this._detectInterval(candle);

    const utcHour = date.getUTCHours();
    const utcMinute = date.getUTCMinutes();

    if (this._currentDay && this._currentDay !== dayStr) {
      this._newSession(dayStr);
    }
    this._currentDay = dayStr;
    this._lastObservedCandleTime = ts;
    this._sessionCandles.set(ts, candle);
    if (!this._sessionStatsAtStart) this._sessionStatsAtStart = { ...this.stats };

    const isSessionOpen = (utcHour === this.config.sessionOpenHour && utcMinute === this.config.sessionOpenMinute);
    if (isSessionOpen && this.state.phase === 'waiting_for_open') {
      this.state.phase = 'building_box';
      this._openingCandleFed = false;
      this._openingBuffer = [];
    }

    if (this.state.phase === 'building_box' && !this._openingCandleFed) {
      this._openingBuffer.push(candle);
      const barsNeeded = this._openingRangeBars || 1;
      this.state.noEntryReason = `Opening range collecting ${this._openingBuffer.length}/${barsNeeded} candles`;
      if (this._openingBuffer.length >= barsNeeded) {
        const openingCandle = this._aggregateCandles(this._openingBuffer);
        this._processOpeningCandle(openingCandle);
        this._openingCandleFed = true;
        this._openingBuffer = [];
      }
      return this.getSignal();
    }

    if (this.state.phase === 'watching_for_exit' || this.state.phase === 'watching_for_pattern') {
      this._processCandle(candle, emitEntries);
    }

    if (this.config.verbose) {
      const candleTs = ts ? new Date(ts).toISOString() : 'unknown';
      if ((this.stats?.totalSessionsAnalyzed || 0) % 10 === 0 || this.state.phase !== 'waiting_for_open') {
        console.log(`[DEEP-LIQSWEEP] time=${candleTs} phase=${this.state.phase} interval=${this._candleIntervalMin||'?'}m ATR=${this.state.dailyATR?.toFixed(4)||'null'}`);
      }
    }

    return this.getSignal();
  }

  _aggregateCandles(candles) {
    if (!candles.length) return null;
    if (candles.length === 1) return candles[0];
    return {
      o: o(candles[0]),
      h: Math.max(...candles.map(bar => h(bar))),
      l: Math.min(...candles.map(bar => l(bar))),
      c: c(candles[candles.length - 1]),
      v: candles.reduce((s, bar) => s + (v(bar) || 0), 0),
      t: t(candles[candles.length - 1]),
    };
  }

  _newSession(dayStr) {
    this._lastObservedCandleTime = null;
    this._sessionCandles.clear();
    this._sessionStatsAtStart = { ...this.stats };
    this._entryConsumed = false;
    this.state.phase = 'waiting_for_open';
    this.state.noEntryReason = `Waiting for configured session open ${this.config.sessionOpenHour}:${String(this.config.sessionOpenMinute).padStart(2, '0')} UTC`;
    this.state.sessionDate = dayStr;
    this.state.box = null;
    this.state.exitSide = null;
    this.state.exitBar = null;
    this.state.prevBar = null;
    this.state.barsAfterOpen = 0;
    this.state.signal = null;
    this._openingCandleFed = false;
    this._openingBuffer = [];
  }

  _processOpeningCandle(openingCandle) {
    if (!openingCandle) { this.state.phase = 'done'; this.state.noEntryReason = 'Opening range candle is unavailable; session complete'; return; }
    const candleHigh = h(openingCandle);
    const candleLow = l(openingCandle);
    const candleOpen = o(openingCandle);
    const candleClose = c(openingCandle);
    const range = candleHigh - candleLow;
    // MOD-HIGH-02: gate isManipCandle on finite ATR. Old `isManipCandle = true`
    // (always) bypassed the ATR-based manipulation filter entirely, letting
    // CRIT-09/CRIT-10 carry the only volatility gate. Now: when dailyATR is
    // missing (warmup), skip detection by ending the phase. When present,
    // require range >= atrMultiplier * dailyATR to qualify as a manip candle.
    const dailyATR = this.#dailyATR;
    if (!Number.isFinite(dailyATR) || dailyATR <= 0) {
      this.state.phase = 'done';
      this.state.noEntryReason = 'Native daily ATR is unavailable; session complete';
      return;
    }
    const threshold = this.config.atrMultiplier * dailyATR;
    const isManipCandle = range >= threshold;
    this.stats.totalSessionsAnalyzed++;
    this.state.box = {
      high: candleHigh, low: candleLow, range, open: candleOpen, close: candleClose,
      isManipCandle, atrThreshold: threshold,
      atrPct: dailyATR ? (range / dailyATR * 100).toFixed(1) : 'warmup',
      validations: { passesATR: isManipCandle, sweepsHighs: false, sweepsLows: false, closesInsideRange: false },
      timestamp: t(openingCandle),
    };
    if (!isManipCandle) {
      this.state.phase = 'done';
      this.state.noEntryReason = `Opening range ${range} is below the manipulation threshold ${threshold}; session complete`;
      return;
    }
    this.stats.manipCandlesDetected++;
    const upperWick = candleHigh - Math.max(candleOpen, candleClose);
    const lowerWick = Math.min(candleOpen, candleClose) - candleLow;
    const sweepExt = candleHigh * (this.config.sweepMinExtensionPct / 100);
    const extensionBand = sweepExt * this.config.sweepExtensionBandMult;
    const sweptHighLevels = this.state.priorHighs.filter(ph => candleHigh > ph && candleHigh <= ph + extensionBand && upperWick > 0);
    const sweptLowLevels = this.state.priorLows.filter(pl => candleLow < pl && candleLow >= pl - extensionBand && lowerWick > 0);
    const sweepsHighs = sweptHighLevels.length > 0;
    const sweepsLows = sweptLowLevels.length > 0;
    this.state.box.validations.sweepsHighs = sweepsHighs;
    this.state.box.validations.sweepsLows = sweepsLows;
    const highRejectClose = sweepsHighs && candleClose < Math.max(...sweptHighLevels);
    const lowRejectClose = sweepsLows && candleClose > Math.min(...sweptLowLevels);
    this.state.box.validations.closesInsideRange = highRejectClose || lowRejectClose;
    const hasSweep = sweepsHighs || sweepsLows;
    const hasRejectClose = this.state.box.validations.closesInsideRange;
    const validationsPassed = [hasSweep, hasRejectClose].filter(Boolean).length;
    this.state.box.validationScore = validationsPassed;
    if (!hasSweep || !hasRejectClose) {
      this.state.phase = 'done';
      this.state.noEntryReason = !hasSweep
        ? 'Opening candle did not sweep a prior daily level; session complete'
        : 'Opening candle did not close back inside the swept daily level; session complete';
      return;
    }
    this.stats.manipCandlesValidated++;
    console.log(`[LiquiditySweep] MANIPULATION CANDLE CONFIRMED (${validationsPassed}/2) - ${this.state.box.atrPct}% of daily ATR`);
    this.state.phase = 'watching_for_exit';
    this.state.noEntryReason = 'Waiting for a close outside the validated opening range';
    this.state.barsAfterOpen = 0;
  }

  _processCandle(bar, emitEntries) {
    if (!bar || !this.state.box || this.state.phase === 'done' || this.state.phase === 'waiting_for_open') return;
    this.state.barsAfterOpen++;
    const box = this.state.box;
    const maxBars = this._entryWindowBars;
    if (this.state.barsAfterOpen > maxBars) {
      if (this.state.phase !== 'signal_active') {
        this.state.phase = 'done';
        this.state.noEntryReason = `Entry window expired after ${maxBars} bars`;
      }
      return;
    }
    if (this.state.phase === 'watching_for_exit') {
      if (c(bar) > box.high) {
        this.state.exitSide = 'above';
        this.state.exitBar = { o: o(bar), h: h(bar), l: l(bar), c: c(bar), v: v(bar), t: t(bar) };
        this.state.phase = 'watching_for_pattern';
        this.state.noEntryReason = 'Waiting for a bearish reversal pattern above the opening range';
      } else if (c(bar) < box.low) {
        this.state.exitSide = 'below';
        this.state.exitBar = { o: o(bar), h: h(bar), l: l(bar), c: c(bar), v: v(bar), t: t(bar) };
        this.state.phase = 'watching_for_pattern';
        this.state.noEntryReason = 'Waiting for a bullish reversal pattern below the opening range';
      }
      this.state.prevBar = { o: o(bar), h: h(bar), l: l(bar), c: c(bar), v: v(bar), t: t(bar) };
      return;
    }
    if (this.state.phase === 'watching_for_pattern') {
      const isOutsideBox = (this.state.exitSide === 'above' && c(bar) > box.high) || (this.state.exitSide === 'below' && c(bar) < box.low);
      if (!isOutsideBox) {
        this.state.phase = 'watching_for_exit';
        this.state.noEntryReason = 'Price returned inside the opening range; waiting for another outside close';
        this.state.prevBar = { o: o(bar), h: h(bar), l: l(bar), c: c(bar), v: v(bar), t: t(bar) };
        return;
      }
      const pattern = this._detectReversalPattern(bar, this.state.prevBar, this.state.exitSide);
      if (pattern && emitEntries) this._generateSignal(pattern, bar, this.state.prevBar);
      if (pattern && !emitEntries) this.state.noEntryReason = 'Liquidity sweep entries disabled; reversal observed';
      if (!pattern) this.state.noEntryReason = this.state.exitSide === 'above'
        ? 'Waiting for a bearish reversal pattern above the opening range'
        : 'Waiting for a bullish reversal pattern below the opening range';
      this.state.prevBar = { o: o(bar), h: h(bar), l: l(bar), c: c(bar), v: v(bar), t: t(bar) };
    }
  }

  _detectReversalPattern(candle, prev, exitSide) {
    if (!candle || !prev) return null;
    const body = Math.abs(c(candle) - o(candle));
    const range = h(candle) - l(candle);
    const upperWick = h(candle) - Math.max(o(candle), c(candle));
    const lowerWick = Math.min(o(candle), c(candle)) - l(candle);
    const isBullish = c(candle) > o(candle);
    if (range === 0 || body === 0) return null;
    const bodyRatio = body / range;
    if (exitSide === 'below') {
      if (bodyRatio <= this.config.hammerBodyMaxPct && lowerWick / body >= this.config.hammerWickMinRatio && lowerWick > upperWick * ConfigLoader.getInternalsFileValue('strategies.LiquiditySweep.oppositeWickRatio')) {
        this.stats.hammersDetected++;
        return { type: 'hammer', direction: 'bullish', wickExtreme: l(candle) };
      }
      if (isBullish && c(prev) < o(prev)) {
        const prevBody = Math.abs(c(prev) - o(prev));
        if (prevBody > 0 && body / prevBody >= this.config.engulfMinRatio && c(candle) >= o(prev) && o(candle) <= c(prev)) {
          this.stats.engulfingsDetected++;
          return { type: 'bullish_engulfing', direction: 'bullish', entryLevel: h(prev), stopLevel: l(candle) };
        }
      }
    }
    if (exitSide === 'above') {
      if (bodyRatio <= this.config.hammerBodyMaxPct && upperWick / body >= this.config.hammerWickMinRatio && upperWick > lowerWick * ConfigLoader.getInternalsFileValue('strategies.LiquiditySweep.oppositeWickRatio')) {
        this.stats.hammersDetected++;
        return { type: 'inverted_hammer', direction: 'bearish', wickExtreme: h(candle) };
      }
      if (!isBullish && c(prev) > o(prev)) {
        const prevBody = Math.abs(c(prev) - o(prev));
        if (prevBody > 0 && body / prevBody >= this.config.engulfMinRatio && o(candle) >= c(prev) && c(candle) <= o(prev)) {
          this.stats.engulfingsDetected++;
          return { type: 'bearish_engulfing', direction: 'bearish', entryLevel: l(prev), stopLevel: h(candle) };
        }
      }
    }
    return null;
  }

  _generateSignal(pattern, signalCandle, prevCandle) {
    const box = this.state.box;
    const bufUp = 1 + (this.config.stopBufferPct / 100);
    const bufDn = 1 - (this.config.stopBufferPct / 100);
    let entry, stopLoss, takeProfit, direction;
    if (pattern.type === 'hammer') { direction = 'bullish'; entry = null; stopLoss = pattern.wickExtreme * bufDn; takeProfit = box.high; }
    else if (pattern.type === 'inverted_hammer') { direction = 'bearish'; entry = null; stopLoss = pattern.wickExtreme * bufUp; takeProfit = box.low; }
    else if (pattern.type === 'bullish_engulfing') { direction = 'bullish'; entry = pattern.entryLevel; stopLoss = pattern.stopLevel * bufDn; takeProfit = box.high; }
    else if (pattern.type === 'bearish_engulfing') { direction = 'bearish'; entry = pattern.entryLevel; stopLoss = pattern.stopLevel * bufUp; takeProfit = box.low; }
    const overrideLevels = buildKnownEntryOverrideLevels(direction, entry, stopLoss, takeProfit);
    if (entry != null && !overrideLevels) {
      this.state.signal = null;
      this.state.phase = 'done';
      this.state.noEntryReason = 'Reversal entry and exit geometry is invalid; session complete';
      console.warn(`[LiquiditySweep] Ignoring ${pattern.type} with invalid exit geometry: entry=${entry}, stop=${stopLoss}, target=${takeProfit}`);
      return;
    }
    let confidence = this.config.weights.manipCandle;
    if (box.validations.sweepsHighs || box.validations.sweepsLows) confidence += this.config.weights.wickSweep;
    if (box.validations.closesInsideRange) confidence += this.config.weights.sweepReject;
    if (pattern.type.includes('hammer')) confidence += this.config.weights.hammerPattern;
    else confidence += this.config.weights.engulfPattern;
    if (overrideLevels) {
      const risk = Math.abs(entry - stopLoss);
      const reward = Math.abs(takeProfit - entry);
      if (risk > 0) {
        const rr = reward / risk;
        const rewardRisk = ConfigLoader.getInternalsFileValue('strategies.LiquiditySweep');
        if (rr >= rewardRisk.rrHigh) confidence += rewardRisk.rrHighBonus;
        else if (rr >= rewardRisk.rrMid) confidence += rewardRisk.rrMidBonus;
        else if (rr < rewardRisk.rrLow) confidence -= rewardRisk.rrLowPenalty;
      }
    }
    confidence = Math.min(1.0, Math.max(0, confidence));
    this.state.signal = {
      hasSignal: true, direction: direction === 'bullish' ? 'buy' : 'sell', confidence,
      pattern: pattern.type, entry,
      entryType: pattern.type.includes('hammer') ? 'next_candle_open' : 'limit_order',
      ...(pattern.type.includes('hammer') ? {
        entryTiming: { type: 'next_candle_open', signalCandleStartMs: t(signalCandle),
          notBeforeMs: signalCandle.etime,
          expiresAtMs: signalCandle.etime + (signalCandle.etime - t(signalCandle)) },
      } : {}),
      ...(entry !== null ? { orderTypeHint: 'LIMIT', limitPrice: entry } : {}),
      stopLoss, takeProfit, overrideLevels,
      box: { high: box.high, low: box.low, range: box.range, atrPct: box.atrPct },
      validations: { ...box.validations }, exitSide: this.state.exitSide,
      barsSinceOpen: this.state.barsAfterOpen, timestamp: Date.now(),
    };
    this.state.phase = 'signal_active';
    this.stats.signalsGenerated++;
    this.stats.lastSignalTime = Date.now();
    console.log(`[LiquiditySweep] SIGNAL ${direction.toUpperCase()} via ${pattern.type} | Conf: ${(confidence * 100).toFixed(1)}% | Interval: ${this._candleIntervalMin||'?'}m`);
  }

  _computeDailyATR() {
    const candles = this.state.dailyCandles;
    if (candles.length < this.config.atrPeriod + 1) { this.#setDailyATR(null); return; }
    const trs = [];
    for (let i = 1; i < candles.length; i++) {
      const curr = candles[i];
      const prevClose = candles[i - 1].close;
      trs.push(Math.max(curr.high - curr.low, Math.abs(curr.high - prevClose), Math.abs(curr.low - prevClose)));
    }
    const recent = trs.slice(-this.config.atrPeriod);
    this.#setDailyATR(recent.reduce((s, tr) => s + tr, 0) / recent.length);
  }

  getSignal() {
    const maxBars = this._entryWindowBars;
    if (!this.state.signal) {
      return {
        module: 'LiquiditySweep', hasSignal: false, direction: 'neutral', confidence: 0,
        reason: this.state.noEntryReason,
        phase: this.state.phase,
        box: this.state.box ? {
          high: this.state.box.high, low: this.state.box.low,
          range: this.state.box.range, isManipCandle: this.state.box.isManipCandle,
          atrPct: this.state.box.atrPct, validations: this.state.box.validations,
        } : null,
        dailyATR: this.state.dailyATR,
        barsRemaining: Math.max(0, maxBars - this.state.barsAfterOpen),
        candleIntervalMin: this._candleIntervalMin,
      };
    }
    return { module: 'LiquiditySweep', ...this.state.signal, candleIntervalMin: this._candleIntervalMin };
  }

  consumeSignal() {
    this._entryConsumed = true;
    this.state.signal = null;
    this.state.phase = 'done';
    this.state.noEntryReason = 'Liquidity sweep signal already consumed for this session';
  }

  _emptySignal(reason) { return { module: 'LiquiditySweep', hasSignal: false, direction: 'neutral', confidence: 0, reason, phase: 'waiting' }; }

  getStatus() {
    const maxBars = this._entryWindowBars;
    return {
      phase: this.state.phase, dailyATR: this.state.dailyATR?.toFixed(2) || 'N/A',
      box: this.state.box, exitSide: this.state.exitSide,
      barsAfterOpen: this.state.barsAfterOpen,
      barsRemaining: Math.max(0, maxBars - this.state.barsAfterOpen),
      signal: this.state.signal, stats: { ...this.stats },
      candleIntervalMin: this._candleIntervalMin,
      entryWindowBars: this._entryWindowBars, openingRangeBars: this._openingRangeBars,
      confidenceWeights: this.config.weights,
    };
  }

  destroy() { this.state = {}; this.#dailyATR = null; this._nativeDailyHistory = []; this._openingBuffer = []; }
}

module.exports = LiquiditySweepDetector;
