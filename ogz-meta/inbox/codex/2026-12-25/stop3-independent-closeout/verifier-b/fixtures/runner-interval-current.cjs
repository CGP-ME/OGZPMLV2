// Verifier B current-source adaptation; see adaptations.json.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const variant = process.argv[2] || 'base';
const direction = process.argv[3] || 'long';
const scenario = process.argv[4] || 'next';
const suppliedNext = scenario !== 'no-next';
const shape = process.argv[5] || 'hammer';
const sha = x => crypto.createHash('sha256').update(x).digest('hex');
const output = path.join(__dirname, 'isolated-output', `${variant}-${direction}-${suppliedNext ? 'next' : 'no-next'}`);
fs.mkdirSync(output, { recursive: true });
process.env.PROFILE = 'backtest-all';
process.env.WEBSOCKET_AUTH_TOKEN = 'synthetic-isolated-timing';
process.env.ALPACA_API_KEY = 'synthetic-isolated-timing';
process.env.ALPACA_API_SECRET = 'synthetic-isolated-timing';
fs.writeFileSync(path.join(root, '.env'), 'ALPACA_API_KEY=synthetic-isolated-timing\nALPACA_API_SECRET=synthetic-isolated-timing\nWEBSOCKET_AUTH_TOKEN=synthetic-isolated-timing\n');
const start = Date.parse('2026-12-21T14:30:00Z'), interval = 900000;
const bar = (t, o, h, l, c, timeframe = '15m') => ({
  symbol: 'TSLA', timeframe, t, etime: t + (timeframe === '1d' ? 86400000 : interval),
  o, h, l, c, v: 100000, historyComplete: true,
});
const daily = Array.from({ length: 51 }, (_, i) => bar(Date.parse('2026-10-30T00:00:00Z') + i * 86400000, 10, 10.1, 9.9, 10, '1d'));
const warmup = Array.from({ length: 60 }, (_, i) => bar(start - (60 - i) * interval, 10, 10.02, 9.98, 10));
const opening = bar(start, 10, 10.12, 9.88, 10.01);
const exit = direction === 'long' ? bar(start + interval, 9.87, 9.875, 9.82, 9.84)
  : bar(start + interval, 10.13, 10.18, 10.125, 10.16);
const signal = shape === 'hammer'
  ? direction === 'long' ? bar(start + 2 * interval, 9.83, 9.855, 9.7, 9.85)
    : bar(start + 2 * interval, 10.17, 10.3, 10.145, 10.15)
  : direction === 'long' ? bar(start + 2 * interval, 9.835, 9.879, 9.83, 9.877)
    : bar(start + 2 * interval, 10.165, 10.17, 10.121, 10.123);
const next = shape === 'hammer'
  ? direction === 'long' ? bar(start + 3 * interval, 9.90, 9.95, 9.89, 9.94)
    : bar(start + 3 * interval, 10.10, 10.11, 10.05, 10.06)
  : direction === 'long' ? bar(start + 3 * interval, 9.86, 9.88, 9.86, 9.87)
    : bar(start + 3 * interval, 10.14, 10.16, 10.12, 10.13);
if(scenario==='gap'){next.t+=2*interval;next.etime+=2*interval;}
if(scenario==='end'){next.t+=interval;next.etime+=interval;}
const native15 = [...warmup, opening, exit, signal, ...(suppliedNext ? [next] : [])];
const observations = ['1h', '4h'].map(timeframe => [timeframe, [{ ...bar(start - 86400000, 10, 10.1, 9.9, 10, timeframe),
  etime: start - 86400000 + (timeframe === '1h' ? 3600000 : 14400000) }]]);
const streams = [['1d', daily], ...observations, ['15m', native15]].map(([timeframe, rows]) => {
  const candleFile = path.join(output, `TSLA-${timeframe}.json`);
  fs.writeFileSync(candleFile, JSON.stringify(rows));
  return { symbol: 'TSLA', timeframe, provider: 'alpaca', candleFile };
});
const descriptor = { schemaVersion: 1, launchProfile: 'backtest-all',
  identity: { broker: 'alpaca', assetClass: 'stocks', tradingPair: 'TSLA', symbols: ['TSLA'], candleTimeframe: '15m' },
  data: { streams }, report: { tag: 'timing-chronology', outputDir: path.join(output, 'reports') },
  state: { stateFile: path.join(output, 'state.json'), dataDir: path.join(output, 'data'), freshStart: true },
  services: { dashboard: false, notifications: false, sentry: false, webhookOrders: false }, feeProfile: 'ttp_real',
  overrides: { 'strategies.soloFilter': ['LiquiditySweep'] } };
const settingsPath = path.join(root, 'config/settings.json');
const settings = JSON.parse(fs.readFileSync(settingsPath));
settings.orchestrator.mtfTimeframes = ['15m', '1h', '4h', '1d'];
settings.orchestrator.entryTimeframes = ['15m'];
settings.trai.enableBacktest = false;
fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
process.env.BACKTEST_RUN_DESCRIPTOR_PATH = path.join(output, 'descriptor.json');
fs.writeFileSync(process.env.BACKTEST_RUN_DESCRIPTOR_PATH, JSON.stringify(descriptor));
const Bot = require(path.join(root, 'run-empire-v2'));
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const state = require(path.join(root, 'core/StateManager')).getInstance();
const trace = [], positionsAtMutation = [];
const unsubscribe = require(path.join(root, 'core/TraceSpine')).subscribeTrace(item => {
  trace.push(item);
  if (item.event === 'STATE_MUTATION') positionsAtMutation.push({ event: item, positions: structuredClone(state.getAllTrades()) });
});
const bot = new Bot();
const shutdownCalls = [];
bot.shutdown = async code => { shutdownCalls.push(code); return { exitCode: code }; };
// Synthetic indicator/pattern inputs isolate the timing behavior. Native file
// admission, CandleProcessor, decision snapshots, selector, loop and execution
// use the real runner wiring; Date is never replaced in this replay probe.
bot.tradingLoop._gatherData = () => ({ indicators: { atr: .1, volatility: .01, rsi: 50,
  trend: 'sideways', smaFast: 10, smaSlow: 10, ema20: 10, ema50: 10, macd: { macd: 0, signal: 0 } },
  patterns: [], featureRecord: null, regime: { currentRegime: 'unknown', confidence: 0 },
  tpoResult: null, fibLevels: null, nearestFibLevel: null, nearestStructure: null });
async function main() {
  state.initializeFreshState(ConfigLoader.get('startingBalance'), { source: 'isolated-timing-runner' });
  const activated = await bot.sessionRouter.start();
  assert.equal(activated.started, true, JSON.stringify(activated));
  bot.kraken = bot.sessionRouter.activeBroker;
  const result = await bot.loadHistoricalDataAndBacktest();
  const receipt = { variant, direction, shape, suppliedNext, signal, next,
    journalBridgeConstructed: Boolean(bot.journalBridge), dateNowWasUnmodified: true,
    isolatedSettings: { 'orchestrator.mtfTimeframes': ['15m', '1h', '4h', '1d'], 'orchestrator.entryTimeframes': ['15m'], 'trai.enableBacktest': false },
    shutdownCalls,
    result, trades: bot.backtestRecorder.trades, positionsAtMutation,
    selectedEvents: trace.filter(item => ['ORDER_EXECUTE_START', 'ORDER_DEFERRED', 'ORDER_PLAN',
      'STATE_MUTATION', 'EXECUTE_RETURN', 'REPLAY_DECISION_CAPTURED', 'REPLAY_NATIVE_OPEN',
      'DEFERRED_ENTRY_RELEASED', 'DEFERRED_ENTRY_CANCELED', 'DEFERRED_ENTRY_EXPIRED', 'REPLAY_SYMBOL_EXHAUSTED'].includes(item.event)),
    remainingOrders: state.getBrokerOrders(), remainingTrades: state.getAllTrades(),
    sourceHashes: Object.fromEntries(Object.keys(require.cache).filter(p => p.startsWith(root + '/') && !p.includes('/node_modules/'))
      .map(p => [path.relative(root, p), sha(fs.readFileSync(p))])) };
  process.stdout.write('TIMING_RUNNER_RESULT ' + JSON.stringify(receipt) + '\n');
  assert.equal(result.success, true, JSON.stringify(result));
  const deferred = trace.filter(item => item.event === 'ORDER_DEFERRED');
  if(shape==='hammer') {
    assert.equal(deferred.length,1);
    assert.equal(deferred[0].fields.entryInstructions.requestedTiming.notBeforeMs,signal.etime);
    if(variant==='candidate')assert.equal(deferred[0].fields.entryInstructions.requestedTiming.expiresAtMs,signal.etime+interval);
  } else assert.equal(deferred.length,0);
  const expires=variant==='candidate'&&shape==='hammer'&&['gap','end'].includes(scenario);
  assert.equal(bot.backtestRecorder.trades.length,!suppliedNext||expires?0:1);
  assert.equal(trace.filter(e=>e.event==='DEFERRED_ENTRY_EXPIRED').length,expires?1:0);
  if(expires) {
    const e=trace.find(e=>e.event==='DEFERRED_ENTRY_EXPIRED');
    assert.equal(e.fields.reason,'deferred_entry_interval_missed');
    assert.equal(e.fields.evaluatedAtMs,next.t);
  }
  if(suppliedNext&&!expires) {
    const trade=bot.backtestRecorder.trades[0];
    const expected=shape==='hammer'?next.o*(direction==='long'?1+ConfigLoader.get('fees.slippage'):1-ConfigLoader.get('fees.slippage')):next.o;
    assert(Math.abs(trade.entryPrice-expected)<1e-9);
    assert.equal(Date.parse(trade.entryTime),shape==='hammer'?next.t:next.etime);
  }
  assert.equal(state.getBrokerOrders().filter(order=>!order.settled).length,0);
  assert.equal(state.getAllTrades().length,0);
  unsubscribe();
}
main().then(() => process.exit(0), err => { console.error(err.stack); process.exit(1); });
