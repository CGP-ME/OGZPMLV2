'use strict';

const TimeSeriesMomentum = require('../modules/TimeSeriesMomentum');

function candle(close, offset = 0) {
  return {
    o: close,
    h: close + 0.2,
    l: close - 0.2,
    c: close,
    v: 100000,
    t: Date.UTC(2026, 5, 15, 13, 30 + offset),
  };
}

function strategy(overrides = {}, exitOverrides = {}) {
  return new TimeSeriesMomentum({
    lookback: 3,
    trendPeriod: 5,
    atrPeriod: 3,
    minReturn: 0.005,
    allowShorts: false,
    confidenceBase: 0.50,
    confidenceReturnMultiplier: 4.0,
    maxConfidence: 0.85,
    ...overrides,
  }, {
    stopType: 'atr',
    atrStopMult: 2.0,
    trailType: 'atr',
    trailAtrMult: 1.0,
    tpMode: 'off',
    maxHoldMode: 'off',
    partialExit: {
      enabled: false,
      triggerR: 1,
      fraction: 0.5,
      remainderTrail: 'atr',
    },
    invalidationConditions: ['regime_change'],
    ...exitOverrides,
  });
}

describe('TimeSeriesMomentum', () => {
  test('emits long signal when trailing return and trend filter align', () => {
    const candles = [100, 101, 102, 103, 104, 105, 106].map(candle);

    const signal = strategy().evaluate({ priceHistory: candles, indicators: {} });

    expect(signal).toMatchObject({
      strategy: 'TimeSeriesMomentum',
      direction: 'buy',
    });
    expect(signal.confidence).toBeGreaterThan(0.50);
    expect(signal.confidence).toBeLessThanOrEqual(0.85);
    expect(signal.exitContractHint.maxHoldMode).toBe('off');
    expect(signal.exitContractHint.maxHoldTimeMinutes).toBeNull();
    expect(signal.exitContractHint.tpMode).toBe('off');
    expect(signal.exitContractHint.takeProfitPercent).toBeNull();
    expect(signal.exitContractHint.trailType).toBe('atr');
    expect(signal.signalData.trailingReturn).toBeGreaterThan(0.005);
  });

  test('blocks short signal unless allowShorts is explicit', () => {
    const candles = [106, 105, 104, 103, 102, 101, 100].map(candle);

    expect(strategy().evaluate({ priceHistory: candles, indicators: {} })).toEqual({
      evaluation: { status: 'no_signal', reason: expect.any(String) },
    });

    const signal = strategy({ allowShorts: true }).evaluate({ priceHistory: candles, indicators: {} });
    expect(signal).toMatchObject({
      strategy: 'TimeSeriesMomentum',
      direction: 'sell',
    });
  });

  test('fails loudly on invalid config instead of accepting a fallback', () => {
    expect(() => strategy({ lookback: 0 })).toThrow(/lookback must be a positive integer/);
    expect(() => strategy({}, { atrStopMult: 0 })).toThrow(/atrStopMult must be positive/);
    expect(() => strategy({}, { invalidationConditions: 'regime_change' })).toThrow(/must be an array/);
  });

  test('seals validated config against post-construction mutation', () => {
    const instance = strategy();

    expect(Object.isFrozen(instance.cfg)).toBe(true);
    expect(Object.isFrozen(instance.cfg.exit.invalidationConditions)).toBe(true);
    expect(() => {
      instance.cfg.exit.invalidationConditions.push('late_mutation');
    }).toThrow(TypeError);
    expect(() => {
      instance.cfg = { ...instance.cfg, lookback: 10 };
    }).toThrow(TypeError);
  });

  test('StrategyOrchestrator can register TimeSeriesMomentum in solo mode when enabled', () => {
    jest.resetModules();
    const originalEnv = process.env;
    process.env = {
      ...originalEnv,
      ENABLE_TRAI: 'false',
      ATR_FILTER_ENABLED: 'false',
      MIN_STRATEGY_CONFIDENCE: '0.35',
    };
    let ConfigLoader;

    try {
      ConfigLoader = require('../foundation/ConfigLoader');
      ConfigLoader.setOverrides({
        strategies: { soloFilter: ['TimeSeriesMomentum'] },
        pipeline: { enableTimeSeriesMomentum: true },
      });
      const { StrategyOrchestrator } = require('../core/StrategyOrchestrator');
      const orchestrator = new StrategyOrchestrator({ minConfluenceCount: 1 });

      expect(orchestrator.strategies.map(item => item.name)).toEqual(['TimeSeriesMomentum']);
    } finally {
      if (ConfigLoader) ConfigLoader.clearOverrides();
      process.env = originalEnv;
    }
  });

  test('StrategyOrchestrator fails loudly when solo TimeSeriesMomentum is requested without enable flag', () => {
    jest.resetModules();
    const originalEnv = process.env;
    process.env = {
      ...originalEnv,
      ENABLE_TRAI: 'false',
    };
    let ConfigLoader;

    try {
      ConfigLoader = require('../foundation/ConfigLoader');
      ConfigLoader.setOverrides({
        strategies: { soloFilter: ['TimeSeriesMomentum'] },
        pipeline: { enableTimeSeriesMomentum: false },
      });
      const { StrategyOrchestrator } = require('../core/StrategyOrchestrator');
      expect(() => new StrategyOrchestrator({ minConfluenceCount: 1 }))
        .toThrow(/TimeSeriesMomentum was requested but its pipeline toggle is disabled/);
    } finally {
      if (ConfigLoader) ConfigLoader.clearOverrides();
      process.env = originalEnv;
    }
  });

  test('StrategyOrchestrator keeps wake strategy modules isolated per symbol', () => {
    jest.resetModules();
    const originalEnv = process.env;
    process.env = {
      ...originalEnv,
      PROFILE: 'paper',
      WEBSOCKET_AUTH_TOKEN: 'test-dashboard-token',
      ALPACA_API_KEY: 'test-alpaca-key',
      ALPACA_API_SECRET: 'test-alpaca-secret',
      KRAKEN_API_KEY: 'test-kraken-key',
      KRAKEN_API_SECRET: 'test-kraken-secret',
      SOLO_STRATEGY: 'TimeSeriesMomentum',
      ENABLE_TSMOM: 'true',
      ENABLE_TRAI: 'false',
      ATR_FILTER_ENABLED: 'false',
    };

    try {
      require('../foundation/ConfigLoader').load({ force: true, silent: true, loadDotenv: false });
      const { StrategyOrchestrator } = require('../core/StrategyOrchestrator');
      const orchestrator = new StrategyOrchestrator({ minConfluenceCount: 1, mtfBaseTimeframe: '15m' });
      const fallback = { symbol: 'fallback' };
      let created = 0;
      const factory = () => ({ created: created += 1 });

      const tslaModule = orchestrator._getSymbolStrategyModule('TimeSeriesMomentum', 'TSLA', '15m', fallback, factory);
      const nvdaModule = orchestrator._getSymbolStrategyModule('TimeSeriesMomentum', 'NVDA', '15m', fallback, factory);
      const tslaAgain = orchestrator._getSymbolStrategyModule('TimeSeriesMomentum', 'TSLA', '15m', fallback, factory);
      const missingSymbol = orchestrator._getSymbolStrategyModule('TimeSeriesMomentum', '', null, fallback, factory);

      expect(tslaModule).not.toBe(nvdaModule);
      expect(tslaAgain).toBe(tslaModule);
      expect(missingSymbol).toBe(fallback);
      expect(created).toBe(2);
    } finally {
      process.env = originalEnv;
    }
  });
});
