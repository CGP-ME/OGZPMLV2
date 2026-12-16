'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();

// The host supplies Git blobs in memory. Writes below affect only the launcher's
// disposable source snapshot, before any trading module is imported.
const pin = JSON.parse(fs.readFileSync(0, 'utf8'));
assert.equal(pin.tree, '9bf6668d386c1fb5ee9c39b11b0311a1961f7911');
for (const [file, encoded] of Object.entries(pin.overlay)) {
  assert(!path.isAbsolute(file) && !file.split('/').includes('..'));
  const target = path.join(root, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, Buffer.from(encoded, 'base64'));
}
for (const file of pin.absent) {
  assert(!path.isAbsolute(file) && !file.split('/').includes('..'));
  fs.rmSync(path.join(root, file), { force: true });
}
for (const [file, expected] of Object.entries(pin.manifest)) {
  const bytes = fs.readFileSync(path.join(root, file));
  const blob = crypto.createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  assert.equal(blob, expected, `source pin ${file}`);
}
console.log('PINNED_SOURCE ' + JSON.stringify({ tree: pin.tree, count: Object.keys(pin.manifest).length,
  overlaidPaths: Object.keys(pin.overlay), absent: pin.absent }));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'regime-independent-'));
const env = path.join(temp, 'fixture.env');
fs.writeFileSync(env, 'ALPACA_API_KEY=synthetic-regime-key\nALPACA_API_SECRET=synthetic-regime-secret\nKRAKEN_API_KEY=synthetic-regime-key\nKRAKEN_API_SECRET=synthetic-regime-secret\nWEBSOCKET_AUTH_TOKEN=synthetic-regime-token\n');
process.env.DOTENV_CONFIG_PATH = env;
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const loaded = ConfigLoader.load({ silent: true });
const { RegimeDetector } = require(path.join(root, 'core/RegimeDetector'));
const IndicatorEngine = require(path.join(root, 'core/indicators/IndicatorEngine'));
const { ExitContractManager } = require(path.join(root, 'core/ExitContractManager'));
const PolicyBuilder = require(path.join(root, 'core/PolicyBuilder'));
const { freezePolicy } = require(path.join(root, 'core/dto/FrozenExitPolicy'));
const TradingLoop = require(path.join(root, 'core/TradingLoop'));
const RSI2MeanReversion = require(path.join(root, 'modules/RSI2MeanReversion'));
const checks = [];
const observations = [];
function check(name, actual, expected) {
  let pass = true;
  try { assert.deepEqual(actual, expected); } catch { pass = false; }
  checks.push({ name, pass, actual, expected });
}
const scope = { symbol: 'BTC-USD', brokerId: 'kraken', accountId: 'synthetic-regime-account',
  assetClass: 'crypto', executionMode: 'paper' };
const start = Date.parse('2026-12-14T00:00:00Z');
const config = ConfigLoader.get('regimeDetection');
function frame(kind, timeframe = '15m', count = 220) {
  const step = timeframe === '1m' ? 60000 : 900000;
  const candles = Array.from({ length: count }, (_, i) => {
    const c = kind === 'up' ? 100 * 1.01 ** i : kind === 'down' ? 100 * 0.99 ** i
      : kind === 'rsi-entry' ? (i < 210 ? 100 + i * 0.1 : 120.9 - (i - 209) * 0.2)
        : 100 + (i % 2 ? 0.1 : -0.1);
    const o = c * (kind === 'down' ? 1.002 : 0.998);
    return { ...scope, timeframe, t: start + i * step, etime: start + (i + 1) * step,
      o, h: Math.max(o, c) + 0.2, l: Math.min(o, c) - 0.2, c, v: 1000,
      historyComplete: true, historyOrigin: 'broker_rest' };
  });
  const indicatorEngine = new IndicatorEngine({ ...ConfigLoader.get('indicators.engine'),
    ...ConfigLoader.get('internals.indicators.engine'), tf: timeframe, symbol: scope.symbol });
  indicatorEngine.computeBatch(candles);
  return { timeframe, indicatorEngine, priceHistory: candles, marketData: { ...scope, timeframe,
    price: candles.at(-1).c, eventTimeMs: candles.at(-1).etime, timestamp: candles.at(-1).etime } };
}
function detect(f, history = f.priceHistory, indicators = f.indicatorEngine.getSnapshot().indicators) {
  return new RegimeDetector(config).detect(indicators, history,
    { timeframe: f.timeframe, atrPeriod: f.indicatorEngine.config.atrPeriod }).input;
}
const up = frame('up');
const down = frame('down');
const ranging = frame('range');
const inputs = { up: detect(up), down: detect(down), range: detect(ranging) };
for (const [kind, value] of Object.entries(inputs)) {
  check(`${kind} valid input`, value.available, true);
  check(`${kind} actual ATR definition`, value.definition.volatility,
    { source: 'IndicatorEngine.atrPercent', atrPeriod: 14 });
}
check('up classification', inputs.up.regime, 'trending_up');
check('down classification', inputs.down.regime, 'trending_down');
check('range classification', inputs.range.regime, 'ranging');

const manager = new ExitContractManager();
function makeTrade(input, direction = 'long') {
  const exitContract = manager.createExitContract('RSI2MeanReversion', {}, { timeframe: input.timeframe, volatility: 1 });
  // Same property handoff as the inspected StrategyOrchestrator producer.
  exitContract.regimeChange = structuredClone(input);
  const frozenExitPolicy = PolicyBuilder.buildForTrade({ strategyName: 'RSI2MeanReversion', exitContract,
    nowMs: input.observedAtMs, volatility: 1, confidence: 0.7, marketCondition: input.regime,
    entryDirection: direction, configuration: ConfigLoader.getReceipt() });
  return { ...scope, id: `fixture-${direction}`, orderId: `fixture-${direction}`, direction,
    timeframe: input.timeframe, entryPrice: 100, entryTime: input.observedAtMs,
    entryStrategy: 'RSI2MeanReversion', regimeAtEntry: input.regime, exitContract, frozenExitPolicy };
}
function evaluate(trade, input, extra = {}) {
  return manager.checkInvalidationConditions(['regime_change'], trade, {}, {
    symbol: scope.symbol, timeframe: trade.timeframe, regimeInput: input, ...extra });
}
for (const direction of ['long', 'short']) {
  const original = makeTrade(direction === 'long' ? inputs.up : inputs.down, direction);
  const restored = JSON.parse(JSON.stringify(original));
  restored.frozenExitPolicy = freezePolicy(restored.frozenExitPolicy);
  check(`${direction} saved provenance`, restored.frozenExitPolicy.contract.regimeChange, original.frozenExitPolicy.contract.regimeChange);
  check(`${direction} saved hash`, restored.frozenExitPolicy.policyHash, original.frozenExitPolicy.policyHash);
  const unchanged = evaluate(restored, direction === 'long' ? inputs.up : inputs.down);
  const changed = evaluate(restored, direction === 'long' ? inputs.down : inputs.up);
  check(`${direction} same regime`, [unchanged.triggered, unchanged.regimeChange.available], [false, true]);
  check(`${direction} changed regime`, [changed.triggered, changed.regimeChange.available], [true, true]);
  const stop = manager.checkExitConditions(restored, direction === 'long' ? 98 : 102,
    { timeframe: '15m', currentTime: restored.entryTime + 60000, regimeInput: null });
  check(`${direction} stop independent of missing regime`, [stop.shouldExit, stop.exitReason], [true, 'stop_loss']);
  observations.push({ name: `${direction}-saved-exit`, unchanged, changed, stop });
}

const trade = makeTrade(inputs.up);
const changedDefinition = structuredClone(inputs.down);
changedDefinition.definition.configuration.trendLookback += 1;
const mismatchEntry = { ...trade, regimeAtEntry: 'ranging' };
const legacy = { ...trade, frozenExitPolicy: { contract: {} } };
const insufficient = detect(up, up.priceHistory.slice(0, 9));
const noTimestamp = detect(up, up.priceHistory.map((row, i, all) => i === all.length - 1 ? { ...row, etime: undefined } : row));
const boundaryCases = [
  ['legacy entry', legacy, inputs.down, {}, 'missing_entry_regime_provenance'],
  ['missing current', trade, undefined, {}, 'missing_current_regime_input'],
  ['insufficient current', trade, insufficient, {}, 'current_insufficient_regime_history'],
  ['current timestamp absent', trade, noTimestamp, {}, 'current_regime_observation_time_unavailable'],
  ['current frame differs', trade, { ...inputs.down, timeframe: '1m' }, {}, 'regime_timeframe_mismatch'],
  ['caller frame differs', trade, inputs.down, { timeframe: '1m' }, 'regime_timeframe_mismatch'],
  ['definition changed', trade, changedDefinition, {}, 'regime_definition_changed'],
  ['saved label mismatch', mismatchEntry, inputs.down, {}, 'entry_regime_record_mismatch'],
];
for (const [name, saved, current, extra, reason] of boundaryCases) {
  const result = evaluate(saved, current, extra);
  check(name, [result.triggered, result.regimeChange.available, result.regimeChange.reason], [false, false, reason]);
  observations.push({ name, result });
}

const frames = new Map([['15m', down], ['1m', frame('up', '1m')]]);
const calls = [];
const loop = new TradingLoop({ regimeDetection: config,
  getSymbolTimeframeContext(symbol, timeframe) { calls.push({ symbol, timeframe }); return frames.get(timeframe); } });
const exitContext = loop._getTradeExitContext(scope.symbol, trade);
check('actual current exit selects saved trade frame', calls, [{ symbol: scope.symbol, timeframe: '15m' }]);
check('actual current exit input matches detector', exitContext.regimeInput, inputs.down);
check('actual current exit comparison', evaluate(trade, exitContext.regimeInput).triggered, true);
observations.push({ name: 'actual-trade-frame-exit-context', timeframe: exitContext.exitTimeframe,
  input: exitContext.regimeInput, alternateFrameInput: detect(frames.get('1m')) });

const entryFrame = frame('rsi-entry');
const entryStrategy = new RSI2MeanReversion(ConfigLoader.get('strategies.RSI2MeanReversion'), ConfigLoader.get('exitContracts.RSI2MeanReversion'));
const signal = entryStrategy.evaluate({ priceHistory: entryFrame.priceHistory,
  indicators: entryFrame.indicatorEngine.getSnapshot().indicators });
check('current configured RSI2 entry reachable', signal?.direction, 'buy');
const entryInput = detect(entryFrame);
check('reachable RSI2 entry regime available', entryInput.available, true);
observations.push({ name: 'current-config-rsi2-entry', signal, input: entryInput });

const results = { candidateTree: pin.tree, configErrors: loaded.errors,
  configuredStrategyFlags: { RSI2MeanReversion: ConfigLoader.get('pipeline.enableRSI2MeanReversion'),
    MarketRegime: ConfigLoader.get('pipeline.enableMarketRegime') },
  source: Object.fromEntries(Object.keys(require.cache).filter(file => file.startsWith(root + path.sep)
    && !file.includes('/node_modules/') && !file.includes('/ogz-meta/')).map(file => [path.relative(root, file),
      crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')])),
  boundaries: ['Synthetic native candles and synthetic credentials only',
    'Actual detector, IndicatorEngine, PolicyBuilder, FrozenExitPolicy, ECM and TradingLoop exit-context method',
    'Frame lookup is a fixture data provider; no detector, policy or exit method is mocked',
    'Contract provenance handoff is source-traced; this fixture does not run full orchestrator arbitration or broker fills',
    'JSON policy round trip is exercised; host StateManager journals and runtime are not read'],
  inputs, checks, observations, passed: checks.filter(row => row.pass).length,
  failed: checks.filter(row => !row.pass).length };
console.log('REGIME_REVIEW_RESULT ' + JSON.stringify(results));
process.exitCode = results.failed ? 1 : 0;
