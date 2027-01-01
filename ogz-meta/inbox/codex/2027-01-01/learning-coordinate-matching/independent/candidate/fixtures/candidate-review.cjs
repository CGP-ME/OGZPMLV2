'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json')));
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const originalSettingsBytes = fs.readFileSync('config/settings.json');
for (const [name, expected] of Object.entries(pin.files)) {
  if (hash(fs.readFileSync(path.join(root, name))) !== expected) throw new Error(`Source mismatch: ${name}`);
}
// Disposable sandbox only. No real credentials, bank or host settings are used.
fs.writeFileSync('.env', 'WEBSOCKET_AUTH_TOKEN=isolated-review-token-not-real\nKRAKEN_API_KEY=isolated\nKRAKEN_API_SECRET=aXNvbGF0ZWQ=\nALPACA_API_KEY=isolated\nALPACA_API_SECRET=isolated\nBROKER_ACCOUNT_ID=independent-fixture\n');
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
ConfigLoader.load({ silent: true });
const FeatureExtractor = require(path.join(root, 'core/FeatureExtractor'));
const { UnifiedPatternMemory } = require(path.join(root, 'core/UnifiedPatternMemory'));
const { EnhancedPatternChecker } = require(path.join(root, 'core/EnhancedPatternRecognition'));
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const TradingLoop = require(path.join(root, 'core/TradingLoop'));
const IndicatorEngine = require(path.join(root, 'core/indicators/IndicatorEngine'));
const TRAIDecisionModule = require(path.join(root, 'core/TRAIDecisionModule'));
const out = { source: pin.head, assumptions: [
  'Synthetic valid OHLC and controlled canonical indicator measurements, not a natural market replay.',
  'Synthetic completed outcomes use the real recordOutcome writer; no order execution or real bank.',
  'Whole orchestrator consumer uses its public strategy API with one controlled RSI-named candidate.',
  'Only isolated settings copies are changed for the enabled/disabled control contrast.'
], config: { matching: ConfigLoader.get('internals.patternMemory.matching'), memory: ConfigLoader.get('patternMemory'), sizing: ConfigLoader.get('positionSizing.learningSizing'), featureExtraction: ConfigLoader.get('featureExtraction') }, checks: [], cases: {} };
function check(name, ok, actual) { out.checks.push({ name, pass: Boolean(ok), ...(actual === undefined ? {} : { actual }) }); }
const scope = { symbol: 'BTC-USD', brokerId: 'kraken', accountId: 'independent-fixture', accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper', timeframe: '15m' };
const selection = { sameDirectionOnly: true, sameStrategyOnly: false, direction: 'long', strategy: 'RSI' };
const memories = [];
function memory() { const m = new UnifiedPatternMemory(); memories.push(m); return m; }
function featuresFromMeasurements(values) {
  const [rsi, trend, atr, bb, volume, body, change, momentum, direction] = values;
  if (trend !== 0.5 || direction !== 0.5) throw new Error('This fixture only constructs neutral trend and no prior-trade bias');
  const close = 100;
  const previousClose = close / (1 + (change - 0.5) / 10);
  const ratio = volume * 2;
  const latestVolume = ratio * 1900 / (20 - ratio);
  const candles = Array.from({length: 20}, (_, i) => ({
    t: 1798800000000 + i * 900000, timeframe: '15m', symbol: 'BTC-USD',
    o: previousClose, h: previousClose + 0.5, l: previousClose - 0.5, c: previousClose, v: 100
  }));
  candles[19] = { ...candles[19], o: close - body, h: close + 0.1, l: close - 0.9, c: close, v: latestVolume };
  const indicators = { rsi: rsi * 100, rsiNormalized: rsi, trend: 'neutral', superTrendDirection: 'neutral', atrNormalized: atr, atr: atr * 5, bbPercentB: bb * 100, macd: (momentum - 0.5) * 1000, macdSignal: 0, sma200: 90 };
  const record = FeatureExtractor.extract({ indicators, candles });
  return { input: { indicators, candles }, record };
}
function train(m, producer, count = 12, wins = count, overrides = {}, caseScope = scope) {
  const record = producer.record || producer;
  const tagged = { ...caseScope, featureSchema: record.featureSchema, featureDefinition: record.featureDefinition };
  const signature = m.recordObservation(record.features, tagged);
  for (let i = 0; i < count; i++) {
    const pnl = i < wins ? 10 : -10;
    if (!m.recordOutcome(record.features, { ...tagged, pnl, pnlPercent: pnl / 10, holdTimeMs: 900000, exitReason: 'fixture_close', strategy: 'RSI', outcomeStatus: 'complete', tradeId: `fixture-${signature}-${i}`, direction: 'long', timestamp: Date.now(), netPnlDollars: pnl, ...overrides })) throw new Error('Fixture outcome refused');
  }
  return signature;
}
function query(m, p, overrides = {}) { return m.getConfidence(p.record.features, { ...scope, featureSchema: p.record.featureSchema, ...overrides }, selection); }
function checker(m) { const c = new EnhancedPatternChecker(); c.memory = m; return c; }
function reportPattern(m, p) { return checker(m).analyzePatterns({ ...scope, featureRecord: p.record }); }
function consumer(m, p, patterns = reportPattern(m,p)) {
  const o = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
  for (const s of [...o.registeredStrategies]) o.removeStrategy(s.name);
  o.registerStrategy({ name: 'RSI', evaluate: () => ({ direction: 'buy', confidence: 0.9, timeframe: '15m', reason: 'Controlled independent consumer input' }) });
  const mtf = o.captureDecisionMtf(scope.symbol, p.input.candles.at(-1));
  const r = o.evaluate(p.input.indicators, patterns, null, p.input.candles, { ...scope, price: 100, patternScope: scope, patternMemory: m, mtf });
  return { action: r.action, direction: r.direction, confidence: r.confidence, winnerStrategy: r.winnerStrategy, sizingMultiplier: r.sizingMultiplier, sizingContributors: r.sizingContributors, learningSnapshot: r.learningSnapshot, filteredResults: r.filteredResults, unavailableStrategies: r.unavailableStrategies };
}
function enableSizing(enabled) {
  const settings = JSON.parse(fs.readFileSync('config/settings.json'));
  settings.positionSizing.learningSizing.enabled = enabled;
  fs.writeFileSync('config/settings.json', JSON.stringify(settings));
  ConfigLoader.load({ force: true, silent: true });
}
async function main() {
try {
  const warpA = featuresFromMeasurements([0.2,0.5,0.5,0.8,0.8,0.8,0.5,0.5,0.5]);
  const warpB = featuresFromMeasurements([0.2,0.5,0.8,0.8,0.8,0.5,0.5,0.5,0.5]);
  out.producers = { warpA, warpB };
  check('Two actual feature records are available under one definition', [warpA,warpB].every(p => p.record.available && p.record.featureSchema === warpA.record.featureSchema));
  const warpMemory = memory(); const warpSignature = train(warpMemory, warpA);
  const warpResult = query(warpMemory, warpB);
  out.cases.crossCoordinate = { storedSignature: warpSignature, exactStatsForQuery: warpMemory.getPatternStats(warpB.record.features, {...scope,featureSchema:warpB.record.featureSchema}), result: warpResult, similar: warpMemory.findSimilarPatterns({...scope,featureSchema:warpB.record.featureSchema,features:warpB.record.features}), checker: reportPattern(warpMemory,warpB) };
  check('Distinct volatility/body producer coordinates take the named similarity path', warpResult?.source === 'similarity_success' && out.cases.crossCoordinate.exactStatsForQuery === null, warpResult);
  check('Former shifted-coordinate pair retains its two measured differences', Math.abs(warpResult?.similarity - (1 - 0.6 / 16.2)) < 1e-12 && warpResult.similarity < 1, warpResult?.similarity);
  check('Similarity-list consumer agrees with confidence-query matcher', Math.abs(out.cases.crossCoordinate.similar[0]?.similarity - warpResult.similarity) < 1e-12);
  check('Checker exposes a learned historical pattern without DTW label or direction', out.cases.crossCoordinate.checker[0]?.name === 'LEARNED_PATTERN' && out.cases.crossCoordinate.checker[0]?.reason === 'similarity_success' && out.cases.crossCoordinate.checker[0]?.directionAuthority === 'none' && out.cases.crossCoordinate.checker[0]?.direction === 'neutral');
  out.cases.boundaries = {
    otherSchema: query(warpMemory, warpB, {featureSchema: 'different-schema'}),
    otherScope: query(warpMemory, warpB, {accountId: 'another-fixture-account'}),
    missingSchema: query(warpMemory, warpB, {featureSchema: null}),
    exactStored: query(warpMemory,warpA),
    empty: query(memory(),warpB)
  };
  check('Scope/schema/empty boundaries return no learned evidence', ['otherSchema','otherScope','missingSchema','empty'].every(k=>out.cases.boundaries[k] === null));
  check('Exact stored vector remains exact', out.cases.boundaries.exactStored?.source === 'learned_success' && out.cases.boundaries.exactStored?.similarity === 1);
  out.cases.consumerDisabled = consumer(warpMemory,warpB);
  check('Current customer-disabled learned sizing remains neutral', out.cases.consumerDisabled.sizingContributors?.learningMultiplier === 1 && out.cases.consumerDisabled.learningSnapshot?.sizingQualification?.reason === 'disabled_by_customer_setting', out.cases.consumerDisabled);
  enableSizing(true);
  out.cases.consumerEnabledBeforeObservation = consumer(warpMemory,warpB);
  check('Unchanged threshold still qualifies this enabled isolated similarity case', out.cases.consumerEnabledBeforeObservation.sizingContributors?.learningMultiplier === 2, out.cases.consumerEnabledBeforeObservation);
  check('Enabled control does not change direction/ranking confidence', out.cases.consumerEnabledBeforeObservation.action === out.cases.consumerDisabled.action && out.cases.consumerEnabledBeforeObservation.confidence === out.cases.consumerDisabled.confidence);
  const broadcast = [];
  const c = checker(warpMemory);
  const loop = new TradingLoop({ config: scope, patternChecker: c, regimeDetection: ConfigLoader.get('regimeDetection'), broadcastPatternAnalysis: patterns => broadcast.push(structuredClone(patterns)) });
  const gathered = loop._gatherData(100, { fibonacciDetector: null }, scope.symbol, { symbol: scope.symbol, volume: warpB.input.candles.at(-1).v }, '15m', { indicators: structuredClone(warpB.input.indicators), priceHistory: structuredClone(warpB.input.candles), structure: null, regimeInputContext: { timeframe: '15m' } });
  const after = query(warpMemory,warpB);
  out.cases.actualGatherThenConsumer = { patternScope: loop._patternScope(scope.symbol,'15m'), broadcast, gathered: { featureRecord: gathered.featureRecord, patterns: gathered.patterns }, after, consumer: consumer(warpMemory,warpB,gathered.patterns) };
  check('Actual gather records current observation before sizing', after?.source === 'insufficient_data' && after?.stats?.completedEvidence?.sampleCount === 0, after);
  check('Gather-before-sizing prevents unrelated fuzzy completed outcomes sizing this new current signature', out.cases.actualGatherThenConsumer.consumer.sizingContributors?.learningMultiplier === 1 && out.cases.actualGatherThenConsumer.consumer.learningSnapshot?.sizingQualification?.reason === 'insufficient_completed_outcomes', out.cases.actualGatherThenConsumer.consumer);
  const sparse = memory(); train(sparse, warpA, 2);
  out.cases.sparse = query(sparse,warpB);
  check('Below current fuzzy candidate minimum returns no match', out.cases.sparse === null);
  const affineA = featuresFromMeasurements([0.1,0.5,0.2,0.3,0.4,0.6,0.5,0.8,0.5]);
  const affineB = featuresFromMeasurements([0.3,0.5,0.35,0.4,0.45,0.55,0.5,0.65,0.5]);
  const affineMemory = memory(); train(affineMemory,affineA);
  out.cases.affine = { a:affineA.record, b:affineB.record, result:query(affineMemory,affineB) };
  check('Positive affine transform no longer erases changed measurements', Math.abs(out.cases.affine.result?.similarity - (1 - 0.7 / 16.2)) < 1e-12);
  const nearest = featuresFromMeasurements([0.2,0.5,0.7,0.8,0.8,0.5,0.5,0.5,0.5]);
  const competing = memory(); train(competing,warpA);const nearestSignature=train(competing,nearest,12,0);
  const chosen=query(competing,warpB);
  out.cases.nearest = { nearest:nearest.record, chosen, listing:competing.findSimilarPatterns({...scope,featureSchema:warpB.record.featureSchema,features:warpB.record.features}), avoid:competing.shouldAvoid(warpB.record.features,{...scope,featureSchema:warpB.record.featureSchema}), promoted:competing.isPromoted(warpB.record.features,{...scope,featureSchema:warpB.record.featureSchema}) };
  check('Closer named-coordinate record wins over old shifted repetition', chosen?.stats?.completedEvidence?.signature === nearestSignature && chosen?.source === 'similarity_failure' && Math.abs(chosen.similarity - (1-0.1/16.2))<1e-12, chosen);
  check('List ordering agrees with selected nearer record', out.cases.nearest.listing[0]?.signature === nearestSignature);
  check('Failure classification reaches existing avoidance/promotion consumers', out.cases.nearest.avoid === true && out.cases.nearest.promoted === false);
  check('Success classification reaches existing promotion/avoidance consumers', affineMemory.isPromoted(affineB.record.features,{...scope,featureSchema:affineB.record.featureSchema}) && !affineMemory.shouldAvoid(affineB.record.features,{...scope,featureSchema:affineB.record.featureSchema}));
  const singleton=require(path.join(root,'core/UnifiedPatternMemory')).getInstance();
  const trai=Object.create(TRAIDecisionModule.prototype);
  const winScope={...scope,accountId:'candidate-trai-win'};const lossScope={...scope,accountId:'candidate-trai-loss'};
  train(singleton,warpA,12,12,{},winScope);train(singleton,warpA,12,0,{},lossScope);
  const traiWin=await trai.calculateConfidence({action:'BUY',confidence:0.7},{...winScope,featureRecord:warpB.record},{},{});
  const traiLoss=await trai.calculateConfidence({action:'BUY',confidence:0.7},{...lossScope,featureRecord:warpB.record},{},{});
  out.cases.traiLabels={win:traiWin,loss:traiLoss,constructorUsed:false,initializationUsed:false,providerCalls:0};
  check('Actual TRAI confidence method accepts renamed success and failure sources', Math.abs(traiWin-warpResult.confidence)<1e-12 && traiLoss===0,out.cases.traiLabels);
  const ordinaryCandles=Array.from({length:220},(_,i)=>{
    const close=100+i*0.02+0.7*Math.sin(i/5);const open=100+(i-1)*0.02+0.7*Math.sin((i-1)/5);
    return {t:1798500000000+i*900000,etime:1798500000000+(i+1)*900000,timeframe:'15m',symbol:'BTC-USD',o:open,h:Math.max(open,close)+0.3,l:Math.min(open,close)-0.3,c:close,v:100+10*Math.sin(i/7)};
  });
  const engine=new IndicatorEngine({...ConfigLoader.get('indicators.engine'),...ConfigLoader.get('internals.indicators.engine'),symbol:scope.symbol,tf:'15m'});
  const ordinaryA=FeatureExtractor.extract({indicators:engine.computeBatch(ordinaryCandles.slice(0,-1)).indicators,candles:ordinaryCandles.slice(0,-1)});
  const ordinaryIndicators=engine.updateCandle(ordinaryCandles.at(-1)).indicators;
  const ordinaryB=FeatureExtractor.extract({indicators:ordinaryIndicators,candles:ordinaryCandles});
  const ordinaryMemory=memory();train(ordinaryMemory,ordinaryA);
  const ordinaryQuery=ordinaryMemory.getConfidence(ordinaryB.features,{...scope,featureSchema:ordinaryB.featureSchema},selection);
  const ordinaryExpected=1-ordinaryA.features.reduce((sum,x,i)=>sum+Math.abs(x-ordinaryB.features[i]),0)/(ordinaryA.features.length*1.8);
  const ordinaryBroadcast=[];const ordinaryLoop=new TradingLoop({config:scope,patternChecker:checker(ordinaryMemory),regimeDetection:ConfigLoader.get('regimeDetection'),broadcastPatternAnalysis:patterns=>ordinaryBroadcast.push(structuredClone(patterns))});
  const ordinaryGather=ordinaryLoop._gatherData(ordinaryCandles.at(-1).c,{fibonacciDetector:null},scope.symbol,{symbol:scope.symbol,volume:ordinaryCandles.at(-1).v},'15m',{indicators:structuredClone(ordinaryIndicators),priceHistory:ordinaryCandles,structure:null,regimeInputContext:{timeframe:'15m',atrPeriod:engine.config.atrPeriod}});
  const ordinaryAfter=ordinaryMemory.getConfidence(ordinaryB.features,{...scope,featureSchema:ordinaryB.featureSchema},selection);
  out.cases.ordinary={candles:ordinaryCandles,a:ordinaryA,b:ordinaryB,query:ordinaryQuery,expectedSimilarity:ordinaryExpected,gathered:ordinaryGather.featureRecord,after:ordinaryAfter,broadcast:ordinaryBroadcast};
  check('Sequential current IndicatorEngine produces available same-schema records',ordinaryA.available && ordinaryB.available && ordinaryA.featureSchema===ordinaryB.featureSchema);
  check('Ordinary indicator-produced nonexact query matches corresponding coordinates',ordinaryQuery?.source==='similarity_success' && Math.abs(ordinaryQuery.similarity-ordinaryExpected)<1e-12,ordinaryQuery);
  check('Actual gather preserves the ordinary engine-produced feature record',JSON.stringify(ordinaryGather.featureRecord.features)===JSON.stringify(ordinaryB.features));
  check('Ordinary current observation preserves exact-first completed-evidence boundary',ordinaryAfter?.source==='insufficient_data' && ordinaryAfter?.stats?.completedEvidence?.sampleCount===0,ordinaryAfter);
  out.cases.legacyCounter=warpMemory.getStats().dtwMatches;
  check('Persisted legacy nonexact match counter remains numeric',Number.isInteger(out.cases.legacyCounter) && out.cases.legacyCounter>0);
  check('Current sizing settings remain disabled by default and uncalibrated',out.config.sizing.enabled===false && out.config.sizing.calibration==='provisional');
  enableSizing(false);
} catch (error) {
  out.failure = { message: error.message, stack: error.stack };
} finally {
  fs.writeFileSync('config/settings.json', originalSettingsBytes);
  for (const m of memories) clearInterval(m._saveTimer);
  const singleton = require(path.join(root,'core/UnifiedPatternMemory')).getInstance(); clearInterval(singleton._saveTimer);
  out.loadedSources = Object.keys(require.cache).filter(p => p.startsWith(root + '/') && !p.includes('/node_modules/') && !p.includes('/independent/')).sort().map(p => ({path:path.relative(root,p),sha256:hash(fs.readFileSync(p))}));
  out.summary = {checks:out.checks.length, failed:out.checks.filter(x=>!x.pass).length, completed:!out.failure};
  process.stdout.write('\nINDEPENDENT_RESULT=' + JSON.stringify(out) + '\n', () => {
    process.exit(out.failure || out.summary.failed ? 1 : 0);
  });
}
}
main();
