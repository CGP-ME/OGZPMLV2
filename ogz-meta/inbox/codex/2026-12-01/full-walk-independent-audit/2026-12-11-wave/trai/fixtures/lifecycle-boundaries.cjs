'use strict';

// Research-only fixture. Invoke solely through scripts/test-isolated.py.
// Production method bodies are used unchanged. Provider, account, journal,
// model response, browser DOM and time inputs below are synthetic.
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const EventEmitter = require('events');
const root = process.cwd();
const settings = JSON.parse(fs.readFileSync('config/settings.json', 'utf8'));
const internals = JSON.parse(fs.readFileSync('config/internals.json', 'utf8'));
const lookup = (object, key) => key.split('.').reduce((value, part) => value?.[part], object);
const config = {
  get: key => key.startsWith('internals.') ? lookup(internals, key.slice(10)) : lookup(settings, key),
  getInternalsFileValue: key => lookup(internals, key),
};
// No real ConfigLoader, credential reader, learned bank, server startup or core
// constructor is executed. Parsed tracked configuration is the only config input.
require.cache[require.resolve(path.join(root, 'foundation/ConfigLoader.js'))] = { exports: config };
require.cache[require.resolve(path.join(root, 'core/UnifiedPatternMemory.js'))] = {
  exports: { getInstance: () => { throw new Error('Synthetic fixture forbids bank access'); } },
};
const fragments = [];
const fragment = (file, start, end) => {
  const bytes = fs.readFileSync(file, 'utf8').split('\n').slice(start - 1, end).join('\n');
  fragments.push({ file, start, end, sha256: crypto.createHash('sha256').update(bytes).digest('hex') });
  return bytes;
};
const quiet = { log() {}, warn() {}, error() {} };
const base = { ConfigLoader: config, console: quiet, Date, Buffer, setTimeout, clearTimeout, structuredClone };
const receipts = [];
async function check(name, fn) {
  const detail = await fn();
  receipts.push({ name, status: 'observed', detail });
  console.log('CASE ' + name + ': ' + JSON.stringify(detail));
}

async function main() {
  await check('product_completion_vs_metadata_control', async () => {
    const Client = require(path.join(root, 'core/persistent_llm_client.js'));
    const client = new Client({ ...settings.trai.llm, authRequired: false, skipWarmup: true });
    client.isReady = true;
    let termination = 'length';
    const response = () => ({ model: 'synthetic-applied-model', choices: [{ finish_reason: termination,
      message: { content: 'Measured evidence is incomplete. A provider continuation would be needed.' } }], usage: { completion_tokens: 7750 } });
    client._httpRequest = async () => JSON.stringify(response());
    client._httpRequestWithMetadata = async () => ({ rawBody: Buffer.from(JSON.stringify(response())), statusCode: 200 });
    const plain = await client.generateResponse('synthetic query');
    assert.match(plain, /Measured evidence/);
    let rejected;
    try { await client.generateResponseWithMetadata('same synthetic query'); }
    catch (error) { rejected = { message: error.message, termination: error.providerMetadata.termination }; }
    assert.match(rejected.message, /before completion/);
    termination = 'stop';
    const complete = await client.generateResponseWithMetadata('positive control');
    assert.equal(complete.metadata.appliedModel, 'synthetic-applied-model');
    return { plainAcceptedLengthStop: true, rejected, positiveControl: complete.metadata.termination,
      configuredModel: client.model, appliedModel: complete.metadata.appliedModel };
  });

  await check('missing_candles_labeled_real_rsi', async () => {
    const sandbox = { ...base, POLYGON_API_KEY: 'synthetic-only', PineTALib: {},
      fetch: async url => ({ ok: true, json: async () => url.includes('/prev?')
        ? { results: [{ c: 100, o: 100, h: 104, l: 99, v: 1000 }] }
        : url.includes('/snapshot/') ? { ticker: { lastTrade: { p: 103 }, prevDay: { c: 100, v: 1000 }, day: { c: 103, v: 500 } } }
          : { results: [] } }) };
    vm.createContext(sandbox);
    vm.runInContext(fragment('ogzprime-ssl-server.js', 412, 503), sandbox);
    const market = await sandbox.fetchMarketData('TSLA');
    assert.equal(market.rsi, '65.0');
    let prompt;
    sandbox.getTraiClient = async () => ({ maxTokens: 7750, providerName: 'synthetic', model: 'requested-model',
      generateResponse: async value => { prompt = value; return 'Synthetic response only.'; }, getStatus: () => ({ ready: true }) });
    sandbox.extractSymbol = () => 'TSLA';
    sandbox.hasTickerIntent = () => true;
    sandbox.NEWS_SEARCH_CONFIGURED = false;
    sandbox.app = { post: (route, handler) => { sandbox.handler = handler; } };
    vm.runInContext(fragment('ogzprime-ssl-server.js', 505, 633), sandbox);
    let output;
    await sandbox.handler({ body: { prompt: 'TSLA data', enableSearch: false } }, {
      json: data => { output = data; }, status() { return this; },
    });
    assert.match(prompt, /REAL MARKET DATA/);
    assert.match(prompt, /RSI\(14\): 65\.0/);
    assert.equal(output.marketDataUsed, true);
    return { candleCount: 0, rsi: market.rsi, source: market.source, marketDataUsed: output.marketDataUsed,
      measurementTimestampPresent: Object.hasOwn(market, 'eventTime'), promptCallsItReal: true };
  });

  await check('research_pack_consumer_compatibility', async () => {
    const sandbox = { ...base };
    vm.createContext(sandbox);
    vm.runInContext(fragment('tools/harvest-pattern-pack.js', 198, 258), sandbox);
    const slot = { strategy: 'SyntheticStrategy', session: 'morning', dayOfWeek: 'Tue', holdBucket: 'scalp',
      confidenceTier: 'very_high', exitType: 'profit_tier', count: 30, wins: 24, totalPnl: 60 };
    const pack = sandbox.buildPatternPack(new Map([['synthetic', slot]]), { minTrades: 20, boostThreshold: .55, penaltyThreshold: .4 }, 30);
    const Integration = require(path.join(root, 'core/TRAIPatternIntegration.js'));
    const consumer = new Integration();
    Object.assign(consumer, { loaded: true, patterns: pack.patterns, antiPatterns: pack.antiPatterns });
    const signal = { action: 'BUY', direction: 'BUY', strategy: slot.strategy, confidence: .8, price: 103 };
    const context = { session: slot.session, dayOfWeek: slot.dayOfWeek, holdEstimate: 10, confidenceTier: slot.confidenceTier, exitType: slot.exitType };
    const dims = consumer._extractDimensions(signal, context);
    const evaluated = consumer.evaluate(signal, context);
    assert.equal(pack.patterns.length, 1);
    assert.equal(evaluated.matchedPatterns.length, 0);
    const missing = Object.keys(pack.patterns[0].dimensions).filter(key => dims[key] === undefined);
    assert.deepEqual(missing, ['strategy', 'confidenceTier', 'exitType']);
    consumer.patterns = [{ id: 'control', dimensions: { direction: 'BUY' }, confidenceBoost: 1.1 }];
    assert.equal(consumer.evaluate(signal, context).matchedPatterns.length, 1);
    consumer.patterns = [];
    consumer.antiPatterns = [{ id: 'anti-only', dimensions: { direction: 'BUY' }, confidencePenalty: .8 }];
    assert.equal(consumer.evaluate(signal, context).matchedAntiPatterns.length, 0);
    return { producerPatterns: pack.patterns.length, matches: evaluated.matchedPatterns.length, missingDimensionKeys: missing,
      normalizedConfidenceTier: dims.confTier, antiOnlyIgnored: true, compatiblePositiveControlMatched: true };
  });

  await check('observer_failure_correlation_and_recording', async () => {
    const Module = require(path.join(root, 'core/TRAIDecisionModule.js'));
    const observer = Object.create(Module.prototype);
    EventEmitter.call(observer);
    Object.assign(observer, { resources: { logPath: '/tmp/synthetic-trai.jsonl', decisionHistoryLimit: 1000 },
      state: { totalDecisions: 0, overrides: 0, vetoes: 0, successfulTrades: 0, failedTrades: 0 },
      patternMemory: new Map(), decisionHistory: [], patternIntegration: null,
      initialize: async () => {}, traiCore: { generateIntelligentResponse: async () => { throw new Error('synthetic provider unavailable'); } } });
    const frames = [], logs = [];
    observer.wsClient = { readyState: 1, send: frame => frames.push(JSON.parse(frame)) };
    const append = fs.appendFile;
    const now = Date.now;
    fs.appendFile = (file, text, callback) => { logs.push(JSON.parse(text)); callback(new Error('synthetic disk unavailable')); };
    Date.now = () => 1800000000000;
    const scope = { symbol: 'TSLA', timeframe: '1m', brokerId: 'synthetic', accountId: 'synthetic-A', assetClass: 'equity', executionMode: 'paper' };
    const context = { ...scope, indicators: { rsi: 55, macd: { histogram: .1 } }, trend: 'upward',
      volatility: .01, volume: 500, regime: 'trending', positionSize: 100,
      featureRecord: { available: false, reason: 'synthetic_no_bank' } };
    let results;
    try {
      results = await Promise.all([
        observer.processDecision({ ...scope, action: 'BUY', confidence: .5, patterns: [], timestamp: 1700000000000 }, context),
        observer.processDecision({ ...scope, symbol: 'AAPL', action: 'SELL', confidence: .6, patterns: [], timestamp: 1700000000001 }, { ...context, symbol: 'AAPL' }),
      ]);
    } finally { fs.appendFile = append; Date.now = now; }
    assert.equal(results[0].id, results[1].id);
    assert.equal(logs[0].cycleId, logs[1].cycleId);
    assert.equal(results[0].llmReasoningUnavailable, undefined);
    assert.equal(frames.length, 2);
    assert.equal(logs[0].meta.accountId, undefined);
    assert.equal(frames[0].decisionId, undefined);
    assert.equal(frames[0].data.price, undefined);
    const strong = observer.generateRuleBasedReasoning({ ...results[0], traiRecommendation: 'STRONG_SELL', finalConfidence: .9 }, context);
    assert.match(strong, /^Holding:/);
    return { twoDecisionIds: results.map(r => r.id), cycleIds: logs.map(r => r.cycleId),
      providerFailureFlagPresent: false, ruleFallback: results[0].reasoning,
      accountRetainedInFrame: frames[0].accountId, accountRetainedInLog: false,
      frameDecisionIdPresent: false, sourceEventTimeRetained: false, diskErrorPropagated: false,
      strongSellExplanation: strong, executionInvoked: false };
  });

  await check('journal_scope_and_provenance_loss', async () => {
    const Store = require(path.join(root, 'trai_brain/memory_store.js'));
    const store = new Store({ journalPath: '/tmp/trai-synthetic-memory.jsonl', topK: 5, maxJournalEntries: 1000 });
    store.recordInteraction('TSLA trade from account A', 'Synthetic account A answer.', { accountId: 'A', sessionId: 'old-session' });
    const raw = store.readRecentJournal(10)[0];
    const retrieved = store.retrieve('TSLA trade', { accountId: 'B', sessionId: 'new-session' });
    assert.equal(raw.accountId, undefined);
    assert.match(retrieved[0].entry.content, /account A/);
    assert.equal(retrieved[0].entry.timestamp, undefined);
    assert.equal(retrieved[0].entry.id, undefined);
    return { appendedIdPresent: !!raw.id, appendedTimestampPresent: !!raw.timestamp,
      scopeRecorded: false, differentScopeOptionStillRetrieves: true, returnedIdAndTimestamp: false };
  });

  await check('news_validator_to_html_sink', async () => {
    const frames = [], children = [];
    const sandbox = { ...base, dashboardClients: () => [{ send: value => frames.push(JSON.parse(value)) }] };
    vm.createContext(sandbox);
    vm.runInContext(fragment('ogzprime-ssl-server.js', 725, 748) + '\n' + fragment('ogzprime-ssl-server.js', 1286, 1335), sandbox);
    const events = sandbox._validateEventsArray([{ type: 'catalyst', title: '<em data-proof="synthetic">Headline</em>', date: 'TBD', summary: 'Synthetic', source: '<b>Source</b>' }]);
    sandbox.broadcastDashboardNewsEvents(events, 'TSLA');
    sandbox.state = { selectedTicker: 'TSLA', news: frames, domRefs: { newsSection: {} } };
    sandbox.NEWS_VISIBLE_COUNT = 5;
    sandbox.resetSection = () => {};
    sandbox.formatTime = () => '12:00';
    sandbox.document = { createElement: () => ({ innerHTML: '', addEventListener() {} }) };
    sandbox.state.domRefs.newsSection.appendChild = value => children.push(value);
    vm.runInContext(fragment('public/js/panels/trai-brain.js', 602, 640), sandbox);
    sandbox.renderNews();
    assert.match(children[0].innerHTML, /<em data-proof="synthetic">Headline<\/em>/);
    assert.match(children[0].innerHTML, /<b>Source<\/b>/);
    return { validatedTitle: events[0].title, websocketHeadline: frames[0].headline,
      rawMarkupAssignedToInnerHTML: true, browserScriptExecutionTested: false };
  });

  await check('cache_parallel_refresh_and_stale_failure', async () => {
    const cache = new Map();
    const sandbox = { ...base, _traiCache: cache, _FETCH_TIMEOUT_MS: 2000 };
    vm.createContext(sandbox);
    vm.runInContext(fragment('ogzprime-ssl-server.js', 711, 717) + '\n' + fragment('ogzprime-ssl-server.js', 799, 822), sandbox);
    let olderResolve, newerResolve;
    const older = sandbox.cachedFetch('same-key', 10, () => new Promise(resolve => { olderResolve = resolve; }));
    const newer = sandbox.cachedFetch('same-key', 10, () => new Promise(resolve => { newerResolve = resolve; }));
    newerResolve({ evidence: 'newer' }); await newer;
    olderResolve({ evidence: 'older' }); await older;
    assert.equal(cache.get('same-key').data.evidence, 'older');
    cache.set('stale', { at: 1, data: { evidence: 'old', fetchedAt: '2000-01-01' } });
    const returned = await sandbox.cachedFetch('stale', 1, async () => { throw new Error('synthetic unavailable'); });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(returned.evidence, 'old');
    assert.equal(returned.stale, undefined);
    return { concurrentColdFetches: 2, finalEvidence: cache.get('same-key').data.evidence,
      expiredOnFailureReturned: returned, staleFlagPresent: false };
  });

  await check('failed_shared_initialization_remains_cached', async () => {
    let attempts = 0;
    const sandbox = { ...base, dashboardRuntimeConfig: { trai: { llm: {} } }, traiRequestSettings: {},
      resolveTraiLlmConfig: () => ({}),
      PersistentLLMClient: class { constructor() { this.isReady = false; } async initialize() { attempts++; throw new Error('synthetic warmup failure'); } } };
    vm.createContext(sandbox);
    vm.runInContext('let traiClient = null;\n' + fragment('ogzprime-ssl-server.js', 357, 366), sandbox);
    await assert.rejects(sandbox.getTraiClient(), /synthetic warmup failure/);
    const subsequent = await sandbox.getTraiClient();
    assert.equal(subsequent.isReady, false);
    assert.equal(attempts, 1);
    return { initializationAttempts: attempts, secondCallReturnedNotReadyClient: true };
  });

  await check('current_whale_frame_rejected_by_brain_panel', async () => {
    const sandbox = { ...base, state: { whales: [] }, resolveCurrentSymbol: () => 'TSLA', renderWhale() {} };
    vm.createContext(sandbox);
    vm.runInContext(fragment('public/js/panels/trai-brain.js', 767, 800), sandbox);
    // Exact current CryptoMarketFeed.onWhaleTrade producer fields at 190-191.
    const currentFrame = { symbol: 'BTC-USD', source: 'kraken_trade', side: 'BUY', amount: 2, price: 100000, timestamp: 1800000000000 };
    sandbox.onWhaleEvent(currentFrame);
    assert.equal(sandbox.state.whales.length, 0);
    sandbox.onWhaleEvent({ ...currentFrame, size: 200000, ticker: 'BTC-USD' });
    assert.equal(sandbox.state.whales.length, 1);
    return { currentProducerFrame: currentFrame, currentFrameRendered: false,
      legacySizeAndTickerPositiveControlRendered: true, controlSourceLabel: sandbox.state.whales[0].source };
  });

  console.log('RESULT_JSON ' + JSON.stringify({ evidenceLevel: 'isolated-real-methods-with-synthetic-inputs',
    providerCalls: 0, brokerCalls: 0, realBanksLoaded: 0, cases: receipts, sourceFragments: fragments }));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
