/**
 * TRAI DECISION MODULE - AI Co-Founder Pipeline Integration
 * ==========================================================
 * 
 * This module integrates TRAI directly into the trading pipeline as a 
 * critical decision component that sits between pattern recognition and execution.
 * 
 * TRAI's Role in Pipeline:
 * 1. Signal Enrichment: Enhances raw signals with AI insights
 * 2. Confidence Scoring: Provides independent confidence assessment
 * 3. Risk Governance: Acts as final sanity check before execution
 * 4. Pattern Learning: Feeds back successful patterns for ML training
 * 
 * Integration Points:
 * - PRE-BRAIN: Enriches patterns before brain processing
 * - POST-BRAIN: Validates and adjusts confidence scores
 * - PRE-EXECUTION: Opinion-only risk assessment telemetry
 * 
 * @author Trey (OGZPrime Technologies)
 * @version 1.0.0
 */

const EventEmitter = require('events');
const fs = require('fs');
const path = require('path');
const ConfigLoader = require('../foundation/ConfigLoader');  // CHANGE 2026-02-28: Centralized config
const { getInstance: getUnifiedPatternMemory } = require('./UnifiedPatternMemory');  // CHANGE 2026-03-18: Unified pattern store
const TRAIPatternIntegration = require('./TRAIPatternIntegration');  // CHANGE 2026-03-30: Pattern pack integration
const { normalizePatternScope } = require('./PatternScope');

// Version hash for telemetry
const VERSION_HASH = 'v2.0.0-telem';

// Ensure logs directory exists (fire-and-forget, ignore errors)
const LOGS_DIR = path.join(__dirname, '..', 'logs');
try { fs.mkdirSync(LOGS_DIR, { recursive: true }); } catch (_) {}

class TRAIDecisionModule extends EventEmitter {
  constructor(config = {}) {
    super();
    
    // TRAI risk assessment is opinion-only; there is no configurable execution veto.
    this.resources = { ...config };
    
    // State management
    this.state = {
      isInitialized: false,
      totalDecisions: 0,
      overrides: 0,
      vetoes: 0,
      successfulTrades: 0,
      failedTrades: 0
    };
    
    // Pattern memory
    this.patternMemory = new Map();
    
    // Decision history for ML feedback
    this.decisionHistory = [];
    
    // TRAI Core instance (will be initialized)
    this.traiCore = null;
    this._initialization = null;
    this._initializationFailed = false;

    // Pattern pack integration (loads harvested patterns for confidence adjustment)
    this.patternIntegration = ConfigLoader.get('mode.backtest') === true
      ? null : new TRAIPatternIntegration(ConfigLoader.get('trai.patternPackPath'));

    // WebSocket client for dashboard broadcasts
    this.wsClient = null;
  }

  get config() {
    const settings = ConfigLoader.get('trai');
    return {
      ...this.resources,
      mode: settings.mode,
      advisoryUnknownPatternThreshold: settings.advisoryUnknownPatternThreshold,
      advisoryUnknownPatternPenaltyMultiplier: settings.advisoryUnknownPatternPenaltyMultiplier,
      autonomousTraiWeight: settings.autonomousTraiWeight,
      confidenceWeight: settings.weight,
      maxRiskTolerance: settings.maxRisk,
      emergencyStopLoss: settings.emergencyStopLoss,
      minConfidenceOverride: settings.minConf,
      maxConfidenceOverride: settings.maxConf,
      minSampleSize: settings.legacyPatternMinSamples,
      trackDecisions: settings.trackDecisions,
    };
  }

  /**
   * Set WebSocket client for dashboard broadcasts
   */
  setWebSocketClient(wsClient) {
    this.wsClient = wsClient;
    console.log('[TRAI] Dashboard WebSocket connected');
  }

  normalizeConfidence01(value) {
    if (value === undefined || value === null || value === '') return null;
    let normalizedValue = value;
    let explicitPercent = false;
    if (typeof normalizedValue === 'string') {
      normalizedValue = normalizedValue.trim();
      if (!normalizedValue) return null;
      explicitPercent = normalizedValue.endsWith('%');
      if (explicitPercent) {
        normalizedValue = normalizedValue.slice(0, -1).trim();
      }
    }
    const numeric = Number(normalizedValue);
    if (!Number.isFinite(numeric) || numeric < 0) return null;
    if (explicitPercent && numeric > 100) return null;
    if (explicitPercent) return numeric / 100;
    if (numeric <= 1) return numeric;
    if (numeric <= 100) return numeric / 100;
    return null;
  }

  /**
   * Initialize TRAI Decision Module
   */
  initialize(retryFailed = false) {
    if (this.state.isInitialized) return Promise.resolve();
    if (!this._initialization || (retryFailed && this._initializationFailed)) {
      this._initializationFailed = false;
      this._initialization = this._initialize();
    }
    return this._initialization;
  }

  async _initialize() {
    try {
      console.log('[TRAI] Initializing Decision Module...');
      
      // Initialize TRAI Core only when the caller explicitly enables LLM mode.
      const enableLLM = this.config.enableLLM === true;

      if (enableLLM) {
        try {
          const TRAICore = require('./trai_core.js');
            this.traiCore = new TRAICore({
              staticBrainPath: this.config.staticBrainPath,
              enableLLM: this.config.enableLLM,
              llmConfig: this.config.llmConfig,
              enableVoice: this.config.enableVoice,
              enableVideo: this.config.enableVideo,
              memoryTopK: this.config.memoryTopK,
              memoryMaxJournalEntries: this.config.memoryMaxJournalEntries,
              elevenlabsApiKey: this.config.elevenlabsApiKey,
              didApiKey: this.config.didApiKey,
          });

          await this.traiCore.initialize();
          console.log('[TRAI] Core AI initialized with process pool (max 4 concurrent)');
        } catch (error) {
          console.error('[TRAI] LLM initialization failed:', error.message);
          this.traiCore = null;
          throw error;
        }
      } else {
        console.log('[TRAI] Running in rule-based mode (LLM disabled by runtime config)');
        this.traiCore = null;
      }
      
      this.state.isInitialized = true;
      this.emit('initialized');
      
    } catch (error) {
      this._initializationFailed = true;
      console.error('[TRAI] Initialization failed:', error.message);
      throw error;
    }
  }
  
  /**
   * MAIN PIPELINE METHOD: Process trading signal through TRAI
   * This is the primary integration point for the trading pipeline
   * 
   * @param {Object} signal - Raw trading signal
   * @param {Object} context - Market context and indicators
   * @returns {Object} Enhanced decision with TRAI input
   */
  async processDecision(signal, context) {
    const config = this.config;
    await this.initialize();
    console.log('[TRAI-CHECKPOINT-1] processDecision START');
    console.log(`[TRAI-CHECKPOINT-2] Input - action: ${signal.action}, confidence: ${signal.confidence}`);

    this.state.totalDecisions++;

    const startTime = Date.now();
    const normalizedSignalConfidence = this.normalizeConfidence01(signal.confidence);
    const confidenceInputInvalid = normalizedSignalConfidence == null;
    const normalizedSignal = {
      ...signal,
      confidence: confidenceInputInvalid ? 0 : normalizedSignalConfidence,
      confidenceInputInvalid
    };
    const storedSignal = confidenceInputInvalid
      ? { ...normalizedSignal, confidence: null }
      : normalizedSignal;
    const decision = {
      id: Date.now(), // CODEX FIX: Add ID for learning feedback loop
      originalSignal: signal,
      createdAt: startTime,
      mode: config.mode,
      originalConfidence: confidenceInputInvalid ? null : normalizedSignal.confidence,
      confidenceInputInvalid,
      traiConfidence: 0,
      finalConfidence: 0,
      traiRecommendation: 'HOLD',
      riskAssessment: {},
      adjustments: [],
      reasoning: '',
      processingTime: 0,
      vetoApplied: false
    };

    console.log(`[TRAI-CHECKPOINT-3] Decision initialized - originalConfidence: ${decision.originalConfidence}`);

    try {
      // Step 1: Analyze patterns and market conditions
      console.log('[TRAI-CHECKPOINT-4] Calling analyzeMarketConditions');
      const marketAnalysis = await this.analyzeMarketConditions(context);
      console.log(`[TRAI-CHECKPOINT-5] Market analysis - volatility: ${marketAnalysis.volatility}, trend: ${marketAnalysis.trend}`);

      // Step 1.5: Evaluate against harvested pattern pack
      const patternEval = this.patternIntegration ? this.patternIntegration.evaluate(normalizedSignal, {
        entryPrice: context.price,
        timestamp: Date.now(),
        direction: signal.action,
        confidence: normalizedSignal.confidence,
        ...context
      }) : null;
      decision.patternEval = patternEval;
      decision.patternMemoryPolicy = ConfigLoader.get('mode.backtest') === true ? 'backtest_harvest_only' : 'learned_decisions';
      if (patternEval && (patternEval.matchedPatterns.length > 0 || patternEval.matchedAntiPatterns.length > 0)) {
        console.log(`[TRAI] Pattern eval: ${patternEval.recommendation} (${patternEval.confidenceMultiplier.toFixed(2)}x) - ${patternEval.matchedPatterns.length} patterns, ${patternEval.matchedAntiPatterns.length} anti-patterns`);
      }

      // Step 2: Calculate TRAI's independent confidence score
      console.log('[TRAI-CHECKPOINT-6] Calling calculateConfidence');
      decision.traiConfidence = await this.calculateConfidence(normalizedSignal, context, marketAnalysis, config);
      console.log(`[TRAI-CHECKPOINT-7] TRAI confidence calculated: ${decision.traiConfidence}`);

      // Step 2.5: Apply pattern pack multiplier to TRAI confidence
      if (patternEval && patternEval.confidenceMultiplier !== 1.0) {
        const adjustedConf = decision.traiConfidence * patternEval.confidenceMultiplier;
        console.log(`[TRAI] Pattern multiplier ${patternEval.confidenceMultiplier.toFixed(2)}x: ${(decision.traiConfidence * 100).toFixed(1)}% -> ${(adjustedConf * 100).toFixed(1)}%`);
        decision.traiConfidence = Math.max(0, Math.min(1, adjustedConf));
      }
      
      decision.traiConfidence = Math.max(0, Math.min(config.maxConfidenceOverride, decision.traiConfidence));

      // Step 3: Blend confidences based on mode
      decision.finalConfidence = this.blendConfidences(
        normalizedSignal.confidence,
        decision.traiConfidence,
        config
      );
      
      // Step 4: Risk assessment and governance
      decision.riskAssessment = await this.assessRisk(signal, context, decision.finalConfidence, config);

      if (decision.confidenceInputInvalid) {
        decision.finalConfidence = 0;
        decision.riskAssessment.approved = true;
        decision.riskAssessment.vetoReason = null;
        decision.riskAssessment.opinionOnly = true;
        decision.riskAssessment.factors = [
          ...(decision.riskAssessment.factors || []),
          'invalid_confidence_input'
        ];
      }
      
      // Step 5: Make final recommendation (pass original action for proper BUY/SELL handling)
      decision.traiRecommendation = decision.confidenceInputInvalid
        ? 'HOLD'
        : this.makeRecommendation(
          decision.finalConfidence,
          decision.riskAssessment,
          signal.action,
          config
        );
      
      // Step 6: risk assessment is opinion-only. RiskManager owns entry authority.
      decision.vetoApplied = false;
      
      // Step 7: Generate reasoning (use LLM for uncertain decisions, rule-based for clear ones)
      if (this.traiCore && !decision.vetoApplied) {
        // Use LLM for borderline decisions (40-70% confidence) - need deep analysis
        // CRITICAL: Check ORIGINAL confidence, not final (final is already blended down!)
        // Uses persistent LLM server for fast inference (<2s with model in GPU)
        const useLLM = normalizedSignal.confidence >= ConfigLoader.get('internals.trai.decisionClassification.llmConfidenceLow') && normalizedSignal.confidence <= ConfigLoader.get('internals.trai.decisionClassification.llmConfidenceHigh');

        if (useLLM) {
          try {
            const llmReasoning = await this.generateReasoning(normalizedSignal, context, decision);
            // If LLM returns valid response, use it; otherwise record the LLM miss and use rule-based reasoning.
            if (llmReasoning && !llmReasoning.includes("I'm TRAI, your AI co-founder")) {
              decision.reasoning = llmReasoning;
            } else {
              decision.llmReasoningUnavailable = true;
              decision.llmReasoningError = 'TRAI LLM returned an unusable reasoning response';
              decision.reasoning = this.generateRuleBasedReasoning(decision, context);
            }
          } catch (error) {
            console.error('[TRAI] LLM reasoning failed:', error.message);
            decision.llmReasoningUnavailable = true;
            decision.llmReasoningError = error.message;
            decision.reasoning = this.generateRuleBasedReasoning(decision, context);
          }
        } else {
          // Clear signals (>70%) or weak signals (<40%) - use fast rule-based
          decision.reasoning = this.generateRuleBasedReasoning(decision, context);
        }
      } else if (!decision.vetoApplied) {
        decision.reasoning = this.generateRuleBasedReasoning(decision, context);
      }
      
      // Step 8: Apply position size adjustments
      if (config.mode !== 'passive' && (decision.traiRecommendation === 'BUY' || decision.traiRecommendation === 'SELL')) {
        decision.adjustments = this.calculateAdjustments(decision.finalConfidence, decision.riskAssessment);
      }
      
      // Step 9: Store decision for learning
      this.storeDecision(decision, storedSignal, context);

    } catch (error) {
      console.error('[TRAI] Error processing decision:', error.message);
      // Fail gracefully - return original signal
      decision.finalConfidence = normalizedSignal.confidence;
      // CHANGE 614: Fix case-sensitivity bug - normalize to uppercase for consistency
      const fallbackAction = (signal.action || 'HOLD').toString().toUpperCase();
      decision.traiRecommendation = fallbackAction;
      decision.reasoning = 'Error in TRAI processing - using original signal';
    }

    // Calculate processing time BEFORE logging
    decision.processingTime = Date.now() - startTime;

    // Step 10: Log the decision (after processingTime is set!)
    this.logDecision(decision, signal, context, config);

    // Emit decision event for monitoring
    this.emit('decision', decision);

    // Broadcast chain-of-thought to dashboard
    this.broadcastChainOfThought(decision, context);

    return decision;
  }

  /**
   * Broadcast TRAI's chain-of-thought to dashboard for transparency
   */
  broadcastChainOfThought(decision, context) {
    try {
      if (this.wsClient && this.wsClient.readyState === 1) {
        const dashboardConfidence = decision.confidenceInputInvalid
          ? 'invalid'
          : (decision.finalConfidence * 100).toFixed(1);
        const dashboardOriginalConfidence = decision.confidenceInputInvalid
          ? null
          : (decision.originalConfidence * 100).toFixed(1);
        const scope = {
          symbol: context.symbol || null,
          asset: context.symbol || null,
          brokerId: context.brokerId || null,
          accountId: context.accountId || null,
          accountIdSource: context.accountIdSource || null,
          assetClass: context.assetClass || null,
          executionMode: context.executionMode || null,
          timeframe: context.timeframe || null
        };
        const missingScope = ['symbol', 'brokerId', 'accountId', 'assetClass', 'executionMode', 'timeframe']
          .filter(field => scope[field] === null || scope[field] === undefined || String(scope[field]).trim() === '');
        if (missingScope.length > 0) {
          console.error(`[TRAI] Dashboard bot_thinking scope incomplete (${missingScope.join(', ')}) - refusing unscoped broadcast`);
          return;
        }
        const finiteNumber = (...values) => {
          for (const value of values) {
            const numeric = Number(value);
            if (Number.isFinite(numeric)) return numeric;
          }
          return null;
        };
        const macd = context.indicators?.macd;
        const dashboardIndicators = {
          rsi: finiteNumber(context.indicators?.rsi),
          atr: finiteNumber(context.indicators?.atr),
          macd: finiteNumber(macd?.macd, macd?.macdLine, macd),
          macdSignal: finiteNumber(macd?.signal, macd?.signalLine, context.indicators?.macdSignal),
          macdHistogram: finiteNumber(macd?.hist, macd?.histogram, context.indicators?.macdHistogram),
          volume: finiteNumber(context.indicators?.volume, context.volume)
        };
        const message = {
          type: 'bot_thinking',
          step: 'trai_analysis',
          timestamp: Date.now(),
          ...scope,
          message: decision.reasoning,
          confidence: dashboardConfidence,
          data: {
            ...scope,
            // Market analysis
            price: context.price,
            trend: context.trend,
            rsi: context.indicators?.rsi,
            macd: context.indicators?.macd,
            volatility: context.volatility,
            indicators: dashboardIndicators,

            // TRAI decision breakdown
            confidenceInputInvalid: !!decision.confidenceInputInvalid,
            originalConfidence: dashboardOriginalConfidence,
            traiConfidence: (decision.traiConfidence * 100).toFixed(1),
            finalConfidence: dashboardConfidence,
            recommendation: decision.traiRecommendation,
            riskScore: (decision.riskAssessment.riskScore * 100).toFixed(1),

            // Pattern memory
            patternMemoryUsed: decision.patternMemoryMatch || false,
            historicalWinRate: decision.historicalWinRate ? (decision.historicalWinRate * 100).toFixed(1) : null,

            // Performance
            processingTime: decision.processingTime
          }
        };

        this.wsClient.send(JSON.stringify(message));
      }
    } catch (error) {
      console.error('[TRAI] Dashboard broadcast failed:', error.message);
    }
  }
  
  /**
   * Analyze market conditions for context
   */
  async analyzeMarketConditions(context) {
    const volatility = Number.isFinite(context.volatility) ? context.volatility : null;
    const analysis = {
      volatility,
      trend: context.trend ?? null,
      volume: context.volume ?? null,
      regime: context.regime ?? null,
      sentiment: 'unknown',
      risk: 'unknown'
    };
    
    // Classify volatility
    if (volatility == null) {
      analysis.risk = 'unknown';
    } else if (analysis.volatility < ConfigLoader.get('internals.trai.decisionClassification.volatilityLow')) {
      analysis.risk = 'low';
    } else if (analysis.volatility > ConfigLoader.get('internals.trai.decisionClassification.volatilityHigh')) {
      analysis.risk = 'high';
    } else {
      analysis.risk = 'medium';
    }
    
    // Analyze trend strength
    if (context.indicators) {
      const { rsi, macd } = context.indicators;
      if (rsi > ConfigLoader.get('internals.trai.decisionClassification.rsiOverbought')) analysis.sentiment = 'overbought';
      else if (rsi < ConfigLoader.get('internals.trai.decisionClassification.rsiOversold')) analysis.sentiment = 'oversold';
      else if (rsi > ConfigLoader.get('internals.trai.decisionClassification.rsiBullish') && macd?.histogram > 0) analysis.sentiment = 'bullish';
      else if (rsi < ConfigLoader.get('internals.trai.decisionClassification.rsiBearish') && macd?.histogram < 0) analysis.sentiment = 'bearish';
    }
    
    return analysis;
  }

  _firstFiniteNumber(...values) {
    for (const value of values) {
      if (Number.isFinite(value)) {
        return value;
      }
    }
    return null;
  }

  _extractPatternMemoryFeatures(context = {}) {
    const ind = context.indicators || {};
    const rsi = this._firstFiniteNumber(ind.rsi);
    const macd = this._firstFiniteNumber(
      ind.macd?.macd,
      ind.macd?.value,
      typeof ind.macd === 'number' ? ind.macd : null
    );
    const macdSignal = this._firstFiniteNumber(
      ind.macd?.signal,
      ind.macd?.signalLine,
      ind.macdSignal,
      ind.signal
    );
    const bbWidth = this._firstFiniteNumber(
      ind.bbWidth,
      ind.bb?.bandwidth,
      ind.bb?.width,
      ind.bollinger?.bandwidth
    );
    const volatility = this._firstFiniteNumber(context.volatility);
    if (!Number.isFinite(rsi) || !Number.isFinite(macd) || !Number.isFinite(macdSignal) ||
        !Number.isFinite(bbWidth) || !Number.isFinite(volatility) || context.trend == null) {
      return null;
    }
    const trendNum = ['up', 'uptrend'].includes(context.trend) ? 1 : ['down', 'downtrend'].includes(context.trend) ? -1 : 0;
    return [rsi / 100, macd - macdSignal, trendNum, bbWidth, volatility, 0.5, 0, 0, 0];
  }
  
  /**
   * Calculate TRAI's independent confidence score
   */
  async calculateConfidence(signal, context, marketAnalysis, config = this.config) {
    console.log('[TRAI-CALC-1] calculateConfidence START');
    console.log(`[TRAI-CALC-2] Input - signal.action: ${signal.action}, signal.confidence: ${signal.confidence}`);

    let confidence = 0;
    console.log(`[DEBUG] calculateConfidence called with signal.action: ${signal.action}, signal.confidence: ${signal.confidence}`);

    // PRIORITY 1: Check UnifiedPatternMemory for learned patterns
    // CHANGE 2026-03-18: Direct call to UnifiedPatternMemory instead of traiCore
    console.log('[TRAI-CALC-3] Checking UnifiedPatternMemory');
    try {
      const features = this._extractPatternMemoryFeatures(context);
      if (!features) {
        console.warn('[TRAI-CALC-4] Pattern memory lookup skipped: incomplete indicator context');
      } else {
        console.log('[TRAI-CALC-4] Extracted features, calling getConfidence');
        const learnedPattern = getUnifiedPatternMemory().getConfidence(features, context);
        console.log(`[TRAI-CALC-5] learnedPattern result: ${learnedPattern ? JSON.stringify(learnedPattern) : 'null'}`);

        if (learnedPattern) {
          if (learnedPattern.source === 'learned_success' || learnedPattern.source === 'dtw_success') {
            // Pattern memory confirms this pattern works.
            console.log(`[TRAI-CALC-6] LEARNED SUCCESS - confidence: ${learnedPattern.confidence}`);
            console.log(`[Pattern Memory] Using learned pattern confidence: ${(learnedPattern.confidence * 100).toFixed(1)}%`);
            return learnedPattern.confidence;
          } else if (learnedPattern.source === 'learned_failure' || learnedPattern.source === 'dtw_failure') {
            // Pattern memory says avoid this pattern.
            console.log('[TRAI-CALC-6] LEARNED FAILURE - returning 0');
            console.log('[Pattern Memory] Avoiding failed pattern');
            return 0.0;
          }
        }
      }
    } catch (error) {
      console.log(`[TRAI-CALC-4] Pattern memory check failed: ${error.message}`);
    }

    // Base confidence from signal strength (Change 586: Fix TRAI confidence for all signals)
    console.log(`[TRAI-CALC-8] Checking action: ${signal.action}`);
    // Change 588: Handle HOLD signals too - they still need confidence evaluation
    // CHANGE 614: Fix case-sensitivity bug - normalize to lowercase
    const actionLower = (signal.action || '').toString().toLowerCase();
    if (actionLower === 'buy' || actionLower === 'sell' || actionLower === 'hold') {
      console.log(`[TRAI-CALC-9] Action is ${signal.action}`);
      // Change 586: Properly handle signal confidence
      // Signal confidence might be in percentage (44) or decimal (0.44)
      // Ensure we always have a reasonable starting confidence
      if (signal.confidence !== undefined && signal.confidence !== null) {
        // If confidence > 1, it's likely a percentage
        confidence = signal.confidence > 1 ? signal.confidence / 100 : signal.confidence;
      } else {
        // No signal confidence provided, use default based on action
        // CHANGE 614: Fix case-sensitivity bug - normalize to lowercase
        confidence = actionLower === 'hold' ? ConfigLoader.get('internals.trai.confidencePolicy.missingHoldConfidence') : ConfigLoader.get('internals.trai.confidencePolicy.missingActionConfidence');
      }
      console.log(`[TRAI-CALC-10] Initial confidence from signal: ${confidence} (raw: ${signal.confidence})`);

      // If confidence appears to be very low, ensure we start with reasonable base
      if (confidence < ConfigLoader.get('internals.trai.confidencePolicy.minimumActionConfidence')) {
        console.log(`[TRAI-CALC-11] Boosting low confidence from ${confidence} to 0.3`);
        confidence = ConfigLoader.get('internals.trai.confidencePolicy.minimumActionConfidence'); // Minimum base confidence for actionable signals
      }

      // Pattern recognition boost (small adjustments)
      if (signal.patterns && signal.patterns.length > 0) {
        console.log(`[TRAI-CALC-12] Evaluating ${signal.patterns.length} patterns`);
        const patternBoost = this.evaluatePatterns(signal.patterns);
        console.log(`[TRAI-CALC-13] Pattern boost: ${patternBoost}`);
        confidence += patternBoost * ConfigLoader.get('internals.trai.confidencePolicy.patternScale'); // Scale down pattern boost
        console.log(`[TRAI-CALC-14] Confidence after patterns: ${confidence}`);
      }

      // Indicator alignment (small adjustments)
      if (context.indicators) {
        console.log('[TRAI-CALC-15] Scoring indicators');
        const indicatorScore = this.scoreIndicators(context.indicators, signal.action);
        console.log(`[TRAI-CALC-16] Indicator score: ${indicatorScore}`);
        confidence += indicatorScore * ConfigLoader.get('internals.trai.confidencePolicy.indicatorScale'); // Scale down indicator boost
        console.log(`[TRAI-CALC-17] Confidence after indicators: ${confidence}`);
      }

      // Market regime alignment (small adjustments)
      // CHANGE 614: Fix case-sensitivity bug - normalize to lowercase
      if (marketAnalysis.sentiment === 'bullish' && actionLower === 'buy') {
        confidence += ConfigLoader.get('internals.trai.confidencePolicy.alignedSentimentBonus'); // Reduced from 0.1
      } else if (marketAnalysis.sentiment === 'bearish' && actionLower === 'sell') {
        confidence += ConfigLoader.get('internals.trai.confidencePolicy.alignedSentimentBonus'); // Reduced from 0.1
      }

      // Volatility adjustment (small adjustments)
      if (marketAnalysis.risk === 'low') {
        confidence += ConfigLoader.get('internals.trai.confidencePolicy.lowRiskBonus'); // Reduced from 0.05
      } else if (marketAnalysis.risk === 'high') {
        confidence -= ConfigLoader.get('internals.trai.confidencePolicy.highRiskPenalty'); // Reduced from 0.1
      }

      // Legacy historical pattern success rate (old Map-based memory)
      const patternKey = this.generatePatternKey(signal, context);
      if (ConfigLoader.get('mode.backtest') !== true && patternKey && this.patternMemory.has(patternKey)) {
        const history = this.patternMemory.get(patternKey);
        if (history.samples >= config.minSampleSize) {
          const successRate = history.successes / history.samples;
          confidence = confidence * ConfigLoader.get('internals.trai.confidencePolicy.currentWeight') + successRate * ConfigLoader.get('internals.trai.confidencePolicy.historyWeight'); // 30% weight to history
        }
      }
    } else {
      console.log(`[TRAI-CALC-20] Action is ${signal.action} - not BUY/SELL, confidence remains ${confidence}`);
    }

    // Clamp confidence to valid range
    const finalConfidence = Math.max(0, Math.min(1, confidence));
    console.log(`[TRAI-CALC-FINAL] Returning confidence: ${finalConfidence}`);
    return finalConfidence;
  }
  
  /**
   * Evaluate pattern strength
   */
  evaluatePatterns(patterns) {
    let boost = 0;
    const strongPatterns = [
      'golden_cross', 'bullish_engulfing', 'hammer',
      'morning_star', 'three_white_soldiers'
    ];
    const weakPatterns = ['doji', 'spinning_top'];
    
    for (const pattern of patterns) {
      if (strongPatterns.includes(pattern.name || pattern)) {
        boost += ConfigLoader.get('internals.trai.confidencePolicy.strongPatternBonus');
      } else if (!weakPatterns.includes(pattern.name || pattern)) {
        boost += ConfigLoader.get('internals.trai.confidencePolicy.otherPatternBonus');
      }
    }
    
    return Math.min(ConfigLoader.get('internals.trai.confidencePolicy.patternBonusCap'), boost); // Cap at 30% boost
  }
  
  /**
   * Score indicator alignment
   */
  scoreIndicators(indicators, action) {
    let score = 0;
    const { rsi, macd, trend } = indicators;

    // CHANGE 614: Fix case-sensitivity bug - normalize to lowercase
    const actionLower = (action || '').toString().toLowerCase();

    if (actionLower === 'buy') {
      if (rsi > ConfigLoader.get('internals.trai.confidencePolicy.rsiBroadLow') && rsi < ConfigLoader.get('internals.trai.confidencePolicy.rsiBroadHigh')) score += ConfigLoader.get('internals.trai.confidencePolicy.rsiBroadBonus');
      if (rsi > ConfigLoader.get('internals.trai.confidencePolicy.rsiOptimalLow') && rsi < ConfigLoader.get('internals.trai.confidencePolicy.rsiOptimalHigh')) score += ConfigLoader.get('internals.trai.confidencePolicy.rsiOptimalBonus'); // Optimal range
      if (macd?.histogram > 0) score += ConfigLoader.get('internals.trai.confidencePolicy.macdBonus');
      if (trend === 'upward' || trend === 'up' || trend === 'uptrend') score += ConfigLoader.get('internals.trai.confidencePolicy.trendBonus');
    } else if (actionLower === 'sell') {
      if (rsi > ConfigLoader.get('internals.trai.confidencePolicy.rsiBroadLow') && rsi < ConfigLoader.get('internals.trai.confidencePolicy.rsiBroadHigh')) score += ConfigLoader.get('internals.trai.confidencePolicy.rsiBroadBonus');
      if (rsi > ConfigLoader.get('internals.trai.confidencePolicy.rsiOptimalLow') && rsi < ConfigLoader.get('internals.trai.confidencePolicy.rsiOptimalHigh')) score += ConfigLoader.get('internals.trai.confidencePolicy.rsiOptimalBonus');
      if (macd?.histogram < 0) score += ConfigLoader.get('internals.trai.confidencePolicy.macdBonus');
      if (trend === 'downward' || trend === 'down' || trend === 'downtrend') score += ConfigLoader.get('internals.trai.confidencePolicy.trendBonus');
    }

    return score;
  }
  
  /**
   * Blend TRAI confidence with original confidence
   */
  blendConfidences(originalConfidence, traiConfidence, config = this.config) {
    const weight = config.confidenceWeight;

    switch (config.mode) {
      case 'passive':
        // TRAI observes but doesn't influence
        return originalConfidence;

      case 'advisory':
        // Change 615: Restore Change 586 - TRAI learning caution
        // When TRAI confidence is below the configured advisory threshold, it hasn't learned the pattern yet
        if (traiConfidence < config.advisoryUnknownPatternThreshold) {
          return originalConfidence * config.advisoryUnknownPatternPenaltyMultiplier;
        }

        // Change 599: TRAI BOOSTS confidence (additive), not blend (weighted average)
        // Original confidence is the sum of all indicators (RSI, MACD, EMAs, patterns, etc.)
        // TRAI adds intelligence layer on top
        const traiBoost = traiConfidence * config.confidenceWeight;
        const boosted = originalConfidence + traiBoost;
        return Math.min(1.0, boosted); // Cap at 100%

      case 'hybrid':
        // Balanced additive boost (higher TRAI influence)
        const hybridBoost = traiConfidence * weight;
        return Math.min(1.0, originalConfidence + hybridBoost);

      case 'autonomous':
        // TRAI has primary control - use blend for this mode only
        const autonomousTraiWeight = config.autonomousTraiWeight;
        return traiConfidence * autonomousTraiWeight + originalConfidence * (1 - autonomousTraiWeight);

      default:
        return originalConfidence;
    }
  }
  
  /**
   * Assess risk for the trade
   */
  async assessRisk(signal, context, confidence, config = this.config) {
    const assessment = {
      riskScore: 0,
      maxLoss: 0,
      probability: confidence,
      factors: [],
      approved: true,
      vetoReason: null,
      opinionOnly: true
    };
    
    // Calculate risk score (0-1, higher is riskier)
    let riskScore = 0;
    
    // Volatility risk
    const volatility = Number.isFinite(context.volatility) ? context.volatility : null;
    if (volatility == null) {
      assessment.factors.push('missing_volatility');
    } else {
      riskScore += volatility * ConfigLoader.get('internals.trai.riskPolicy.volatilityScale'); // Scale volatility to 0-0.5 range
    }
    
    // Low confidence risk
    if (confidence < ConfigLoader.get('internals.trai.riskPolicy.lowConfidenceThreshold')) {
      riskScore += (ConfigLoader.get('internals.trai.riskPolicy.lowConfidenceThreshold') - confidence) * ConfigLoader.get('internals.trai.riskPolicy.lowConfidenceScale');
      assessment.factors.push('low_confidence');
    }
    
    // Market regime risk
    if (context.regime === 'volatile' || context.regime === 'unknown') {
      riskScore += ConfigLoader.get('internals.trai.riskPolicy.uncertainRegimeRisk');
      assessment.factors.push('uncertain_regime');
    }
    
    // Time of day risk (if available)
    const hour = new Date().getHours();
    if (hour >= ConfigLoader.get('internals.trai.riskPolicy.lowLiquidityStartHour') && hour < ConfigLoader.get('internals.trai.riskPolicy.lowLiquidityEndHour')) {
      riskScore += ConfigLoader.get('internals.trai.riskPolicy.lowLiquidityRisk'); // Low liquidity hours
      assessment.factors.push('low_liquidity_hours');
    }
    
    // Calculate max loss based on position size and stop loss
    const positionSize = Number.isFinite(context.positionSize) ? context.positionSize : null;
    const stopLoss = Number.isFinite(signal.stopLossPercent)
      ? signal.stopLossPercent
      : (Number.isFinite(config.emergencyStopLoss) ? config.emergencyStopLoss : null);
    if (positionSize == null) {
      assessment.factors.push('missing_position_size');
    } else if (stopLoss == null) {
      assessment.factors.push('missing_stop_loss');
    } else {
      assessment.maxLoss = positionSize * stopLoss;
    }
    
    // Check if risk exceeds tolerance
    if (assessment.maxLoss > config.maxRiskTolerance) {
      assessment.factors.push('max_loss_above_tolerance');
    }
    
    assessment.riskScore = Math.min(1, riskScore);
    
    return assessment;
  }
  
  /**
   * Make final recommendation based on confidence and risk
   * Change 586: Fixed to handle SELL signals properly
   */
  makeRecommendation(confidence, riskAssessment, originalAction, config = this.config) {
    const minConfidence = config.minConfidenceOverride;

    // Change 595: Simplified logic - trust the confidence threshold
    // If confidence exceeds threshold, approve the trade (unless vetoed by risk)
    // Risk veto only triggers for extremely high risk (>80%), already checked above

    if (confidence >= minConfidence) {
      // CHANGE 614: Fix case-sensitivity bug - normalize to lowercase
      const originalActionLower = (originalAction || '').toString().toLowerCase();
      // Return the original action - let confidence threshold be the gate
      if (originalActionLower === 'sell') {
        return confidence >= ConfigLoader.get('internals.trai.decisionClassification.strongRecommendationConfidence') ? 'STRONG_SELL' : 'SELL';
      } else if (originalActionLower === 'buy') {
        return confidence >= ConfigLoader.get('internals.trai.decisionClassification.strongRecommendationConfidence') ? 'STRONG_BUY' : 'BUY';
      } else {
        return originalAction; // HOLD if that's what was passed
      }
    }

    // Below threshold = hold
    return 'HOLD';
  }
  
  /**
   * Check for veto conditions
   */
  checkVetoConditions(riskAssessment) {
    riskAssessment.opinionOnly = true;
    return false;
  }
  
  /**
   * Generate reasoning using LLM
   */
  async generateReasoning(signal, context, decision) {
    if (!this.traiCore) {
      return this.generateRuleBasedReasoning(decision, context);
    }
    
    try {
      const symbol = signal?.symbol || context?.symbol || null;
      if (!symbol) {
        console.warn('[TRAI] LLM reasoning skipped: missing scoped symbol');
        return this.generateRuleBasedReasoning(decision, context);
      }
      const prompt = `${symbol} ${signal.action} ${(signal.confidence * 100).toFixed(0)}%, RSI ${context.indicators?.rsi?.toFixed(0) || 'N/A'}, ${context.trend || 'sideways'} trend.

Why ${decision.traiRecommendation}? Answer in ONE sentence (max 15 words). State the KEY reason only.`;
      
      const response = await this.traiCore.generateIntelligentResponse(prompt, {
        context: 'trading_decision',
        priority: 'high'
      });
      
      return response;
      
    } catch (error) {
      console.error('[TRAI] LLM reasoning failed:', error.message);
      return this.generateRuleBasedReasoning(decision, context);
    }
  }
  
  /**
   * Generate rule-based reasoning with market context
   */
  generateRuleBasedReasoning(decision, context = {}) {
    const confidence = (decision.finalConfidence * 100).toFixed(1);
    const risk = (decision.riskAssessment.riskScore * 100).toFixed(1);
    const original = (decision.originalConfidence * 100).toFixed(1);
    const traiObserved = (decision.traiConfidence * 100).toFixed(1);
    const traiContribution = decision.mode === 'passive'
      ? `TRAI observed ${traiObserved}%`
      : `TRAI +${traiObserved}%`;

    if (decision.vetoApplied) {
      return `Trade vetoed: ${decision.riskAssessment.vetoReason}`;
    }

    // Build context string
    let contextStr = '';
    if (context.indicators) {
      const rsi = context.indicators.rsi?.toFixed(1) || '?';
      const trend = context.trend ?? 'missing';
      const vol = context.volatility?.toFixed(3) || '?';
      contextStr = ` Market: RSI ${rsi}, ${trend} trend, ${vol} volatility.`;
    }

    if (decision.confidenceInputInvalid) {
      return `Holding: invalid confidence input (${traiContribution}), ${risk}% risk. Waiting for valid signal confidence.${contextStr}`;
    }

    if (decision.traiRecommendation === 'STRONG_BUY') {
      return `Strong buy signal: ${original}% base -> ${confidence}% final (${traiContribution}). Risk: ${risk}%. Excellent pattern alignment.${contextStr}`;
    }

    if (decision.traiRecommendation === 'BUY') {
      return `Buy signal: ${original}% base -> ${confidence}% final (${traiContribution}). Risk: ${risk}%. Favorable conditions detected.${contextStr}`;
    }

    if (decision.traiRecommendation === 'SELL') {
      return `Sell signal: ${original}% base -> ${confidence}% final (${traiContribution}). Risk: ${risk}%. Bearish conditions detected.${contextStr}`;
    }

    return `Holding: ${confidence}% confidence (base ${original}%, ${traiContribution}), ${risk}% risk. Waiting for clearer setup.${contextStr}`;
  }
  
  /**
   * Calculate position adjustments
   */
  calculateAdjustments(confidence, riskAssessment) {
    const adjustments = [];
    
    // Position size adjustment based on confidence
    if (confidence > ConfigLoader.get('internals.trai.adjustmentPolicy.confidenceHigh')) {
      adjustments.push({
        type: 'position_size',
        factor: ConfigLoader.get('internals.trai.adjustmentPolicy.highSizeFactor'),
        reason: 'High confidence'
      });
    } else if (confidence < ConfigLoader.get('internals.trai.adjustmentPolicy.confidenceLow')) {
      adjustments.push({
        type: 'position_size',
        factor: ConfigLoader.get('internals.trai.adjustmentPolicy.lowSizeFactor'),
        reason: 'Lower confidence'
      });
    }
    
    // Stop loss adjustment based on risk
    if (riskAssessment.riskScore > ConfigLoader.get('internals.trai.adjustmentPolicy.riskThreshold')) {
      adjustments.push({
        type: 'stop_loss',
        factor: ConfigLoader.get('internals.trai.adjustmentPolicy.stopFactor'), // Tighter stop
        reason: 'Higher risk environment'
      });
    }
    
    // Take profit adjustment based on volatility
    if (riskAssessment.factors.includes('low_liquidity_hours')) {
      adjustments.push({
        type: 'take_profit',
        factor: ConfigLoader.get('internals.trai.adjustmentPolicy.lowLiquidityTargetFactor'), // Lower target
        reason: 'Low liquidity period'
      });
    }
    
    return adjustments;
  }
  
  /**
   * Generate pattern key for memory
   */
  generatePatternKey(signal, context) {
    const patterns = (signal?.patterns || []).map(p => p.name || p).filter(Boolean).sort().join(',');
    const regime = context?.regime ?? null;
    const trend = context?.trend ?? null;
    const scope = normalizePatternScope(context || {}, 'TRAIDecisionModule.generatePatternKey');
    if (!patterns || !regime || !trend || !scope.ok) {
      return null;
    }
    return `${scope.scopeKey}|${patterns}_${regime}_${trend}`;
  }
  
  /**
   * Store decision for learning
   */
  storeDecision(decision, signal, context) {
    const entry = {
      timestamp: Date.now(),
      decision: decision,
      signal: signal,
      context: context,
      outcome: null // Will be updated after trade completes
    };
    
    this.decisionHistory.push(entry);
    
      // Keep only the configured number of recent decisions.
      if (this.decisionHistory.length > this.config.decisionHistoryLimit) {
      this.decisionHistory.shift();
    }
    
    // Store pattern for learning
    const patternKey = this.generatePatternKey(signal, context);
    if (!patternKey) return;
    if (!this.patternMemory.has(patternKey)) {
      this.patternMemory.set(patternKey, {
        samples: 0,
        successes: 0,
        failures: 0
      });
    }
  }
  
  /**
   * Update decision outcome (called after trade completes)
   */
  updateOutcome(decisionId, outcome) {
    const decision = this.decisionHistory.find(d => 
      d.timestamp === decisionId || d.decision.id === decisionId
    );
    
    if (decision) {
      decision.outcome = outcome;
      
      // Update pattern memory
      const patternKey = this.generatePatternKey(decision.signal, decision.context);
      const memory = this.patternMemory.get(patternKey);
      
      if (memory) {
        memory.samples++;
        if (outcome.profitable) {
          memory.successes++;
          this.state.successfulTrades++;
        } else {
          memory.failures++;
          this.state.failedTrades++;
        }
      }
    }
  }
  
  /**
   * Log decision for audit trail (JSONL telemetry)
   * Schema: tsMs, type, decisionId, cycleId, input (sanitized), output, meta
   */
  logDecision(decision, signal, context, config = this.config) {
    if (!config.trackDecisions) return;

    const scopedSymbol = signal?.symbol || context?.symbol || null;
    const scopedTimeframe = signal?.timeframe || context?.timeframe || null;
    const scopedBrokerId = signal?.brokerId || context?.brokerId || null;
    const scopedAssetClass = signal?.assetClass || context?.assetClass || null;
    const scopedExecutionMode = signal?.executionMode || context?.executionMode || null;
    const missingScope = [];
    if (!scopedSymbol) missingScope.push('symbol');
    if (!scopedTimeframe) missingScope.push('timeframe');
    if (!scopedBrokerId) missingScope.push('brokerId');
    if (!scopedAssetClass) missingScope.push('assetClass');
    if (!scopedExecutionMode) missingScope.push('executionMode');
    if (missingScope.length > 0) {
      console.error(`[TRAI] Decision telemetry scope incomplete (${missingScope.join(', ')}) - refusing unscoped write`);
      return;
    }

    // Detect trading mode (no secrets exposure)
    const tradingMode = scopedExecutionMode;

    const telemetry = {
      tsMs: Date.now(),
      type: "trai_decision",
      decisionId: decision.id,
      cycleId: this.state?.totalDecisions ?? null,

      // Sanitized input - NO secrets, NO full env dumps
      input: {
        symbol: scopedSymbol,
        timeframe: scopedTimeframe,
        action: signal?.action,
        originalConfidence: decision.originalConfidence,
        confidenceInputInvalid: !!decision.confidenceInputInvalid,
        regime: context?.regime || null,
        trend: context?.trend || null,
        volatility: context?.volatility || null,
        indicators: {
          rsi: context?.indicators?.rsi || null,
          macd: context?.indicators?.macd || null,
          macdHistogram: context?.indicators?.macdHistogram || null
        },
        patternIds: (signal?.patterns || []).map(p => p.id || p.name || p).slice(0, 5),
        riskFlags: decision.riskAssessment?.factors || []
      },

      output: {
        decision: decision.traiRecommendation,
        confidence: decision.finalConfidence,
        traiConfidence: decision.traiConfidence,
        reasonSummary: (decision.reasoning || '').slice(0, 200),
        vetoApplied: decision.vetoApplied,
        riskScore: decision.riskAssessment?.riskScore || null,
        chosenPatternIds: (decision.adjustments || []).map(a => a.type).slice(0, 5),
        intendedOrderParams: decision.traiRecommendation !== 'HOLD' ? {
          direction: decision.traiRecommendation.includes('BUY') ? 'buy' : 'sell',
          confidenceGate: decision.finalConfidence
        } : null
      },

      meta: {
        version: VERSION_HASH,
        brokerId: scopedBrokerId,
        assetClass: scopedAssetClass,
        mode: scopedExecutionMode || tradingMode,
        traiMode: config.mode,
        latencyMs: decision.processingTime
      }
    };

    // Async fire-and-forget JSONL append (silent failure)
    fs.appendFile(
      config.logPath,
      JSON.stringify(telemetry) + "\n",
      () => {} // Ignore errors
    );
  }
  
  /**
   * Get current statistics
   */
  getStats() {
    const successRate = this.state.successfulTrades / 
      (this.state.successfulTrades + this.state.failedTrades) || 0;
    
    return {
      totalDecisions: this.state.totalDecisions,
      overrides: this.state.overrides,
      vetoes: this.state.vetoes,
      successRate: successRate,
      successfulTrades: this.state.successfulTrades,
      failedTrades: this.state.failedTrades,
      mode: this.config.mode
    };
  }
  
  /**
   * Record trade result for TRAI pattern memory learning
   * Call this when a trade closes to let TRAI learn from the outcome
   *
   * @param {Object} tradeData - Complete trade data including entry, exit, and P&L
   * @example
   * {
   *   entry: {
   *     timestamp: '2025-11-22T10:30:00.000Z',
   *     price: 42000,
   *     indicators: { rsi: 45, macd: 0.002, ... },
   *     trend: 'up',
   *     volatility: 0.025
   *   },
   *   exit: {
   *     timestamp: '2025-11-22T11:00:00.000Z',
   *     price: 42500,
   *     reason: 'take_profit'
   *   },
   *   profitLoss: 500,
   *   profitLossPercent: 1.19,
   *   holdDuration: 1800000  // 30 minutes in ms
   * }
   */
  recordTradeOutcome(tradeData) {
    if (!this.traiCore) {
      console.warn('[TRAI] Cannot record trade - TRAI Core not initialized');
      return false;
    }

    try {
      const recorded = this.traiCore.recordTradeResult(tradeData);
      if (recorded) {
        const pnl = tradeData.profitLoss != null
          ? tradeData.profitLoss
          : (tradeData.pnl != null ? tradeData.pnl : tradeData.pnlDollars);
        const pnlPercent = tradeData.profitLossPercent != null
          ? tradeData.profitLossPercent
          : tradeData.pnlPercent;
        const resultLabel = Number.isFinite(pnl) ? (pnl > 0 ? 'WIN' : 'LOSS') : 'UNKNOWN';
        const resultPercent = Number.isFinite(pnlPercent) ? `${pnlPercent.toFixed(2)}%` : 'pnl percent unavailable';
        console.log(`[TRAI] Recorded trade outcome: ${resultLabel} (${resultPercent})`);
      } else {
        console.warn(`[TRAI] Skipped trade outcome learning: ${tradeData.tradeId || 'unknown trade'} did not produce a valid pattern outcome`);
      }
      return recorded;
    } catch (error) {
      console.error('[TRAI] Error recording trade outcome:', error.message);
      return false;
    }
  }

  /**
   * Get TRAI's memory statistics
   * Shows how many patterns TRAI has learned, win rates, etc.
   */
  getMemoryStats() {
    if (!this.traiCore) {
      return {
        enabled: false,
        message: 'TRAI Core not initialized'
      };
    }

    return this.traiCore.getMemoryStats();
  }

  /**
   * Prune old patterns from TRAI's memory
   * Call periodically to remove patterns that haven't been seen in 90 days
   */
  pruneOldPatterns() {
    if (!this.traiCore) {
      return 0;
    }

    return this.traiCore.pruneOldMemories();
  }
}

module.exports = TRAIDecisionModule;
