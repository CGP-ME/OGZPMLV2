'use strict';

const { c } = require('../core/CandleHelper');
const { IndicatorCalculator } = require('../core/IndicatorCalculator');
const ConfigLoader = require('../foundation/ConfigLoader');

const REQUIRED_NUMERIC_KEYS = [
  'entryPeriod',
  'atrPeriod',
];

const REQUIRED_EXIT_NUMERIC_KEYS = [
  'atrStopMult',
  'trailChannelBars',
];

const REQUIRED_EXIT_STRING_KEYS = [
  'stopType',
  'trailType',
  'tpMode',
  'maxHoldMode',
];

function readEntryConfig(config) {
  const cfg = config;
  const missing = REQUIRED_NUMERIC_KEYS.filter(key => !Number.isFinite(Number(cfg[key])));
  if (missing.length > 0) {
    throw new Error(`[DonchianBreakout] missing finite config key(s): ${missing.join(', ')}`);
  }
  if (!Number.isInteger(Number(cfg.entryPeriod)) || Number(cfg.entryPeriod) <= 0) {
    throw new Error(`[DonchianBreakout] entryPeriod must be a positive integer (got ${cfg.entryPeriod})`);
  }
  if (!Number.isInteger(Number(cfg.atrPeriod)) || Number(cfg.atrPeriod) <= 0) {
    throw new Error(`[DonchianBreakout] atrPeriod must be a positive integer (got ${cfg.atrPeriod})`);
  }
  return cfg;
}

function readExitConfig(config) {
  const cfg = config;
  const missing = REQUIRED_EXIT_NUMERIC_KEYS.filter(key => !Number.isFinite(Number(cfg[key])));
  if (missing.length > 0) {
    throw new Error(`[DonchianBreakout] missing finite exit config key(s): ${missing.join(', ')}`);
  }
  const missingStrings = REQUIRED_EXIT_STRING_KEYS.filter(key => typeof cfg[key] !== 'string' || cfg[key].trim() === '');
  if (missingStrings.length > 0) {
    throw new Error(`[DonchianBreakout] missing string exit config key(s): ${missingStrings.join(', ')}`);
  }
  for (const key of REQUIRED_EXIT_NUMERIC_KEYS) {
    if (Number(cfg[key]) <= 0) {
      throw new Error(`[DonchianBreakout] ${key} must be positive (got ${cfg[key]})`);
    }
  }
  if (cfg.stopType !== 'structural') {
    throw new Error(`[DonchianBreakout] stopType must be structural (got ${cfg.stopType})`);
  }
  if (cfg.trailType !== 'channel') {
    throw new Error(`[DonchianBreakout] trailType must be channel (got ${cfg.trailType})`);
  }
  if (cfg.tpMode !== 'off') {
    throw new Error(`[DonchianBreakout] tpMode must be off (got ${cfg.tpMode})`);
  }
  if (cfg.maxHoldMode !== 'off') {
    throw new Error(`[DonchianBreakout] maxHoldMode must be off (got ${cfg.maxHoldMode})`);
  }
  if (cfg.invalidationConditions !== undefined && !Array.isArray(cfg.invalidationConditions)) {
    throw new Error('[DonchianBreakout] invalidationConditions must be an array when provided');
  }
  return cfg;
}

class DonchianBreakout {
  constructor(entryConfig, exitConfig) {
    this.configure(entryConfig, exitConfig);
  }

  configure(entryConfig, exitConfig) {
    const entry = readEntryConfig(entryConfig);
    const exit = readExitConfig(exitConfig);

    this.entryPeriod = Number(entry.entryPeriod);
    this.atrPeriod = Number(entry.atrPeriod);
    this.atrStopMult = Number(exit.atrStopMult);
    this.allowShorts = entry.allowShorts === true;
    this.minHistory = Math.max(this.entryPeriod + 2, this.atrPeriod + 2);

    this.exit = {
      stopType: exit.stopType,
      trailType: exit.trailType,
      trailChannelBars: Number(exit.trailChannelBars),
      tpMode: exit.tpMode,
      maxHoldMode: exit.maxHoldMode,
      partialExit: { ...exit.partialExit },
      invalidationConditions: [...exit.invalidationConditions],
    };
    this.entryConfigurationInput = entryConfig;
    this.exitConfigurationInput = exitConfig;
  }

  evaluate(ctx, entryConfig = this.entryConfigurationInput, exitConfig = this.exitConfigurationInput) {
    if (entryConfig !== this.entryConfigurationInput || exitConfig !== this.exitConfigurationInput) {
      this.configure(entryConfig, exitConfig);
    }
    const candles = ctx && ctx.priceHistory;
    if (!Array.isArray(candles) || candles.length < this.minHistory) {
      return { evaluation: { status: 'no_signal', reason: `Donchian warmup: ${Array.isArray(candles) ? candles.length : 0}/${this.minHistory} candles` } };
    }

    const price = c(candles[candles.length - 1]);
    if (!Number.isFinite(price) || price <= 0) {
      return { evaluation: { status: 'no_signal', reason: `Donchian requires a positive finite close; received ${price}` } };
    }

    const channel = IndicatorCalculator.calculateDonchian(candles.slice(0, -1), this.entryPeriod);
    if (!channel) {
      return { evaluation: { status: 'no_signal', reason: `Prior ${this.entryPeriod}-bar Donchian channel unavailable` } };
    }

    // The shared indicator ATR may use a different period. This strategy's
    // configured period owns both its warmup and its stop calculation.
    const atr = IndicatorCalculator.calculateATR(candles, this.atrPeriod);
    if (!Number.isFinite(atr) || atr <= 0) {
      return { evaluation: { status: 'no_signal', reason: `Donchian requires positive finite ATR(${this.atrPeriod}); received ${atr}` } };
    }

    const stopPct = (this.atrStopMult * atr) / price * 100;

    if (price > channel.upper) {
      const extensionAtr = (price - channel.upper) / atr;
      return this._signal(
        'buy',
        this._confidence(extensionAtr),
        stopPct,
        channel,
        `Donchian breakout buy: close ${price.toFixed(2)} > prior ${this.entryPeriod}-bar high ${channel.upper.toFixed(2)}`
      );
    }

    if (this.allowShorts && price < channel.lower) {
      const extensionAtr = (channel.lower - price) / atr;
      return this._signal(
        'sell',
        this._confidence(extensionAtr),
        stopPct,
        channel,
        `Donchian breakout sell: close ${price.toFixed(2)} < prior ${this.entryPeriod}-bar low ${channel.lower.toFixed(2)}`
      );
    }

    return { evaluation: { status: 'no_signal', reason: `Donchian close ${price} has not exceeded prior ${this.entryPeriod}-bar high ${channel.upper}; ${this.allowShorts ? `short breakout requires close below prior low ${channel.lower}` : 'short entries disabled'}` } };
  }

  _signal(direction, confidence, stopPct, channel, reason) {
    return {
      strategy: 'DonchianBreakout',
      direction,
      confidence,
      reason,
      exitContractHint: {
        stopLossPercent: -Math.abs(stopPct),
        stopType: this.exit.stopType,
        atrStopMult: this.atrStopMult,
        atrPeriod: this.atrPeriod,
        takeProfitPercent: null,
        tpMode: this.exit.tpMode,
        trailingStopPercent: null,
        trailingActivation: null,
        trailType: this.exit.trailType,
        trailChannelBars: this.exit.trailChannelBars,
        maxHoldTimeMinutes: null,
        maxHoldMode: this.exit.maxHoldMode,
        partialExit: { ...this.exit.partialExit },
        donchianChannelUpper: channel.upper,
        donchianChannelLower: channel.lower,
        invalidationConditions: [...this.exit.invalidationConditions],
      },
    };
  }

  _confidence(extensionAtr) {
    const confidence = ConfigLoader.getInternalsFileValue('strategies.DonchianBreakout.confidence');
    return Math.max(0, Math.min(1, confidence.base + Math.min(confidence.extensionCap, extensionAtr * confidence.extensionScale)));
  }

  getState() {
    return {
      strategy: 'DonchianBreakout',
      entryPeriod: this.entryPeriod,
      atrPeriod: this.atrPeriod,
      atrStopMult: this.atrStopMult,
      allowShorts: this.allowShorts,
    };
  }
}

module.exports = DonchianBreakout;
