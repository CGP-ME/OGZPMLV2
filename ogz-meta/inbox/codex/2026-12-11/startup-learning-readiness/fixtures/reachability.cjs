'use strict';
// Diagnostic only: real measurements and configured strategy selection; no orders.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const req = file => require(path.resolve(file));
req('test/helpers/require-isolation.cjs')();
const scratch = fs.mkdtempSync('/tmp/startup-learning-readiness-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline\nALPACA_API_SECRET=synthetic-offline\nKRAKEN_API_KEY=synthetic-offline\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const IndicatorEngine = req('core/indicators/IndicatorEngine');
const { EnhancedPatternChecker } = req('core/EnhancedPatternRecognition');
const { StrategyOrchestrator } = req('core/StrategyOrchestrator');
const TradingLoop = req('core/TradingLoop');
const scope = { symbol: 'RIOT', timeframe: '15m', brokerId: 'alpaca',
  accountId: 'synthetic-readiness', accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper' };
const inputPath = 'ogz-meta/inbox/codex/2026-12-10/matrix-entry-variants/fixtures/market.json';
const source = JSON.parse(fs.readFileSync(inputPath));
const checker = new EnhancedPatternChecker();
clearInterval(checker.memory._saveTimer);
const loop = new TradingLoop({ config: scope, patternChecker: checker, backtestFast: true,
  regimeDetection: Config.get('regimeDetection'), broadcastPatternAnalysis() {} });
const warmup = Config.get('entryLogic.warmupCandles');
const rows = [];
// Independent cold starts at different points of the same retained native data.
for (let offset = 0; offset < Math.min(64, source.length - 25); offset += 1) {
  const engine = new IndicatorEngine({ ...Config.get('indicators.engine'),
    ...Config.getInternalsFileValue('indicators.engine'), symbol: scope.symbol, tf: scope.timeframe });
  const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: scope.timeframe });
  const candles = [];
  for (let i = 0; i < 25; i += 1) {
    const candle = { ...source[offset + i], ...scope,
      etime: source[offset + i].t + 900000, historyComplete: true,
      historyOrigin: 'historical_replay', historyObservedAt: source[offset + i].t + 900000 };
    candles.push(candle);
    engine.updateCandle(candle);
    orchestrator.ingestMarketCandle(scope.symbol, candle);
    if (candles.length < warmup) continue;
    const indicators = engine.getSnapshot().indicators;
    const gathered = loop._gatherData(candle.c, { fibonacciDetector: null }, scope.symbol,
      { timestamp: candle.t, volume: candle.v }, scope.timeframe,
      { priceHistory: candles, indicators, structure: null });
    const mtf = orchestrator.captureDecisionMtf(scope.symbol, candle);
    const result = orchestrator.evaluate(gathered.indicators, gathered.patterns, gathered.regime, candles,
      { price: candle.c, symbol: scope.symbol, timeframe: scope.timeframe,
        patternMemory: checker.memory, patternScope: scope,
        mtf });
    rows.push({ offset, count: candles.length, candleTime: candle.t,
      mtfBaseFrameCandles: mtf.candles[scope.timeframe].length,
      featuresAvailable: gathered.featureRecord.available,
      unavailableFields: gathered.featureRecord.unavailableFields || [],
      bbPercentB: indicators.bbPercentB,
      direction: result.direction, winnerStrategy: result.winnerStrategy,
      confidence: result.confidence, exitContractPresent: Boolean(result.exitContract),
      eligiblePatterns: gathered.patterns.map(p => ({ name: p.name, direction: p.direction,
        confidence: p.confidence, featuresPresent: Array.isArray(p.features) })),
      unavailableStrategies: result.unavailableStrategies });
  }
}
const result = { inputSha256: crypto.createHash('sha256').update(fs.readFileSync(inputPath)).digest('hex'),
  warmup, bollingerPeriod: Config.get('indicators.engine.bbPeriod'),
  minTradeConfidence: Config.get('confidence.minTradeConfidence'),
  observations: rows.length,
  missingFeaturesWithSelectedDirection: rows.filter(row => !row.featuresAvailable && ['buy', 'sell'].includes(row.direction)),
  fullRows: rows };
console.log('READINESS_RESULT=' + JSON.stringify(result));
process.exit(0);
