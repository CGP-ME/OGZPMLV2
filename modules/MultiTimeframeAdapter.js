'use strict';

const ConfigLoader = require('../foundation/ConfigLoader');

/**
 * MultiTimeframeAdapter.js — V2-Compatible Rebuild
 * =================================================
 * Stores TFE-delivered candles in their born timeframe.
 * Calculates indicators per timeframe. Returns confluence score only.
 *
 * TREY LAW: MTF is a confluence service, not a strategy. It must not birth
 * trades, own an exit contract, or emit standalone trade intent. If
 * confluence-boosted rows fail to beat flat twins in Pass-1, delete this
 * module whole instead of preserving decorative complexity.
 *
 * V2 FIXES:
 *   • All candles use V2 format: { c, o, h, l, v, t } (Kraken OHLCV)
 *   • No external indicator dependencies — self-contained math
 *   • Bounded arrays (maxCandles per timeframe)
 *   • Clean API: ingestCandle(candle) + crossFrameScore()
 *   • EventEmitter for dashboard integration
 *   • Optional Polygon backfill kept but normalized to V2 format
 *
 * Integration:
 *   const mtf = new MultiTimeframeAdapter({ baseTimeframe: '15m', activeTimeframes: ['15m','1h','4h','1d'], minReadyTimeframes: 2, weights: {...} });
 *   mtf.ingestCandle(candle, '15m');  // candle = { c, o, h, l, v, t }
 *   const confluence = mtf.crossFrameScore();
 */

const EventEmitter = require('events');

// FIX 2026-02-16: Use centralized candle helper for format compatibility
const { c, o, h, l, v, t } = require('../core/CandleHelper');
const { IndicatorCalculator } = require('../core/IndicatorCalculator');

const SUPPORTED_TIMEFRAMES = ['1m', '5m', '15m', '30m', '1h', '4h', '1d'];
const TIMEFRAME_RANK = new Map(SUPPORTED_TIMEFRAMES.map((timeframe, index) => [timeframe, index]));
function cleanTimeframe(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : '';
}

function uniqueTimeframes(timeframes) {
  return Array.from(new Set(timeframes.filter(Boolean)));
}

function normalizeWeights(weights, activeTimeframes) {
  if (!weights || typeof weights !== 'object' || Array.isArray(weights)) {
    throw new Error('[MultiTimeframeAdapter] weights must be an object keyed by timeframe');
  }
  const normalized = {};
  for (const timeframe of activeTimeframes) {
    const value = Number(weights[timeframe]);
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error(`[MultiTimeframeAdapter] weights.${timeframe} must be a finite positive number`);
    }
    normalized[timeframe] = value;
  }
  return Object.freeze(normalized);
}

function normalizeMinReadyTimeframes(value, activeCount) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`[MultiTimeframeAdapter] minReadyTimeframes must be a positive integer (got ${value})`);
  }
  if (parsed > activeCount) {
    throw new Error(`[MultiTimeframeAdapter] minReadyTimeframes ${parsed} exceeds activeTimeframes count ${activeCount}`);
  }
  return parsed;
}

class MultiTimeframeAdapter extends EventEmitter {
  constructor(config) {
    super();

    const baseTimeframe = cleanTimeframe(config.baseTimeframe);
    if (!TIMEFRAME_RANK.has(baseTimeframe)) {
      throw new Error(`[MultiTimeframeAdapter] unsupported baseTimeframe '${baseTimeframe}'`);
    }
    const requestedTimeframes = uniqueTimeframes([
      baseTimeframe,
      ...config.activeTimeframes,
    ]);
    const activeTimeframes = requestedTimeframes.filter((timeframe) => {
      const cleaned = cleanTimeframe(timeframe);
      return TIMEFRAME_RANK.has(cleaned) && TIMEFRAME_RANK.get(cleaned) >= TIMEFRAME_RANK.get(baseTimeframe);
    });
    if (config.weights == null) {
      throw new Error('[MultiTimeframeAdapter] weights are required; pass ConfigLoader orchestrator.mtfConfluenceService.weights');
    }
    if (config.minReadyTimeframes == null) {
      throw new Error('[MultiTimeframeAdapter] minReadyTimeframes is required; pass ConfigLoader orchestrator.mtfConfluenceService.minReadyTimeframes');
    }

    this.config = {
      baseTimeframe,
      activeTimeframes,
      maxCandlesByTimeframe: { ...config.maxCandlesByTimeframe },
    };
    this.config.weights = normalizeWeights(config.weights, this.config.activeTimeframes);
    this.config.minReadyTimeframes = normalizeMinReadyTimeframes(
      config.minReadyTimeframes,
      this.config.activeTimeframes.length
    );

    // Storage
    this.candles = new Map();
    this.indicators = new Map();
    this.readyTimeframes = new Set();
    this.lastUpdate = new Map();
    this.timeframeDiagnostics = {
      rejectedDeliveredBars: 0,
    };

    this.stats = {
      candlesProcessed: 0,
      indicatorCalculations: 0,
      confluenceChecks: 0,
      errors: 0,
    };

    for (const tf of this.config.activeTimeframes) {
      this.candles.set(tf, []);
      this.indicators.set(tf, null);
      this.lastUpdate.set(tf, 0);
    }
  }

  // ═══════════════════════════════════════════════════════════
  // SECTION 1: TFE-DELIVERED CANDLE INGESTION
  // ═══════════════════════════════════════════════════════════

  /**
   * Feed a TFE-delivered candle in its born timeframe.
   * @param {Object} candle — { c, o, h, l, v, t } (V2 Kraken)
   */
  ingestCandle(candle, sourceTimeframe = candle?.timeframe) {
    if (!candle || c(candle) == null || t(candle) == null) return;

    const normalizedSourceTimeframe = cleanTimeframe(sourceTimeframe);
    if (!normalizedSourceTimeframe) {
      this._rejectDeliveredBar('missing sourceTimeframe');
      throw new Error('[MultiTimeframeAdapter] sourceTimeframe required');
    }
    if (!TIMEFRAME_RANK.has(normalizedSourceTimeframe)) {
      this._rejectDeliveredBar(`unsupported sourceTimeframe '${normalizedSourceTimeframe}'`);
      throw new Error(`[MultiTimeframeAdapter] unsupported sourceTimeframe '${normalizedSourceTimeframe}'`);
    }
    if (TIMEFRAME_RANK.get(normalizedSourceTimeframe) < TIMEFRAME_RANK.get(this.config.baseTimeframe)) {
      this._rejectDeliveredBar(`sourceTimeframe '${normalizedSourceTimeframe}' below baseTimeframe '${this.config.baseTimeframe}'`);
      throw new Error(`[MultiTimeframeAdapter] sourceTimeframe '${normalizedSourceTimeframe}' is below baseTimeframe '${this.config.baseTimeframe}'`);
    }
    if (!this.candles.has(normalizedSourceTimeframe)) {
      this._rejectDeliveredBar(`sourceTimeframe '${normalizedSourceTimeframe}' not configured`);
      throw new Error(`[MultiTimeframeAdapter] sourceTimeframe '${normalizedSourceTimeframe}' is not configured as a TFE-delivered timeframe`);
    }

    this.stats.candlesProcessed++;
    const stampedCandle = { ...candle, timeframe: normalizedSourceTimeframe };

    this._storeDeliveredBar(normalizedSourceTimeframe, stampedCandle);

    // Recalc indicators on ready timeframes
    this._recalculateIndicators();

    this.emit('timeframes_updated', {
      timestamp: t(stampedCandle),
      price: c(stampedCandle),
      sourceTimeframe: normalizedSourceTimeframe,
      readyTimeframes: Array.from(this.readyTimeframes),
    });
  }

  _rejectDeliveredBar(reason) {
    this.timeframeDiagnostics.rejectedDeliveredBars += 1;
    console.error(`[MTF][TIMEFRAME-REJECTED] refused delivered bar reason=${reason} count=${this.timeframeDiagnostics.rejectedDeliveredBars}`);
  }

  /**
   * Store a TFE-delivered bar with max-size enforcement.
   * @private
   */
  _storeDeliveredBar(timeframe, candle) {
    const arr = this.candles.get(timeframe);
    if (!arr) return;

    const max = this.config.maxCandlesByTimeframe[timeframe];

    const existingIndex = arr.findIndex((existing) => (
      t(existing) === t(candle) && existing.etime === candle.etime
    ));
    if (existingIndex === -1) {
      const insertAt = arr.findIndex((existing) => t(existing) > t(candle));
      if (insertAt === -1) arr.push(candle);
      else arr.splice(insertAt, 0, candle);
      if (arr.length > max) arr.splice(0, arr.length - max);
    } else {
      arr[existingIndex] = candle;
    }

    this.lastUpdate.set(timeframe, t(arr[arr.length - 1]));

  }

  // ═══════════════════════════════════════════════════════════
  // SECTION 2: INDICATORS PER TIMEFRAME
  // ═══════════════════════════════════════════════════════════

  /** @private */
  _recalculateIndicators() {
    const minimum = ConfigLoader.get('orchestrator.mtfAdapter.minCandlesForAnalysis');
    for (const [tf, candleArr] of this.candles) {
      if (candleArr.length < minimum) {
        this.readyTimeframes.delete(tf);
        this.indicators.set(tf, null);
        continue;
      }
      this.readyTimeframes.add(tf);

      try {
        this.indicators.set(tf, this._calculateIndicators(tf, candleArr));
      } catch (err) {
        this.stats.errors++;
      }
    }
  }

  _calculateIndicators(tf, candleArr) {
    const closes = candleArr.map(candle => c(candle));
    const highs = candleArr.map(candle => h(candle));
    const lows = candleArr.map(candle => l(candle));
    const volumes = candleArr.map(candle => v(candle));
    const p = ConfigLoader.get('orchestrator.mtfAdapter.indicatorPeriods');
    const snapshot = {
      timeframe: tf,
      timestamp: Date.now(),
      candleCount: candleArr.length,
      price: closes[closes.length - 1],
      rsi: IndicatorCalculator.calculateRSI(candleArr, p.rsi),
      smaFast: this._calcSMA(closes, p.smaFast),
      smaSlow: this._calcSMA(closes, p.smaSlow),
      ema: this._calcEMA(closes, p.ema),
      macd: this._calcMACD(closes, p.macdFast, p.macdSlow),
      atr: this._calcATR(highs, lows, closes, p.atr),
      bollinger: this._calcBollinger(closes, p.bollingerPeriod, p.bollingerStd),
      trend: null,
      trendStrength: 0,
      volumeSMA: this._calcSMA(volumes, ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.volumeSmaPeriod')),
      volumeRatio: 0,
    };

    // Derive trend
    if (snapshot.smaFast && snapshot.smaSlow) {
      if (snapshot.smaFast > snapshot.smaSlow) {
        snapshot.trend = 'bullish';
        snapshot.trendStrength = Math.min(1, (snapshot.smaFast - snapshot.smaSlow) / snapshot.smaSlow * 100);
      } else {
        snapshot.trend = 'bearish';
        snapshot.trendStrength = Math.min(1, (snapshot.smaSlow - snapshot.smaFast) / snapshot.smaFast * 100);
      }
    }

    if (snapshot.volumeSMA && snapshot.volumeSMA > 0) {
      snapshot.volumeRatio = volumes[volumes.length - 1] / snapshot.volumeSMA;
    }
    this.stats.indicatorCalculations++;
    return snapshot;
  }

  captureDecisionSnapshot(closedCandle) {
    const scopeFields = ['brokerId', 'accountId', 'accountIdSource', 'assetClass', 'executionMode'];
    const candles = {};
    const indicators = new Map();
    for (const [timeframe, history] of this.candles) {
      const closed = history.filter(candle => candle.historyComplete === true
        && candle.etime <= closedCandle.etime
        && scopeFields.every(field => candle[field] === closedCandle[field]));
      candles[timeframe] = structuredClone(closed);
      if (closed.length >= ConfigLoader.get('orchestrator.mtfAdapter.minCandlesForAnalysis')) {
        indicators.set(timeframe, this._calculateIndicators(timeframe, closed));
      }
    }
    return {
      candleEndTime: closedCandle.etime,
      candles,
      indicators: Object.fromEntries(indicators),
      confluence: this.crossFrameScore(indicators, new Set(indicators.keys())),
    };
  }

  // ── Self-contained indicator math ───────────────────────────

  _calcSMA(data, period) {
    if (data.length < period) return null;
    const slice = data.slice(-period);
    return slice.reduce((a, b) => a + b, 0) / period;
  }

  _calcEMA(data, period) {
    if (data.length < period) return null;
    const k = 2 / (period + 1);
    let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
    for (let i = period; i < data.length; i++) {
      ema = data[i] * k + ema * (1 - k);
    }
    return ema;
  }

  _calcMACD(closes, fast, slow) {
    const emaFast = this._calcEMA(closes, fast);
    const emaSlow = this._calcEMA(closes, slow);
    if (emaFast === null || emaSlow === null) return null;
    const macdLine = emaFast - emaSlow;
    return { macdLine, bullish: macdLine > 0 };
  }

  _calcATR(highs, lows, closes, period) {
    if (highs.length < period + 1) return null;
    const trs = [];
    for (let i = highs.length - period; i < highs.length; i++) {
      trs.push(Math.max(
        highs[i] - lows[i],
        Math.abs(highs[i] - closes[i - 1]),
        Math.abs(lows[i] - closes[i - 1])
      ));
    }
    return trs.reduce((a, b) => a + b, 0) / trs.length;
  }

  _calcBollinger(closes, period, stdDev) {
    const sma = this._calcSMA(closes, period);
    if (sma === null) return null;
    const slice = closes.slice(-period);
    const variance = slice.reduce((sum, val) => sum + Math.pow(val - sma, 2), 0) / period;
    const std = Math.sqrt(variance);
    return {
      upper: sma + (std * stdDev),
      middle: sma,
      lower: sma - (std * stdDev),
      bandwidth: ((std * stdDev * 2) / sma),
    };
  }

  // ═══════════════════════════════════════════════════════════
  // SECTION 3: CONFLUENCE SCORING
  // ═══════════════════════════════════════════════════════════

  /**
   * Get weighted confluence score across all ready timeframes.
   * @returns {Object} analysis with signed score, or null score when not ready
   */
  crossFrameScore(indicators = this.indicators, readyTimeframes = this.readyTimeframes) {
    this.stats.confluenceChecks++;

    const analysis = {
      module: 'MultiTimeframe',
      source: 'MultiTimeframeAdapter.crossFrameScore',
      timestamp: Date.now(),
      readyTimeframes: Array.from(readyTimeframes),
      totalTimeframes: this.config.activeTimeframes.length,
      minReadyTimeframes: this.config.minReadyTimeframes,
      available: false,
      unavailableReason: null,
      bullishCount: 0,
      bearishCount: 0,
      neutralCount: 0,
      overallBias: 'neutral',
      confluenceScore: null,
      confidence: null,
      rsiAverage: null,
      rsiExtreme: null,
      trendAlignment: 0,
      timeframeSignals: {},
      shouldTrade: null,
      direction: 'neutral',
      reasoning: [],
    };

    if (readyTimeframes.size < this.config.minReadyTimeframes) {
      analysis.unavailableReason = 'insufficient_ready_timeframes';
      analysis.reasoning.push(`Ready timeframes ${readyTimeframes.size}/${this.config.minReadyTimeframes}`);
      return analysis;
    }

    let weightedScore = 0, totalWeight = 0;
    let rsiSum = 0, rsiCount = 0;
    let trendMatches = 0, trendTotal = 0;
    let primaryTrend = null;

    for (const tf of readyTimeframes) {
      const ind = indicators.get(tf);
      if (!ind) continue;

      const weight = this.config.weights[tf];
      let signal = 0;

      // RSI
      if (ind.rsi !== null) {
        rsiSum += ind.rsi;
        rsiCount++;
        if (ind.rsi < ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.rsiLow')) signal += ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.rsiExtremeWeight');
        else if (ind.rsi > ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.rsiHigh')) signal -= ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.rsiExtremeWeight');
        else if (ind.rsi < ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.rsiSoftLow')) signal += ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.rsiSoftWeight');
        else if (ind.rsi > ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.rsiSoftHigh')) signal -= ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.rsiSoftWeight');
      }

      // Trend
      if (ind.trend === 'bullish') {
        signal += ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.trendWeight') * Math.min(1, ind.trendStrength);
        analysis.bullishCount++;
      } else if (ind.trend === 'bearish') {
        signal -= ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.trendWeight') * Math.min(1, ind.trendStrength);
        analysis.bearishCount++;
      } else {
        analysis.neutralCount++;
      }

      // MACD
      if (ind.macd) signal += ind.macd.bullish ? ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.macdWeight') : -ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.macdWeight');

      // Bollinger
      if (ind.bollinger && ind.price) {
        const bbRange = ind.bollinger.upper - ind.bollinger.lower;
        if (bbRange > 0) {
          const bbPos = (ind.price - ind.bollinger.lower) / bbRange;
          if (bbPos < ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.bbLow')) signal += ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.bbWeight');
          else if (bbPos > ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.bbHigh')) signal -= ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.bbWeight');
        }
      }

      signal = Math.max(-1, Math.min(1, signal));

      if (!primaryTrend && ind.trend && weight >= ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.primaryTrendMinimumWeight')) primaryTrend = ind.trend;
      if (ind.trend && primaryTrend) {
        trendTotal++;
        if (ind.trend === primaryTrend) trendMatches++;
      }

      weightedScore += signal * weight;
      totalWeight += weight;

      analysis.timeframeSignals[tf] = {
        signal: signal > ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.directionThreshold') ? 'bullish' : signal < -ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.directionThreshold') ? 'bearish' : 'neutral',
        strength: Math.abs(signal),
        rsi: ind.rsi === null ? null : Math.round(ind.rsi * 10) / 10,
        trend: ind.trend,
        weight,
      };
    }

    // Final scores
    if (totalWeight > 0) analysis.confluenceScore = weightedScore / totalWeight;
    if (rsiCount > 0) {
      analysis.rsiAverage = rsiSum / rsiCount;
      analysis.rsiExtreme = analysis.rsiAverage < ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.rsiLow') || analysis.rsiAverage > ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.rsiHigh');
    }
    if (trendTotal > 0) analysis.trendAlignment = trendMatches / trendTotal;

    const score = analysis.confluenceScore;
    if (score > ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.strongBiasThreshold')) analysis.overallBias = 'strong_bullish';
    else if (score > ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.directionThreshold')) analysis.overallBias = 'bullish';
    else if (score < -ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.strongBiasThreshold')) analysis.overallBias = 'strong_bearish';
    else if (score < -ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.directionThreshold')) analysis.overallBias = 'bearish';

    const agreementRatio = Math.max(analysis.bullishCount, analysis.bearishCount) /
      (analysis.bullishCount + analysis.bearishCount + analysis.neutralCount || 1);
    analysis.confidence = agreementRatio * analysis.trendAlignment;

    analysis.shouldTrade = analysis.confidence > ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.tradeConfidenceThreshold') && Math.abs(score) > ConfigLoader.getInternalsFileValue('multiTimeframe.scoring.directionThreshold');
    if (analysis.shouldTrade) {
      analysis.direction = score > 0 ? 'buy' : 'sell';
    }
    analysis.available = true;

    return analysis;
  }

  // ═══════════════════════════════════════════════════════════
  // SECTION 4: GETTERS + DASHBOARD
  // ═══════════════════════════════════════════════════════════

  /** Get indicator snapshot for a specific timeframe */
  getTimeframeIndicators(tf) {
    return this.indicators.get(tf) || null;
  }

  /** Get candle count per timeframe */
  getCandleCounts() {
    const counts = {};
    for (const [tf, arr] of this.candles) counts[tf] = arr.length;
    return counts;
  }

  /** Get raw candles for a timeframe (e.g., for chart rendering) */
  getCandles(tf) {
    return this.candles.get(tf) || [];
  }

  /** Dashboard snapshot */
  getSnapshot() {
    return {
      baseTimeframe: this.config.baseTimeframe,
      activeTimeframes: [...this.config.activeTimeframes],
      readyTimeframes: Array.from(this.readyTimeframes),
      candleCounts: this.getCandleCounts(),
      indicators: Object.fromEntries(this.indicators),
      stats: { ...this.stats },
    };
  }

  /** Cleanup */
  destroy() {
    this.removeAllListeners();
    this.candles.clear();
    this.indicators.clear();
    this.readyTimeframes.clear();
  }
}

module.exports = MultiTimeframeAdapter;
