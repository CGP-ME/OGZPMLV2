'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=process.cwd(),variant=process.argv[2];
require(path.join(root,'test/helpers/require-isolation.cjs'))();
if(variant==='base') for(const [file,item] of Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname,'base-source.json'))).files)) fs.writeFileSync(file,item.text);
const settings=JSON.parse(fs.readFileSync('config/settings.json'));settings.patternMemory.persistToDisk=false;fs.writeFileSync('config/settings.json',JSON.stringify(settings));
const out = path.join(__dirname, 'isolated-output', variant);
fs.mkdirSync(out, { recursive: true });
process.env.PROFILE = 'paper';
for(const key of ['ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET'])process.env[key]='fixture-learning-eligibility';
process.env.WEBSOCKET_AUTH_TOKEN = 'independent-isolated-synthetic-token';
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
ConfigLoader.load({ role: 'bot', loadDotenv: false, silent: true });
const state = require(path.join(root, 'core/StateManager')).getInstance();
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const OrderRouter = require(path.join(root, 'core/OrderRouter'));
const AlpacaAdapter = require(path.join(root, 'brokers/AlpacaAdapter'));
const exitContracts = require(path.join(root, 'core/ExitContractManager')).getInstance();
const { TradeJournalBridge, TradeJournal } = require(path.join(root, 'core/TradeJournalBridge'));
const { subscribeTrace } = require(path.join(root, 'core/TraceSpine'));
const initial = ConfigLoader.get('startingBalance');
const { UnifiedPatternMemory } = require(path.join(root,'core/UnifiedPatternMemory'));
const { EnhancedPatternChecker } = require(path.join(root,'core/EnhancedPatternRecognition'));
const IndicatorEngine = require(path.join(root,'core/indicators/IndicatorEngine'));
const FeatureExtractor = require(path.join(root,'core/FeatureExtractor'));
const engine = new IndicatorEngine({...ConfigLoader.get('indicators.engine'),...ConfigLoader.get('internals.indicators.engine'),symbol:'TSLA',tf:'15m'});

const trace = [];
const unsubscribe = subscribeTrace(event => trace.push(event));
const adapter = new AlpacaAdapter({ apiKey: 'synthetic', apiSecret: 'synthetic', mode: 'paper', accountId: 'independent-review' });
const router = new OrderRouter();
router.registerBroker(adapter, ['TSLA', 'AAPL']);
const scope = { brokerId: 'alpaca', accountId: 'independent-review', accountIdSource: 'config', assetClass: 'stocks', executionMode: 'backtest', timeframe: '15m' };
const timestamp = Date.now() - 100 * 900000;
const history = Array.from({ length: 80 }, (_, i) => ({
  t: timestamp - (80 - i) * 900000, o: 10, h: 10.1, l: 9.9, c: 10, v: 100,
}));
const indicators = { atr: 0.1, volatility: 0.01, rsi: 50, trend: 'sideways', smaFast: 10, smaSlow: 10, ema20: 10, ema50: 10, macd: { macd: 0, signal: 0 } };
const approximate = (actual, expected, label) => assert(Math.abs(actual - expected) <= Math.max(1e-7, Math.abs(expected) * 1e-10), `${label}: ${actual} != ${expected}`);
engine.updateCandles(history);
const featureRecord = FeatureExtractor.extract({indicators:engine.getSnapshot().indicators,candles:history});
assert(featureRecord.available,JSON.stringify(featureRecord));
let activePatterns=[];
function selected(multiplier = 1) {
  return { winnerStrategy: 'LiquiditySweep', sizingMultiplier: multiplier,
    exitContract: exitContracts.createExitContract('LiquiditySweep', { confidence: 0.75 }, { volatility: 0.1, timeframe: '15m' }),
    orderTypeHint: 'MARKET', sizingContributors: {}, marketCondition: 'ranging' };
}
function makeContext(name, paper = false) {
  const executionScope = { ...scope, executionMode: paper ? 'paper' : 'backtest' };
  const journalConfig = { ...ConfigLoader.getInternalsFileValue('journal'), journalRoot: path.join(out, name, 'journals'), startingBalance: initial };
  const bridge = new TradeJournalBridge({ readDashboardSocket:()=>null, readRuntimeScope: () => executionScope,
    readState: () => state.getState(),
    readReplayHistory: () => ({ ok: true, source: 'synthetic-native-fixture', priceHistory: history }),
    emitTrace: (event, fields) => trace.push({ event, ...fields }),
  }, journalConfig);
  const checker=new EnhancedPatternChecker(); checker.memory=new UnifiedPatternMemory();
  const executor = new OrderExecutor({ config: { ...executionScope, enableBacktestMode: !paper, tradingMode:'PAPER' },
    backtestMode: !paper, paperTrading: paper, backtestFast: true,
    candleTimeframe: '15m', orderRouter: router, runner: { journalBridge: bridge },patternChecker:checker,performanceAnalyzer:{processTrade(){}},logTrade(){} });
  return { bridge, executor, journalConfig, paper, checker };
}
let sequence = 0;
async function enter(context, name, symbol, action, multiplier = 1) {
  const seq = ++sequence;
  const eventTime = context.paper ? Date.now() : timestamp + seq * 900000;
  assert(state.updateLastPrice(symbol, 10, eventTime, eventTime));
  const before = { equity: state.getEquity(), available: state.getAvailableCapital(), balance: state.get('balance') };
  const beforeTrace = trace.length;
  const orch = selected(multiplier);
  const direction = action === 'BUY' ? 'long' : 'short';
  const decision = { action, confidence: 75, traceId: `${name}:trace`, signalId: `${name}:signal`, decisionId: `${name}:decision`, ledgerData: {
    decisionConfiguration: ConfigLoader.getReceipt(), candleTimestamp: eventTime,
    strategySignals: [{ name: 'LiquiditySweep', direction, baseConfidence: 0.75, reason: 'synthetic selected entry' }],
    orchestratorDecision: { winnerStrategy: 'LiquiditySweep', finalConfidence: 0.75, reason: 'synthetic selected entry' },
    exitContract: orch.exitContract,
  } };
  const result = await context.executor.executeTrade(decision, { totalConfidence: 75 }, 10, indicators, activePatterns, null, orch, symbol, '15m', {
    priceHistory: history, marketData: { symbol, price: 10 }, executionEventTimeMs: eventTime,
    executionPriceEvidence: { symbol, price: 10, eventTimeMs: eventTime, source: context.paper ? 'synthetic-provider-trade' : 'backtest_close' },
  });
  const trade = [...state.get('activeTrades').values()].find(t => t.symbol === symbol);
  const events = trace.slice(beforeTrace);
  if (!result.success || !trade) return { name, action, before, result, events, trade: null };
  const bundle = context.bridge._getJournalBundleForEntry(trade);
  const diskText = fs.readFileSync(bundle.journal.paths.ledger, 'utf8');
  const persisted = diskText.trim().split('\n').map(JSON.parse).find(r => r.event === 'ENTRY' && r.orderId === trade.orderId);
  const reloaded = new TradeJournal({ ...context.journalConfig, dataDir: bundle.journal.paths.dir, scope: bundle.scope });
  const loaded = reloaded.openTrades.get(trade.orderId);
  assert(persisted, `${name}: persisted entry`);
  assert(loaded, `${name}: reloaded entry`);
  approximate(persisted.size, trade.sizeUsd, `${name}: journal size`);
  approximate(loaded.size, trade.sizeUsd, `${name}: reloaded size`);
  assert.deepEqual(loaded.positionSizing, persisted.positionSizing);
  assert.deepEqual(persisted.positionSizing, JSON.parse(JSON.stringify(trade.decisionLedger.positionSizing)));
  approximate(persisted.positionSizing.accountEquity, before.equity, `${name}: equity receipt`);
  approximate(persisted.positionSizing.accountBalance, before.available, `${name}: available receipt`);
  approximate(persisted.positionSizing.finalPercent, trade.sizeUsd / before.equity, `${name}: final equity percent`);
  return { name, action, before, result, trade: { orderId: trade.orderId, entryPrice: trade.entryPrice, sizeUsd: trade.sizeUsd,
    entryOrderQuantity: trade.entryOrderQuantity, direction: trade.direction, entryFee: trade.entryFee,
    positionSizing: trade.decisionLedger.positionSizing }, persisted, loaded, events };
}

async function main(){
 const cases=[];
 for(const action of ['BUY','SELL_SHORT']) for(const featureMode of ['unavailable','available','test_mode']) {
  const name=action+'-'+featureMode;
  state.initializeFreshState(initial,{source:'isolated-learning-eligibility'});
  const context=makeContext(name,true);
  activePatterns=featureMode==='unavailable'?[]:[{name:'fixture-pattern',features:featureRecord.features,featureSchema:featureRecord.featureSchema,featureDefinition:featureRecord.featureDefinition,confidence:.75}];
  context.executor.ctx.testMode=featureMode==='test_mode';
  const observed=[];const original=context.executor._recordClosedTradePatternOutcome;
  context.executor._recordClosedTradePatternOutcome=function(...args){const result=original.apply(this,args);observed.push({result,completed:structuredClone(args[1])});return result;};
  const entry=await enter(context,name,'TSLA',action);assert(entry.result.success,JSON.stringify(entry.result));
  const trade=state.getTradesBySymbol('TSLA')[0];
  for(const fraction of [.5,1]) {
   const eventTime=Date.now(),price=action==='BUY'?10.2:9.8;
   state.updateLastPrice('TSLA',price,eventTime,eventTime);
   const result=await context.executor.executeTrade({action:action==='BUY'?'SELL':'COVER',confidence:75,tradeId:trade.orderId,exitFraction:fraction,exitReason:'eligibility_fixture',traceId:name+fraction,signalId:name+fraction},
    {totalConfidence:75},price,indicators,[],null,null,'TSLA','15m',{priceHistory:history,executionEventTimeMs:eventTime,executionPriceEvidence:{symbol:'TSLA',price,eventTimeMs:eventTime,source:'synthetic-provider-trade'}});
   assert(result.success,JSON.stringify(result));
   if(fraction===.5)assert.equal(observed.length,0,'partial exits must not learn a completed outcome');
  }
  assert.equal(observed.length,1);assert.equal(state.getTradesBySymbol('TSLA').length,0);
  const completed=state.get('closedTrades').at(-1);assert.equal(completed.tradeId,trade.orderId);
  const disk=JSON.parse(fs.readFileSync(ConfigLoader.get('paths.stateFile'))).closedTrades.at(-1);
  assert.deepEqual(disk,JSON.parse(JSON.stringify(completed)));
  state.load();assert.deepEqual(state.get('closedTrades').at(-1),disk);
  const ledger=require(path.join(root,'core/DecisionLedgerLogger'));ledger.flush();
  const dir=require(path.join(root,'core/OutputPaths')).getLedgerDir();
  const recorded=fs.readdirSync(dir).filter(f=>/^decisions_.*\.jsonl$/.test(f)).flatMap(f=>fs.readFileSync(path.join(dir,f),'utf8').trim().split('\n').filter(Boolean).map(JSON.parse)).find(r=>r.tradeId===trade.orderId);
  assert(recorded,'completed decision ledger');
  const expected=featureMode==='unavailable'?'unavailable':featureMode==='test_mode'?'disabled':'eligible';
  if(variant==='base'){assert.equal(completed.learningOutcomeEligibility,undefined);assert.equal(recorded.outcome.learningOutcomeEligibility,undefined);}
  else {assert.equal(completed.learningOutcomeEligibility.status,expected);assert.deepEqual(recorded.outcome.learningOutcomeEligibility,completed.learningOutcomeEligibility);assert.equal(completed.learningOutcomeEligibility.outcomeRecorded,null);}
  assert.equal(observed[0].result,featureMode==='available');
  assert.deepEqual(state.get('symbolEntryHalts'),{});
  cases.push({name,completed,learningWrite:observed[0].result,ledgerOutcome:recorded.outcome,bankStats:context.checker.memory.getStats()});
 }
 const hashes=Object.fromEntries(Object.keys(require.cache).filter(p=>p.startsWith(root+'/')&&!p.includes('/node_modules/')).map(p=>[path.relative(root,p),crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')]));
 console.log('RESULT '+JSON.stringify({variant,cases,hashes,limits:['Synthetic selection and market inputs; actual executor fills, accounting, partial/full exits, memory writer, journal and ledger','PerformanceAnalyzer/logTrade are sinks; no real broker or runtime activation']}));unsubscribe();
}
main().then(()=>process.exit(0),e=>{console.error(e.stack);process.exit(1);});
