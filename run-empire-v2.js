#!/usr/bin/env node

const path = require('path');

// RuntimeAuditSink is the only application module allowed ahead of configuration so
// source/configuration failures can leave a local receipt without reading ConfigLoader.
const RuntimeAuditSink = require('./core/RuntimeAuditSink');
const runtimeAuditSink = new RuntimeAuditSink({
  processRole: 'ogz-prime-v2',
  phase: 'configuration_source',
});
let resolvedConfig = null;

function buildRuntimeAuditContext(runtimeScope, extra = {}) {
  const config = resolvedConfig?.config;
  if (!config) {
    return {
      processRole: 'ogz-prime-v2',
      phase: runtimeAuditSink.phase,
      runtimeScope,
      extra,
    };
  }

  const broker = config.broker || {};
  const execution = config.execution;
  const mode = config.mode || {};
  const executionMode = mode.backtest
    ? 'backtest'
    : (mode.liveTrading ? 'live' : (mode.execution || 'paper'));
  const accountIdentity = resolveRuntimeAccountIdentity(mode.backtest, broker);

  return {
    processRole: 'ogz-prime-v2',
    phase: runtimeAuditSink.phase,
    runtimeScope,
    configFingerprint: resolvedConfig.fingerprint || null,
    executionMode,
    brokerId: execution.broker || null,
    accountId: accountIdentity.accountId,
    assetClass: execution.assetClass || null,
    symbol: execution.tradingPair || null,
    timeframe: execution.candleTimeframe || null,
    extra,
  };
}

function captureRuntimeFatal(eventType, input, runtimeScope, extra = {}) {
  const result = runtimeAuditSink.capture(
    eventType,
    input,
    buildRuntimeAuditContext(runtimeScope, extra)
  );
  if (!result.success) {
    console.error('[FATAL-AUDIT] Failed to persist runtime fatal audit:', result.error);
  }
  return result;
}

const runtimeLifecycle = {
  bot: null,
  singletonLock: null,
  shutdownPromise: null,
};

function requestRuntimeShutdown(exitCode = 1) {
  const requestedExitCode = Number.isInteger(exitCode) ? exitCode : 1;
  if (runtimeLifecycle.bot) {
    return runtimeLifecycle.bot.shutdown(requestedExitCode);
  }
  if (runtimeLifecycle.shutdownPromise) return runtimeLifecycle.shutdownPromise;

  runtimeLifecycle.shutdownPromise = new Promise((resolve) => {
    if (runtimeLifecycle.singletonLock?.hasLock?.()) {
      const released = runtimeLifecycle.singletonLock.releaseLock();
      if (released !== true) {
        captureRuntimeFatal(
          'shutdownCleanupFailed',
          new Error('Singleton lock could not be released before pre-runtime termination'),
          'pre_runtime_shutdown',
          { cleanup: 'singleton_lock' }
        );
      }
    }
    process.exit(requestedExitCode);
    resolve({ exitCode: requestedExitCode });
  });
  return runtimeLifecycle.shutdownPromise;
}

const terminateOnUncaughtException = (error) => {
  captureRuntimeFatal('uncaughtException', error, runtimeAuditSink.phase);
  console.error('[FATAL] Uncaught Exception:', runtimeAuditSink.redactForOutput(error));
  requestRuntimeShutdown(1);
};

const terminateOnUnhandledRejection = (reason, promise) => {
  captureRuntimeFatal('unhandledRejection', reason, runtimeAuditSink.phase, {
    promise: Object.prototype.toString.call(promise),
  });
  console.error(
    '[FATAL] Unhandled Rejection:',
    runtimeAuditSink.redactForOutput(reason),
    `promise=${Object.prototype.toString.call(promise)}`
  );
  requestRuntimeShutdown(1);
};

function placeTerminatingBootstrapListenersAtTail() {
  process.removeListener('uncaughtException', terminateOnUncaughtException);
  process.removeListener('unhandledRejection', terminateOnUnhandledRejection);
  process.on('uncaughtException', terminateOnUncaughtException);
  process.on('unhandledRejection', terminateOnUnhandledRejection);
}

placeTerminatingBootstrapListenersAtTail();

// ConfigLoader is the first fallible application initialization after the reporter.
const ConfigLoader = require('./foundation/ConfigLoader');
const { load: loadConfig } = ConfigLoader;
resolvedConfig = loadConfig({ silent: true, role: 'bot' }); // Silent here, verbose logging comes later
runtimeAuditSink.bindConfiguration(resolvedConfig);
runtimeAuditSink.setDataDir(
  resolvedConfig.config.paths.dataDir,
  resolvedConfig.config.mode.backtest && Boolean(resolvedConfig.runDescriptor)
);
runtimeAuditSink.setSourceReceiptId(`config:${resolvedConfig.fingerprint}`);
runtimeAuditSink.setPhase('service_initialization');
const { resolveTraiLlmConfig } = require('./core/trai_llm_config');

// BACKTEST_FAST: Skip notifications, file I/O during backtest (explicit opt-in)
const BACKTEST_FAST = resolvedConfig.config.backtest.fast;
// SILENT MODE: Disable logging during backtest for 100x speed boost
if (resolvedConfig.config.backtest.silent ||
    (resolvedConfig.config.mode.backtest && !resolvedConfig.config.backtest.verbose)) {
  const originalLog = console.log;
  let lastProgress = 0;
  console.log = (...args) => {
    // Only show critical output: COMPLETE, errors, final results
    const msg = args[0]?.toString() || '';
    if (msg.includes('TRADE-RECEIPT') ||
        msg.includes('[EVAL-TRACE]') ||
        msg.includes('[SMS-') ||
        msg.includes('[BOOT]') ||
        msg.includes('BACKTEST COMPLETE') ||
        msg.includes('BACKTEST INCOMPLETE') ||
        msg.includes('BACKTEST PROCESSING ') ||
        msg.includes('PATTERN LEARNING') ||
        msg.includes('Final Balance') ||
        msg.includes('Total P&L') ||
        msg.includes('[ERROR]') ||
        msg.includes('[FATAL]') ||
        msg.includes('[WARNING]') ||
        msg.includes('Error:') ||
        msg.includes('Report saved')) {
      originalLog(...args);
    }
  };
}

// SENTRY: enabled by config/internals.json; the DSN credential is loaded privately from .env.
require('./instrument.js');
// The local reporter must exist before configuration, while the pre-existing
// terminating callbacks must remain behind instrumentation once it initializes.
placeTerminatingBootstrapListenersAtTail();

/**
 * @fileoverview OGZ PRIME V14 - Main Trading Bot Orchestrator
 *
 * This is the main entry point and orchestration layer for the OGZ Prime trading bot.
 * It coordinates all trading components: data ingestion, analysis, decision-making,
 * and execution.
 *
 * @description
 * ARCHITECTURE OVERVIEW:
 * ```
 * â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
 * â”‚                         run-empire-v2.js (ORCHESTRATOR)                 â”‚
 * â”‚                                                                         â”‚
 * â”‚  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”    â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”    â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â” â”‚
 * â”‚  â”‚   KRAKEN    â”‚â”€â”€â”€â–¶â”‚  INDICATORS    â”‚â”€â”€â”€â–¶â”‚  PATTERN RECOGNITION     â”‚ â”‚
 * â”‚  â”‚  WEBSOCKET  â”‚    â”‚  (RSI,MACD,BB) â”‚    â”‚  (EnhancedPatternRecog)  â”‚ â”‚
 * â”‚  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜    â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜    â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜ â”‚
 * â”‚         â”‚                   â”‚                        â”‚                  â”‚
 * â”‚         â–¼                   â–¼                        â–¼                  â”‚
 * â”‚  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”    â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”    â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â” â”‚
 * â”‚  â”‚   REGIME    â”‚â—€â”€â”€â”€â”‚  TRADING BRAIN â”‚â—€â”€â”€â”€â”‚      TRAI (AI)           â”‚ â”‚
 * â”‚  â”‚  DETECTOR   â”‚    â”‚  (Decisions)   â”‚    â”‚  (Optional co-pilot)     â”‚ â”‚
 * â”‚  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜    â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜    â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜ â”‚
 * â”‚                            â”‚                                            â”‚
 * â”‚                            â–¼                                            â”‚
 * â”‚                     â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”                                  â”‚
 * â”‚                     â”‚  RISK MANAGER  â”‚                                  â”‚
 * â”‚                     â”‚  (Pre-trade)   â”‚                                  â”‚
 * â”‚                     â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜                                  â”‚
 * â”‚                            â”‚                                            â”‚
 * â”‚                            â–¼                                            â”‚
 * â”‚  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”    â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”    â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â” â”‚
 * â”‚  â”‚   STATE     â”‚â—€â”€â”€â”€â”‚  EXECUTION     â”‚â”€â”€â”€â–¶â”‚  KRAKEN API              â”‚ â”‚
 * â”‚  â”‚  MANAGER    â”‚    â”‚  LAYER         â”‚    â”‚  (Paper or Live)         â”‚ â”‚
 * â”‚  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜    â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜    â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜ â”‚
 * â”‚         â”‚                                                               â”‚
 * â”‚         â–¼                                                               â”‚
 * â”‚  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”                                                        â”‚
 * â”‚  â”‚  DASHBOARD  â”‚  (WebSocket to browser)                               â”‚
 * â”‚  â”‚  UPDATES    â”‚                                                        â”‚
 * â”‚  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜                                                        â”‚
 * â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
 * ```
 *
 * MAIN TRADING LOOP (processCandle):
 * 1. Receive OHLC candle from Kraken WebSocket
 * 2. Calculate indicators (RSI, MACD, Bollinger Bands, OGZ-TPO)
 * 3. Detect patterns (EnhancedPatternRecognition)
 * 4. Get TradingBrain decision (BUY/SELL/HOLD)
 * 5. Optional: Consult TRAI for AI guidance
 * 6. Manage existing position (trailing stops, exits)
 * 7. Execute new trades if conditions met
 * 8. Broadcast updates to dashboard
 *
 * KEY METHODS:
 * - processCandle(candle): Main trading loop entry point
 * - executeTrade(decision, ...): Executes BUY/SELL orders
 * - TradingLoop.checkExitsOnly(symbol): Handles exits/trailing stops (ECM stack)
 * - handleMarketData(candle): Routes incoming market data
 *
 * STATE MANAGEMENT:
 * All position/balance state is centralized in StateManager (single source of truth).
 * Local caches in TradingBrain sync FROM StateManager before decisions.
 *
 * @module run-empire-v2
 * @version 14.0.0-FINAL-MERGED
 * @date 2025-11-20
 */

// ConfigLoader already loaded at line 4 (before Sentry)
const envPath = resolvedConfig.config.paths.envFile;
const { createTraceId, emitTrace, subscribeTrace } = require('./core/TraceSpine');
const { createNtfyTraceNotifier } = require('./core/NtfyTraceNotifier');
const {
  DashboardDepthCoalescer,
  resolveDashboardDepthMinIntervalMs
} = require('./core/DashboardDepthCoalescer');
const { resolvePatternMaturity } = require('./core/PatternMaturity');
const { isStock: isDashboardStockSymbol, fetchStockCandles } = require('./server/stock-data-adapter');
const { resolveDashboardStockConfigFromRuntime } = require('./server/dashboard-stock-stream-config');
const {
  buildDashboardPatternGeometryFromCandles,
  normalizeDashboardPatternName
} = require('./server/dashboard-pattern-contract');

function resolveRuntimeAccountIdentity(enableBacktestMode, brokerConfig = {}) {
  if (enableBacktestMode) {
    return {
      accountId: 'backtest',
      accountIdSource: 'backtest',
    };
  }

  const accountId = brokerConfig.accountId || 'default';
  return {
    accountId,
    accountIdSource: accountId && accountId !== 'default' ? 'config' : 'default',
  };
}

function resolveAlpacaSymbols(executionConfig, options = {}) {
  const explicitSymbols = splitSymbols(executionConfig.symbols);
  const allowTradingPairFallback = options.allowTradingPairFallback !== false;
  const tradingPairSymbols = allowTradingPairFallback ? splitSymbols(executionConfig.tradingPair) : [];
  const symbols = explicitSymbols.length > 0
    ? explicitSymbols
    : tradingPairSymbols;
  if (symbols.length === 0) {
    const source = allowTradingPairFallback ? 'ALPACA_SYMBOLS or TRADING_PAIR' : 'ALPACA_SYMBOLS';
    throw new Error(`[Alpaca] ${source} must provide at least one symbol`);
  }
  return symbols;
}

function buildAlpacaAdapterOptions(brokerConfig, executionConfig, options = {}) {
  const symbols = Array.isArray(options.symbols)
    ? options.symbols
    : resolveAlpacaSymbols(executionConfig, options);
  return {
    apiKey: brokerConfig.alpacaApiKey,
    apiSecret: brokerConfig.alpacaApiSecret,
    mode: executionConfig.brokerMode,
    tradingPair: symbols[0],
    symbols,
    accountId: brokerConfig.accountId,
    webSocket: brokerConfig.alpacaWebSocket,
  };
}

// Log resolved paths for debugging
console.log('[CHECKPOINT-001] Environment loaded via ConfigLoader');
console.log(`   Fingerprint: ${resolvedConfig.fingerprint}`);
console.log(`   ENV_FILE: ${envPath}`);
console.log(`   DATA_DIR: ${resolvedConfig.config.paths.dataDir}`);
console.log(`   PAPER_TRADING: ${resolvedConfig.config.mode.paperTrading}`);
console.log(`   TEST_MODE: ${resolvedConfig.config.mode.testMode}`);

// DEBUG: Log key config toggles to verify env vars are being read
if (resolvedConfig.config.mode.backtest) {
	  console.log('[CONFIG VERIFY] Backtest mode - key toggle values:');
	  console.log(`   ATR_FILTER_ENABLED: ${resolvedConfig.config.filters.atrEnabled}`);
	  console.log(`   MIN_TRADE_CONFIDENCE: ${resolvedConfig.config.confidence.minTradeConfidence}`);
	}

// Load feature flags configuration via unified FeatureFlagManager
const FeatureFlagManager = require('./core/FeatureFlagManager');

// FIX 2026-02-16: Use centralized candle helper for format compatibility (backtest vs live)
const { c: _c, o: _o, h: _h, l: _l, v: _v } = require('./core/CandleHelper');

// PHASE 0: ContractValidator - validates data contracts at module boundaries
// Monitor mode: logs violations but doesn't throw (zero behavioral impact)
// See: ogz-meta/REFACTOR-PLAN-2026-02-27.md
const { ContractValidator } = require('./core/ContractValidator');
const contractValidator = ContractValidator.createMonitor();

// PHASE 1: CandleStore + IndicatorCalculator - pure data and math modules
// CandleStore: stores candles by symbol/timeframe (will replace this.priceHistory)
// IndicatorCalculator: stateless indicator calculations (pure math)
// See: ogz-meta/REFACTOR-PLAN-2026-02-27.md
const { CandleStore } = require('./core/CandleStore');
const { IndicatorCalculator } = require('./core/IndicatorCalculator');
const TRAIWebContext = require('./core/TRAIWebContext');
const patternDescriptions = require('./config/pattern-descriptions.json');

// FIX 2026-03-12: IndicatorSnapshot deleted - use IndicatorEngine.getSnapshot() directly
// TradingLoop now uses getSnapshot() which returns validated DTO format

// PHASE 3: CandleAggregator + RegimeDetector - pure functions
// CandleAggregator: builds higher timeframe candles from 1m candles
// RegimeDetector: detects market regime (trending/ranging/volatile)
// See: ogz-meta/REFACTOR-PLAN-2026-02-27.md
const { CandleAggregator } = require('./core/CandleAggregator');
const { confirmedClosedCandleAtBoundary } = require('./core/ReplayClosedCandleBoundary');
const { RegimeDetector } = require('./core/RegimeDetector');
const { getInstance: getMarketCalendar } = require('./foundation/MarketCalendar');

// REFACTOR Phase 4: FeatureExtractor + PatternMemoryStore
// CHANGE 2026-03-18: PatternMemoryStore deleted - replaced by UnifiedPatternMemory

// REFACTOR Phase 5: OrderRouter for multi-broker order routing
const OrderRouter = require('./core/OrderRouter');

// REFACTOR Phase 14: OrderExecutor - exact copy of executeTrade() extracted
const OrderExecutor = require('./core/OrderExecutor');
// CC-C: Webhook order adapter (TTP via SignalStack)
const WebhookOrderAdapter = require('./core/WebhookOrderAdapter');
// CC-C Multi-Symbol Commit 2/6: per-symbol trading context container
const { SymbolTradingContext } = require('./core/SymbolTradingContext');

// REFACTOR Phase 15: TradingLoop - exact copy of analyzeAndTrade() extracted
const TradingLoop = require('./core/TradingLoop');

// SessionRouter — profile-owned routing layer
const SessionRouter = require('./core/SessionRouter');

// REFACTOR Phase 17: DashboardBroadcaster - edge analytics broadcasting
const DashboardBroadcaster = require('./core/DashboardBroadcaster');

// REFACTOR Phase 18: BacktestRunner - backtest simulation logic
const BacktestRunner = require('./core/BacktestRunner');

// REFACTOR Phase 19: CandleProcessor - market data handling
const CandleProcessor = require('./core/CandleProcessor');

// REFACTOR Phase 20: WebSocketManager - dashboard WebSocket handling
const WebSocketManager = require('./core/WebSocketManager');

// REFACTOR Phase 21: ModuleInitializer - configuration and module factory helpers
const ModuleInitializer = require('./core/ModuleInitializer');

const flagManager = FeatureFlagManager.getInstance();

// Legacy object shape, backed by the same ConfigLoader-owned feature catalog.
const featureFlags = {
  features: ConfigLoader.get('featureCatalog'),
  environment: {},
};
console.log('[FEATURES] Loaded via FeatureFlagManager:', flagManager.getEnabledFeatures());

// CRITICAL: ModuleAutoLoader as single source of truth
console.log('[CHECKPOINT-002] Loading ModuleAutoLoader...');
const loader = require('./core/ModuleAutoLoader');
loader.setFailureReporter((eventType, error, extra) => (
  captureRuntimeFatal(eventType, error, 'module_autoload', extra)
));
console.log('[CHECKPOINT-003] ModuleAutoLoader ready');

// Load all modules through loader
runtimeAuditSink.setPhase('module_autoload');
loader.loadAll();
runtimeAuditSink.setPhase('service_initialization');
console.log('[CHECKPOINT-004] All modules loaded');

// Phase 2 REWRITE: TradingOptimizations deleted - PatternStatsManager unused

// CHANGE 2025-12-11: StateManager - Single source of truth for position/balance
const { getInstance: getStateManager } = require('./core/StateManager');
const stateManager = getStateManager();

// FIX 2026-02-17: ExitContractManager - Strategy-owned exit conditions
const { getInstance: getExitContractManager } = require('./core/ExitContractManager');
const exitContractManager = getExitContractManager();

// CHANGE 2026-02-28: ConfigLoader - Centralized trading parameters.
// Backtest run-descriptor values are part of the resolved snapshot above; no
// consumer-side override layer is applied after runtime construction begins.
const { logRuntimeConfigProof } = require('./core/RuntimeConfigProof');
logRuntimeConfigProof(resolvedConfig, ConfigLoader);
const EvalRuleEngine = require('./core/EvalRuleEngine');
const TtpCutoffEnforcer = require('./core/TtpCutoffEnforcer');

// CHANGE 2025-12-11: MessageQueue - Prevent WebSocket race conditions
const MessageQueue = require('./core/MessageQueue');

// CHANGE 2025-12-23: Empire V2 IndicatorEngine - Single source of truth for indicators
const IndicatorEngine = require('./core/indicators/IndicatorEngine');
const _indicatorEngineSymbol = resolvedConfig.config.execution.tradingPair;
if (!_indicatorEngineSymbol) {
  throw new Error('[RUN-HIGH-01] IndicatorEngine init requires resolvedConfig.config.execution.tradingPair — refusing to default to BTC-USD');
}
const indicatorEngine = new IndicatorEngine({
  ...resolvedConfig.config.indicators.engine,
  ...resolvedConfig.config.internals.indicators.engine,
  symbol: _indicatorEngineSymbol,
  tf: resolvedConfig.config.execution.candleTimeframe,
});

// CHANGE 2026-01-25: Trading Proof Logger for website transparency
const { TradingProofLogger } = require('./ogz-meta/claudito-logger');

// CHANGE 2026-01-31: Axios for TRAI web search capability
const axios = require('axios');

// CHANGE 2026-02-01: Telegram notifications for mobile alerts
const { telegramNotifier, notifyTrade, notifyTradeClose, notifyAlert } = require('./utils/telegramNotifier');

// CHANGE 2026-02-01: Discord notifications (was disconnected since v7)
// CHANGE 2026-02-02: Use singleton - was creating duplicate instances causing double messages
const discordNotifier = require('./utils/discordNotifier');

// CHANGE 2026-02-10: Modular Entry System (V2 Kraken format: c/o/h/l/v/t)
const EMASMACrossoverSignal = require('./modules/EMASMACrossoverSignal');
const MADynamicSR = require('./modules/MADynamicSR');
const BreakAndRetest = require('./modules/BreakAndRetest');

// CHANGE 2026-02-10: Multi-Asset Manager for asset switching
const MultiAssetManager = require('./core/MultiAssetManager');

// CHANGE 2026-02-10: Trade Journal + Instant Replay
const { TradeJournalBridge, resolveReplayPriceHistory } = require('./core/TradeJournalBridge');

// CHANGE 2026-02-16: Pipeline Snapshot for 30-min state capture
const PipelineSnapshot = require('./core/PipelineSnapshot');

// CHANGE 2026-02-23: Volume Profile (Fabio Valentino / Auction Market Theory)
// Only trend follow when OUT OF BALANCE (price outside value area)
const VolumeProfile = require('./core/VolumeProfile');

// CHANGE 2026-02-21: Isolated strategy entry pipeline (replaces soupy pooled confidence)
const { StrategyOrchestrator } = require('./core/StrategyOrchestrator');

// PHASE 13A: Position management with immutability guarantees
const PnLCalculator = require('./core/PnLCalculator');
const PositionTracker = require('./core/PositionTracker');

// CHANGE 2026-02-23: BacktestRecorder for proper trade tracking with fees
const BacktestRecorder = require('./core/BacktestRecorder');

// CRITICAL: SingletonLock to prevent multiple instances
console.log('[CHECKPOINT-005] Getting SingletonLock...');
const SingletonLock = loader.get('core', 'SingletonLock') || require('./core/SingletonLock');
const { OGZSingletonLock, checkCriticalPorts } = SingletonLock;
console.log('[CHECKPOINT-006] SingletonLock obtained');
const singletonLock = new OGZSingletonLock('ogz-prime-v14', {
  lockDir: path.resolve(process.cwd(), resolvedConfig.config.internals.singleton.lockDir),
  executionMode: resolvedConfig.config.mode.execution,
  candleSource: resolvedConfig.config.mode.candleSource,
  silent: resolvedConfig.config.backtest.silent,
  monitorIntervalMs: resolvedConfig.config.internals.singleton.monitorIntervalMs,
  onIntegrityFailure: (error) => {
    captureRuntimeFatal('singletonIntegrityFailure', error, 'runtime', {
      lockCode: error.lockCode || error.code || null,
      lockFile: error.lockFile || null,
    });
    return requestRuntimeShutdown(1);
  },
  onMonitorError: (error) => {
    captureRuntimeFatal('singletonMonitorError', error, 'runtime', {
      lockCode: error.lockCode || error.code || null,
      lockFile: error.lockFile || null,
      terminal: false,
    });
  },
});
runtimeLifecycle.singletonLock = singletonLock;

// Acquire lock (SingletonLock handles backtest skip logic internally)
if (!singletonLock.acquireLock()) {
  const error = new Error(singletonLock.lastAcquisitionFailure || 'Singleton lock acquisition failed');
  error.code = 'SINGLETON_LOCK_ACQUISITION_FAILED';
  captureRuntimeFatal('singletonAcquisitionFailed', error, 'singleton_acquisition');
  requestRuntimeShutdown(1);
}
const WebSocket = require('ws');

// Core Trading Modules - All through ModuleAutoLoader
console.log('[CHECKPOINT-007] Loading core modules...');
const EnhancedPatternRecognition = loader.get('core', 'EnhancedPatternRecognition');
console.log('  EnhancedPatternRecognition:', !!EnhancedPatternRecognition);
const { EnhancedPatternChecker } = EnhancedPatternRecognition || {};

// Phase 2 REWRITE: OptimizedTradingBrain deleted - orchestrator replaced it

const RiskManager = loader.get('core', 'RiskManager');
console.log('  RiskManager:', !!RiskManager);
// Phase 3 REWRITE: EntryDecider deleted - logic inlined to TradingLoop
// REMOVED 2026-02-20: ExecutionRateLimiter was blocking 95% of trades in backtest
// const ExecutionRateLimiter = loader.get('core', 'ExecutionRateLimiter');
// Phase 2 REWRITE: AdvancedExecutionLayer deleted - OrderRouter+OrderExecutor replaced it
const PerformanceAnalyzer = loader.get('core', 'PerformanceAnalyzer');
// Phase 2 REWRITE: TradingProfileManager, GridTradingStrategy deleted

// Change 587: Wire SafetyNet and TradeLogger into live loop
// Both removed - SafetyNet too restrictive, TradeLogger doesn't exist
// const TradingSafetyNet = require('./core/TradingSafetyNet');
// CHANGE 2026-02-13: Re-enable TradeLogger for comprehensive trade logging
const { logTrade, getTodayStats } = require('./core/tradeLogger');

// AI Co-Founder (Change 574 - Opus Architecture + Codex Fix)
const TRAIDecisionModule = loader.get('core', 'TRAIDecisionModule');

// Infrastructure
// EMPIRE V2 ARCHITECTURE: Using BrokerFactory for proper abstraction
const { createBrokerAdapter } = require('./brokers/BrokerFactory');
const { normalizeOhlc, normalizeVolume, toTimestampMs } = require('./foundation/ohlc-normalize');
const TierFeatureFlags = require('./TierFeatureFlags'); // Keep direct - in root not core
const OgzTpoIntegration = loader.get('core', 'OgzTpoIntegration');

/**
 * CHANGE 2026-01-29: Get correct display labels based on market type
 * - SPOT crypto: BUY/SELL (no shorting possible)
 * - Futures/Options/Margin: LONG/SHORT (actual directional positions)
 *
 * This prevents misleading labels like "SHORT" when we're just selling on spot.
 * @param {string} direction - 'buy' or 'sell'
 * @param {string} assetType - 'crypto', 'options', 'futures', etc.
 * @returns {string} Display label for the direction
 */
function getDirectionDisplayLabel(direction, assetType = 'crypto') {
  const isSell = direction === 'sell' || direction === 'SELL';

  // For spot crypto, use BUY/SELL (honest about what's actually happening)
  if (assetType === 'crypto') {
    return isSell ? 'SELL' : 'BUY';
  }

  // For futures/options/margin, use LONG/SHORT (actual directional positions)
  return isSell ? 'SHORT' : 'LONG';
}

function normalizeRuntimeSymbol(symbol) {
  if (typeof symbol !== 'string' || !symbol.trim()) return null;
  let normalized = symbol.trim().toUpperCase().replace('XBT', 'BTC').split('/').join('-');
  if (!normalized.includes('-') && normalized.endsWith('USD') && normalized.length === 6) {
    normalized = `${normalized.slice(0, 3)}-${normalized.slice(3)}`;
  }
  return normalized;
}

function looksLikeEquityTicker(symbol) {
  return typeof symbol === 'string' && /^[A-Z]{1,5}$/.test(symbol);
}

function splitSymbols(raw) {
  if (!raw) return [];
  const values = Array.isArray(raw) ? raw : String(raw).split(',');
  return values.map(s => String(s).trim().toUpperCase()).filter(Boolean);
}

function describeSymbolContexts(map) {
  if (!map || map.size === 0) return '(none)';
  return Array.from(map.keys()).join(',');
}

function ohlcTimestampMs(raw) {
  return toTimestampMs(raw);
}

function normalizeOhlcForProcessor(ohlcData) {
  if (!Array.isArray(ohlcData) || ohlcData.length < 8) return null;
  const timeMs = ohlcTimestampMs(ohlcData[0]);
  const etimeMs = ohlcTimestampMs(ohlcData[1] ?? ohlcData[0]);
  if (!Number.isFinite(timeMs) || !Number.isFinite(etimeMs)) return null;

  const normalized = ohlcData.slice();
  normalized[0] = timeMs / 1000;
  normalized[1] = etimeMs / 1000;
  return normalized;
}

/**
 * Main Trading Bot Orchestrator
 * Coordinates all modules for production trading
 */
class OGZPrimeV14Bot {
  constructor() {
    console.log('\nOGZ PRIME V14 FINAL MERGED - INITIALIZING');
    console.log('Desktop Claude (402-line) + Browser Claude (439-line) = MERGED');
    console.log('═══════════════════════════════════════════════════════════════════\n');

    // REFACTOR Phase 21: ModuleInitializer for configuration helpers
    this.moduleInitializer = new ModuleInitializer();

    // TWO-KEY TURN SAFETY: Require double confirmation for live trading
    this.verifyTradingMode();

    // Tier configuration
    this.tier = resolvedConfig.config.misc.botTier;
    this.tierFlagManager = new TierFeatureFlags(this.tier);
    this.tierFlags = this.tierFlagManager.getTierSummary();
    console.log(`Tier: ${this.tier.toUpperCase()}`);

    // Pipeline behavior is part of the resolved launch profile.
    this.pipeline = resolvedConfig.config.pipeline;

    // Bot-bound telemetry modules read StateManager through the bot instance.
    this.stateManager = stateManager;
    this._runtimeOperations = new Map();
    this._shutdownRequested = false;
    this.dashboardDepthCoalescer = new DashboardDepthCoalescer({
      minIntervalMs: resolveDashboardDepthMinIntervalMs(),
      sendFrame: (symbol, frame, sentAt) => this.sendDashboardDepthFrame(symbol, frame, sentAt),
    });

    // Initialize core modules
    console.log('[CHECKPOINT-008] Creating pattern checker...');
    if (!EnhancedPatternChecker) {
      const error = new Error('EnhancedPatternChecker is undefined. Module loading failed.');
      captureRuntimeFatal('requiredComponentUnavailable', error, 'bot_construction', {
        component: 'EnhancedPatternChecker',
      });
      console.error('[BOOT] EnhancedPatternChecker is undefined. Module loading failed.');
      requestRuntimeShutdown(1);
      return;
    }
    this.patternChecker = new EnhancedPatternChecker();
    console.log('[CHECKPOINT-009] EnhancedPatternChecker created');

    // Initialize OGZ Two-Pole Oscillator (pure function implementation from V2)
    this.ogzTpo = this.tierFlagManager.isEnabled('ogzTpoEnabled')
      ? OgzTpoIntegration.fromTierFlags(this.tierFlagManager)
      : null;

    if (this.ogzTpo) {
      console.log('OGZ TPO initialized with mode:', this.ogzTpo.config.mode);
    }

    // CHANGE 665: Initialize TradingProfileManager for manual profile switching
    // AUTO-SWITCHING DISABLED - profiles are user-controlled only
    // Phase 2 REWRITE: TradingProfileManager, OptimizedTradingBrain, tradingOptimizations deleted
    // Profiles now in ConfigLoader, orchestrator replaced brain, PatternStatsManager unused
    const initialProfile = resolvedConfig.config.mode.launchProfile;
    console.log(`Trading Profile: ${initialProfile.toUpperCase()} (from ConfigLoader)`);

    // CHANGE 2026-02-21: Isolated strategy entry pipeline (replaces soupy pooled confidence)
    // Each strategy evaluates independently. Highest confidence WINS and OWNS the trade.
    // Confluence only affects POSITION SIZING, not the entry decision.
    const runtimeCandleTimeframe = resolvedConfig.config.execution.candleTimeframe;
    if (typeof runtimeCandleTimeframe !== 'string' || !runtimeCandleTimeframe.trim()) {
      throw new Error(`[BOOT][Timeframe] execution.candleTimeframe missing/invalid (${runtimeCandleTimeframe}) - refusing to start without a real candle timeframe`);
    }
    this.candleTimeframe = runtimeCandleTimeframe.trim();
    this.observationTimeframes = ConfigLoader.get('orchestrator.mtfTimeframes');
    this.evaluationTimeframes = ConfigLoader.get('orchestrator.entryTimeframes');
    this.candleAggregator = new CandleAggregator();

    this.strategyOrchestrator = new StrategyOrchestrator({
      // CHANGE 2026-02-28: Use ConfigLoader for minStrategyConfidence
      minStrategyConfidence: ConfigLoader.get('confidence.minStrategyConfidence'),
      mtfBaseTimeframe: [...this.observationTimeframes].sort(
        (a, b) => this.candleAggregator.getIntervalMs(a) - this.candleAggregator.getIntervalMs(b)
      )[0],
    });

    // Fibonacci level detection for strategy context (supports EMA bounce + fib confluence)
    const FibonacciDetector = require('./core/FibonacciDetector');
    this.fibonacciDetector = new FibonacciDetector();

    this.riskManager = new RiskManager(resolvedConfig.config.risk.reconciliationReporter);

    // Phase 3 REWRITE: EntryDecider deleted - decision logic inlined to TradingLoop
    // Gate checks and exit logic now in TradingLoop + ExitContractManager

    // PHASE 13A: Position management with immutability guarantees
    this.pnlCalculator = new PnLCalculator();
    this.positionTracker = new PositionTracker();

    // Phase 2 REWRITE: AdvancedExecutionLayer deleted - OrderRouter+OrderExecutor handle execution

    this.performanceAnalyzer = new PerformanceAnalyzer();

    // Initialize Pattern Exit Model (shadow mode by default)
    this.patternExitModel = null;
    if (featureFlags.features.PATTERN_EXIT_MODEL?.enabled) {
      const PatternBasedExitModel = require('./core/PatternBasedExitModel');
      this.patternExitModel = new PatternBasedExitModel(featureFlags.features.PATTERN_EXIT_MODEL.settings);
      this.patternExitShadowMode = featureFlags.features.PATTERN_EXIT_MODEL.shadowMode !== false;
      console.log(`Pattern Exit Model: ${this.patternExitShadowMode ? 'SHADOW MODE' : 'ACTIVE'}`);
    }

    // RUN-MED-01: ?? on all strategy constructor params to preserve intentional
    // zeros (e.g., 0 decayBars = "no decay", 0 snapbackThreshold = "always
    // snap"). || coerced any 0 config value to the hardcoded default, blocking
    // intentional overrides. Same architectural class across all 6 constructors.
    const emaCrossoverConfigProvider = () => ({
      ...ConfigLoader.get('strategies.EMASMACrossover'),
      ...ConfigLoader.get('strategyBehavior.emaCrossover'),
    });
    this.emaCrossover = new EMASMACrossoverSignal(emaCrossoverConfigProvider(), emaCrossoverConfigProvider);

    this.maDynamicSR = new MADynamicSR(
      ConfigLoader.get('strategies.MADynamicSR'),
      () => ConfigLoader.get('strategies.MADynamicSR')
    );

    // 2026-05-04: BreakAndRetest now owned by StrategyOrchestrator (self-contained pattern).
    // Runner-side instance removed to prevent two-instance state divergence.

    // CHANGE 2026-02-23: BacktestRecorder for proper trade tracking
    // FIX 2026-02-26: Use same INITIAL_BALANCE as StateManager (was hardcoded 25000 vs 10000 mismatch)
    if (resolvedConfig.config.mode.backtest || resolvedConfig.config.mode.execution === 'backtest' || resolvedConfig.config.mode.candleSource === 'file') {
      this.backtestRecorder = new BacktestRecorder({
        startingBalance: resolvedConfig.config.startingBalance
      });
    }

    // CHANGE 2026-02-23: Volume Profile (Fabio Valentino / Auction Market Theory)
    // Filters out trend strategies when market is BALANCED (inside value area = chop)
    this.volumeProfile = new VolumeProfile(() => ConfigLoader.get('strategies.VolumeProfile'));

    console.log('[ModularEntry] MTF + Crossovers + S/R + Liquidity initialized');

    // Phase 2 REWRITE: GridTradingStrategy deleted - different trading style, feature-flagged off

    // REMOVED 2026-02-20: ExecutionRateLimiter was blocking 95% of trades in backtest
    // Rate limiting now handled by MIN_TRADE_CONFIDENCE threshold + position sizing
    this.rateLimiter = null;

    // Retain one advisor across enable/disable saves; consumers read the live owner.
    this._trai = null;

    // Phase 2 REWRITE: tradingBrain deleted - orchestrator handles confidence

    // Change 587: SafetyNet and TradeLogger removed
    // SafetyNet was too restrictive, blocking legitimate trades
    // TradeLogger module doesn't exist in codebase
    // We already have RiskManager + TRAI veto + confidence thresholds
    // this.safetyNet = new TradingSafetyNet(); // DISABLED - blocking everything
    // this.tradeLogger = new TradeLogger(); // Module doesn't exist

    console.log('[DEBUG] About to create ' + resolvedConfig.config.execution.broker + ' adapter...');
    console.log('[DEBUG] BrokerFactory available:', typeof createBrokerAdapter);

    // BROKER SETUP — profile-owned route table.
    // SessionRouter is the routing layer in live, paper, and backtest. File-backed
    // backtests still inject historical candles, but broker routing and order
    // execution go through the same OrderRouter ownership path as runtime.
    this.sessionRouterConfig = resolvedConfig.config.sessionRouter;
    const sessionRouterMode = this.sessionRouterConfig.mode;
    const staticSession = sessionRouterMode === 'static' ? this.sessionRouterConfig.staticSession : null;
    const sessionRouteUsesCrypto = sessionRouterMode === 'scheduled' || staticSession === 'crypto';
    const sessionRouteUsesStocks = sessionRouterMode === 'scheduled' || staticSession === 'stocks';

    // Trading state
    this.isRunning = false;
    this.marketData = null;
    this.priceHistory = [];
    this.tradingPair = normalizeRuntimeSymbol(resolvedConfig.config.execution.tradingPair);
    if (!this.tradingPair) {
      throw new Error('[BOOT][SymbolContexts] execution.tradingPair missing/invalid — refusing to start without canonical symbol');
    }
    this._candleStore = new CandleStore({
      maxCandles: resolvedConfig.config.internals.candleStore.maxCandles,
      historyRequirements: timeframe => this.strategyOrchestrator.getHistoryRequirements(timeframe),
    });
    this.symbolContexts = new Map();
    this.symbolTimeframeContexts = new Map();
    this.symbolContextQuarantine = new Map();

    const rawStockSymbols = sessionRouteUsesStocks
      ? resolveAlpacaSymbols(resolvedConfig.config.execution, {
          allowTradingPairFallback: resolvedConfig.config.mode.backtest || sessionRouterMode === 'static',
        })
      : [];
    const stockSymbols = this._registerRoutableSymbolContexts(rawStockSymbols, {
      timeframe: this.candleTimeframe,
      brokerId: 'alpaca',
      sessionRouterMode,
      staticSession,
    });
    const cryptoSymbols = this._registerRoutableSymbolContexts(
      sessionRouteUsesCrypto ? (this.sessionRouterConfig.cryptoSymbols || []) : [],
      {
        timeframe: this.candleTimeframe,
        brokerId: 'kraken',
        sessionRouterMode,
        staticSession,
      }
    );

    {
      console.log(`[EMPIRE V2] SessionRouter route active — mode=${sessionRouterMode} staticSession=${staticSession || '(none)'}`);
      const primaryCryptoSymbol = cryptoSymbols[0] || null;
      if (sessionRouteUsesCrypto && !primaryCryptoSymbol) {
        throw new Error('[SessionRouter] cryptoSymbols[0] missing — refusing to configure Kraken depth feed');
      }
      const krakenAdapter = sessionRouteUsesCrypto ? createBrokerAdapter('kraken', {
        apiKey: resolvedConfig.config.broker.apiKey,
        apiSecret: resolvedConfig.config.broker.apiSecret,
        tradingPair: primaryCryptoSymbol,
        symbols: cryptoSymbols,
      }) : null;
      const alpacaAdapterOptions = sessionRouteUsesStocks
        ? buildAlpacaAdapterOptions(resolvedConfig.config.broker, resolvedConfig.config.execution, {
            allowTradingPairFallback: false,
            symbols: stockSymbols,
          })
        : null;
      const alpacaAdapter = alpacaAdapterOptions ? createBrokerAdapter('alpaca', alpacaAdapterOptions) : null;

      this.orderRouter = new OrderRouter();

      this.ttpCutoffSymbols = stockSymbols;

      this.sessionRouter = new SessionRouter({
        mode: sessionRouterMode,
          staticSession,
          fast: this.sessionRouterConfig.fast,
          checkIntervalMs: this.sessionRouterConfig.checkIntervalMs,
          fastCheckIntervalMs: resolvedConfig.config.internals.sessionRouter.fastCheckIntervalMs,
          forceCloseOnSessionEnd: this.sessionRouterConfig.forceCloseOnSessionEnd,
          transitionStoreOptions: {
            dir: resolvedConfig.config.internals.sessionRouter.transitionStoreDir,
            staleLockMs: resolvedConfig.config.internals.sessionRouter.transitionStoreStaleLockMs,
          },
        stockSymbols,
        cryptoSymbols,
        backtestMode: resolvedConfig.config.mode.backtest,
        executeTrade: this.executeTrade.bind(this),
      });

      // SessionRouter attaches this OHLC handler to whichever adapter is currently active.
      const ohlcHandler = (eventData) => {
        const rawTimeframe = eventData?.timeframe;
        if (typeof rawTimeframe !== 'string' || rawTimeframe.trim() === '') {
          this.timeframeDiagnostics.missingSessionRouterTimeframeDrops += 1;
          console.error(`[OHLC][TIMEFRAME-MISSING] dropped SessionRouter payload with missing timeframe count=${this.timeframeDiagnostics.missingSessionRouterTimeframeDrops}`);
          return;
        }
        const tf = rawTimeframe.trim();
        const raw = eventData.data || eventData;
        const traceId = eventData.traceId || raw?.traceId || createTraceId('candle');
        const eventSymbol = eventData && eventData.symbol;
        const rawSymbol = raw && typeof raw === 'object' && (raw.symbol || raw.S);
        const sessionPrimary = this.sessionRouter && this.sessionRouter.activeSession === 'crypto'
          ? (this.sessionRouter.cryptoSymbols && this.sessionRouter.cryptoSymbols[0])
          : null;
        const rawSym = eventSymbol || rawSymbol || sessionPrimary;
        const symbolSource = eventSymbol ? 'event.symbol' : rawSymbol ? 'raw.symbol' : sessionPrimary ? 'sessionPrimary' : 'missing';
        const sym = normalizeRuntimeSymbol(rawSym);
        emitTrace(this, 'CANDLE_INGRESS', {
          traceId,
          source: `sessionRouter:${this.sessionRouter?.activeSession || 'unknown'}`,
          brokerId: eventData.sessionRouterBrokerId,
          symbol: sym,
          symbolSource,
          timeframe: tf,
          payloadSymbol: eventData.symbol || raw?.symbol || raw?.S || null,
          candleRevision: eventData.candleRevision === true,
        });
        const normalizedOhlcData = normalizeOhlc(raw);
        if (!normalizedOhlcData) {
          console.warn('[OHLC] dropped unnormalizable payload from', tf);
          return;
        }
        const ohlcData = normalizeOhlcForProcessor(normalizedOhlcData);
        if (!ohlcData) {
          console.warn('[OHLC] dropped payload with invalid timestamp from', tf);
          return;
        }
        // FIX 2026-05-05: per-symbol price tracking for cross-asset equity.
        // Dual-broker emits may carry .symbol on the wrapper; if absent,
        // infer from the active session's primary symbol. Either source
        // gets normalized to dash-form before storing.
        if (!sym) {
          console.error(`[VIS][OHLC][Runner] dropped ${tf} SessionRouter candle: missing symbol | session=${this.sessionRouter?.activeSession || '(none)'} contexts=${describeSymbolContexts(this.symbolContexts)}`);
          return;
        }
        const scopeEnvelope = this.getCandleScopeEnvelope({
          brokerId: eventData.sessionRouterBrokerId,
          assetClass: this.sessionRouter?.activeSession === 'crypto'
            ? 'crypto'
            : this.sessionRouter?.activeSession === 'stocks'
              ? 'stocks'
              : null,
          timeframe: tf,
          sessionRouterEpoch: eventData.sessionRouterEpoch,
          sessionRouterTransitionId: eventData.sessionRouterTransitionId,
        });
        emitTrace(this, 'CANDLE_NORMALIZED', {
          ...scopeEnvelope,
          traceId,
          source: `sessionRouter:${this.sessionRouter?.activeSession || 'unknown'}`,
          symbol: sym,
          timeframe: tf,
          close: ohlcData[5],
          etime: ohlcData[1],
        });
        const activeTf = this.candleTimeframe;
        const observationFrame = this.observationTimeframes.includes(tf);
        const evaluationFrame = this.evaluationTimeframes.includes(tf);
        // The price's observation time is distinct from its candle's scheduled end.
        const markEventTimeMs = ohlcTimestampMs(eventData.priceTimestamp);
        const markObservedAtMs = Date.now();
        const markPrice = typeof ohlcData[5] === 'string' ? Number(ohlcData[5]) : ohlcData[5];
        const canUpdateLastPrice = Boolean(stateManager && stateManager.updateLastPrice);
        let markUpdated = false;
        if (canUpdateLastPrice) {
          markUpdated = stateManager.updateLastPrice(sym, markPrice, markEventTimeMs, markObservedAtMs);
        }
        emitTrace(this, 'LAST_PRICE_INFLUENCE', {
          ...scopeEnvelope,
          traceId,
          source: `sessionRouter:${this.sessionRouter?.activeSession || 'unknown'}`,
          symbol: sym,
          sourceTimeframe: tf,
          activeTimeframe: activeTf,
          close: markPrice,
          eventTime: markEventTimeMs,
          observedAtMs: markObservedAtMs,
          candleEndTime: ohlcTimestampMs(ohlcData[1]),
          markUpdated,
          markAttempted: canUpdateLastPrice,
          strategyEligible: evaluationFrame,
          influence: canUpdateLastPrice
            ? (markUpdated ? 'mark_updated' : 'mark_rejected')
            : 'mark_unavailable',
        });
        const invalidPriceTime = !Number.isFinite(markEventTimeMs) || markEventTimeMs <= 0 || markEventTimeMs > markObservedAtMs;
        const invalidVolume = ohlcData[7] === null;
        if (invalidPriceTime || invalidVolume) {
          // This frame's earlier health cannot prove recovery from a later fault.
          // Only valid native ingress may establish the watermark again.
          const invalidNativeContext = this.getSymbolTimeframeContext(sym, tf);
          if (invalidNativeContext) invalidNativeContext.lastNativeData = null;
          // A bad external observation cannot enter candle analysis. Reuse the
          // existing symbol flatten/reconciliation owner, including its recovery.
          const operation = `${invalidPriceTime ? 'native_price_time' : 'native_volume'}:${sym}`;
          if (![...this._runtimeOperations.values()].includes(operation)) {
            const epoch = eventData.sessionRouterEpoch;
            const scopeIsCurrent = () => this.sessionRouter.activeCallbackEpoch === epoch
              && !this.sessionRouter.transitionInProgress && !this._shutdownRequested;
            this._trackRuntimeOperation(operation, () => {
              if (!scopeIsCurrent()) {
                emitTrace(this, invalidPriceTime ? 'NATIVE_PRICE_TIME_RECOVERY_SUPERSEDED' : 'NATIVE_VOLUME_RECOVERY_SUPERSEDED',
                  { ...scopeEnvelope, traceId, symbol: sym });
                return;
              }
              return this._quarantineCandleDataSymbol(sym, tf,
                invalidPriceTime
                  ? `invalid price observation time: eventTimeMs=${markEventTimeMs} observedAtMs=${markObservedAtMs}`
                  : 'broker candle volume unavailable: expected a finite nonnegative measurement',
                scopeEnvelope, invalidPriceTime ? 'invalid_timestamp' : 'invalid_volume',
                { code: 'native_feed_unavailable', scopeIsCurrent });
            }, { reportFailure: true });
          }
          return;
        }
        this._visOhlcSeen ??= new Set();
        const visKey = `session:${this.sessionRouter?.activeSession || 'unknown'}:${sym}:${tf}`;
        if (!this._visOhlcSeen.has(visKey) || tf === activeTf) {
          this._visOhlcSeen.add(visKey);
          console.log(`[VIS][OHLC][Runner] source=sessionRouter session=${this.sessionRouter?.activeSession || '(none)'} timeframe=${tf} symbolSource=${symbolSource} payloadSymbol=${eventSymbol || rawSymbol || '(missing)'} symbol=${sym} close=${ohlcData[5]} contexts=${describeSymbolContexts(this.symbolContexts)}`);
        }
        const candleContext = this.getSymbolTimeframeContext(sym, tf);
        const priorSymbolCandle = candleContext?.priceHistory?.at(-1);
        if (observationFrame) {
          const closedCandle = evaluationFrame ? confirmedClosedCandleAtBoundary({
            candleClosed: eventData.candleClosed,
            candleRevision: eventData.candleRevision,
            priorCandle: priorSymbolCandle,
            lastDecisionCandle: candleContext.lastDecisionCandle,
            incomingCandle: {
              t: ohlcTimestampMs(ohlcData[0]),
              etime: ohlcTimestampMs(ohlcData[1]),
              ...scopeEnvelope,
              symbol: sym,
            },
            incomingScope: scopeEnvelope,
            symbol: sym,
          }) : null;
          // Snapshot Kraken's completed bar before ingesting its next forming
          // bar. Alpaca's completed payload is captured after ingestion below.
          if (closedCandle && eventData.candleClosed === false) {
            closedCandle.historyComplete = true;
            closedCandle.historyObservedAt = Date.now();
            this.strategyOrchestrator.ingestMarketCandle(sym, closedCandle);
          }
          let decisionInput = closedCandle && eventData.candleClosed === false
            ? this.tradingLoop.captureDecisionInput(sym, tf)
            : null;
          if (tf === activeTf) this.syncDashboardRuntimeScope(sym, scopeEnvelope);
          const candleResult = this.handleMarketData({
            data: ohlcData,
            sourceEventTime: eventData.sourceEventTime,
            sourceEventKind: eventData.sourceEventKind,
            candleClosed: eventData.candleClosed,
            symbol: sym,
            timeframe: tf,
            traceId,
            ...scopeEnvelope,
          });
          if (closedCandle) {
            if (eventData.candleClosed === true) decisionInput = this.tradingLoop.captureDecisionInput(sym, tf);
            candleContext.lastDecisionCandle = { ...decisionInput.priceHistory.at(-1) };
            this.journalBridge?.recordClosedCandle(decisionInput.priceHistory.at(-1));
            console.log(`V2: ${tf} candle closed - running trading analysis`);
            this._trackRuntimeOperation(
              `candle_analysis:${sym}:${traceId}`,
              () => this.runTradingCycle(sym, traceId, tf, decisionInput),
              { reportFailure: true }
            );
          } else if (!evaluationFrame) {
            emitTrace(this, 'CANDLE_OBSERVATION_ONLY', {
              ...scopeEnvelope,
              traceId,
              symbol: sym,
              timeframe: tf,
              reason: 'configured_for_observation_not_entry',
            });
          } else if (candleResult && !candleResult.acceptedAsNew) {
            const skipKey = `session:${sym}:${tf}`;
            this._visActiveTfUpdateSkipped ??= new Set();
            if (!this._visActiveTfUpdateSkipped.has(skipKey)) {
              this._visActiveTfUpdateSkipped.add(skipKey);
              console.log(`[VIS][TradingCycle] waiting for new ${tf} candle boundary before analysis | symbol=${sym} etime=${candleResult.candle.etime}`);
            }
          }
          if (evaluationFrame && eventData.candleClosed === false) {
            // A forming update supplies its current native price, not a claim
            // that the historical open remained executable until arrival.
            const observation = { ...scopeEnvelope, symbol: sym, timeframe: tf,
              price: markPrice, eventTimeMs: markEventTimeMs, observedAtMs: markObservedAtMs,
              candleStartMs: ohlcTimestampMs(ohlcData[0]), source: 'native_forming_candle' };
            this._trackRuntimeOperation(`native_entry:${sym}:${traceId}`,
              () => this.tradingLoop.observeNativeEntry(observation), { reportFailure: true });
          }
        } else {
          this.timeframeDiagnostics.nonActiveTimeframeDrops += 1;
          console.error(`[OHLC][TIMEFRAME-UNCONFIGURED] dropped unconfigured timeframe payload count=${this.timeframeDiagnostics.nonActiveTimeframeDrops} symbol=${sym} sourceTimeframe=${tf} activeTimeframe=${activeTf}`);
          emitTrace(this, 'UNCONFIGURED_TIMEFRAME_DROPPED', {
            traceId,
            source: `sessionRouter:${this.sessionRouter?.activeSession || 'unknown'}`,
            symbol: sym,
            sourceTimeframe: tf,
            activeTimeframe: activeTf,
            reason: 'timeframe_not_configured_for_observation',
          });
        }
      };

      this.sessionRouter.wire(krakenAdapter, alpacaAdapter, this.orderRouter, ohlcHandler, this);
      if (krakenAdapter) {
        this.attachDashboardDepthUpdates(krakenAdapter, () => (
          this.sessionRouter?.activeSession === 'crypto'
          && this.sessionRouter?.activeBroker === krakenAdapter
        ), [primaryCryptoSymbol]);
      }

      // SessionRouter.start() promotes the configured active broker; this startup
      // value only exists so construction-time consumers have a concrete adapter.
      this.kraken = alpacaAdapter || krakenAdapter;
      this.sessionRouter.on('transition', (ev) => {
        this.kraken = this.sessionRouter.activeBroker;
        this.strategyOrchestrator.resetNoWickState();
        if (this.stateManager.dashboardWs) {
          this.stateManager.broadcastToDashboard({}, {
            reason: 'session_transition',
            from: ev.from,
            to: ev.to,
            symbol: ev.symbol || ev.runtimeScope?.symbol || null,
            runtimeScope: ev.runtimeScope || null,
          });
        }
        console.log(`[EMPIRE V2] Session transition: ${ev.from} -> ${ev.to}`);
      });

      console.log('[EMPIRE V2] OrderRouter initialized — SessionRouter governs subscriptions');
    }

    // DynamicPositionSizer NOT WIRED - needs tuning. Using inline confidence multiplier.
    // See core/DynamicPositionSizer.js for the module (curves need calibration).
    this.dynamicPositionSizer = null;

    // RECONCILER REMOVED - was causing more problems than it solved

    // EVENT LOOP MONITORING: DISABLED 2026-02-04
    // Reason: Pauses trading on transient CPU spikes and never auto-resumes
    // Liveness Watchdog already covers "no data" scenario
    // const { getInstance: getEventLoopMonitor } = require('./core/EventLoopMonitor');
    // this.eventLoopMonitor = getEventLoopMonitor({
    //   warningThreshold: 100,
    //   criticalThreshold: 500,
    //   checkInterval: 1000
    // });
    this.eventLoopMonitor = null; // Disabled

    // Dashboard WebSocket (Change 528) - OPTIONAL for real-time monitoring
    this.dashboardWs = null;
    this.dashboardWsConnected = false;
    this.onSettingsApplied = (snapshot, receipt) => {
      const previouslyEnabled = resolvedConfig.config.trai.enabled
        && (!resolvedConfig.config.mode.backtest || resolvedConfig.config.trai.enableBacktest);
      resolvedConfig = snapshot;
      const advisor = this.trai;
      if (!previouslyEnabled && advisor) {
        this._trackRuntimeOperation('trai_settings_initialize', () => advisor.initialize(true)).then(() => {
          console.log('[TRAI_SETTINGS_READY]', JSON.stringify({
            requestId: receipt.requestId, configuration: receipt.configuration,
          }));
        }, error => {
          captureRuntimeFatal('optionalServiceInitializationFailed', error, 'trai_settings_initialization', {
            service: 'trai', continued: true, requestId: receipt.requestId,
            configuration: receipt.configuration,
          });
        });
      }
      this.patternChecker.memory.refreshPersistenceSchedule();
      runtimeAuditSink.bindConfiguration(snapshot);
      runtimeAuditSink.setSourceReceiptId(`config:${snapshot.fingerprint}`);
      logRuntimeConfigProof(snapshot, ConfigLoader);
      console.log('[SETTINGS_APPLIED]', JSON.stringify({
        requestId: receipt.requestId, configuration: receipt.configuration,
      }));
    };
    // REFACTOR Phase 20: WebSocketManager - must be instantiated before initializeDashboardWebSocket call
    this.webSocketManager = new WebSocketManager(this, {
      wsUrl: resolvedConfig.config.dashboard.botRelayUrl,
      authToken: resolvedConfig.config.services.dashboard.authToken,
    });
    this.ntfyTraceNotifier = null;
    this._unsubscribeNtfyTrace = null;
    const traceNotifierBacktestMode = resolvedConfig.config.mode.backtest === true;
    if (!traceNotifierBacktestMode) {
      this.ntfyTraceNotifier = createNtfyTraceNotifier({
        config: resolvedConfig.config,
        logger: console,
      });
      if (this.ntfyTraceNotifier) {
        this._unsubscribeNtfyTrace = subscribeTrace((payload) => {
          this.ntfyTraceNotifier.handleTraceEvent(payload);
        });
        console.log('[NTFY] Trace notifier installed');
      }
    }
    // Connect to the configured dashboard WebSocket endpoint.
    // PIPELINE: Skip dashboard in backtest mode for faster runs
    if (resolvedConfig.config.services.dashboard.enabled !== false) {
      console.log('[DASHBOARD] Initializing WebSocket connection...');
      this.initializeDashboardWebSocket();
    }

    // CC-C Multi-Symbol Commit 2/6: per-symbol contexts
    // Each subscribed symbol gets its own SymbolTradingContext holding an
    // IndicatorEngine, signal modules, and asset metadata. priceHistory on
    // each context is a getter onto this._candleStore (single source of truth
    // per Trey directive 2026-05-08). Inert until commits 3-6 migrate
    // consumers (CandleProcessor, TradingLoop, OrderExecutor) to read from
    // these contexts. Backward compat: legacy this.priceHistory pathway
    // (initialized empty above, hydrated from CandleStore in loadCandleHistory
    // at lines ~1146) is unchanged.
    //
    // Symbol contexts are registered before broker/router wiring; any symbol
    // that cannot build a context is removed from the routable set instead of
    // being subscribed and handled downstream by fallback/gate logic.
    //
    // SymbolTradingContext must read the same timeframe CandleProcessor writes.
    // execution.candleTimeframe is the single active timeframe until active
    // multi-timeframe context swaps are implemented.
    console.log(`[VIS][BOOT][SymbolContexts] broker=${resolvedConfig.config.execution.broker} sessionRouterMode=${sessionRouterMode || '(missing)'} staticSession=${staticSession || '(none)'} tradingPair=${this.tradingPair} registered=${describeSymbolContexts(this.symbolContexts)} quarantined=${Array.from(this.symbolContextQuarantine.keys()).join(',') || '(none)'}`);

    this.candleSaveCounter = 0; // CHANGE 2026-01-28: Track candles for periodic save
    // Native history is restored after the active broker is known, inside the
    // existing fenced REST hydration. It never warms unrelated strategy state.

    // Native liveness is stored on each symbol/timeframe context. The epoch
    // gives a newly activated broker its own subscription startup interval.
    this.livenessEpoch = null;
    this.livenessWatchdogStartedAt = null;
    this.livenessCheckInterval = null;  // Periodic check for "no data at all"
    this.marketCalendar = getMarketCalendar(resolvedConfig.config.internals.marketCalendar);
    // CHANGE 2025-12-11: Position tracking moved to StateManager (single source of truth)
    // this.currentPosition removed - use stateManager.get('position') instead
    // CHANGE 2025-12-13: STEP 1 - SINGLE SOURCE OF TRUTH
    // stateManager.get('balance') REMOVED - use stateManager.get('balance') instead
    // this.activeTrades REMOVED - use stateManager.get('activeTrades') instead
    const initialBalance = resolvedConfig.config.startingBalance;
    this.startTime = Date.now();

    // Backtests do not load persisted state, so replace StateManager's
    // constructor bootstrap balance with the configured INITIAL_BALANCE.
    const currentState = stateManager.getState();
    if (resolvedConfig.config.mode.backtest) {
      if (resolvedConfig.config.backtest.freshStart) {
        const initialBalanceSource = resolvedConfig.sources?.['startingBalance'];
        if (!initialBalanceSource || initialBalanceSource === 'default') {
          throw new Error('Backtest FRESH_START=true requires explicit INITIAL_BALANCE; refusing default $10000 reset');
        }
      }
      console.log('Backtest mode: initializing fresh state with balance:', initialBalance);
      stateManager.initializeFreshState(initialBalance, { source: 'OGZPrimeV14Bot.backtestInit' });
    } else {
      // StateManager.load owns absent-file seeding and restoration. Zero is a
      // real balance, not permission to erase positions or reseed the account.
      console.log('Using existing state - Balance:', currentState.balance, 'Trades:', currentState.activeTrades?.size || 0);
    }
    this.systemState = {
      currentBalance: stateManager.get('balance')
    };

    // FIX 2026-02-26: Initialize RiskManager with balance (was never called, caused Infinity drawdown)
    // Without this, peakBalance=0, drawdown=Infinity, checkRiskLimits() blocks ALL trades
    // RUN-HIGH-02: re-read state after init/restore — DO NOT fall back to initialBalance
    // when balance is 0 (all-capital-reserved is a legitimate state distinct from missing).
    const balanceForRisk = stateManager.getState().balance;
    if (!Number.isFinite(balanceForRisk)) {
      throw new Error(`[RUN-HIGH-02] RiskManager init: stateManager.balance is non-finite (${balanceForRisk}) — refusing to anchor high-water mark to NaN/Infinity/null/string`);
    }
    this.riskManager.initializeBalance(balanceForRisk);

    // CHANGE 644: Initialize trade tracking Maps in constructor to prevent crashes
    // CHANGE 2025-12-13: MOVED TO StateManager - no longer tracked here
    this.pendingTraiDecisions = new Map();
    this.confidenceHistory = [];  // Used for confidence tracking
    this.brokerAccountIdentities = new Map();

    // Debug flags
    this.ohlcDebugCount = 0; // Log first 5 messages for debugging
    this.timeframeDiagnostics = {
      missingSessionRouterTimeframeDrops: 0,
      missingScopeTimeframeDrops: 0,
      nonActiveTimeframeDrops: 0,
    };

    // CHANGE 2025-12-11: MessageQueue for WebSocket race condition prevention
      this.messageQueue = new MessageQueue({
        maxQueueSize: resolvedConfig.config.internals.queues.message.maxQueueSize,
        minProcessingGapMs: resolvedConfig.config.internals.queues.message.minProcessingGapMs,
        staleThresholdMs: resolvedConfig.config.internals.queues.message.staleThresholdMs,
      onProcess: (data) => this.handleMarketData(data),
      onError: (msg, err) => console.error('[MessageQueue]', msg, err.message)
    });

    // MODE DETECTION: Paper, Live, or Backtest (MUTUAL EXCLUSION)
    // PIPELINE: Use this.pipeline set earlier in constructor

    // ConfigLoader owns execution mode normalization and validation.
    const enableLiveTrading = resolvedConfig.config.mode.liveTrading;
    const enableBacktestMode = resolvedConfig.config.mode.backtest;
    const enableTestMode = resolvedConfig.config.mode.testMode;  // Signal testing without pattern corruption

    // Enforce mutual exclusion: Only ONE mode can be active
    if (enableLiveTrading && enableBacktestMode) {
      throw new Error('[FATAL] Cannot enable both LIVE trading and BACKTEST mode simultaneously.');
    }

    // Determine trading mode
    let tradingMode = 'PAPER';
    if (enableLiveTrading) tradingMode = 'LIVE';
    if (enableBacktestMode) tradingMode = 'BACKTEST';
    if (enableTestMode) {
      tradingMode = 'TEST';
      console.log('TEST MODE ACTIVATED:');
      console.log('   Patterns will NOT be saved');
      console.log('   Trades are simulated');
      console.log('   To inject signal: Set TEST_CONFIDENCE env var (0-100)');
      console.log('   Example: TEST_CONFIDENCE=75 npm start');
    }

    const runtimeAccountIdentity = resolveRuntimeAccountIdentity(enableBacktestMode, resolvedConfig.config.broker);

    this.config = {
      // CHANGE 2026-02-28: Use ConfigLoader for minTradeConfidence
      get minTradeConfidence() { return ConfigLoader.get('confidence.minTradeConfidence'); },
      tradingPair: this.tradingPair,
      brokerId: resolvedConfig.config.execution.broker,
      accountId: runtimeAccountIdentity.accountId,
      accountIdSource: runtimeAccountIdentity.accountIdSource,
      assetClass: resolvedConfig.config.execution.assetClass,
      executionMode: enableBacktestMode ? 'backtest' : (enableLiveTrading ? 'live' : 'paper'),
      timeframe: this.candleTimeframe,
      get evalTraceEnabled() { return resolvedConfig.config.observability.evalTraceEnabled; },
      evalTraceBacktest: resolvedConfig.config.observability.evalTraceBacktest,
      traceEventMaxBufferedBytes: resolvedConfig.config.observability.traceEventMaxBufferedBytes,
      dataFeed: resolvedConfig.config.dataFeed,
      enableLiveTrading,
      enableBacktestMode,
      tradingMode
    };
    // SessionRouter publishes verified account and market scope after activation.

    console.log(`Trading Mode: ${tradingMode}`);

    // CC-C: Webhook order adapter (TTP via SignalStack), fed only by
    // ConfigLoader so live startup can hard-fail unsafe dry-run posture.
    this.webhookAdapter = new WebhookOrderAdapter({
      webhookUrl: resolvedConfig.config.webhookOrders.webhookUrl,
      enabled: resolvedConfig.config.webhookOrders.enabled,
      dryRun: resolvedConfig.config.webhookOrders.dryRun,
      liveTrading: enableLiveTrading,
        timeout: resolvedConfig.config.webhookOrders.timeoutMs,
        orderLogCap: resolvedConfig.config.webhookOrders.orderLogCap,
        entryThrottleMs: resolvedConfig.config.webhookOrders.entryThrottleMs,
      });
    this.evalRuleEngine = new EvalRuleEngine({
      config: resolvedConfig.config.evalRules,
      getCandles: (symbol, timeframe) => this._candleStore.getCandles(normalizeRuntimeSymbol(symbol), timeframe),
      marketCalendar: this.marketCalendar,
    });

    // REFACTOR Phase 14: OrderExecutor - context with all dependencies
    // Phase 2 REWRITE: executionLayer, tradingBrain, tradingOptimizations deleted
    // Phase 3 REWRITE: entryDecider deleted - gate checks in TradingLoop
    // Phase 4 REWRITE: Added orderRouter + maxProfitManager
    const traiOwner = this;
    this.orderExecutor = new OrderExecutor({
      performanceAnalyzer: this.performanceAnalyzer,
      patternChecker: this.patternChecker,
      patternExitModel: this.patternExitModel,
      patternExitShadowMode: this.patternExitShadowMode,
      backtestRecorder: this.backtestRecorder,
      riskManager: this.riskManager,
      get trai() { return traiOwner.trai; },
      config: this.config,
      pendingTraiDecisions: this.pendingTraiDecisions,
      tradingPair: this.tradingPair,
      // CHANGE 2026-03-17: ConfigLoader injection (no more module-level process.env)
      backtestFast: resolvedConfig.config.backtest.fast,
      backtestMode: resolvedConfig.config.mode.backtest,
      paperTrading: resolvedConfig.config.mode.paperTrading,
      executionMode: resolvedConfig.config.mode.execution,
      testMode: resolvedConfig.config.mode.testMode,
      candleTimeframe: this.candleTimeframe,
      // Phase 4 REWRITE: Standalone dependencies (was inside deleted modules)
      orderRouter: this.orderRouter,
      // CC-C: webhook execution route, owned by OrderExecutor when enabled
      webhookAdapter: this.webhookAdapter,
      evalRuleEngine: this.evalRuleEngine,
      runner: this,
      // DynamicPositionSizer NOT WIRED - using inline confidence multiplier
      // Module-level functions
      notifyTrade: notifyTrade,
      notifyTradeClose: notifyTradeClose,
      discordNotifier: discordNotifier,
      logTrade: logTrade,
      // FIX 2026-03-29: Add strategyOrchestrator for SMS daily loss tracking
      strategyOrchestrator: this.strategyOrchestrator
    });
    if (!resolvedConfig.config.mode.backtest) {
      this.journalBridge = new TradeJournalBridge({
        readRuntimeScope: () => stateManager.getDashboardRuntimeScope(),
        readState: () => stateManager.getState(),
        readReplayHistory: (symbol, timeframe) => resolveReplayPriceHistory(this, symbol, timeframe),
        readBrokerSnapshot: () => this.readJournalBrokerSnapshot(),
        readDashboardSocket: () => this.dashboardWs,
        emitTrace: (event, fields) => emitTrace(this, event, fields),
      }, {
        ...resolvedConfig.config.internals.journal,
        journalRoot: resolvedConfig.config.paths.journalDataDir,
        startingBalance: resolvedConfig.config.startingBalance,
      });
    }
    const isTtpStockAssetClass = ['stocks', 'stock', 'equities', 'equity', 'etfs', 'etf']
      .includes(String(this.config.assetClass || '').trim().toLowerCase());
    const stockBrokerNames = this.orderRouter?.getBrokerNamesByAssetType
      ? this.orderRouter.getBrokerNamesByAssetType(['stocks', 'stock', 'equities', 'equity', 'etfs', 'etf'])
      : [];
    const webhookExecutionRoute = resolvedConfig.config.webhookOrders.enabled === true
      && resolvedConfig.config.webhookOrders.dryRun === false;
    const ttpCutoffBrokerNames = isTtpStockAssetClass
      ? (webhookExecutionRoute ? [] : (this.sessionRouter ? ['alpaca'] : stockBrokerNames))
      : [];
    this.ttpCutoffEnforcer = new TtpCutoffEnforcer({
      evalRuleEngine: this.evalRuleEngine,
      stateManager,
      orderRouter: this.orderRouter,
      executeTrade: this.executeTrade.bind(this),
      getExitPrice: (symbol, trade, brokerPositions) => this.getTtpExitPrice(symbol, trade, brokerPositions),
      assetClass: this.config.assetClass,
      symbols: this.ttpCutoffSymbols,
      getSymbols: () => [
        ...(Array.isArray(this.ttpCutoffSymbols) ? this.ttpCutoffSymbols : []),
        ...(Array.isArray(this.sessionRouter?.stockSymbols) ? this.sessionRouter.stockSymbols : []),
      ],
      brokerNames: ttpCutoffBrokerNames,
      brokerReconciliationEnabled: !webhookExecutionRoute,
      brokerPositionReadEnabled: isTtpStockAssetClass,
      brokerRequestDeadlineMs: resolvedConfig.config.internals.executionPolicy.orderExecutor.brokerRequestDeadlineMs,
      brokerOrderManagementEnabled: this.config.executionMode === 'live' && !webhookExecutionRoute,
    });

    // REFACTOR Phase 15: TradingLoop - context with all dependencies
    // Phase 2 REWRITE: tradingBrain, executionLayer deleted - orchestrator handles decisions
    // Phase 3 REWRITE: entryDecider deleted - decision logic inlined here
    // Phase 4 REWRITE: Added maxProfitManager for tiered exits
    this.tradingLoop = new TradingLoop({
      indicatorEngine: indicatorEngine,
      contractValidator: this.contractValidator,
      marketDataAggregator: this.marketDataAggregator,
      patternChecker: this.patternChecker,
      symbolContexts: this.symbolContexts,
      getSymbolTimeframeContext: this.getSymbolTimeframeContext.bind(this),
      config: this.config,
      evalRules: resolvedConfig.config.evalRules,
      riskManager: this.riskManager,
      pendingTraiDecisions: this.pendingTraiDecisions,
      get trai() { return traiOwner.trai; },
      backtestRecorder: this.backtestRecorder,
      orderExecutor: this.orderExecutor,
      // ConfigLoader injection - mode flags
      backtestFast: resolvedConfig.config.backtest.fast,
      backtestMode: resolvedConfig.config.mode.backtest,
      paperTrading: resolvedConfig.config.mode.paperTrading,
      testMode: resolvedConfig.config.mode.testMode,
      // HIGH-16: execution.candleTimeframe threaded into ctx for orchestrator validation
      candleTimeframe: this.candleTimeframe,
      get regimeDetection() { return ConfigLoader.get('regimeDetection'); },
      // Additional context for strategy orchestration
      strategyOrchestrator: this.strategyOrchestrator,
      emaCrossoverSignal: this.emaCrossoverSignal,
      maDynamicSRSignal: this.maDynamicSRSignal,
      // 2026-05-04: breakRetestSignal removed — orchestrator owns the instance directly.
      volumeProfile: this.volumeProfile,
      ogzTpo: this.ogzTpo,
      fibonacciDetector: this.fibonacciDetector,
      runner: this  // Self reference for makeTradeDecision
    });

    // REFACTOR Phase 17: DashboardBroadcaster - context with dependencies
    // PIPELINE: Skip dashboard in backtest mode for faster runs
    if (resolvedConfig.config.services.dashboard.enabled !== false) {
      this.dashboardBroadcaster = new DashboardBroadcaster({
        candleStore: this._candleStore,
        getSymbolTimeframeContext: this.getSymbolTimeframeContext.bind(this),
        edgeAnalyticsMaxScopes: resolvedConfig.config.dashboard.edgeAnalyticsMaxScopes
      });
    } else {
      this.dashboardBroadcaster = null;
    }

    // REFACTOR Phase 18: BacktestRunner - context with dependencies
    // Phase 2 REWRITE: executionLayer removed from BacktestRunner
    this.backtestRunner = new BacktestRunner({
      __dirname: __dirname,
      patternChecker: this.patternChecker,
      get trai() { return traiOwner.trai; },
      backtestRecorder: this.backtestRecorder,
      executeTrade: this.executeTrade.bind(this),
      runtimeConfig: resolvedConfig.config,
      // DynamicPositionSizer NOT WIRED - stats printing disabled
    });

    // REFACTOR Phase 19: CandleProcessor - context with runner self-reference
    // Attach indicatorEngine to this so CandleProcessor can access via ctx
    this.indicatorEngine = indicatorEngine;
    this.candleProcessor = new CandleProcessor(this);

    console.log('All modules initialized successfully');
    console.log(`   Risk Management: ENABLED`);
    console.log(`   Change 513 Compliance: \n`);
  }

  get trai() {
    if (ConfigLoader.get('trai.enabled') !== true
      || (ConfigLoader.get('mode.backtest') && ConfigLoader.get('trai.enableBacktest') !== true)) return null;
    if (!this._trai) {
      const config = ConfigLoader.getCachedSnapshot().config;
      this._trai = new TRAIDecisionModule({
        logPath: config.internals.trai.decisionLogPath,
        decisionHistoryLimit: config.internals.trai.decisionHistoryLimit,
        enableLLM: config.trai.llm.enabled,
        llmConfig: resolveTraiLlmConfig({ config }),
        staticBrainPath: config.internals.trai.staticBrainPath,
        enableVoice: config.services.voice.audioEnabled,
        enableVideo: config.services.voice.videoEnabled,
        memoryTopK: config.internals.trai.memoryTopK,
        memoryMaxJournalEntries: config.internals.trai.memoryMaxJournalEntries,
        elevenlabsApiKey: config.services.voice.elevenlabsApiKey,
        didApiKey: config.services.voice.didApiKey,
      });
    }
    if (this.dashboardWs && this._trai.wsClient !== this.dashboardWs) {
      this._trai.setWebSocketClient(this.dashboardWs);
    }
    return this._trai;
  }

  /**
   * TWO-KEY TURN SAFETY: Verify trading mode with double confirmation
   * Prevents accidental live trading activation
   */
  verifyTradingMode() {
    const enableLive = resolvedConfig.config.mode.liveTrading;
    const confirmLive = resolvedConfig.config.mode.confirmLiveTrading;

    // Check if attempting live mode
    if (enableLive) {
      if (!confirmLive) {
        console.log('\n' + '═'.repeat(70));
        console.log('[WARNING]  TWO-KEY SAFETY CHECK FAILED');
        console.log('═'.repeat(70));
        console.log('You have set LIVE_TRADING=true');
        console.log('But CONFIRM_LIVE_TRADING is not set to true');
        console.log('\nTo enable LIVE trading, you must set BOTH:');
        console.log('  LIVE_TRADING=true');
        console.log('  CONFIRM_LIVE_TRADING=true');
        console.log('\nStarting in PAPER TRADING mode for safety');
        console.log('═'.repeat(70) + '\n');

        // Force paper mode (via instance flag, config is frozen)
        this.mode = 'PAPER';
      } else {
        // BOTH keys confirmed - show BIG warning
        console.log('\n' + '='.repeat(70));
        console.log('=' + ' '.repeat(20) + '[WARNING]  LIVE TRADING MODE ACTIVE  [WARNING]' + ' '.repeat(17) + '=');
        console.log('=' + ' '.repeat(68) + '=');
        console.log('=' + ' '.repeat(20) + '    REAL MONEY AT RISK!' + ' '.repeat(25) + '=');
        console.log('=' + ' '.repeat(68) + '=');
        console.log('=' + ' '.repeat(15) + 'Two-key safety confirmed. Proceeding...' + ' '.repeat(14) + '=');
        console.log('='.repeat(70) + '\n');

        // 10-second countdown
        console.log('Starting in:');
        for (let i = ConfigLoader.get('internals.runner.startup.liveCountdownSteps'); i > 0; i--) {
          process.stdout.write(`\r  ${i} seconds...`);
          require('child_process').execSync(`sleep ${ConfigLoader.get('internals.runner.startup.liveCountdownSleepSeconds')}`);
        }
        console.log('\r  LIVE TRADING ENGAGED!\n');

        this.mode = 'LIVE';
      }
    } else {
      // Paper mode
      console.log('PAPER TRADING MODE (safe mode)');
      this.mode = 'PAPER';
    }
  }

  /**
   * Initialize Dashboard WebSocket connection
   * REFACTOR Phase 20: Thin dispatcher to WebSocketManager
   */
  initializeDashboardWebSocket() {
    this.webSocketManager.initializeDashboardWebSocket();
  }

  /**
   * Start heartbeat ping for WebSocket connection
   * REFACTOR Phase 20: Thin dispatcher to WebSocketManager
   */
  startHeartbeatPing() {
    this.webSocketManager.startHeartbeatPing();
  }

  loadCandleHistory(symbol, timeframe, scopeEnvelope, incomingCandles) {
    const candleFile = require('path').join(__dirname, 'data', 'candle-history.json');
    const result = this._candleStore.loadFromDisk(candleFile, scopeEnvelope.brokerId, symbol, timeframe);
    const workingLimit = this._candleStore.config.maxCandles;
    const workingStart = incomingCandles[Math.max(0, incomingCandles.length - workingLimit)].t;
    const existing = new Map(this._candleStore.getRetainedCandles(symbol, timeframe).map(c => [c.t, c]));
    const olderNative = result.candles.filter(c => c.t < workingStart).sort((a, b) => a.t - b.t);
    // Cache rows can fill a short REST working window; only older excess stays history-only.
    const workingTimes = new Set([...new Set([
      ...this._candleStore.getCandles(symbol, timeframe), ...olderNative, ...incomingCandles,
    ].map(c => c.t))].sort((a, b) => a - b).slice(-workingLimit));
    const restored = olderNative.filter(c => !existing.has(c.t)
      || (existing.get(c.t).historyOnly === true && workingTimes.has(c.t)));
    this.candleProcessor.processHistoricalCandles(
      restored.map(candle => {
        const previous = existing.get(candle.t);
        const observation = previous?.historyObservedAt > candle.historyObservedAt ? previous : candle;
        return { ...observation, ...scopeEnvelope, symbol, timeframe, historyOnly: !workingTimes.has(candle.t) };
      }),
      { persist: false, source: 'native_history_cache' }
    );
    const { candles, ...receipt } = result;
    emitTrace(this, 'NATIVE_HISTORY_RESTORE', { ...receipt, restored: restored.length, available: candles.length });
    console.log(`[NATIVE-HISTORY] restore ${JSON.stringify({ ...receipt, restored: restored.length, available: candles.length })}`);
    return receipt;
  }

  saveCandleHistory() {
    if (resolvedConfig.config.backtest.fast || resolvedConfig.config.mode.backtest
        || resolvedConfig.config.mode.execution === 'backtest' || resolvedConfig.config.mode.candleSource === 'file') {
      return { success: true, skipped: 'historical_replay' };
    }
    const candleFile = require('path').join(__dirname, 'data', 'candle-history.json');
    const receipt = this._candleStore.saveToDisk(candleFile);
    emitTrace(this, 'NATIVE_HISTORY_SAVE', receipt);
    if (!receipt.success) console.error(`[NATIVE-HISTORY] save failed ${receipt.error}`);
    return receipt;
  }

  _getBootHydrationSymbols() {
    if (this.sessionRouter?.activeSession === 'crypto') {
      return this.sessionRouter.cryptoSymbols.map(normalizeRuntimeSymbol).filter(Boolean);
    }
    if (this.sessionRouter?.activeSession === 'stocks') {
      return this.sessionRouter.stockSymbols.map(normalizeRuntimeSymbol).filter(Boolean);
    }
    throw new Error(`[BOOT][REST-HYDRATE] SessionRouter active session missing (${this.sessionRouter?.activeSession})`);
  }

  _normalizeHydrationCandle(raw, symbol, timeframe, timeframeMs) {
    const t = ohlcTimestampMs(raw?.t ?? raw?.time ?? raw?.timestamp);
    if (!Number.isFinite(t)) return null;
    const etime = ohlcTimestampMs(raw?.etime) ?? (t + timeframeMs);
    const candle = {
      symbol,
      timeframe,
      t,
      etime,
      o: Number(raw?.o ?? raw?.open),
      h: Number(raw?.h ?? raw?.high),
      l: Number(raw?.l ?? raw?.low),
      c: Number(raw?.c ?? raw?.close),
      v: normalizeVolume(raw?.v ?? raw?.volume)
    };
    if (!Number.isInteger(t) || !Number.isInteger(etime) || etime !== t + timeframeMs
        || ![candle.o, candle.h, candle.l, candle.c].every(value => Number.isFinite(value) && value > 0)
        || !Number.isFinite(candle.v) || candle.v < 0
        || candle.h < Math.max(candle.o, candle.c, candle.l)
        || candle.l > Math.min(candle.o, candle.c, candle.h)) {
      return null;
    }
    return candle;
  }

  _getRestRecoveryScopeEnvelope(source, symbol, timeframe, overrides = {}) {
    try {
      return this.getCandleScopeEnvelope({
        ...overrides,
        timeframe,
      });
    } catch (error) {
      emitTrace(this, 'REST_RECOVERY_SCOPE_REJECTED', {
        traceId: createTraceId('rest_scope_rejected'),
        source,
        symbol,
        timeframe,
        brokerId: overrides.brokerId || null,
        assetClass: overrides.assetClass || null,
        reason: error.message,
      });
      throw error;
    }
  }

  async _quarantineCandleDataSymbol(symbol, timeframe, reason, scopeEnvelope, status = 'unavailable',
    { code = 'rest_hydration_unavailable', scopeIsCurrent, recoveryFrames = [], signal } = {}) {
    const traceId = createTraceId(code);
    const source = code === 'rest_hydration_unavailable' ? 'boot_rest_hydration' : 'native_feed_watchdog';
    const eventPrefix = code === 'rest_hydration_unavailable' ? 'REST_HYDRATION' : 'NATIVE_FEED';
    const failure = {
      ...scopeEnvelope,
      traceId,
      source,
      code,
      symbol,
      timeframe,
      status,
      reason,
      entryBlockScope: 'symbol',
      operatorActionRequired: false,
      manualReconciliationRequired: false,
      closedTrades: [],
      closeFailures: [],
    };
    console.error(`[CANDLE DATA] ${symbol} @ ${timeframe} ${status}: ${reason}`);
    emitTrace(this, `${eventPrefix}_SYMBOL_ALARM`, failure);

    // Reuse the existing symbol entry halt. Do not overwrite another owner's halt.
    const halt = await stateManager.haltSymbol(symbol, `Candle data unavailable for ${symbol} @ ${timeframe}: ${reason}`, {
      code,
      source: failure.source,
      timeframe,
      traceId,
      brokerId: scopeEnvelope.brokerId,
      accountId: scopeEnvelope.accountId,
      entryBlockScope: 'symbol',
      operatorActionRequired: false,
      manualReconciliationRequired: false,
    });
    failure.haltPersistenceSucceeded = halt.success === true;
    failure.haltError = halt.error || halt.reason || null;
    failure.symbolHalted = stateManager.isSymbolHalted(symbol);
    failure.haltCode = stateManager.getSymbolHaltCode(symbol);

    // Close the entry route before awaiting provider recovery. A delayed REST
    // request must not allow a different frame to open another affected trade.
    for (const frame of recoveryFrames) {
      if (!scopeIsCurrent()) break;
      const recovered = await this._attemptLivenessBackfill(symbol, frame.timeframe, signal);
      emitTrace(this, 'LIVENESS_REST_RESULT', { ...recovered, ...frame });
    }

    // Settle already-running symbol work through its existing queue before
    // reading positions. Entries queued after the halt cannot open a new trade.
    await this.tradingLoop._enqueueSymbolOperation(symbol, async () => {
      if (scopeIsCurrent && !scopeIsCurrent()) {
        failure.closeFailures.push({ reason: 'session_changed' });
        return;
      }
      // The execution owner distinguishes a simulated fill price from a native
      // broker market-order reference; record the mark without duplicating that gate.
      failure.exitPriceEvidence = this.sessionRouter._sourceExitPriceEvidence(symbol);
      for (const trade of stateManager.getTradesBySymbol(symbol)) {
        const tradeId = trade.tradeId || trade.orderId || trade.id;
        try {
          const closed = await this.sessionRouter._closeSourceTradeThroughExecution(tradeId, trade, code);
          if (closed.closed) failure.closedTrades.push(closed);
          else failure.closeFailures.push(closed);
        } catch (error) {
          failure.closeFailures.push({ tradeId, reason: error.message });
          console.error(`[CANDLE DATA] ${symbol} close unconfirmed for ${tradeId}: ${error.message}`);
        }
      }
    });
    failure.remainingTradeIds = stateManager.getTradesBySymbol(symbol).map(trade => trade.tradeId || trade.orderId || trade.id);
    failure.operatorActionRequired = failure.remainingTradeIds.length > 0 || !failure.haltPersistenceSucceeded;
    failure.manualReconciliationRequired = failure.operatorActionRequired;
    emitTrace(this, `${eventPrefix}_SYMBOL_HALT`, failure);
    return failure;
  }

  async _resolveCandleDataHalt(symbol, frames, broker, scopeIsCurrent, code, { signal } = {}) {
    const scope = frames[0].scopeEnvelope;
    const recovery = { ...scope, symbol, code, source: 'candle_data_recovery', status: 'pending',
      frames: frames.map(frame => frame.timeframe) };
    for (const frame of frames) {
      const completed = frame.candles.findLast(candle => candle.etime <= frame.restRequestStartedAt);
      const ageMs = completed ? Date.now() - completed.etime : null;
      const maxAgeMs = frame.timeframeMs * this.config.dataFeed.maxBackfillAgeMultiplier
        + this.config.dataFeed.maxBackfillAgeSlackMs;
      if (ageMs === null || ageMs > maxAgeMs) {
        return { ...recovery, reason: 'completed_history_not_current', timeframe: frame.timeframe, ageMs, maxAgeMs };
      }
    }
    if (!scopeIsCurrent()) return { ...recovery, reason: 'session_changed' };
    const halt = stateManager._symbolHaltRecord(symbol);
    let cause = (halt?.causes || (halt ? [halt] : [])).find(item => item.code === code);
    if (!cause?.traceId || cause.brokerId !== scope.brokerId || cause.accountId !== scope.accountId) {
      return { ...recovery, reason: 'halt_scope_unconfirmed' };
    }
    // Finish the original symbol's flatten obligation before releasing its halt.
    if (stateManager.getTradesBySymbol(symbol).length > 0) {
      recovery.flatten = await this._quarantineCandleDataSymbol(symbol, this.candleTimeframe,
        'history_restored_position_reconciliation_pending', scope, 'reconciling', { code, scopeIsCurrent });
      const currentHalt = stateManager._symbolHaltRecord(symbol);
      cause = (currentHalt?.causes || (currentHalt ? [currentHalt] : [])).find(item => item.code === code);
      if (!cause?.traceId) return { ...recovery, reason: 'halt_scope_unconfirmed' };
    }
    let snapshot;
    try {
      snapshot = await this.sessionRouter._fetchBrokerRestSnapshot(broker, scope.brokerId, { signal });
    } catch (error) {
      return { ...recovery, reason: 'broker_reconciliation_unavailable', error: error.message };
    }
    if (!scopeIsCurrent()) return { ...recovery, reason: 'session_changed' };
    if (code === 'native_feed_unavailable' && this._getSilentNativeFrames(symbol, true).length) {
      return { ...recovery, reason: 'native_feed_still_unavailable' };
    }
    if (!snapshot.accountId || snapshot.accountId !== scope.accountId) {
      return { ...recovery, reason: 'broker_account_mismatch' };
    }
    const belongsToSymbolOrUnknown = row => {
      const canonical = broker.fromBrokerSymbol(row.symbol);
      // An unrecognised broker identifier cannot prove this symbol is flat.
      return !canonical || canonical === '(missing)' || normalizeRuntimeSymbol(canonical) === symbol;
    };
    const openOrders = snapshot.openOrders.filter(belongsToSymbolOrUnknown);
    const openPositions = this.config.executionMode === 'paper'
      ? [] : snapshot.openPositions.filter(belongsToSymbolOrUnknown);
    const localTrades = stateManager.getTradesBySymbol(symbol);
    recovery.reconciliation = { brokerId: snapshot.brokerId, accountId: snapshot.accountId,
      observedAt: Date.now(), openOrderIds: openOrders.map(order => order.orderId),
      brokerPositions: openPositions, localTradeIds: localTrades.map(trade => trade.tradeId || trade.orderId || trade.id),
      executionMode: this.config.executionMode };
    if (openOrders.length || openPositions.length || localTrades.length) {
      return { ...recovery, reason: 'symbol_not_reconciled_flat', operatorActionRequired: true };
    }
    const cleared = await stateManager.resetSymbolHalt(symbol, code, cause.traceId);
    return { ...recovery, status: cleared.success === true ? 'recovered' : 'pending',
      reason: cleared.success === true ? 'history_and_symbol_reconciled' : (cleared.reason || cleared.error),
      causeTraceId: cause.traceId, haltCleared: cleared.success === true,
      symbolStillHalted: stateManager.isSymbolHalted(symbol) };
  }

  async hydrateActiveTimeframeFromRest(requestedSymbols, { signal } = {}) {
    if (this.config.enableBacktestMode ||
        resolvedConfig.config.mode.backtest ||
        resolvedConfig.config.mode.execution === 'backtest' ||
        resolvedConfig.config.mode.candleSource === 'file') {
      return;
    }

    const broker = this.sessionRouter?.activeBroker;
    if (!broker || typeof broker.getCandles !== 'function') {
      console.warn('[BOOT][REST-HYDRATE] skipped: active broker has no getCandles()');
      return;
    }

    const symbols = requestedSymbols ?? this._getBootHydrationSymbols();
    if (symbols.length === 0) {
      throw new Error('[BOOT][REST-HYDRATE] no active symbols available for boot hydration');
    }

    // Seed the history that strategy inputs actually retain. A separate boot
    // limit can leave configured long-period indicators unavailable on every restart.
    const receipt = { source: 'boot_rest_hydration', hydrated: [], unavailable: [], recovered: [], recoveryPending: [] };
    const session = this.sessionRouter.activeSession;
    const epoch = this.sessionRouter.activeCallbackEpoch;
    const transitioning = this.sessionRouter.transitionInProgress;
    const scopeIsCurrent = () => this.sessionRouter.activeBroker === broker
      && this.sessionRouter.activeSession === session && this.sessionRouter.activeCallbackEpoch === epoch
      && this.sessionRouter.transitionInProgress === transitioning && !this._shutdownRequested;
    for (const symbol of symbols) {
      const frames = [];
      let unavailable = null;
      for (const timeframe of new Set([this.candleTimeframe, ...this.observationTimeframes])) {
        const hydrationLimit = this._candleStore.getHydrationLimit(timeframe);
        const timeframeMs = this.candleAggregator.getIntervalMs(timeframe);
        const scopeEnvelope = this._getRestRecoveryScopeEnvelope('boot_rest_hydration', symbol, timeframe, {
          brokerId: broker.getBrokerName(),
        });
        const restRequestStartedAt = Date.now();
        let rawCandles;
        try {
          rawCandles = await broker.getCandles(symbol, timeframe, hydrationLimit, null, { signal });
        } catch (error) {
          if (!scopeIsCurrent()) return { ...receipt, status: 'session_changed' };
          unavailable = await this._quarantineCandleDataSymbol(symbol, timeframe, error.message, scopeEnvelope,
            'unavailable', { scopeIsCurrent });
          break;
        }
        if (!scopeIsCurrent()) return { ...receipt, status: 'session_changed' };
        const candles = (Array.isArray(rawCandles) ? rawCandles : [])
          .map(c => this._normalizeHydrationCandle(c, symbol, timeframe, timeframeMs));

        if (!candles.length || candles.some(candle => !candle)) {
          unavailable = await this._quarantineCandleDataSymbol(symbol, timeframe,
            candles.length ? 'invalid_rest_candles' : 'no_usable_rest_candles', scopeEnvelope,
            'unavailable', { scopeIsCurrent });
          break;
        }
        candles.sort((a, b) => a.etime - b.etime);
        frames.push({ timeframe, timeframeMs, scopeEnvelope, restRequestStartedAt, hydrationLimit, candles: candles.slice(-hydrationLimit) });
      }
      if (unavailable) {
        receipt.unavailable.push(unavailable);
        continue;
      }

      // Publish a symbol's histories only after all requested frames arrive.
      for (const { timeframe, timeframeMs, scopeEnvelope, restRequestStartedAt, hydrationLimit, candles } of frames) {
        this.loadCandleHistory(symbol, timeframe, scopeEnvelope, candles);
        const history = candles.map((candle, index) => ({
          ...candle, ...scopeEnvelope,
          historyOrigin: 'broker_rest', historyObservedAt: restRequestStartedAt,
          historyComplete: candle.etime <= restRequestStartedAt,
          historyOnly: index < candles.length - this._candleStore.config.maxCandles,
          traceId: createTraceId('boot_rest'),
        }));
        const appliedHistory = this.candleProcessor.processHistoricalCandles(history, {
          persist: false, source: 'boot_rest_hydration',
        });
        for (let index = 0; index < appliedHistory.length; index += 1) {
          const { candle, acceptedAsNew, disposition } = appliedHistory[index];
          emitTrace(this, 'BOOT_REST_HYDRATION_CANDLE', {
            traceId: history[index].traceId,
            source: 'boot_rest_hydration',
            symbol,
            timeframe,
            candleIndex: index + 1,
            candleCount: candles.length,
            close: candle.c,
            etime: candle.etime,
            brokerId: candle.brokerId,
            accountId: candle.accountId,
            assetClass: candle.assetClass,
            executionMode: candle.executionMode,
            scopeKey: candle.scopeKey,
            acceptedAsNew,
            disposition,
          });
        }

        const symCtx = this.getSymbolTimeframeContext(symbol, timeframe);
        const latest = symCtx.priceHistory.at(-1);
        const marketData = {
          symbol,
          price: latest.c,
          timestamp: latest.t,
          timeframe,
          systemTime: Date.now(),
          volume: Number.isFinite(latest.v) ? latest.v : null,
          open: latest.o,
          high: latest.h,
          low: latest.l
        };
        if (symbol === normalizeRuntimeSymbol(this.tradingPair) && timeframe === this.candleTimeframe) {
          this.marketData = marketData;
        }
        symCtx.marketData = marketData;
        if (stateManager && stateManager.updateLastPrice) {
          // REST can include an unfinished interval with a future scheduled end.
          const markCandle = candles.findLast(candle => candle.etime <= restRequestStartedAt);
          const markUpdated = markCandle
            ? stateManager.updateLastPrice(symbol, markCandle.c, markCandle.etime, restRequestStartedAt)
            : false;
          emitTrace(this, 'LAST_PRICE_INFLUENCE', {
            ...scopeEnvelope,
            source: 'boot_rest_hydration', symbol, timeframe, sourceTimeframe: timeframe,
            close: markCandle?.c ?? null, eventTime: markCandle?.etime ?? null,
            observedAtMs: restRequestStartedAt,
            candleEndTime: latest.etime, markUpdated, markAttempted: Boolean(markCandle),
            influence: markCandle ? (markUpdated ? 'mark_updated' : 'mark_rejected') : 'no_completed_rest_candle',
          });
        }
        receipt.hydrated.push({ symbol, timeframe, candles: candles.length,
          requestedCandles: hydrationLimit, historyComplete: candles.length >= hydrationLimit,
          strategyHistory: this.strategyOrchestrator.describeStrategyHistory({ ...latest, ...scopeEnvelope, symbol, timeframe }, {
            source: 'CandleStore', cutoff: restRequestStartedAt,
            candles: this._candleStore.getRetainedCandles(symbol, timeframe).filter(candle =>
              candle.brokerId === scopeEnvelope.brokerId && candle.historyComplete === true
              && candle.etime <= restRequestStartedAt),
          }),
          latestEndTime: latest.etime });
        console.log(`[BOOT][REST-HYDRATE] symbol=${symbol} timeframe=${timeframe} candles=${candles.length} latest=${new Date(latest.etime).toISOString()} close=${latest.c}`);
        // Publish a complete frame before native callbacks resume. Recheck the
        // existing owner fence after yielding; a session may have changed.
        await new Promise(resolve => setImmediate(resolve));
        if (!scopeIsCurrent()) return { ...receipt, status: 'session_changed' };
      }
      for (const code of ['rest_hydration_unavailable', 'native_feed_unavailable']) {
        if (!stateManager.isSymbolHalted(symbol, code)) continue;
        const recovery = await this._resolveCandleDataHalt(symbol, frames, broker, scopeIsCurrent, code, { signal });
        if (recovery.status === 'recovered') receipt.recovered.push(recovery);
        else receipt.recoveryPending.push(recovery);
        const prefix = code === 'rest_hydration_unavailable' ? 'REST_HYDRATION' : 'NATIVE_FEED';
        emitTrace(this, recovery.status === 'recovered' ? `${prefix}_RECOVERED` : `${prefix}_SYMBOL_ALARM`, recovery);
      }
    }
    receipt.status = receipt.unavailable.length || receipt.recoveryPending.length ? 'degraded' : 'ready';
    receipt.persistence = this.saveCandleHistory();
    emitTrace(this, 'REST_HYDRATION_COMPLETE', { traceId: createTraceId('rest_hydration'), ...receipt });
    return receipt;
  }

  /**
   * Start the trading bot
   */
  async start() {
    console.log('Starting OGZ Prime V14 MERGED...\n');

    // CONFIG FINGERPRINT — print the resolved trading values used by this process.
    const runtimePipeline = ConfigLoader.get('pipeline');
    const runtimeSoloFilter = ConfigLoader.get('strategies.soloFilter');
    console.log('═'.repeat(60));
    console.log('CONFIG FINGERPRINT:');
    console.log(`  STRATEGY_SOLO_FILTER=${Array.isArray(runtimeSoloFilter) && runtimeSoloFilter.length > 0 ? runtimeSoloFilter.join(',') : 'all'}`);
    console.log(`  EXECUTION_MODE=${resolvedConfig.config.mode.execution}`);
    console.log(`  CANDLE_SOURCE=${resolvedConfig.config.mode.candleSource}`);
    console.log(`  CANDLE_DATA_FILE=${resolvedConfig.config.backtest.candleDataFile}`);
    console.log(`  DIRECTION_FILTER=${runtimePipeline.directionFilter}`);
    console.log(`  BACKTEST_MODE=${resolvedConfig.config.mode.backtest}`);
    console.log(`  BACKTEST_FAST=${resolvedConfig.config.backtest.fast}`);
    console.log(`  PATTERN_SAVE_IN_BACKTEST=${resolvedConfig.config.internals.patternMemory.saveInBacktest}`);
    console.log(`  FEE_MAKER=${resolvedConfig.config.fees.makerFee}`);
    console.log(`  FEE_TAKER=${resolvedConfig.config.fees.takerFee}`);
    console.log(`  ENABLE_TRAI=${resolvedConfig.config.trai.enabled}`);
    console.log(`  ENABLE_RSI=${runtimePipeline.enableRSI}`);
    console.log(`  ENABLE_EMA=${runtimePipeline.enableEMACrossover}`);
    console.log(`  ENABLE_SMS=${runtimePipeline.enableSmartMoneySweep}`);
    console.log(`  SMS_VP_RTH_ONLY=${resolvedConfig.config.strategies.SmartMoneySweep.vpRthOnly}`);
    console.log('═'.repeat(60));
    console.log('');

    // Start SessionRouter before marking the bot running. Initial activation
    // must prove broker REST truth before runtime status can claim live.
    // start() awaits broker REST reconciliation before activation and populates
    // sessionRouter.activeBroker. We re-sync this.kraken to that broker here
    // because _activate methods do NOT emit 'transition' (only the swap methods do),
    // so without this assignment this.kraken would stay pinned to the construction-
    // time default (alpacaAdapter) until the first real RTH boundary fires.
    let sessionStartResult = null;
    if (this.sessionRouter) {
      sessionStartResult = await this._trackRuntimeOperation(
        'session_router_start',
        () => this.sessionRouter.start()
      );
      if (this._shutdownRequested) return;
      if (this.sessionRouter.activeBroker) {
        this.kraken = this.sessionRouter.activeBroker;
        if (!this.config.enableBacktestMode) {
          const brokerIdentity = this.promoteBrokerAccountIdentity(this.kraken, {
            source: 'session_router_start',
            brokerId: this.kraken.getBrokerName(),
          });
          if (brokerIdentity) {
            this.syncDashboardRuntimeScope(this._getBootHydrationSymbols()[0], {
              brokerId: brokerIdentity.brokerId,
              accountId: brokerIdentity.accountId,
              accountIdSource: brokerIdentity.accountIdSource,
              timeframe: this.candleTimeframe,
            });
          }
        }
      }
    }

    if (
      this.sessionRouter
      && (sessionStartResult?.failedSafe === true || !this.sessionRouter.activeBroker)
    ) {
      const reason = sessionStartResult?.reason || 'SessionRouter did not produce an active broker';
      this.kraken = null;
      this.isRunning = false;
      emitTrace(this, 'SESSION_ROUTER_STARTUP_HOLD', {
        traceId: createTraceId('session_router_startup_hold'),
        reason,
        route: 'process_alive_broker_connect_skipped_entries_blocked',
        manualReconciliationRequired: true,
      });
      console.error(`[SessionRouter] Startup failed-safe hold active; broker connect skipped; entries blocked | reason=${reason}`);
      const holdInterval = resolvedConfig.config.broker.tradingInterval;
      this.tradingInterval = setInterval(() => {
        console.error(`[SessionRouter] Startup failed-safe hold active; waiting for operator reconciliation | reason=${reason}`);
      }, holdInterval);
      return;
    }

    this.isRunning = true;

    // Initialize TRAI Decision Module (Change 574)
    const advisor = this.trai;
    if (advisor) {
      try {
        await this._trackRuntimeOperation('trai_initialize', () => advisor.initialize());
        if (this._shutdownRequested) return;
        console.log('TRAI Decision Module initialized - IN THE HOT PATH!\n');
      } catch (error) {
        captureRuntimeFatal('optionalServiceInitializationFailed', error, 'trai_initialization', {
          service: 'trai',
          continued: true,
        });
        console.error('[WARNING] TRAI initialization failed:', runtimeAuditSink.redactForOutput(error));
        console.log('   Bot will continue without TRAI...\n');
      }
    }

    try {
      // FEATURE FLAG: Backtest mode uses historical data, Live/Paper use WebSocket
      if (this.config.enableBacktestMode) {
        console.log('BACKTEST MODE: Loading historical data...');
        await this.loadHistoricalDataAndBacktest();
      } else {
        console.log('[MODE] LIVE/PAPER MODE: Connecting to real-time data...');
        // V2 ARCHITECTURE: Connect broker first to load asset pairs
        await this._trackRuntimeOperation('broker_connect', () => this.kraken.connect());
        if (this._shutdownRequested) return;
        const brokerIdentity = this.promoteBrokerAccountIdentity(this.kraken, {
          source: 'broker_connect',
          brokerId: this.kraken.getBrokerName(),
        });
        if (brokerIdentity) {
          this.syncDashboardRuntimeScope(this._getBootHydrationSymbols()[0], {
            brokerId: brokerIdentity.brokerId,
            accountId: brokerIdentity.accountId,
            accountIdSource: brokerIdentity.accountIdSource,
            timeframe: this.candleTimeframe,
          });
        }
        await this._trackRuntimeOperation('startup_broker_execution_reconciliation',
          () => this.orderExecutor.reconcileBrokerOrders());
        if (this.orderExecutor && typeof this.orderExecutor.reconcilePersistedExitIntents === 'function') {
          await this._trackRuntimeOperation(
            'startup_exit_intent_reconciliation',
            () => this.orderExecutor.reconcilePersistedExitIntents({
              source: 'startup_after_broker_connect',
            })
          );
          if (this._shutdownRequested) return;
        }
        await this._trackRuntimeOperation(
          'startup_active_timeframe_hydration',
          () => this.hydrateActiveTimeframeFromRest()
        );
        if (this._shutdownRequested) return;
        await this._trackRuntimeOperation(
          'startup_session_owner_handoff',
          () => this.sessionRouter.completeStartup()
        );
        if (this._shutdownRequested) return;
        // Subscribe to broker events instead of direct connection
        this.subscribeToMarketData();

        // RECONCILER REMOVED - was blocking trades

        // EVENT LOOP MONITORING: DISABLED 2026-02-04
        // if (this.eventLoopMonitor) {
        //   console.log('Starting event loop monitoring...');
        //   this.eventLoopMonitor.start();
        //   console.log('Event loop monitor active');
        // }

        // CHANGE 2026-02-10: Initialize Multi-Asset Manager
        this.assetManager = new MultiAssetManager(this, {
          brokerId: resolvedConfig.config.execution.broker,
          tradingPair: resolvedConfig.config.execution.tradingPair,
        });

        // Reporting startup cannot acquire execution or process authority.
        this.journalBridge.start();

        // CHANGE 2026-02-16: Pipeline Snapshot - 30-min state capture
        this.pipelineSnapshot = new PipelineSnapshot(this, resolvedConfig.config.internals.pipelineSnapshot);

        // Start trading cycle
        this.startTradingCycle();

        const startupEntryBlocks = [];
        if (stateManager.isPaused()) {
          startupEntryBlocks.push(stateManager.get('pauseReason'));
        }

        const startupSymbol = this.tradingPair || this.config.tradingPair;
        const symbolHaltReason = startupSymbol && stateManager.isSymbolHalted(startupSymbol)
          ? stateManager.getSymbolHaltReason(startupSymbol)
          : null;
        if (symbolHaltReason) {
          startupEntryBlocks.push(`${startupSymbol} halt: ${symbolHaltReason}`);
        }
        if (startupEntryBlocks.length > 0) {
          console.warn(`[STARTUP] Bot online, but entries are blocked: ${startupEntryBlocks.join('; ')}\n`);
        } else {
          console.log('[STARTUP] Bot online and entries enabled\n');
        }
      }
    } catch (error) {
      captureRuntimeFatal('startupFailed', error, 'bot_startup');
      console.error('[BOOT] Startup failed:', runtimeAuditSink.redactForOutput(error));
      await this.shutdown(1);
    }
  }

  attachDashboardDepthUpdates(adapter, isActive, allowedSymbols = []) {
    if (!adapter || typeof adapter.on !== 'function') return false;
    if (typeof isActive !== 'function') {
      throw new Error('[DashboardDepth] attachDashboardDepthUpdates requires an active-session guard');
    }
    if (!this._dashboardDepthAdapters) this._dashboardDepthAdapters = new WeakSet();
    if (this._dashboardDepthAdapters.has(adapter)) return true;
    const allowedSymbolsProvider = typeof allowedSymbols === 'function'
      ? allowedSymbols
      : () => allowedSymbols;
    const resolveAllowedDepthSymbols = () => {
      const allowed = new Set();
      const rawSymbols = allowedSymbolsProvider();
      for (const rawSymbol of (Array.isArray(rawSymbols) ? rawSymbols : [rawSymbols])) {
        const normalized = normalizeRuntimeSymbol(rawSymbol);
        if (!normalized || !normalized.includes('-')) {
          throw new Error(`[DashboardDepth] invalid allowed depth symbol: ${String(rawSymbol)}`);
        }
        allowed.add(normalized);
      }
      if (allowed.size === 0) {
        throw new Error('[DashboardDepth] attachDashboardDepthUpdates requires at least one allowed symbol');
      }
      return allowed;
    };
    resolveAllowedDepthSymbols();

    adapter.on('depth_update', (frame) => {
      if (!isActive()) return;
      if (!frame || frame.type !== 'depth_update') return;

      const symbol = normalizeRuntimeSymbol(frame.symbol);
      if (!symbol) {
        this.emitDashboardErrorEvent('depth_update.missing_symbol', new Error('depth_update frame missing symbol'));
        return;
      }
      const isDepthSymbolAllowed = () => {
        try {
          return resolveAllowedDepthSymbols().has(symbol);
        } catch (error) {
          this.emitDashboardErrorEvent('depth_update.allowed_symbols', error, { symbol });
          return null;
        }
      };
      const depthSymbolAllowed = isDepthSymbolAllowed();
      if (depthSymbolAllowed !== true) {
        if (depthSymbolAllowed === null) return;
        this.emitDashboardErrorEvent('depth_update.unconfigured_symbol', new Error(`depth_update symbol not configured: ${symbol}`), { symbol });
        return;
      }
      if (!this.dashboardWs || this.dashboardWs.readyState !== 1) return;

      const canSendDepthFrame = () => isActive() && isDepthSymbolAllowed() === true;
      this.queueDashboardDepthFrame(symbol, frame, canSendDepthFrame);
    });

    this._dashboardDepthAdapters.add(adapter);
    return true;
  }

  queueDashboardDepthFrame(symbol, frame, canSend) {
    const normalized = normalizeRuntimeSymbol(symbol);
    if (!normalized || !frame || frame.type !== 'depth_update') return false;

    return this.dashboardDepthCoalescer.queue(normalized, frame, canSend);
  }

  sendDashboardDepthFrame(symbol, frame, sentAt = Date.now()) {
    if (!this.dashboardWs || this.dashboardWs.readyState !== 1) return false;

    try {
      this.dashboardWs.send(JSON.stringify({
        ...frame,
        symbol,
        data: {
          ...(frame.data && typeof frame.data === 'object' ? frame.data : {}),
          symbol,
        },
      }));
      return true;
    } catch (error) {
      this.emitDashboardErrorEvent('depth_update.dashboard_broadcast', error, { symbol });
      return false;
    }
  }

  /**
   * V2 ARCHITECTURE: SessionRouter owns market-data subscriptions.
   */
  subscribeToMarketData() {
    console.log('V2 ARCHITECTURE: SessionRouter owns market-data subscriptions');
  }


  isSessionRoutingActive() {
    return Boolean(this.sessionRouterConfig);
  }

  _brokerIdForSession(session) {
    if (session === 'crypto') return 'kraken';
    if (session === 'stocks') return 'alpaca';
    return null;
  }

  _assetClassForSession(session) {
    if (session === 'crypto') return 'crypto';
    if (session === 'stocks') return 'stocks';
    return null;
  }

  handleNativeTrade(event) {
    const symbol = normalizeRuntimeSymbol(event.symbol);
    const eventTimeMs = ohlcTimestampMs(event.timestamp);
    const observedAtMs = Date.now();
    const scope = this.getCandleScopeEnvelope({ brokerId: event.sessionRouterBrokerId,
      timeframe: this.candleTimeframe, sessionRouterEpoch: event.sessionRouterEpoch,
      sessionRouterTransitionId: event.sessionRouterTransitionId });
    const scopeIsCurrent = () => this.sessionRouter.activeCallbackEpoch === event.sessionRouterEpoch
      && !this.sessionRouter.transitionInProgress && !this._shutdownRequested;
    if (!Number.isFinite(event.price) || event.price <= 0
        || !Number.isFinite(eventTimeMs) || eventTimeMs <= 0 || eventTimeMs > observedAtMs) {
      return this._trackRuntimeOperation(`native_trade_invalid:${symbol}`, () => {
        if (!scopeIsCurrent()) return;
        return this._quarantineCandleDataSymbol(symbol, this.candleTimeframe,
          `invalid native trade price/time: price=${event.price} eventTimeMs=${eventTimeMs} observedAtMs=${observedAtMs}`,
          scope, 'invalid_native_trade', { code: 'native_feed_unavailable', scopeIsCurrent });
      }, { reportFailure: true });
    }
    const observation = { ...scope, symbol, price: event.price, eventTimeMs, observedAtMs, source: 'native_trade' };
    stateManager.updateLastPrice(symbol, event.price, eventTimeMs, observedAtMs);
    return this._trackRuntimeOperation(`native_entry:${symbol}`, () => {
      if (!scopeIsCurrent()) return;
      return this.tradingLoop.observeNativeEntry(observation);
    }, { reportFailure: true });
  }

  getCandleScopeEnvelope(overrides = {}) {
    const configuredStaticSession = this.sessionRouterConfig?.mode === 'static'
      ? this.sessionRouterConfig.staticSession
      : null;
    const activeSession = this.sessionRouter?.activeSession || configuredStaticSession || null;
    const activeAssetClass = activeSession === 'crypto'
      ? 'crypto'
      : activeSession === 'stocks'
        ? 'stocks'
        : null;
    const routerEnabled = this.isSessionRoutingActive();
    const brokerId = overrides.brokerId ||
      this.sessionRouter?.activeBroker?.getBrokerName() ||
      this._brokerIdForSession(activeSession) ||
      (!routerEnabled ? this.config.brokerId : null);
    const accountScope = this.resolveBrokerAccountScope(brokerId, overrides);
    const accountId = accountScope.accountId;
    const assetClass = overrides.assetClass || activeAssetClass || this._assetClassForSession(activeSession) || (!routerEnabled ? this.config.assetClass : null);
    const executionMode = overrides.executionMode || this.config.executionMode;
    const rawTimeframe = Object.prototype.hasOwnProperty.call(overrides, 'timeframe')
      ? overrides.timeframe
      : null;
    const timeframe = typeof rawTimeframe === 'string' && rawTimeframe.trim() !== ''
      ? rawTimeframe.trim()
      : null;
    if (!timeframe) {
      if (!this.timeframeDiagnostics) {
        this.timeframeDiagnostics = {};
      }
      const currentDrops = Number.isInteger(this.timeframeDiagnostics.missingScopeTimeframeDrops)
        ? this.timeframeDiagnostics.missingScopeTimeframeDrops
        : 0;
      this.timeframeDiagnostics.missingScopeTimeframeDrops = currentDrops + 1;
      console.error(`[SCOPE][TIMEFRAME-MISSING] dropped runtime scope envelope with missing explicit timeframe count=${this.timeframeDiagnostics.missingScopeTimeframeDrops}`);
    }

    if (this.sessionRouter?.enabled === true) {
      const missing = [];
      if (!activeSession) missing.push('activeSession');
      if (!brokerId) missing.push('brokerId');
      if (!accountId || accountScope.accountIdSource === 'default') missing.push('accountId');
      if (!assetClass) missing.push('assetClass');
      if (!executionMode) missing.push('executionMode');
      if (!timeframe) missing.push('timeframe');
      if (missing.length > 0) {
        throw new Error(`[SESSION-SCOPE] SessionRouter enabled but runtime scope incomplete (${missing.join(', ')}) - refusing static config fallback`);
      }
    }

    return {
      brokerId,
      accountId,
      accountIdSource: accountScope.accountIdSource,
      assetClass,
      executionMode,
      timeframe,
      sessionRouterEpoch: overrides.sessionRouterEpoch,
      sessionRouterTransitionId: overrides.sessionRouterTransitionId,
    };
  }

  cleanRuntimeAccountId(value) {
    if (value === null || value === undefined) return null;
    const cleaned = String(value).trim();
    return cleaned && cleaned !== 'default' ? cleaned : null;
  }

  normalizeBrokerId(value) {
    if (value === null || value === undefined) return null;
    const cleaned = String(value).trim().toLowerCase();
    return cleaned || null;
  }

  brokerIdFromAdapter(adapter, fallback = null) {
    if (typeof adapter?.getBrokerName === 'function') return this.normalizeBrokerId(adapter.getBrokerName());
    return this.normalizeBrokerId(fallback);
  }

  promoteBrokerAccountIdentity(adapter, context = {}) {
    const brokerId = this.brokerIdFromAdapter(adapter, context.brokerId);
    const adapterIdentity = typeof adapter?.getAccountIdentity === 'function'
      ? adapter.getAccountIdentity()
      : null;
    const accountId = this.cleanRuntimeAccountId(adapterIdentity?.accountId || adapter?.accountId);
    const accountIdSource = adapterIdentity?.accountIdSource
      || adapterIdentity?.source
      || (accountId ? 'broker:adapter' : null);

    if (!brokerId || !accountId || accountIdSource === 'default') {
      if (brokerId) this.brokerAccountIdentities.delete(brokerId);
      console.warn(`[SCOPE][Account] broker=${brokerId || '(unknown)'} source=${context.source || 'runtime'} has no verified account identity; runtime scope remains incomplete`);
      return null;
    }

    const identity = { brokerId, accountId, accountIdSource };
    this.brokerAccountIdentities.set(brokerId, identity);
    if (brokerId === this.normalizeBrokerId(this.config?.brokerId)) {
      this.config.accountId = accountId;
      this.config.accountIdSource = accountIdSource;
    }
    console.log(`[SCOPE][Account] broker=${brokerId} account identity verified source=${accountIdSource}`);
    return identity;
  }

  resolveBrokerAccountScope(brokerId, overrides = {}) {
    const overrideAccountId = this.cleanRuntimeAccountId(overrides.accountId);
    if (overrideAccountId && overrides.accountIdSource !== 'default') {
      return {
        accountId: overrideAccountId,
        accountIdSource: overrides.accountIdSource || 'scope',
      };
    }

    const normalizedBrokerId = this.normalizeBrokerId(brokerId);
    const storedIdentity = normalizedBrokerId ? this.brokerAccountIdentities.get(normalizedBrokerId) : null;
    if (storedIdentity?.accountId && storedIdentity.accountIdSource !== 'default') {
      return {
        accountId: storedIdentity.accountId,
        accountIdSource: storedIdentity.accountIdSource,
      };
    }

    const configBrokerId = this.normalizeBrokerId(this.config?.brokerId);
    const configAccountId = this.cleanRuntimeAccountId(this.config?.accountId);
    if (configAccountId && (!normalizedBrokerId || normalizedBrokerId === configBrokerId)) {
      return {
        accountId: configAccountId,
        accountIdSource: this.config.accountIdSource || 'config',
      };
    }

    return { accountId: null, accountIdSource: null };
  }

  syncDashboardRuntimeScope(symbol = this.tradingPair, overrides = {}) {
    const canonicalSymbol = normalizeRuntimeSymbol(symbol);
    const scope = this.getCandleScopeEnvelope(overrides);
    return this.stateManager.setDashboardRuntimeScope({
      symbol: canonicalSymbol,
      ...scope,
    });
  }

  /**
   * Handle incoming market data from WebSocket
   * REFACTOR Phase 19: Thin dispatcher to CandleProcessor
   */
  handleMarketData(ohlcData, traceContext = null) {
    return this.candleProcessor.handleMarketData(ohlcData, traceContext);
  }

  _stampDashboardHistoricalCandles(candles, symbol, timeframe) {
    const canonicalSymbol = normalizeRuntimeSymbol(symbol);
    if (!Array.isArray(candles) || !canonicalSymbol) return [];
    return candles.map(candle => {
      if (Array.isArray(candle)) {
        const stamped = candle.slice();
        stamped.symbol = canonicalSymbol;
        stamped.timeframe = timeframe;
        return stamped;
      }
      if (candle && typeof candle === 'object') {
        return {
          ...candle,
          symbol: normalizeRuntimeSymbol(candle.symbol) || canonicalSymbol,
          timeframe: candle.timeframe || timeframe,
        };
      }
      return candle;
    });
  }

  /**
   * CHANGE 2026-01-30: Fetch historical candles from Kraken REST API and send to dashboard
   * This is the PROPER way to get historical data - REST API, not just WebSocket cache
   * @param {string} timeframe - '1m', '5m', '15m', '30m', '1h', '4h', '1d'
   * @param {number} limit - Number of candles to fetch
   * @param {string|null} requestedAsset - Dashboard-requested asset, if any
   */
  async fetchAndSendHistoricalCandles(timeframe, limit = ConfigLoader.get('internals.runner.dashboard.historicalRequestDefaultLimit'), requestedAsset = null) {
    const requestedDashboardSymbol = normalizeRuntimeSymbol(requestedAsset);
    const fallbackDashboardSymbol = normalizeRuntimeSymbol(
      this.assetManager?.activeAsset || this.tradingPair || resolvedConfig.config.execution.tradingPair
    );
    const dashboardSymbol = requestedDashboardSymbol || fallbackDashboardSymbol;

    try {
      if (!this.dashboardWs) {
        console.warn('[WARNING] Cannot fetch historical candles - dashboard not connected');
        return;
      }

      if (!dashboardSymbol) {
        throw new Error('[HISTORICAL] requested asset and runtime asset are both missing');
      }

      const dashboardStockConfig = resolveDashboardStockConfigFromRuntime(resolvedConfig.config).data;
      const isStockDashboardSymbol = isDashboardStockSymbol(dashboardSymbol, {
        config: dashboardStockConfig,
      });
      if (!isStockDashboardSymbol && looksLikeEquityTicker(dashboardSymbol)) {
        console.warn(`[HISTORICAL] Refusing unsupported equity-like dashboard symbol ${dashboardSymbol}; not routing to Kraken`);
        return;
      }

      // this.kraken follows the active trading session and can be Alpaca.
      // Crypto display history belongs to the dedicated Kraken adapter.
      const cryptoHistoryBroker = this.sessionRouter
        ? this.sessionRouter.krakenAdapter
        : (this.kraken?.getBrokerName() === 'kraken' ? this.kraken : null);
      if (!isStockDashboardSymbol && !cryptoHistoryBroker) {
        const error = `Native crypto history unavailable for ${dashboardSymbol} ${timeframe}: Kraken adapter is not configured`;
        console.error(`[HISTORICAL] ${error}`);
        this.dashboardWs.send(JSON.stringify({
          type: 'historical_candles', symbol: dashboardSymbol, timeframe,
          candles: [], error
        }));
        return;
      }

      if (isStockDashboardSymbol) {
        console.log(`[StockAdapter] Fetching ${limit} historical ${timeframe} ${dashboardSymbol} candles from Alpaca for dashboard`);
        const stockCandles = this._stampDashboardHistoricalCandles(
          await fetchStockCandles(dashboardSymbol, timeframe, limit, {
            config: dashboardStockConfig,
          }),
          dashboardSymbol,
          timeframe
        );

        if (stockCandles && stockCandles.length > 0) {
          this.dashboardWs.send(JSON.stringify({
            type: 'historical_candles',
            symbol: dashboardSymbol,
            timeframe: timeframe,
            candles: stockCandles
          }));
          console.log(`[StockAdapter] Sent ${stockCandles.length} historical ${timeframe} ${dashboardSymbol} candles to dashboard`);
        } else {
          console.warn(`[StockAdapter] No historical candles returned for ${dashboardSymbol} @ ${timeframe}`);
          this.dashboardWs.send(JSON.stringify({
            type: 'historical_candles', symbol: dashboardSymbol, timeframe,
            candles: [], error: `Native stock history unavailable for ${dashboardSymbol} ${timeframe}`
          }));
        }
        return;
      }

      console.log(`Fetching ${limit} historical ${timeframe} ${dashboardSymbol} candles from Kraken REST API...`);

      // CHANGE 2026-02-10: Use active asset from MultiAssetManager if available
      const symbol = this.assetManager
        ? this.assetManager.toSlashFormat(dashboardSymbol)
        : dashboardSymbol;
      const candles = this._stampDashboardHistoricalCandles(
        await cryptoHistoryBroker.getCandles(symbol, timeframe, limit),
        dashboardSymbol,
        timeframe
      );

      if (candles && candles.length > 0) {
        // Send to dashboard
        this.dashboardWs.send(JSON.stringify({
          type: 'historical_candles',
          symbol: dashboardSymbol,
          timeframe: timeframe,
          candles: candles
        }));

        console.log(`Sent ${candles.length} historical ${timeframe} candles to dashboard`);
      } else {
        console.warn(`[WARNING] No historical candles returned for ${timeframe}`);
        this.dashboardWs.send(JSON.stringify({
          type: 'historical_candles',
          symbol: dashboardSymbol,
          timeframe,
          candles: [],
          error: 'Broker returned no historical candles',
        }));
      }
    } catch (error) {
      console.error(`Failed to fetch historical ${timeframe} candles:`, error.message);
      if (this.dashboardWs) {
        this.dashboardWs.send(JSON.stringify({
          type: 'historical_candles',
          symbol: dashboardSymbol,
          timeframe,
          candles: [],
          error: error.message,
        }));
      }
    }
  }

  /**
   * Exit monitor - runs on the configured interval.
   *
   * Entry decisions run on confirmed candle closes through runTradingCycle().
   * A strategy may defer that selected instruction to a native observation.
   * This timer remains for open-position exit protection and warmup status.
   */
  startTradingCycle() {
    const interval = resolvedConfig.config.broker.tradingInterval;

    this.tradingInterval = setInterval(() => {
      this._trackRuntimeOperation(
        'exit_monitor',
        () => this._runExitMonitorCycle(),
        { reportFailure: true }
      );
    }, interval);

    console.log(`[EXIT-MONITOR] started (${interval}ms interval); entry decisions run on candle close, execution follows strategy timing`);

    // CHANGE 2026-01-16: Liveness watchdog - catches "no data at all" scenario
    this.startLivenessWatchdog();
  }

  async _runExitMonitorCycle() {
    // Pending orders reserve only their own symbols. An unavailable broker read
    // must not postpone exit monitoring for unrelated, healthy positions.
    this._trackRuntimeOperation('broker_execution_reconciliation',
      () => this.orderExecutor.reconcileBrokerOrders(), { reportFailure: true });
    try {
      await this.ttpCutoffEnforcer?.enforce();
    } catch (error) {
      await this._routeTtpCutoffIntervalFailure(error);
    }

    const exitSymbols = this._exitMonitorSymbolsFromState();
    if (exitSymbols.length === 0) {
      const activeSymbol = normalizeRuntimeSymbol(this.tradingPair);
      const activeHistory = activeSymbol && this.symbolContexts?.has(activeSymbol)
        ? this.symbolContexts.get(activeSymbol).priceHistory
        : this.priceHistory;
      if (!this.marketData || activeHistory.length < ConfigLoader.get('internals.runner.diagnostics.warmupLogCandleCount')) {
        console.log(`[EXIT-MONITOR] warming up ${activeHistory.length}/3 candles (${this.candleTimeframe} timeframe); entries wait for candle close`);
      }
      return;
    }

    this._syncExitMonitorTradingLoopContext();
    for (const symbol of exitSymbols) {
      await this._runExitMonitorForSymbol(symbol);
    }
  }

  _exitMonitorSymbolsFromState() {
    const activeTrades = stateManager.get('activeTrades');
    if (!(activeTrades instanceof Map)) {
      if (activeTrades !== null && activeTrades !== undefined) {
        emitTrace(this, 'EXIT_MONITOR_ACTIVE_TRADES_REFUSAL', {
          traceId: createTraceId('exit_monitor_active_trades'),
          reason: 'activeTrades_not_map',
          route: 'exit_monitor_skip_until_state_shape_repaired',
          manualReconciliationRequired: true,
        });
        console.error(`[EXIT-MONITOR] activeTrades container invalid: ${Object.prototype.toString.call(activeTrades)}`);
      }
      return [];
    }

    return [...new Set(Array.from(activeTrades.values())
      .map(t => normalizeRuntimeSymbol(t.symbol))
      .filter(Boolean))];
  }

  _syncExitMonitorTradingLoopContext() {
    this.tradingLoop.ctx.marketData = this.marketData;
    this.tradingLoop.ctx.priceHistory = this.priceHistory;
    this.tradingLoop.ctx.symbolContexts = this.symbolContexts;
    this.tradingLoop.ctx.dashboardWs = this.dashboardWs;
    this.tradingLoop.ctx.dashboardWsConnected = this.dashboardWsConnected;
    this.tradingLoop.ctx._lastTraiDecision = this._lastTraiDecision;
    this.tradingLoop.ctx.executeTrade = this.executeTrade.bind(this);
  }

  async _runExitMonitorForSymbol(symbol) {
    try {
      await this.tradingLoop.checkExitsOnly(symbol);
    } catch (error) {
      await this._routeExitMonitorSymbolFailure(symbol, error);
    }
  }

  async _routeExitMonitorSymbolFailure(symbol, error) {
    const normalizedSymbol = normalizeRuntimeSymbol(symbol);
    const reason = error && error.message ? error.message : String(error || 'unknown exit monitor failure');
    const traceId = createTraceId('exit_monitor_failure');
    console.error(`[EXIT-MONITOR] ${normalizedSymbol || '(missing-symbol)'} failed: ${reason}`);
    if (error && error.stack) console.error(error.stack);

    emitTrace(this, 'EXIT_MONITOR_SYMBOL_HALT', {
      traceId,
      symbol: normalizedSymbol,
      reason,
      route: 'symbol_entry_halt_exits_require_reconciliation',
      manualReconciliationRequired: true,
      operatorActionRequired: true,
      financialIntegrityCritical: true,
    });

    if (!normalizedSymbol || typeof stateManager.haltSymbol !== 'function') {
      emitTrace(this, 'EXIT_MONITOR_SYMBOL_HALT_FAILED', {
        traceId,
        symbol: normalizedSymbol,
        reason: normalizedSymbol ? 'haltSymbol_unavailable' : 'missing_symbol',
        originalReason: reason,
        route: 'exit_monitor_halt_unavailable',
        manualReconciliationRequired: true,
        operatorActionRequired: true,
        financialIntegrityCritical: true,
      });
      return { halted: false, reason };
    }

    try {
      const haltResult = await stateManager.haltSymbol(
        normalizedSymbol,
        `[EXIT-MONITOR] ${normalizedSymbol} exit check failed; operator must reconcile active trade and exit rail before new entries resume: ${reason}`,
        {
          code: 'exit_monitor_reconciliation_required',
          authority: 'financial_integrity',
          financialIntegrityCritical: true,
          manualReconciliationRequired: true,
          operatorActionRequired: true,
          entryBlockScope: 'symbol',
          traceId,
          source: 'exit_monitor',
          originalReason: reason,
        }
      );
      if (!haltResult || haltResult.success === false) {
        emitTrace(this, 'EXIT_MONITOR_SYMBOL_HALT_FAILED', {
          traceId,
          symbol: normalizedSymbol,
          reason: haltResult?.reason || 'haltSymbol_failed',
          originalReason: reason,
          route: 'exit_monitor_halt_failed',
          manualReconciliationRequired: true,
          operatorActionRequired: true,
          financialIntegrityCritical: true,
        });
        return { halted: false, reason };
      }
      return { halted: true, reason };
    } catch (haltError) {
      emitTrace(this, 'EXIT_MONITOR_SYMBOL_HALT_FAILED', {
        traceId,
        symbol: normalizedSymbol,
        reason: haltError?.message || String(haltError),
        originalReason: reason,
        route: 'exit_monitor_halt_exception',
        manualReconciliationRequired: true,
        operatorActionRequired: true,
        financialIntegrityCritical: true,
      });
      console.error(`[EXIT-MONITOR] ${normalizedSymbol} symbol halt failed: ${haltError?.message || String(haltError)}`);
      return { halted: false, reason };
    }
  }

  async _routeTtpCutoffIntervalFailure(error) {
    const reason = error && error.message ? error.message : String(error || 'unknown TTP cutoff enforcement failure');
    const traceId = createTraceId('ttp_cutoff_failure');
    const symbols = typeof this.ttpCutoffEnforcer?._currentSymbolScope === 'function'
      ? this.ttpCutoffEnforcer._currentSymbolScope()
      : [normalizeRuntimeSymbol(this.tradingPair)].filter(Boolean);
    console.error(`[TTP_MARKET_TIME] cutoff enforcement escaped enforcer quarantine: ${reason}`);
    if (error && error.stack) console.error(error.stack);

    emitTrace(this, 'TTP_CUTOFF_ENFORCEMENT_HALT', {
      traceId,
      reason,
      symbols,
      route: 'symbol_entry_halt_cutoff_reconciliation',
      manualReconciliationRequired: true,
      operatorActionRequired: true,
      financialIntegrityCritical: true,
    });

    if (typeof stateManager.haltSymbol !== 'function') {
      emitTrace(this, 'TTP_CUTOFF_ENFORCEMENT_HALT_FAILED', {
        traceId,
        reason: 'haltSymbol_unavailable',
        originalReason: reason,
        symbols,
        route: 'ttp_cutoff_halt_unavailable',
        manualReconciliationRequired: true,
        operatorActionRequired: true,
        financialIntegrityCritical: true,
      });
      return { halted: false, reason };
    }

    let halted = 0;
    for (const symbol of symbols) {
      try {
        const haltResult = await stateManager.haltSymbol(
          symbol,
          `[TTP_MARKET_TIME] cutoff enforcement failed; reconcile broker flatness before new entries resume: ${reason}`,
          {
            code: 'ttp_cutoff_unverified_broker_flatness',
            authority: 'financial_integrity',
            financialIntegrityCritical: true,
            manualReconciliationRequired: true,
            operatorActionRequired: true,
            entryBlockScope: 'symbol',
            source: 'ttp_cutoff_interval_failure',
            traceId,
            originalReason: reason,
          }
        );
        if (haltResult && haltResult.success !== false) {
          halted += 1;
        } else {
          emitTrace(this, 'TTP_CUTOFF_ENFORCEMENT_HALT_FAILED', {
            traceId,
            symbol,
            reason: haltResult?.reason || 'haltSymbol_failed',
            originalReason: reason,
            route: 'ttp_cutoff_halt_failed',
            manualReconciliationRequired: true,
            operatorActionRequired: true,
            financialIntegrityCritical: true,
          });
        }
      } catch (haltError) {
        emitTrace(this, 'TTP_CUTOFF_ENFORCEMENT_HALT_FAILED', {
          traceId,
          symbol,
          reason: haltError?.message || String(haltError),
          originalReason: reason,
          route: 'ttp_cutoff_halt_exception',
          manualReconciliationRequired: true,
          operatorActionRequired: true,
          financialIntegrityCritical: true,
        });
        console.error(`[TTP_MARKET_TIME] ${symbol} cutoff halt failed: ${haltError?.message || String(haltError)}`);
      }
    }

    return { halted: halted > 0, haltedSymbols: halted, reason };
  }

  getTtpExitPrice(symbol, trade, brokerPositions = []) {
    const normalized = normalizeRuntimeSymbol(symbol || trade?.symbol);
    if (!normalized) return null;

    const brokerPosition = Array.isArray(brokerPositions)
      ? brokerPositions.find(pos => normalizeRuntimeSymbol(pos.symbol) === normalized)
      : null;
    const brokerPrice = Number(brokerPosition?.currentPrice);
    if (Number.isFinite(brokerPrice) && brokerPrice > 0) return brokerPrice;

    const ctx = this.symbolContexts?.get(normalized);
    const ctxPrice = Number(ctx?.marketData?.close);
    if (Number.isFinite(ctxPrice) && ctxPrice > 0) return ctxPrice;

    const activeMarketSymbol = normalizeRuntimeSymbol(this.marketData?.symbol);
    const marketPrice = Number(this.marketData?.close);
    if (activeMarketSymbol === normalized && Number.isFinite(marketPrice) && marketPrice > 0) {
      return marketPrice;
    }

    const candles = this._candleStore.getCandles(normalized, this.candleTimeframe);
    const latest = Array.isArray(candles) && candles.length > 0 ? candles[candles.length - 1] : null;
    const candlePrice = Number(latest?.close ?? latest?.c);
    if (Number.isFinite(candlePrice) && candlePrice > 0) return candlePrice;

    const statePrice = Number(stateManager.getLastPrice?.(normalized));
    return Number.isFinite(statePrice) && statePrice > 0 ? statePrice : null;
  }

  /**
   * Liveness watchdog - detects when data feed goes completely silent
   * Uses ConfigLoader dataFeed thresholds for polling, silence, and recovery.
   */
  _activeTimeframeSilenceLimitMs(timeframeMs) {
    const feed = this.config.dataFeed;
    if (!feed) {
      throw new Error('[WATCHDOG] dataFeed config missing');
    }
    if (!Number.isFinite(timeframeMs) || timeframeMs <= 0) {
      return feed.maxDataSilenceMs;
    }
    return Math.max(
      feed.maxDataSilenceMs,
      timeframeMs * feed.activeTimeframeMultiplier + feed.activeTimeframeSlackMs
    );
  }

  _getSilentNativeFrames(symbol, requireObserved = false) {
    const now = Date.now();
    return this.observationTimeframes.flatMap(timeframe => {
      const scope = this.getCandleScopeEnvelope({ timeframe });
      const native = this.getSymbolTimeframeContext(symbol, timeframe)?.lastNativeData;
      const currentOwner = native?.sessionRouterEpoch === this.sessionRouter.activeCallbackEpoch
        && native?.brokerId === scope.brokerId && native?.accountId === scope.accountId;
      const lastEventTime = currentOwner ? native.eventTimeMs : null;
      const silenceMs = now - Math.max(lastEventTime ?? this.livenessWatchdogStartedAt, this.livenessWatchdogStartedAt);
      const limitMs = this._activeTimeframeSilenceLimitMs(this.candleAggregator.getIntervalMs(timeframe));
      return (requireObserved && !currentOwner) || silenceMs > limitMs
        ? [{ timeframe, lastEventTime, silenceMs, limitMs }] : [];
    });
  }

  async _inspectNativeSilence(symbol, timeframe, broker, signal) {
    const context = this.getSymbolTimeframeContext(symbol, timeframe);
    const native = context.lastNativeData;
    const scope = this.getCandleScopeEnvelope({ timeframe });
    const currentOwner = native?.sessionRouterEpoch === this.sessionRouter.activeCallbackEpoch
      && native?.brokerId === scope.brokerId && native?.accountId === scope.accountId;
    const anchorCandle = currentOwner ? native.candle
      : context.priceHistory.findLast(candle => candle.etime <= this.livenessWatchdogStartedAt);
    const anchor = anchorCandle?.t;
    // Do not convict a delivery while its normal native lateness window is open.
    const range = { start: anchor, end: Date.now() - this.config.dataFeed.staleDataMaxAgeMs };
    const evidence = { symbol, timeframe, range, confirmed: false };
    if (!Number.isSafeInteger(anchor)) return { ...evidence, status: 'unverified', reason: 'native_anchor_unavailable' };
    let result;
    try {
      result = await broker.getCandles(symbol, timeframe, this.config.dataFeed.livenessBackfillLimit, range, { signal });
    } catch (error) {
      return { ...evidence, status: 'unverified', reason: 'history_request_failed', error: error.message };
    }
    if (signal.aborted) return { ...evidence, status: 'unverified', reason: 'history_request_cancelled' };
    // Delivery that resumes during the query retires this suspicion. REST never
    // advances the native clock or becomes a second entry stream.
    if (context.lastNativeData !== native) return { ...evidence, status: 'native_resumed' };
    const coverage = result?.coverage;
    evidence.coverage = coverage;
    if (coverage?.start !== range.start || coverage?.end !== range.end || coverage.complete !== true) {
      return { ...evidence, status: 'unverified', reason: coverage?.reason || 'history_coverage_unavailable' };
    }
    const timeframeMs = this.candleAggregator.getIntervalMs(timeframe);
    const candles = Array.isArray(result.candles)
      ? result.candles.map(candle => this._normalizeHydrationCandle(candle, symbol, timeframe, timeframeMs)) : [];
    if (!candles.length || candles.some(candle => !candle) || !candles.some(candle => candle.t === anchor)) {
      return { ...evidence, status: 'unverified', reason: 'history_anchor_or_candles_invalid' };
    }
    const brokerAnchor = candles.find(candle => candle.t === anchor);
    const anchorRevised = brokerAnchor.etime < range.end
      && ['o', 'h', 'l', 'c', 'v'].some(field => brokerAnchor[field] !== anchorCandle[field]);
    const missed = candles.filter(candle => candle.t > anchor && candle.etime < range.end
      && candle.etime > this.livenessWatchdogStartedAt);
    return { ...evidence, status: missed.length ? 'native_delivery_missing'
      : anchorRevised ? 'native_revision_missing' : 'verified_quiet',
      confirmed: missed.length > 0 || anchorRevised, missedCandleStarts: missed.map(candle => candle.t),
      revisedCandleStarts: anchorRevised ? [anchor] : [] };
  }

  async _recoverDataFeedPauseIfFresh(symbol, timeframe) {
    if (!stateManager.isPaused()) return;
    if (typeof stateManager.resumeTradingIfPausedBy !== 'function') return;

    // This only retires historical data-feed-owned global pauses. Current
    // outages use symbol halts; one healthy asset cannot clear another's pause.
    if (this._getBootHydrationSymbols().some(asset => this._getSilentNativeFrames(asset, true).length)) return;

    const result = await stateManager.resumeTradingIfPausedBy('data_feed_liveness', {
      scope: {
        symbol,
        timeframe,
        brokerId: this.config.brokerId,
        accountId: this.config.accountId,
        assetClass: this.config.assetClass,
        executionMode: this.config.executionMode,
      },
      legacyReasonPrefixes: ['Liveness watchdog:', 'Stale data:', 'Data gap:'],
      allowLegacyUnscoped: true,
      reason: `Fresh ${symbol} ${timeframe} candle restored data feed`,
      resumeSource: 'data_feed_liveness',
    });

    if (result?.resumed) {
      console.log(`[WATCHDOG] data-feed pause recovered after fresh candle | symbol=${symbol} timeframe=${timeframe}`);
    }
  }

  _isExpectedMarketQuiet() {
    if (this.sessionRouter?.enabled && this.sessionRouter.activeSession === 'crypto') {
      return false;
    }

    const brokerId = this.sessionRouter?.activeBroker?.getBrokerName() || null;
    const assetClass = resolvedConfig.config.execution.assetClass || '';
    const isStockFeed = this.sessionRouter?.activeSession === 'stocks' || assetClass === 'stocks' || brokerId === 'alpaca';
    if (!isStockFeed) return false;

    const phase = this.marketCalendar.getMarketPhase(new Date());
    if (phase.phase && phase.phase !== 'rth' && phase.isRTH === true) {
      console.error(`[WATCHDOG] market phase contradicts isRTH; treating liveness as active | broker=${brokerId} assetClass=${assetClass || '(missing)'} phase=${phase.phase} isRTH=${phase.isRTH}`);
      return false;
    }
    if (phase.phase === 'rth' && phase.isRTH !== true) {
      console.error(`[WATCHDOG] market phase contradicts isRTH; treating liveness as active | broker=${brokerId} assetClass=${assetClass || '(missing)'} phase=${phase.phase} isRTH=${phase.isRTH}`);
      return false;
    }
    if (phase.isRTH === true) return false;
    if (phase.isRTH !== false) {
      console.error(`[WATCHDOG] market phase missing boolean isRTH; treating liveness as active | broker=${brokerId} assetClass=${assetClass || '(missing)'} phase=${phase?.phase || '(missing)'}`);
      return false;
    }

    const now = Date.now();
    const expectedQuietLogIntervalMs = this.config.dataFeed.expectedQuietLogIntervalMs;
    if (!this._lastExpectedQuietLogAt || now - this._lastExpectedQuietLogAt > expectedQuietLogIntervalMs) {
      this._lastExpectedQuietLogAt = now;
      console.log(`[WATCHDOG] market data quiet expected | broker=${brokerId} assetClass=${assetClass || '(missing)'} phase=${phase.phase} next=${phase.nextTransition}`);
    }
    return true;
  }

  async _attemptLivenessBackfill(symbol, timeframe, signal) {
    const broker = this.sessionRouter?.activeBroker;
    const feed = this.config.dataFeed;
    const epoch = this.sessionRouter.activeCallbackEpoch;
    const session = this.sessionRouter.activeSession;
    const scopeIsCurrent = () => this.sessionRouter.activeBroker === broker
      && this.sessionRouter.activeCallbackEpoch === epoch && this.sessionRouter.activeSession === session
      && !this.sessionRouter.transitionInProgress && !this._shutdownRequested;
    const scopeEnvelope = this._getRestRecoveryScopeEnvelope('liveness_rest_backfill', symbol, timeframe, {
      brokerId: broker.getBrokerName(), sessionRouterEpoch: epoch,
      sessionRouterTransitionId: this.sessionRouter.activeOhlcTransitionId,
    });
    const receipt = { ...scopeEnvelope, symbol, source: 'liveness_rest_backfill', processed: 0,
      streamRecovered: false };
    const restRequestStartedAt = Date.now();
    const timeframeMs = this.candleAggregator.getIntervalMs(timeframe);
    let rawCandles;
    try {
      rawCandles = await broker.getCandles(symbol, timeframe, feed.livenessBackfillLimit, null, { signal });
    } catch (error) {
      return { ...receipt, status: scopeIsCurrent() ? 'unavailable' : 'cancelled',
        reason: 'rest_request_failed', error: error.message };
    }
    if (!scopeIsCurrent()) return { ...receipt, status: 'cancelled', reason: 'session_changed' };
    if (signal?.aborted) return { ...receipt, status: 'unavailable', reason: 'rest_request_cancelled', error: signal.reason?.message };

    const candles = (Array.isArray(rawCandles) ? rawCandles : [])
      .map(c => this._normalizeHydrationCandle(c, symbol, timeframe, timeframeMs));
    if (!candles.length || candles.some(c => !c)) {
      return { ...receipt, status: 'unavailable', reason: candles.length ? 'invalid_rest_candles' : 'no_usable_rest_candles' };
    }
    candles.sort((a, b) => a.etime - b.etime);
    const latest = candles[candles.length - 1];
    const markCandle = candles.findLast(candle => candle.etime <= restRequestStartedAt);
    const maxBackfillAgeMs = timeframeMs * feed.maxBackfillAgeMultiplier + feed.maxBackfillAgeSlackMs;
    const ageMs = markCandle ? Date.now() - markCandle.etime : null;
    if (ageMs === null || ageMs > maxBackfillAgeMs) {
      return { ...receipt, status: 'unavailable', reason: 'completed_history_not_current', ageMs, maxBackfillAgeMs };
    }

    let applied = 0;
    for (let index = 0; index < candles.length; index += 1) {
      const traceId = createTraceId('liveness_rest');
      const candle = {
        ...candles[index],
        ...scopeEnvelope,
        historyOrigin: 'broker_rest', historyObservedAt: restRequestStartedAt,
        historyComplete: candles[index].etime <= restRequestStartedAt,
        traceId,
      };
      const acceptedAsNew = this.candleProcessor.processNewCandle(candle, {
        persist: false,
        traceId,
        source: 'liveness_rest_backfill',
      });
      emitTrace(this, 'LIVENESS_REST_BACKFILL_CANDLE', {
        traceId,
        source: 'liveness_rest_backfill',
        symbol,
        timeframe,
        candleIndex: index + 1,
        candleCount: candles.length,
        close: candle.c,
        etime: candle.etime,
        brokerId: candle.brokerId,
        accountId: candle.accountId,
        assetClass: candle.assetClass,
        executionMode: candle.executionMode,
        scopeKey: candle.scopeKey,
        acceptedAsNew,
      });
      applied++;
    }

    if (applied > 0) {
      const marketData = {
        symbol,
        price: latest.c,
        timestamp: latest.t,
        timeframe,
        systemTime: Date.now(),
        volume: Number.isFinite(latest.v) ? latest.v : null,
        open: latest.o,
        high: latest.h,
        low: latest.l
      };
      if (symbol === normalizeRuntimeSymbol(this.tradingPair) && timeframe === this.candleTimeframe) {
        this.marketData = marketData;
      }
      const symCtx = this.getSymbolTimeframeContext(symbol, timeframe);
      if (symCtx) symCtx.marketData = marketData;
      if (stateManager && stateManager.updateLastPrice) {
        // REST can include an unfinished interval with a future scheduled end.
        const markUpdated = markCandle
          ? stateManager.updateLastPrice(symbol, markCandle.c, markCandle.etime, restRequestStartedAt)
          : false;
        emitTrace(this, 'LAST_PRICE_INFLUENCE', {
          ...scopeEnvelope,
          source: 'liveness_rest_backfill', symbol, timeframe, sourceTimeframe: timeframe,
          close: markCandle?.c ?? null, eventTime: markCandle?.etime ?? null,
          observedAtMs: restRequestStartedAt,
          candleEndTime: latest.etime, markUpdated, markAttempted: Boolean(markCandle),
          influence: markCandle ? (markUpdated ? 'mark_updated' : 'mark_rejected') : 'no_completed_rest_candle',
        });
      }
    }

    return { ...receipt, status: 'history_restored', processed: applied, latestCompletedTime: markCandle.etime };
  }

  startLivenessWatchdog() {
    const feed = this.config.dataFeed;
    this.livenessWatchdogStartedAt = Date.now();
    this.livenessEpoch = this.sessionRouter.activeCallbackEpoch;
    this.livenessQuietUntil = null;
    this.livenessDisconnectedSince = null;

    this.livenessCheckInterval = setInterval(() => {
      // The existing watchdog owns retries; keep at most one recovery pass active.
      if ([...this._runtimeOperations.values()].includes('liveness_check')) return;
      this._trackRuntimeOperation('liveness_check', async () => {
      if (this._isExpectedMarketQuiet()) {
        this.livenessDisconnectedSince = null;
        // Give the opening subscription its shortest native delivery window;
        // a scheduled market closure is not a confirmed data outage.
        this.livenessQuietUntil = Date.now() + this._activeTimeframeSilenceLimitMs(
          Math.min(...this.observationTimeframes.map(frame => this.candleAggregator.getIntervalMs(frame))));
        return;
      }
      if (this._shutdownRequested
        || this.sessionRouter.transitionInProgress || this.sessionRouter.failedSafeMode) {
        return;
      }
      if (this.livenessEpoch !== this.sessionRouter.activeCallbackEpoch) {
        this.livenessEpoch = this.sessionRouter.activeCallbackEpoch;
        this.livenessWatchdogStartedAt = Date.now();
        this.livenessQuietUntil = null;
        this.livenessDisconnectedSince = null;
      }
      if (this.livenessQuietUntil !== null && Date.now() < this.livenessQuietUntil) return;
      const broker = this.sessionRouter.activeBroker;
      const epoch = this.sessionRouter.activeCallbackEpoch;
      const health = broker.getHealth?.();
      const disconnected = health?.status === 'UNHEALTHY' || health?.status === 'DEAD';
      this.livenessDisconnectedSince = disconnected ? (this.livenessDisconnectedSince ?? Date.now()) : null;
      const connectionLost = disconnected && Date.now() - this.livenessDisconnectedSince >= feed.maxDataSilenceMs;
      const scopeIsCurrent = () => this.sessionRouter.activeBroker === broker
        && this.sessionRouter.activeCallbackEpoch === epoch
        && !this.sessionRouter.transitionInProgress && !this._shutdownRequested;
      for (const symbol of this._getBootHydrationSymbols()) {
        if (!scopeIsCurrent()) return;
        // This pass must finish its candle requests before the next check is
        // due. The adapter cancels HTTP itself; no abandoned background fetch.
        const signal = AbortSignal.timeout(feed.livenessCheckIntervalMs);
        const silentFrames = this._getSilentNativeFrames(symbol);
        if (!silentFrames.length) {
          if (stateManager.isSymbolHalted(symbol, 'rest_hydration_unavailable')
              || stateManager.isSymbolHalted(symbol, 'native_feed_unavailable')) {
            await this.hydrateActiveTimeframeFromRest([symbol], { signal });
          }
          continue;
        }
        const failures = [];
        for (const frame of silentFrames) {
          const native = this.getSymbolTimeframeContext(symbol, frame.timeframe).lastNativeData;
          const evidence = connectionLost
            ? { confirmed: true, status: 'connection_unavailable', disconnectedSince: this.livenessDisconnectedSince }
            : await this._inspectNativeSilence(symbol, frame.timeframe, broker, signal);
          if (!scopeIsCurrent()) return;
          emitTrace(this, 'NATIVE_FEED_EVIDENCE', { ...this.getCandleScopeEnvelope({ timeframe: frame.timeframe }),
            ...evidence, symbol, timeframe: frame.timeframe, transportStatus: health?.status ?? null });
          if (evidence.status === 'unverified') console.error(`[WATCHDOG] ${symbol} ${frame.timeframe} silence cannot be verified: ${evidence.reason}`);
          // Expired native input plus unavailable verification cannot support trading.
          if (evidence.confirmed || evidence.status === 'unverified') failures.push({ frame: { ...frame, evidence }, native });
        }
        // Another frame's query can yield while this frame resumes delivery.
        const unavailableFrames = failures.filter(({ frame, native }) => connectionLost
          || this.getSymbolTimeframeContext(symbol, frame.timeframe).lastNativeData === native).map(item => item.frame);
        if (!unavailableFrames.length) continue;
        const timeframe = unavailableFrames[0].timeframe;
        const scope = this._getRestRecoveryScopeEnvelope('native_feed_watchdog', symbol, timeframe, {
          brokerId: broker.getBrokerName(), sessionRouterEpoch: epoch,
          sessionRouterTransitionId: this.sessionRouter.activeOhlcTransitionId,
        });
        await this._quarantineCandleDataSymbol(symbol, timeframe,
          `native data unavailable: ${unavailableFrames.map(f => `${f.timeframe} ${f.evidence.status}`).join(', ')}`,
          scope, 'unavailable', { code: 'native_feed_unavailable', scopeIsCurrent, recoveryFrames: unavailableFrames, signal });
      }
      if (scopeIsCurrent()) await this._recoverDataFeedPauseIfFresh(this.tradingPair, this.candleTimeframe);
      }, { reportFailure: true });
    }, feed.livenessCheckIntervalMs);

    console.log(`Liveness watchdog started (checks every ${feed.livenessCheckIntervalMs}ms, native symbol/frame tracking, scoped outage recovery)`);
  }

  /**
   * Analyze market and execute trades
   * Core trading pipeline orchestration
   * REFACTOR Phase 15: Thin dispatcher - delegates to TradingLoop
   */
  /**
   * RUN-LOW-01: 15-minute candle close handler. Previously called at :669
   * and :1307 but never defined — TypeError on first 15m candle close in
   * live/paper mode. Defined as alias to analyzeAndTrade since the trading
   * loop doesn't differentiate timeframes.
   */
  _sessionRouterEntryBlock(symbol, traceId = null, action = null) {
    if (!this.sessionRouter || typeof this.sessionRouter.getEntryBlockStatus !== 'function') {
      return { blocked: false };
    }
    const status = this.sessionRouter.getEntryBlockStatus();
    if (!status || status.blocked !== true) {
      return { blocked: false };
    }
    const canonicalSymbol = normalizeRuntimeSymbol(symbol);
    const reason = status.reason || 'SessionRouter failed-safe entry block';
    emitTrace(this, 'SESSION_ROUTER_ENTRY_HALT', {
      traceId: traceId || createTraceId('session_router_entry_halt'),
      symbol: canonicalSymbol,
      action,
      reason,
      failedSafeAt: status.at || null,
      failedSafePauseConfirmed: status.pauseConfirmed === true,
      failedSafePauseError: status.pauseError || null,
      activeSession: status.activeSession || null,
      route: 'entry_block_exits_still_allowed',
      manualReconciliationRequired: status.pauseConfirmed !== true
    });
    console.error(`[SESSION_ROUTER] Refusing new entry while failed-safe is active | symbol=${canonicalSymbol || '(missing)'} reason=${reason}`);
    return {
      blocked: true,
      reason,
      symbol: canonicalSymbol,
      status
    };
  }

  _registerRoutableSymbolContexts(rawSymbols, metadata = {}) {
    const symbols = [...new Set((rawSymbols || []).map(normalizeRuntimeSymbol).filter(Boolean))];
    const routable = [];
    for (const sym of symbols) {
      try {
        const byTimeframe = new Map();
        for (const timeframe of new Set([metadata.timeframe, ...this.observationTimeframes])) {
          const ctx = new SymbolTradingContext(sym, this._candleStore, {
            timeframe,
            indicatorConfig: {
              ...resolvedConfig.config.indicators.engine,
              ...resolvedConfig.config.internals.indicators.engine,
              tf: timeframe,
            },
            emaCrossoverConfigProvider: () => ({
              ...ConfigLoader.get('strategies.EMASMACrossover'),
              ...ConfigLoader.get('strategyBehavior.emaCrossover'),
            }),
            maDynamicSRConfig: ConfigLoader.get('strategies.MADynamicSR'),
            maDynamicSRConfigProvider: () => ConfigLoader.get('strategies.MADynamicSR'),
            volumeProfileConfigProvider: () => ConfigLoader.get('strategies.VolumeProfile'),
          });
          byTimeframe.set(timeframe, ctx);
        }
        this.symbolTimeframeContexts.set(sym, byTimeframe);
        this.symbolContexts.set(sym, byTimeframe.get(metadata.timeframe));
        routable.push(sym);
        console.log(`[BOOT][SymbolContexts] registered ${sym} @ ${metadata.timeframe}`);
      } catch (err) {
        this._recordSymbolContextRegistrationFailure(sym, err, metadata);
      }
    }
    return routable;
  }

  getSymbolTimeframeContext(symbol, timeframe) {
    return this.symbolTimeframeContexts.get(normalizeRuntimeSymbol(symbol))?.get(timeframe);
  }

  _recordSymbolContextRegistrationFailure(symbol, error, metadata = {}) {
    const canonicalSymbol = normalizeRuntimeSymbol(symbol);
    const reason = error && error.message ? error.message : String(error);
    const quarantinedAt = new Date().toISOString();
    const record = {
      symbol: canonicalSymbol || symbol || null,
      reason,
      quarantinedAt,
      source: 'symbol_context_registration',
      manualReconciliationRequired: true,
      operatorActionRequired: true,
      financialIntegrityCritical: true,
      ...metadata,
    };
    if (!this.symbolContextQuarantine || !(this.symbolContextQuarantine instanceof Map)) {
      this.symbolContextQuarantine = new Map();
    }
    if (canonicalSymbol) {
      this.symbolContextQuarantine.set(canonicalSymbol, record);
    }
    if (canonicalSymbol && stateManager && typeof stateManager.quarantineActiveTradesForSymbol === 'function') {
      const activeTradeQuarantine = stateManager.quarantineActiveTradesForSymbol(
        canonicalSymbol,
        [`symbol_context_registration_failed:${reason}`],
        'OGZPrimeV14Bot.symbolContextRegistration'
      );
      record.quarantinedActiveTrades = activeTradeQuarantine?.quarantined || 0;
      if (activeTradeQuarantine?.error) {
        record.activeTradeQuarantineError = activeTradeQuarantine.error;
      }
    }
    emitTrace(this, 'SYMBOL_CONTEXT_QUARANTINED', {
      traceId: createTraceId('symbol_context_quarantine'),
      ...record,
      route: 'startup_symbol_context_quarantine',
    });
    console.error(`[BOOT][SymbolContexts] QUARANTINED ${canonicalSymbol || symbol || '(missing)'}: ${reason} - removed from route set before broker subscription`);
    return record;
  }

  async runTradingCycle(symbol, traceId, timeframe, decisionInput) {
    // CC-C Commit 5/6: pass single-symbol canonical explicitly. Multi-symbol
    // mode (commit 6+) will dispatch per-symbol from the OHLC handler.
    const analysisSymbol = normalizeRuntimeSymbol(symbol);
    if (!analysisSymbol) {
      throw new Error(`runTradingCycle requires canonical symbol; got ${JSON.stringify(symbol)}`);
    }
    const cycleTraceId = traceId || createTraceId('candle');
    emitTrace(this, 'TRADING_CYCLE_TRIGGER', {
      traceId: cycleTraceId,
      symbol: analysisSymbol,
      timeframe,
      defaultTradingPair: this.tradingPair,
    });
    console.log(`[VIS][TradingCycle] triggerSymbol=${analysisSymbol} defaultTradingPair=${this.tradingPair}`);
    return this.analyzeAndTrade(analysisSymbol, cycleTraceId, timeframe, decisionInput);
  }

  async analyzeAndTrade(symbol, traceId = null, timeframe, decisionInput) {
    // CC-C Commit 5/6: `symbol` is REQUIRED. Caller passes the symbol whose
    // candle is being acted on. TradingLoop.analyzeAndTrade enforces this
    // upstream; the redundant entry-check here keeps the runner-side contract
    // explicit too. No fallback to this.tradingPair here — the caller is
    // expected to pass the canonical value (see :1538, :1628 sites).
    if (typeof symbol !== 'string' || !symbol) {
      throw new Error(
        `OGZPrimeV14Bot.analyzeAndTrade requires explicit non-empty symbol; got ${JSON.stringify(symbol)}`
      );
    }
    // Update context with current instance state before delegating
    this.tradingLoop.ctx.marketData = this.marketData;
    this.tradingLoop.ctx.priceHistory = this.priceHistory;
    this.tradingLoop.ctx.symbolContexts = this.symbolContexts;
    this.tradingLoop.ctx.dashboardWs = this.dashboardWs;
    this.tradingLoop.ctx.dashboardWsConnected = this.dashboardWsConnected;
    this.tradingLoop.ctx._lastTraiDecision = this._lastTraiDecision;
    this.tradingLoop.ctx.executeTrade = this.executeTrade.bind(this);
    this.tradingLoop.ctx.broadcastPatternAnalysis = this.broadcastPatternAnalysis.bind(this);
    return this.tradingLoop.analyzeAndTrade(symbol, traceId || undefined, timeframe, decisionInput);
  }


  // REMOVED 2026-02-01: calculateAutoDrawLevels() - Dead code (call was commented out)
  // ~275 lines removed - was never invoked, only definition existed

  // REMOVED Phase 16: makeTradeDecision() - Dead code (~400 lines)
  // Phase 3 REWRITE: EntryDecider deleted, logic inlined to TradingLoop


  /**
   * Execute a trade - PHASE 14 THIN DISPATCHER
   * Original logic moved to core/OrderExecutor.js
   * Phase 3 REWRITE: Renamed brainDecision → orchResult (orchestrator result)
   */
  async readJournalBrokerSnapshot() {
    const broker = this.sessionRouter?.activeBroker;
    const scope = stateManager.getDashboardRuntimeScope();
    if (!broker || typeof broker.getPositions !== 'function' || typeof broker.getAccountIdentity !== 'function') {
      return { available: false, reason: 'active_broker_position_identity_unavailable' };
    }
    const identity = broker.getAccountIdentity();
    if (!identity?.accountId || identity.accountId !== scope?.accountId || identity.brokerId !== scope?.brokerId) {
      return { available: false, reason: 'active_broker_position_identity_mismatch' };
    }
    let positions;
    try {
      positions = await broker.getPositions();
    } catch (error) {
      return { available: false, scope, reason: error.message, code: error.code || null };
    }
    const currentScope = stateManager.getDashboardRuntimeScope();
    if (this.sessionRouter.activeBroker !== broker || currentScope?.scopeKey !== scope?.scopeKey) {
      return { available: false, reason: 'active_broker_changed_during_position_read' };
    }
    if (!Array.isArray(positions) || positions.some(position => typeof position?.symbol !== 'string' || !position.symbol.trim())) {
      return { available: false, scope, reason: 'active_broker_position_symbols_unavailable' };
    }
    return {
      available: true, brokerId: identity.brokerId, accountId: identity.accountId,
      executionMode: scope.executionMode, positions,
    };
  }

  async executeTrade(decision, confidenceData, price, indicators, patterns, traiDecision = null, orchResult = null, symbol, timeframe, decisionInput) {
    const action = typeof decision?.action === 'string' ? decision.action.trim().toUpperCase() : '';
    if (action === 'BUY' || action === 'SELL_SHORT') {
      const sessionEntryBlock = this._sessionRouterEntryBlock(symbol, decision?.traceId || null, action);
      if (sessionEntryBlock.blocked) {
        return {
          success: false,
          reason: 'session_router_failed_safe_entry_block',
          detail: sessionEntryBlock.reason,
          symbol: sessionEntryBlock.symbol,
          orderAccepted: false,
          stateMutationSucceeded: false
        };
      }
    }
    // Update context with current runtime values
    this.orderExecutor.ctx.marketData = this.marketData;
    this.orderExecutor.ctx.dashboardWs = this.dashboardWs;
    this.orderExecutor.ctx.dashboardWsConnected = this.dashboardWsConnected;
    this.orderExecutor.ctx._lastTraiDecision = this._lastTraiDecision;

    // CC-C Commit 5/6: forward `symbol` through to OrderExecutor. Required
    // param — TradingLoop resolves it before calling, this wrapper just
    // threads it. No fallback to ctx.tradingPair here; if symbol is
    // missing OrderExecutor's entry-check throws (caller has the bug).
    return this.orderExecutor.executeTrade(decision, confidenceData, price, indicators, patterns, traiDecision, orchResult, symbol, timeframe, decisionInput);
  }

  // REMOVED 2026-03-03: Original executeTrade() body (~810 lines) moved to core/OrderExecutor.js

  // REMOVED 2026-02-01: calculateSimpleIndicators() and calculateEMA() - Dead code
  // ~45 lines removed - never invoked, indicators come from OptimizedIndicators.js

  /**
   * Broadcast pattern analysis to dashboard for transparency
   */
  broadcastPatternAnalysis(patterns, indicators, symbol) {
    try {
      if (this.dashboardWs && this.dashboardWs.readyState === 1) {
        const dashboardSymbol = normalizeRuntimeSymbol(symbol);
        if (!dashboardSymbol) {
          throw new Error('[PatternAnalysis] symbol missing; refusing unscoped dashboard broadcast');
        }
        const scope = {
          symbol: dashboardSymbol,
          ...this.getCandleScopeEnvelope({
            symbol: dashboardSymbol,
            timeframe: this.candleTimeframe,
          })
        };
        scope.asset = scope.symbol;
        const missingScope = ['symbol', 'brokerId', 'accountId', 'assetClass', 'executionMode', 'timeframe']
          .filter(field => scope[field] === null || scope[field] === undefined || String(scope[field]).trim() === '');
        if (missingScope.length > 0) {
          throw new Error(`[PatternAnalysis] dashboard scope incomplete (${missingScope.join(', ')}) - refusing unscoped dashboard broadcast`);
        }
        // Format real patterns for display. Missing names or non-finite
        // confidence cannot be represented truthfully by the current dashboard
        // contract, so those entries are omitted instead of defaulted.
        const patternGeometry = this.buildDashboardPatternGeometry(scope.symbol);
        const dashboardPatterns = Array.isArray(patterns)
          ? patterns
              .map(pattern => this.normalizePatternForDashboard(pattern, patternGeometry, scope.symbol))
              .filter(Boolean)
          : [];
        const primaryPattern = dashboardPatterns.length > 0 ? dashboardPatterns[0] : null;

        // Phase 2 REWRITE: profileManager deleted - profiles now in ConfigLoader
        const activeProfile = resolvedConfig.config.mode.launchProfile;

        // CHANGE 2.0.12: Include pattern memory stats in dashboard
        const rawPatternCount = this.patternChecker?.memory?.patternCount;
        const patternMemoryCount = Number.isFinite(Number(rawPatternCount)) ? Number(rawPatternCount) : null;
        const rawPatternMemory = this.patternChecker?.memory?.memory;
        const patternMemorySize = rawPatternMemory && typeof rawPatternMemory === 'object'
          ? Object.keys(rawPatternMemory).length
          : null;
        const patternGrowthRate = patternMemoryCount !== null && this.candleCount > 0
          ? `${(patternMemoryCount / this.candleCount).toFixed(2)} patterns/candle`
          : null;
        const rawIndicatorState = this.readPatternAnalysisIndicatorState(scope);
        const indicatorSource = indicators && typeof indicators === 'object' ? indicators : null;

        const patternItemForDashboard = (pattern) => {
          const item = {
            name: pattern.name,
            confidence: pattern.confidence
          };
          if (pattern.maturity) {
            item.maturity = pattern.maturity;
            item.sampleCount = pattern.sampleCount;
          }
          if (pattern.geometry) {
            item.geometry = pattern.geometry;
          }
          if (pattern.asset) {
            item.asset = pattern.asset;
          }
          return item;
        };
        const primaryPatternFrame = primaryPattern ? {
          symbol: scope.symbol,
          asset: scope.symbol,
          ...patternItemForDashboard(primaryPattern),
          description: this.getPatternDescription(primaryPattern.raw),
          allPatterns: dashboardPatterns.map(patternItemForDashboard)
        } : null;

        const message = {
          type: 'pattern_analysis',
          timestamp: Date.now(),
          ...scope,
          pattern: primaryPatternFrame,
          patternMemory: {
            count: patternMemoryCount,
            uniquePatterns: patternMemorySize,
            growthRate: patternGrowthRate,
            status: patternMemoryCount === null
              ? 'unavailable'
              : (patternMemoryCount > ConfigLoader.get('internals.runner.dashboard.learningActiveCountThreshold') ? 'Learning Active' : 'Building Memory')
          },
          indicators: {
            rsi: indicatorSource?.rsi ?? null,
            atr: indicatorSource?.atr ?? null,
            macd: indicatorSource?.macd?.macd ?? indicatorSource?.macd?.macdLine ?? null,
            macdSignal: indicatorSource?.macd?.signal ?? indicatorSource?.macd?.signalLine ?? null,
            macdHistogram: indicatorSource?.macd?.hist ?? indicatorSource?.macd?.histogram ?? null,
            trend: indicatorSource?.trend ?? null,
            volatility: indicatorSource?.volatility ?? null,
            volume: indicatorSource?.volume ?? this.marketData?.volume ?? null,
            // CHANGE 2026-01-25: Send EMA in format dashboard expects (ema[20], ema[50], ema[200])
            // Use getRawState() for dashboard compatibility with legacy format
            ema: rawIndicatorState?.ema ?? null,
            // CHANGE 2026-01-25: Send BB and VWAP for dashboard overlays
            bb: rawIndicatorState?.bb ?? null,
            vwap: rawIndicatorState?.vwap ?? null
          },
          profile: {
            name: activeProfile
          }
        };

        this.dashboardWs.send(JSON.stringify(message));
      }
    } catch (error) {
      console.error('[WARNING] Pattern broadcast failed:', error.message);
      this.emitDashboardErrorEvent('pattern_analysis.dashboard_broadcast', error, {
        symbol
      });
    }
  }

  readPatternAnalysisIndicatorState(scope) {
    try {
      const rawState = indicatorEngine.getRawState();
      return rawState && typeof rawState === 'object' ? rawState : null;
    } catch (error) {
      console.error('[WARNING] Pattern indicator state read failed:', error.message);
      this.emitDashboardErrorEvent('pattern_analysis.indicator_state', error, scope);
      return null;
    }
  }

  emitDashboardErrorEvent(source, error, context = {}) {
    try {
      if (!this.dashboardWs || this.dashboardWs.readyState !== 1) return false;
      if (typeof source !== 'string' || source.trim() === '') return false;
      const rawMessage = error instanceof Error ? error.message : String(error);
      if (!rawMessage.trim()) return false;
      const maxLength = Number(resolvedConfig.config.dashboard.errorEventMessageMaxLength);
      const message = Number.isFinite(maxLength) && maxLength > 0
        ? rawMessage.slice(0, Math.floor(maxLength))
        : rawMessage;
      const frame = {
        type: 'error_event',
        source: source.trim(),
        severity: 'warning',
        message,
        timestamp: Date.now()
      };
      for (const field of ['symbol', 'timeframe', 'brokerId', 'accountId', 'assetClass', 'executionMode', 'traceId']) {
        const value = context?.[field];
        if (value !== null && value !== undefined && String(value).trim()) {
          frame[field] = String(value).trim();
        }
      }
      this.dashboardWs.send(JSON.stringify(frame));
      return true;
    } catch (sendError) {
      console.error('[WARNING] Dashboard error_event broadcast failed:', sendError.message);
      return false;
    }
  }

  buildDashboardPatternGeometry(symbol) {
    const candles = this.symbolContexts?.get(symbol)?.priceHistory || this.priceHistory || [];
    return buildDashboardPatternGeometryFromCandles(candles);
  }

  normalizePatternForDashboard(pattern, geometry = null, asset = null) {
    if (!pattern || typeof pattern !== 'object') return null;
    const rawName = this.resolvePatternDisplayName(pattern);
    if (!rawName) return null;
    const confidence = Number(pattern.confidence);
    if (!Number.isFinite(confidence)) return null;
    const maturity = resolvePatternMaturity(pattern, pattern.stats);
    const patternGeometry = pattern.geometry || geometry || null;
    const dashboardName = normalizeDashboardPatternName(rawName, Boolean(patternGeometry));
    if (!dashboardName) return null;
    return {
      raw: pattern,
      name: dashboardName,
      confidence,
      sampleCount: maturity.sampleCount,
      maturity: maturity.maturity,
      asset: pattern.asset || pattern.symbol || asset || null,
      geometry: patternGeometry,
      direction: typeof pattern.direction === 'string' && pattern.direction.trim()
        ? pattern.direction.trim()
        : null
    };
  }

  resolvePatternDisplayName(pattern) {
    if (!pattern || typeof pattern !== 'object') return null;
    const candidates = [pattern.name, pattern.type];
    for (const candidate of candidates) {
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim();
      }
    }
    return null;
  }

  /**
   * BACKTEST MODE: Load historical data and run simulation
   * REFACTOR Phase 18: Thin dispatcher - delegates to BacktestRunner
   */
  async loadHistoricalDataAndBacktest() {
    // Update context with current instance state before delegating
    this.backtestRunner.ctx.priceHistory = this.priceHistory;
    this.backtestRunner.ctx.handleMarketData = this.handleMarketData.bind(this);
    this.backtestRunner.ctx.symbol = this.tradingPair;
    this.backtestRunner.ctx.timeframe = this.candleTimeframe;
    this.backtestRunner.ctx.backtestMode = resolvedConfig.config.mode.backtest;
    this.backtestRunner.ctx.normalizeSymbol = normalizeRuntimeSymbol;
    this.backtestRunner.ctx.getSymbolTimeframeContext = this.getSymbolTimeframeContext.bind(this);
    this.backtestRunner.ctx.captureDecisionInput = this.tradingLoop.captureDecisionInput.bind(this.tradingLoop);
    this.backtestRunner.ctx.runTradingCycle = this.runTradingCycle.bind(this);
    this.backtestRunner.ctx.checkExitsOnly = this.tradingLoop.checkExitsOnly.bind(this.tradingLoop);
    this.backtestRunner.ctx.reconcileBrokerOrders = this.orderExecutor.reconcileBrokerOrders.bind(this.orderExecutor);
    this.backtestRunner.ctx.observeNativeEntry = this.tradingLoop.observeNativeEntry.bind(this.tradingLoop);
    const result = await this._trackRuntimeOperation(
      'backtest_run',
      () => this.backtestRunner.loadHistoricalDataAndBacktest()
    );
    await this.shutdown(result?.exitCode === 0 ? 0 : 1);
    return result;
  }


  /**
   * Get human-readable pattern description
   */
  getPatternDescription(pattern) {
    if (!pattern || typeof pattern !== 'object') return null;
    const patternName = this.resolvePatternDisplayName(pattern);
    if (!patternName) return null;
    if (typeof pattern.description === 'string' && pattern.description.trim()) {
      return pattern.description.trim();
    }
    const description = patternDescriptions[patternName];
    return typeof description === 'string' && description.trim() ? description : null;
  }

  /**
   * Fetch real market context from web for TRAI
   * Delegates to TRAIWebContext module
   */
  async fetchWebMarketContext(query = '') {
    try {
      return await TRAIWebContext.getMarketContext(query);
    } catch (error) {
      console.warn('[TRAI Web] Failed to fetch market context:', error.message);
      return null;
    }
  }

  /**
   * Handle TRAI chat queries from dashboard
   * Used for tech support and customer questions
   * Includes live market context for NLP-style queries
   */
  async handleTraiQuery(msg) {
    const { query, queryId, sessionId } = msg;
    const advisor = this.trai;
    if (!advisor) {
      if (this.dashboardWs?.readyState === 1) {
        this.dashboardWs.send(JSON.stringify({ type: 'trai_response', queryId, sessionId,
          error: 'trai_disabled', response: 'TRAI is disabled in the current settings.' }));
      }
      return;
    }

    try {
      await advisor.initialize();
      // CHANGE 2026-01-31: Fetch REAL market context from web (detects asset from query)
      const webContext = await this.fetchWebMarketContext(query);

      // Build live market context for TRAI
      // Phase 2 REWRITE: executionLayer deleted - use stateManager for position info
      const lastCandle = this.priceHistory[this.priceHistory.length - 1];
      const stats = {};
      const position = stateManager.getPosition();

      const marketContext = {
        source: 'dashboard_chat',
        sessionId: sessionId,
        timestamp: Date.now(),
        // REAL market data from web (if available)
        ...(webContext && {
          currentPrice: webContext.price,
          change24h: webContext.change24h,
          change7d: webContext.change7d,
          change30d: webContext.change30d,
          high24h: webContext.high24h,
          low24h: webContext.low24h,
          ath: webContext.ath,
          athDate: webContext.athDate,
          athChangePercent: webContext.athChangePercent,
          assetType: webContext.assetType,
          assetName: webContext.assetName,
          asset: webContext.asset,
          // CHANGE 2026-02-01: Fear & Greed Index for crypto
          fearGreedIndex: webContext.fearGreedIndex || null,
          fearGreedLabel: webContext.fearGreedLabel || null,
          // CHANGE 2026-02-01: News Headlines for market context
          newsHeadlines: webContext.newsHeadlines || [],
          marketSentiment: webContext.sentimentUp > ConfigLoader.get('internals.runner.dashboard.bullishSentimentThreshold') ? 'BULLISH' :
                          webContext.sentimentDown > ConfigLoader.get('internals.runner.dashboard.bearishSentimentThreshold') ? 'BEARISH' : 'NEUTRAL'
        }),
        // Fallback to local data if web fetch failed
        ...(!webContext && {
          currentPrice: lastCandle?.c || this.currentPrice,
          priceChange24h: 'N/A (web fetch failed)',
        }),
        candleCount: this.priceHistory.length,
        // Bot status
        botMode: this.config.sandboxMode ? 'PAPER' : 'LIVE',
        isRunning: this.isRunning,
        totalTrades: stats.totalTrades || 0,
        winRate: stats.winRate || '0%',
        balance: stats.balance || '0.00',
        // Current position
        hasOpenPosition: !!position,
        positionDirection: position?.direction || null,
        positionPnL: position?.pnl?.toFixed(2) || null,
        // Indicators (if available)
        lastDecision: this.lastDecisionContext?.decision || 'HOLD',
        confidence: this.lastDecisionContext?.confidence || 0
      };

      // Process query with TRAICore (chat/queries go to core, not decision module)
      if (!advisor.traiCore) {
        throw new Error('TRAI Core not available - LLM inference server not running');
      }
      const response = await advisor.traiCore.processQuery(query, marketContext);

      // Send response back to dashboard
      if (this.dashboardWs && this.dashboardWs.readyState === 1) {
        this.dashboardWs.send(JSON.stringify({
          type: 'trai_response',
          queryId: queryId,
          sessionId: sessionId,
          // CHANGE 2026-01-31: Use explicit check - empty string is valid, don't fall through to whole object
          response: (response.response !== undefined && response.response !== null)
            ? response.response
            : (response.message || response.text || 'Unable to generate response'),
          timestamp: Date.now()
        }));
        console.log('[TRAI] Sent chat response');
      }
    } catch (error) {
      console.error('[TRAI] Chat query failed:', error.message);

      // Send error response
      if (this.dashboardWs && this.dashboardWs.readyState === 1) {
        this.dashboardWs.send(JSON.stringify({
          type: 'trai_response',
          queryId: queryId,
          sessionId: sessionId,
          response: 'Sorry, I encountered an issue processing your question. Please try again.',
          error: true,
          timestamp: Date.now()
        }));
      }
    }
  }

  /**
   * Graceful shutdown
   */
  _trackRuntimeOperation(label, operation, options = {}) {
    let operationPromise;
    try {
      operationPromise = Promise.resolve().then(() => (
        typeof operation === 'function' ? operation() : operation
      ));
    } catch (error) {
      operationPromise = Promise.reject(error);
    }

    this._runtimeOperations.set(operationPromise, label);
    operationPromise.then(
      () => this._runtimeOperations.delete(operationPromise),
      () => this._runtimeOperations.delete(operationPromise)
    );
    if (options.reportFailure === true) {
      operationPromise.catch((error) => {
        captureRuntimeFatal('runtimeOperationFailed', error, 'runtime_operation', { operation: label });
        console.error(`[RUNTIME] ${label} failed:`, runtimeAuditSink.redactForOutput(error));
      });
    }
    return operationPromise;
  }

  async _settleRuntimeOperations() {
    const failures = [];
    while (this._runtimeOperations.size > 0) {
      const snapshot = Array.from(this._runtimeOperations.entries());
      const outcomes = await Promise.allSettled(snapshot.map(([operation]) => operation));
      outcomes.forEach((outcome, index) => {
        if (outcome.status === 'rejected') {
          failures.push({
            label: snapshot[index][1],
            reason: outcome.reason?.message || String(outcome.reason),
          });
        }
      });
    }
    if (failures.length > 0) {
      return {
        success: false,
        code: 'RUNTIME_OPERATIONS_FAILED_DURING_SHUTDOWN',
        reason: failures.map((failure) => `${failure.label}: ${failure.reason}`).join('; '),
        failures,
      };
    }
    return { success: true };
  }

  async _closeSocketForShutdown(socket, code) {
    if (!socket) return { success: true, skipped: true };
    if (socket.readyState === WebSocket.CLOSED) return { success: true };
    return new Promise((resolve) => {
      let settled = false;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        resolve(result);
      };
      socket.once('close', () => finish({ success: true }));
      try {
        socket.close();
      } catch (error) {
        finish({ success: false, code, reason: error.message });
      }
    });
  }

  shutdown(exitCode = 0) {
    const requestedExitCode = Number.isInteger(exitCode) ? exitCode : 1;
    if (this._shutdownExitCode === undefined) this._shutdownExitCode = 0;
    if (requestedExitCode !== 0) this._shutdownExitCode = requestedExitCode;
    if (!this._shutdownPromise) {
      this._shutdownRequested = true;
      this._shutdownPromise = this._performShutdown();
    }
    return this._shutdownPromise;
  }

  async _performShutdown() {
    console.log('\nShutting down OGZ Prime V14 MERGED...');
    this.isRunning = false;
    const completed = [];
    const failures = [];
    const cleanup = async (name, operation) => {
      let result;
      let failure = null;
      try {
        result = await operation();
      } catch (error) {
        failure = error;
      }
      if (!failure && (result === false || result?.success === false)) {
        failure = new Error(result?.error || result?.reason || `${name} reported failure`);
        failure.code = result?.code || 'SHUTDOWN_CLEANUP_FAILED';
      }
      if (failure) {
        failures.push({ name, code: failure.code || null, message: failure.message });
        captureRuntimeFatal('shutdownCleanupFailed', failure, 'shutdown', { cleanup: name });
        console.error(`[SHUTDOWN] ${name} failed:`, runtimeAuditSink.redactForOutput(failure));
        return false;
      }
      completed.push(name);
      return true;
    };

    await cleanup('pipeline_snapshot_stop', async () => this.pipelineSnapshot?.stop?.());
    for (const timerName of [
      'tradingInterval',
      'livenessCheckInterval',
      'heartbeatInterval',
      'dataWatchdogInterval',
      'botStateInterval',
    ]) {
      await cleanup(`timer_${timerName}`, async () => {
        if (this[timerName]) clearInterval(this[timerName]);
        this[timerName] = null;
        return { success: true };
      });
    }
    await cleanup('dashboard_depth_coalescer', async () => this.dashboardDepthCoalescer?.clear?.());
    await cleanup('trace_notifier_unsubscribe', async () => {
      if (typeof this._unsubscribeNtfyTrace === 'function') this._unsubscribeNtfyTrace();
      this._unsubscribeNtfyTrace = null;
      return { success: true };
    });
    await cleanup('session_router_stop', async () => this.sessionRouter?.stop?.());
    await cleanup('runtime_operations', async () => this._settleRuntimeOperations());
    await cleanup('native_history_persistence', async () => this.saveCandleHistory());

    await cleanup('legacy_market_socket', async () => {
      const socket = this.ws;
      const result = await this._closeSocketForShutdown(socket, 'MARKET_SOCKET_CLOSE_FAILED');
      if (this.ws === socket) this.ws = null;
      return result;
    });

    const adapters = Array.from(new Set([
      this.sessionRouter?.krakenAdapter,
      this.sessionRouter?.alpacaAdapter,
      this.kraken,
    ].filter(Boolean)));
    for (let index = 0; index < adapters.length; index += 1) {
      const adapter = adapters[index];
      const adapterId = adapter.getBrokerName();
      await cleanup(`broker_disconnect_${adapterId}`, async () => (
        typeof adapter.disconnect === 'function'
          ? adapter.disconnect()
          : { success: true, skipped: true, reason: 'adapter has no disconnect method' }
      ));
    }

    await cleanup('dashboard_service', async () => this.webSocketManager?.stop?.());

    const strategyCleanup = [
      ['ema_crossover', this.emaCrossover, 'destroy'],
      ['ma_dynamic_sr', this.maDynamicSR, 'destroy'],
      ['trai_core', this._trai?.traiCore, 'shutdown'],
      ['risk_manager', this.riskManager, 'shutdown'],
    ];
    for (const [name, owner, method] of strategyCleanup) {
      await cleanup(`strategy_${name}`, async () => owner?.[method]?.());
    }

    await cleanup('state_persistence', async () => this.stateManager?.save?.());
    await cleanup('pattern_persistence', async () => this.patternChecker?.cleanup?.());
    await cleanup('journal_persistence', async () => this.journalBridge?.destroy?.());
    await cleanup('singleton_lock', async () => {
      if (singletonLock.ownershipState === 'skipped') {
        return { success: true, skipped: true, reason: 'singleton acquisition intentionally skipped' };
      }
      if (!singletonLock.hasLock()) {
        return {
          success: false,
          code: 'SINGLETON_OWNERSHIP_NOT_HELD_AT_SHUTDOWN',
          reason: `singleton ownership state is ${singletonLock.ownershipState}`,
        };
      }
      return singletonLock.releaseLock();
    });

    const finalExitCode = failures.length > 0 && this._shutdownExitCode === 0
      ? 1
      : this._shutdownExitCode;
    console.log('\nFinal Performance:');
    console.log(`   Session Duration: ${((Date.now() - this.startTime) / 1000 / 60).toFixed(1)} minutes`);
    console.log(`[SHUTDOWN] Complete | exitCode=${finalExitCode} completed=${completed.join(',')} failures=${failures.map((entry) => entry.name).join(',') || 'none'}\n`);
    const receipt = { exitCode: finalExitCode, completed, failures };
    process.exit(finalExitCode);
    return receipt;
  }

  /**
   * Broadcast Edge Analytics data to dashboard
   * REFACTOR Phase 17: Thin dispatcher - delegates to DashboardBroadcaster
   */
  broadcastEdgeAnalytics(candle) {
    this.dashboardBroadcaster.ctx.dashboardWs = this.dashboardWs;
    return this.dashboardBroadcaster.broadcastEdgeAnalytics(candle);
  }

}

function installRuntimeLifecycleHandlers(bot) {
  runtimeLifecycle.bot = bot;
  process.on('SIGINT', () => bot.shutdown(0));
  process.on('SIGTERM', () => bot.shutdown(0));
  process.on('uncaughtException', (error) => {
    captureRuntimeFatal('uncaughtException', error, 'main_runtime');
    console.error('[FATAL] Uncaught exception:', runtimeAuditSink.redactForOutput(error));
    bot.shutdown(1);
  });
  process.on('unhandledRejection', (reason, promise) => {
    captureRuntimeFatal('unhandledRejection', reason, 'main_runtime', {
      promise: Object.prototype.toString.call(promise),
    });
    console.error('[RUNTIME] Unhandled Promise Rejection:', runtimeAuditSink.redactForOutput(reason));
    console.error('   Promise:', Object.prototype.toString.call(promise));
    console.error('   Bot continuing; the rejection was reported without acquiring shutdown authority.');
  });
  process.removeListener('uncaughtException', terminateOnUncaughtException);
  process.removeListener('unhandledRejection', terminateOnUnhandledRejection);
}

// Main execution
async function main() {
  runtimeAuditSink.setPhase('bot_construction');
  const bot = new OGZPrimeV14Bot();
  installRuntimeLifecycleHandlers(bot);

  runtimeAuditSink.setPhase('bot_startup');
  await bot.start();
  runtimeAuditSink.setPhase('runtime');
}

// Run bot
if (require.main === module) {
  main().catch(error => {
    captureRuntimeFatal('mainFatal', error, 'main_start');
    console.error('[FATAL] Fatal error:', runtimeAuditSink.redactForOutput(error));
    requestRuntimeShutdown(1);
  });
}

OGZPrimeV14Bot._test = {
  resolveRuntimeAccountIdentity,
  installRuntimeLifecycleHandlers,
  requestRuntimeShutdown,
};

module.exports = OGZPrimeV14Bot;
