'use strict';

const ConfigLoader = require('../foundation/ConfigLoader');
const { IndicatorCalculator } = require('../core/IndicatorCalculator');
const { c } = require('../core/CandleHelper');
const { getInstance: getExitContractManager } = require('../core/ExitContractManager');

function requiredRsiNumber(config, key, { min = null, max = null, integer = false, path = `strategies.RSI.${key}` } = {}) {
  const value = config?.[key];
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw new Error(`[RSI-CONFIG] ${path} must be a finite number (got ${value})`);
  }
  if (integer && !Number.isInteger(numeric)) {
    throw new Error(`[RSI-CONFIG] ${path} must be an integer (got ${numeric})`);
  }
  if (min != null && numeric < min) {
    throw new Error(`[RSI-CONFIG] ${path} must be >= ${min} (got ${numeric})`);
  }
  if (max != null && numeric > max) {
    throw new Error(`[RSI-CONFIG] ${path} must be <= ${max} (got ${numeric})`);
  }
  return numeric;
}

function requiredRsiConfig() {
  const config = ConfigLoader.get('strategies.RSI');
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('[RSI-CONFIG] strategies.RSI must be an object');
  }
  const regimeMaFilter = config.regimeMaFilter;
  if (!regimeMaFilter || typeof regimeMaFilter !== 'object' || Array.isArray(regimeMaFilter)) {
    throw new Error('[RSI-CONFIG] strategies.RSI.regimeMaFilter must be an object');
  }
  const allowedTimeframes = ['trading', '1h', '4h'];
  if (typeof regimeMaFilter.timeframe !== 'string' || !allowedTimeframes.includes(regimeMaFilter.timeframe)) {
    throw new Error(`[RSI-CONFIG] strategies.RSI.regimeMaFilter.timeframe must be one of ${allowedTimeframes.join(', ')}`);
  }
  if (typeof regimeMaFilter.enabled !== 'boolean') {
    throw new Error('[RSI-CONFIG] strategies.RSI.regimeMaFilter.enabled must be boolean');
  }

  const resolved = {
    period: requiredRsiNumber(config, 'period', { min: 1, integer: true }),
    buyBelow: requiredRsiNumber(config, 'buyBelow', { min: 1, max: 99 }),
    exitAbove: requiredRsiNumber(config, 'exitAbove', { min: 1, max: 99 }),
    confidenceBase: requiredRsiNumber(config, 'confidenceBase', { min: 0, max: 1 }),
    confidenceDepthRange: requiredRsiNumber(config, 'confidenceDepthRange', { min: 0.000001 }),
    confidenceDepthMultiplier: requiredRsiNumber(config, 'confidenceDepthMultiplier', { min: 0, max: 1 }),
    maxConfidence: requiredRsiNumber(config, 'maxConfidence', { min: 0, max: 1 }),
    regimeMaFilter: {
      enabled: regimeMaFilter.enabled,
      period: requiredRsiNumber(regimeMaFilter, 'period', { min: 1, integer: true, path: 'strategies.RSI.regimeMaFilter.period' }),
      timeframe: regimeMaFilter.timeframe,
    },
  };
  if (resolved.buyBelow >= resolved.exitAbove) {
    throw new Error(`[RSI-CONFIG] strategies.RSI.buyBelow (${resolved.buyBelow}) must be < exitAbove (${resolved.exitAbove})`);
  }
  return resolved;
}

// Owns the RSI setup, regime-MA filter, confidence, MTF decisions and exit hints.
class RSIStrategy {
  constructor({ diagnostics, getMtfCandles, getMtfIndicators }) {
    this.name = 'RSI';
    this.diagnostics = diagnostics;
    this.getMtfCandles = getMtfCandles;
    this.getMtfIndicators = getMtfIndicators;
  }

  evaluate(ctx) {
    const diagRSI = this.diagnostics;
    diagRSI.evaluated++;
    const candles = ctx.priceHistory;
    const rsiConfig = requiredRsiConfig();
    if (!Array.isArray(candles) || candles.length < rsiConfig.period + 1) return { evaluation: {
      status: 'no_signal', reason: `RSI(${rsiConfig.period}) needs ${rsiConfig.period + 1} candles`,
    } };

    const rsi = IndicatorCalculator.calculateRSI(candles, rsiConfig.period);
    if (!Number.isFinite(rsi)) return { evaluation: {
      status: 'no_signal', reason: `RSI(${rsiConfig.period}) measurement is unavailable`,
    } };
    diagRSI.moduleNonNull++;

    if (rsi >= rsiConfig.buyBelow) return { evaluation: {
      status: 'no_signal',
      reason: `RSI(${rsiConfig.period}) ${rsi.toFixed(2)} is not below the configured buy threshold ${rsiConfig.buyBelow}`,
    } };
    diagRSI.nonNeutral++;

    const regimeMa = this._resolveRsiRegimeMa(ctx, rsiConfig.regimeMaFilter);
    if (!regimeMa.allowed) return { evaluation: {
      status: 'no_signal',
      reason: regimeMa.reason === 'regime_ma_unavailable'
        ? `RSI regime MA${regimeMa.period} is unavailable on ${regimeMa.timeframe}`
        : `RSI price ${regimeMa.price} is not above regime MA${regimeMa.period} ${regimeMa.ma} on ${regimeMa.timeframe}`,
    } };

    const strength = Math.min(1.0, (rsiConfig.buyBelow - rsi) / rsiConfig.confidenceDepthRange);
    const confidence = Math.min(
      rsiConfig.maxConfidence,
      rsiConfig.confidenceBase + (strength * rsiConfig.confidenceDepthMultiplier)
    );
    if (confidence < ConfigLoader.get('confidence.minStrategyConfidence')) return { evaluation: {
      status: 'rejected', direction: 'buy', confidence,
      rejectedBy: 'strategy_confidence_threshold',
      reason: `Base confidence ${(confidence * 100).toFixed(1)}% below configured strategy minimum ${(ConfigLoader.get('confidence.minStrategyConfidence') * 100).toFixed(1)}%`,
    } };
    diagRSI.passedConf++;

    return {
      direction: 'buy',
      confidence,
      reason: `RSI(${rsiConfig.period}) mean reversion buy (${rsi.toFixed(1)} < ${rsiConfig.buyBelow}) above ${rsiConfig.regimeMaFilter.period}MA`,
      signalData: {
        rsi,
        rsiPeriod: rsiConfig.period,
        buyBelow: rsiConfig.buyBelow,
        exitAbove: rsiConfig.exitAbove,
        regimeMa,
      },
      exitContractHint: {
        ...getExitContractManager().getDefaultContract('RSI', { timeframe: ctx.extras?.timeframe }),
        rsiPeriod: rsiConfig.period,
        rsiExitLong: rsiConfig.exitAbove,
      },
    };
  }

  _resolveRsiRegimeMa(ctx, filter) {
    if (!filter.enabled) {
      return { allowed: true, enabled: false, timeframe: filter.timeframe, period: filter.period };
    }

    const timeframe = filter.timeframe;
    const period = filter.period;
    const tradingCandles = Array.isArray(ctx.priceHistory) ? ctx.priceHistory : [];
    let candles = tradingCandles;
    let latestPrice = tradingCandles.length > 0 ? c(tradingCandles[tradingCandles.length - 1]) : null;
    let ma = null;

    if (timeframe === 'trading') {
      if (period === 200 && Number.isFinite(ctx.indicators?.sma200)) {
        ma = ctx.indicators.sma200;
      } else {
        ma = IndicatorCalculator.calculateSMA(candles, period);
      }
    } else {
      candles = this.getMtfCandles(ctx, timeframe);
      latestPrice = candles.length > 0 ? c(candles[candles.length - 1]) : null;
      ma = IndicatorCalculator.calculateSMA(candles, period);
    }

    if (!Number.isFinite(latestPrice) || !Number.isFinite(ma)) {
      return {
        allowed: false,
        enabled: true,
        timeframe,
        period,
        price: Number.isFinite(latestPrice) ? latestPrice : null,
        ma: Number.isFinite(ma) ? ma : null,
        reason: 'regime_ma_unavailable',
      };
    }

    const price = Number(latestPrice);
    const maValue = Number(ma);
    return {
      allowed: price > maValue,
      enabled: true,
      timeframe,
      period,
      price,
      ma: maValue,
      reason: price > maValue ? 'price_above_regime_ma' : 'price_not_above_regime_ma',
    };
  }

  applyMtfConfluence(result, ctx, { applyPenalty, add, finiteConfigNumber, isMtfTrendConflicting }) {
    const cfg = ConfigLoader.get('orchestrator.rsiMtf');
    const tf4h = this.getMtfIndicators(ctx, '4h');
    if (cfg.penalizeAgainst4hTrend === true && tf4h && isMtfTrendConflicting(tf4h, result.direction)) {
      const multiplier = finiteConfigNumber(cfg.fourHourTrendConflictMultiplier, 'rsiMtf.fourHourTrendConflictMultiplier', 0);
      applyPenalty('rsi_mtf_4h_trend_conflict_penalty', multiplier, 'RSI 4h trend conflicts with mean-reversion direction', {
        timeframe: '4h',
        mtfTrend: tf4h.trend,
        direction: result.direction,
      });
    }
    const tf1h = this.getMtfIndicators(ctx, '1h');
    const hourlyRsi = tf1h?.rsi;
    const buyMax = finiteConfigNumber(cfg.hourlyRsiBuyMax, 'rsiMtf.hourlyRsiBuyMax', 0);
    const sellMin = finiteConfigNumber(cfg.hourlyRsiSellMin, 'rsiMtf.hourlyRsiSellMin', 0);
    const alignedHourlyRsi = Number.isFinite(hourlyRsi) && (
      (result.direction === 'buy' && hourlyRsi < buyMax) ||
      (result.direction === 'sell' && hourlyRsi > sellMin)
    );
    if (alignedHourlyRsi) {
      const boost = finiteConfigNumber(cfg.hourlyRsiAlignBoost, 'rsiMtf.hourlyRsiAlignBoost', 0);
      add('rsi_mtf_1h_rsi_boost', boost, {
        timeframe: '1h',
        hourlyRsi,
        direction: result.direction,
      });
    }
  }
}

module.exports = RSIStrategy;
