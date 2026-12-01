'use strict';
// Actual production methods, synthetic source configuration and external boundaries.
// Executable only through scripts/test-isolated.py. No actual provider, broker or bank.
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const vm = require('vm');
const crypto = require('crypto');
const settings = JSON.parse(fs.readFileSync('config/settings.json'));
const internals = JSON.parse(fs.readFileSync('config/internals.json'));
const runtime = { ...settings, internals,
  mode: { execution: 'backtest', backtest: true, paper: false, live: false },
  paths: { dataDir: '/tmp/trai-synthetic-banks' },
  execution: { ...settings.execution, tradingPair: 'FIX', assetClass: 'stocks' },
  features: { ...settings.features, enableLearning: false },
  trai: { ...settings.trai, mode: 'passive', trackDecisions: false, patternPackPath: null }
};
const get = (obj, key) => key.split('.').reduce((v, k) => v?.[k], obj);
const cfg = { get: k => get(runtime, k), getSection: k => get(runtime, k),
  getInternalsFileValue: k => get(internals, k), load: () => ({ config: runtime }),
  getCachedSnapshot: () => runtime,
  getMatrixSweepConfig: () => ({ harvestDefaults: { minTrades: 1, boostThreshold: .55, penaltyThreshold: .4 } }) };
function inject(rel, exports) { const p = require.resolve(root + '/' + rel); require.cache[p] = { id: p, filename: p, loaded: true, exports }; }
inject('foundation/ConfigLoader.js', cfg);
for (const transport of [require('http'), require('https')]) {
  transport.request = transport.get = () => { throw new Error('NETWORK_BOUNDARY_BLOCKED'); };
}
global.fetch = async () => { throw new Error('FETCH_BOUNDARY_BLOCKED'); };
for (const key of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork']) {
  require('child_process')[key] = () => { throw new Error('CHILD_PROCESS_BOUNDARY_BLOCKED'); };
}
const receipt = (name, result) => console.log('RECEIPT ' + JSON.stringify({ name, ...result }));
const scope = { symbol: 'FIX', brokerId: 'alpaca', accountId: 'synthetic-account', assetClass: 'stocks', executionMode: 'backtest', timeframe: '1m' };

(async () => {
  const PM = require(root + '/core/UnifiedPatternMemory');
  const Decision = require(root + '/core/TRAIDecisionModule');
  const decision = new Decision({ enableLLM: false, historyLimit: 100, logPath: '/tmp/trai-synthetic-decisions.jsonl' });
  const context = { ...scope, volatility: 3, trend: 'up', positionSize: 100,
    currentPosition: 0, indicators: { rsi: 50, macd: 2, macdSignal: 1, bbWidth: .1, atr: 3, volume: 100 } };
  const features = decision._extractPatternMemoryFeatures(context);
  const bank = new PM.UnifiedPatternMemory();
  for (let i = 0; i < 12; i++) assert.equal(bank.recordOutcome(features, {
    ...scope, pnl: 1, pnlPercent: 1, holdTimeMs: 60000, exitReason: 'synthetic', strategy: 'synthetic'
  }), true);
  fs.mkdirSync(runtime.paths.dataDir, { recursive: true });
  fs.writeFileSync(bank.storagePath, JSON.stringify(bank._buildSnapshotData()));
  const reloaded = PM.getInstance();
  const hit = reloaded.getConfidence(features, scope);
  assert.equal(reloaded.config.persistToDisk, false);
  assert.equal(hit.source, 'learned_success');
  const confidence = await decision.calculateConfidence({ action: 'BUY', confidence: .5 }, context, { sentiment: 'neutral', risk: 'high' });
  assert.equal(confidence, hit.confidence);
  receipt('backtest_reads_synthetic_bank_with_learning_disabled', { persistToDisk: reloaded.config.persistToDisk, enableLearning: false, hit, confidence, features });

  await decision.initialize();
  decision.traiCore = { generateIntelligentResponse: async () => { throw new Error('synthetic provider failure'); } };
  const result = await decision.processDecision({ ...scope, action: 'BUY', confidence: 50, price: 100, patterns: [] }, context);
  assert.match(result.reasoning, /base/);
  assert.equal(result.llmReasoningUnavailable, undefined);
  assert.equal(result.finalConfidence, .5);
  assert.equal(result.vetoApplied, false);
  receipt('provider_failure_falls_back_without_failure_flag', { reason: result.reasoning, llmReasoningUnavailable: result.llmReasoningUnavailable ?? null, finalConfidence: result.finalConfidence, vetoApplied: result.vetoApplied });
  const strongSellText = decision.generateRuleBasedReasoning({ ...result, traiRecommendation: 'STRONG_SELL', finalConfidence: .9 }, context);
  assert.match(strongSellText, /^Holding/);
  receipt('strong_sell_explanation', { strongSellText });
  let broadcast;
  decision.setWebSocketClient({ readyState: 1, send: text => { broadcast = JSON.parse(text); } });
  decision.broadcastChainOfThought(result, { ...context, indicators: { rsi: null, atr: null } });
  assert.equal(broadcast.data.indicators.rsi, 0);
  assert.equal(Object.hasOwn(broadcast.data, 'price'), false);
  receipt('broadcast_missing_values', { indicators: broadcast.data.indicators, hasPrice: Object.hasOwn(broadcast.data, 'price'), hasDecisionId: Object.hasOwn(broadcast, 'decisionId') });

  const Pattern = require(root + '/core/TRAIPatternIntegration');
  const { buildPatternPack } = require(root + '/tools/harvest-pattern-pack');
  const slot = { strategy: 'synthetic', session: 'morning', dayOfWeek: 'Tue', holdBucket: 'short', confidenceTier: 'high', exitType: 'target', count: 20, wins: 18, totalPnl: 10 };
  const pack = buildPatternPack(new Map([['synthetic', slot]]), { minTrades: 1, boostThreshold: .55, penaltyThreshold: .4 }, 20);
  const pi = new Pattern(); Object.assign(pi, { loaded: true, patterns: pack.patterns, antiPatterns: [] });
  const signal = { action: 'BUY', direction: 'BUY', confidence: .9, strategy: 'synthetic', price: 100 };
  const matchingContext = { ...slot, holdEstimate: 60, exitType: 'target' };
  const evaluated = pi.evaluate(signal, matchingContext);
  assert.equal(pack.patterns.length, 1); assert.equal(evaluated.matchedPatterns.length, 0);
  assert.equal(pi._extractDimensions(signal, matchingContext).confTier, 'low');
  pi.patterns = []; pi.antiPatterns = [{ id: 'negative-only', dimensions: { direction: 'BUY' }, confidencePenalty: .1 }];
  const antiOnly = pi.evaluate(signal, matchingContext); assert.equal(antiOnly.confidenceMultiplier, 1);
  receipt('harvest_consumer_contract', { dimensionsWritten: pack.patterns[0].dimensions, dimensionsRead: pi._extractDimensions(signal, matchingContext), evaluated, antiOnly });

  const Client = require(root + '/core/persistent_llm_client');
  const client = new Client({ provider: 'openai', model: 'synthetic-requested', baseUrl: 'https://fixture.invalid', apiKey: 'synthetic-key', maxTokens: 7750, minimumTokens: 7750, temperature: .1, requestTimeoutMs: 60000, systemPrompt: 'Synthetic.', skipWarmup: true });
  await client.initialize(); let request;
  const response = { model: 'different-applied-model', choices: [{ message: { content: 'Synthetic partial answer.' }, finish_reason: 'length' }], usage: { total_tokens: 12 } };
  client._httpRequest = async (url, method, body) => { request = body; return JSON.stringify(response); };
  const answer = await client.generateResponse('Synthetic prompt', 15);
  assert.equal(request.max_tokens, 7750); assert.equal(answer, 'Synthetic partial answer.');
  client._httpRequestWithMetadata = async () => ({ statusCode: 200, rawBody: Buffer.from(JSON.stringify(response)) });
  let metadataFailure; try { await client.generateResponseWithMetadata('Synthetic prompt', 15); } catch (e) { metadataFailure = e.message; }
  assert.ok(metadataFailure);
  receipt('normal_provider_path_accepts_truncation_and_discards_identity', { max_tokens: request.max_tokens, answer, metadataFailure });

  const Core = require(root + '/core/trai_core');
  const core = Object.create(Core.prototype);
  const learned = []; core.memoryStore = { appendToJournal: e => learned.push(e) };
  core.staticBrain = { learned_interactions: { messages: [] } };
  core.learningQueue = [{ query: 'Explain flowers', response: { response: 'Synthetic object response' }, timestamp: Date.now(), importance: 1 }];
  core.saveStaticBrain = async () => {};
  await core.commitLearnings();
  assert.match(learned[0].content, /\[object Object\]/);
  receipt('static_learning_object_serialization', { journal: learned, static: core.staticBrain });
  const Store = require(root + '/trai_brain/memory_store');
  core.memoryStore = new Store({ journalPath: '/tmp/trai-synthetic-journal.jsonl', topK: 3, maxJournalEntries: 10 });
  core.memoryStore.appendToJournal({ content: 'violet synthetic account A context', accountId: 'A', sessionId: 'session-A', source: 'fixture' });
  core.config = { memoryTopK: 3 };
  const retrieval = await core.retrieveMemoryContext('violet', { accountId: 'B', sessionId: 'session-B' });
  assert.match(JSON.stringify(retrieval), /account A/);
  receipt('conversation_memory_has_no_account_session_filter', { retrieval });

  // Load actual StateManager class without constructing it or opening state.
  inject('core/TradeNarrator.js', { getNarrator: () => ({ enabled: false }) });
  inject('core/FeeModel.js', {}); inject('core/TraceSpine.js', { emitTrace: () => {} });
  const { StateManager } = require(root + '/core/StateManager');
  const stateManager = Object.create(StateManager.prototype);
  assert.equal(typeof stateManager.getPosition, 'undefined');
  const runnerText = fs.readFileSync('run-empire-v2.js', 'utf8');
  const method = runnerText.slice(runnerText.indexOf('  async handleTraiQuery(msg) {'), runnerText.indexOf('\n  /**\n   * Graceful shutdown', runnerText.indexOf('  async handleTraiQuery(msg) {')));
  const MethodClass = vm.runInNewContext('(class MethodOnly {' + method + '\n})', { stateManager, console, ConfigLoader: cfg, Date });
  const bot = new MethodClass(); let coreCalls = 0; let chatReply;
  bot.trai = { initialize: async () => {}, traiCore: { processQuery: async () => { coreCalls++; return { response: 'unexpected' }; } } };
  bot.fetchWebMarketContext = async () => null; bot.priceHistory = [];
  bot.dashboardWs = { readyState: 1, send: t => { chatReply = JSON.parse(t); } };
  await bot.handleTraiQuery({ query: 'synthetic chat', queryId: 'q', sessionId: 's' });
  assert.equal(coreCalls, 0); assert.equal(chatReply.error, true);
  receipt('bot_chat_actual_method_and_actual_state_prototype', { method_sha256: crypto.createHash('sha256').update(method).digest('hex'), coreCalls, chatReply });
  console.log('ALL_SYNTHETIC_CONTRACT_ASSERTIONS_PASSED');
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
