/**
 * @fileoverview EnhancedPatternRecognition - Advanced Pattern Detection System
 *
 * Identifies high-probability trading setups by analyzing price action patterns
 * and tracking their historical performance.
 *
 * @description
 * ARCHITECTURE ROLE:
 * Pattern recognition feeds into the trading decision pipeline. Detected patterns
 * with high historical win rates boost trade confidence, while weak patterns
 * reduce it or block trades entirely.
 *
 * KEY COMPONENTS:
 * - FeatureExtractor: Normalizes market data into a 9-element feature vector
 * - PatternMemory: Stores pattern performance (wins, losses, avg P&L)
 * - PatternMatcher: Compares current features against known patterns
 *
 * FEATURE VECTOR FORMAT (9 elements):
 * [rsi, macdDelta, trend, bodySize, wickRatio, bbWidth, vol, momentum, pricePos]
 *
 * LEARNING FLOW:
 * 1. Trade entry: Extract features â†’ recordPatternResult(features, { pnl: 0 })
 * 2. Trade exit: recordPatternResult(features, { pnl: actualPnL })
 * 3. Pattern memory updates win/loss counts and average P&L
 * 4. Future trades consult pattern history for confidence adjustment
 *
 * @module core/EnhancedPatternRecognition
 * @requires ./OptimizedIndicators
 */

const fs = require('fs');
const path = require('path');
const indicators = require('./OptimizedIndicators'); // Fixed: Import singleton directly
const { c, o, h, l, v } = require('./CandleHelper');
const { getInstance: getUnifiedPatternMemory } = require('./UnifiedPatternMemory');
const { createTraceId, emitTrace } = require('./TraceSpine');
const ConfigLoader = require('../foundation/ConfigLoader');

// Pattern performance tracking for visualization and marketing
const pattern_performance = {};
let patternCount = 0;

// =============================================================================
// DYNAMIC TIME WARPING (DTW) - 15m OPTIMIZED (Trey-approved 2026-03-15)
// Handles time-stretched pattern matching (fast vs slow MA retests)
// =============================================================================

/**
 * Normalize a series to 0-1 range for fair DTW comparison
 * Critical: Without this, features with different scales dominate unfairly
 * @param {Array} arr - Feature array
 * @returns {Array} Normalized array (0-1 range)
 */
function normalizeSeries(arr) {
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  return arr.map(v => (max - min) === 0 ? 0.5 : (v - min) / (max - min));
}

/**
 * Dynamic Time Warping (DTW) for pattern matching - tuned for 15m
 * Compares two feature sequences allowing for time stretching
 * @param {Array} seriesA - First feature sequence (normalized)
 * @param {Array} seriesB - Second feature sequence (normalized)
 * @returns {number} Distance (lower = better match), Infinity if invalid
 */
function dynamicTimeWarping(seriesA, seriesB) {
  const n = seriesA.length;
  const m = seriesB.length;
  if (n === 0 || m === 0) return Infinity;

  // Early stop if obviously bad match (length mismatch > 8 bars)
  if (Math.abs(n - m) > 8) return Infinity;

  const cost = Array.from({ length: n }, () => Array(m).fill(Infinity));
  cost[0][0] = Math.abs(seriesA[0] - seriesB[0]);

  for (let i = 1; i < n; i++) cost[i][0] = cost[i-1][0] + Math.abs(seriesA[i] - seriesB[0]);
  for (let j = 1; j < m; j++) cost[0][j] = cost[0][j-1] + Math.abs(seriesA[0] - seriesB[j]);

  for (let i = 1; i < n; i++) {
    for (let j = 1; j < m; j++) {
      const minPrev = Math.min(cost[i-1][j], cost[i][j-1], cost[i-1][j-1]);
      cost[i][j] = minPrev + Math.abs(seriesA[i] - seriesB[j]);
    }
  }

  return cost[n-1][m-1];
}

/**
 * Find best DTW match for a new pattern (15m tuned)
 * Uses shorter windows (8-20 bars) for clean retests
 * @param {Array} newFeatures - Current feature vector
 * @param {Object} storedPatterns - Pattern memory object
 * @returns {Object|null} Best match or null if below 62% threshold
 */
function findBestDTWMatch(newFeatures, storedPatterns) {
  let bestMatch = null;
  let bestSimilarity = -Infinity;

  // Limit to patterns with at least 2 outcomes for statistical relevance
  const candidates = Object.entries(storedPatterns)
    .filter(([_, p]) => p.timesSeen >= 2)
    .slice(0, 250);

  for (const [signature, patternData] of candidates) {
    const storedFeatures = signature.split(',').map(Number);

    // Normalize both series for fair comparison (critical!)
    const normA = normalizeSeries(newFeatures);
    const normB = normalizeSeries(storedFeatures);

    // Use min length to avoid over-stretching on 15m (max 20 bars)
    const len = Math.min(normA.length, normB.length, 20);
    const a = normA.slice(0, len);
    const b = normB.slice(0, len);

    const distance = dynamicTimeWarping(a, b);
    const similarity = Math.max(0, 1 - (distance / (len * 1.8))); // tighter divisor

    if (similarity > bestSimilarity) {
      bestSimilarity = similarity;
      bestMatch = {
        signature,
        similarity: parseFloat(similarity.toFixed(3)),
        patternData,
        distance
      };
    }
  }

  return bestMatch && bestSimilarity > 0.62 ? bestMatch : null; // 62% threshold
}

// =============================================================================

/**
 * Pattern feature extraction with optimized signal processing
 */
class FeatureExtractor {
  static unavailable(reason, details = {}) {
    return {
      available: false,
      status: 'unavailable',
      code: 'pattern_features_unavailable',
      reason,
      features: null,
      ...details,
    };
  }

  static isUnavailable(value) {
    return Boolean(value && (value.available === false || value.status === 'unavailable'));
  }

  static isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }

  /**
   * Extract normalized feature vector from market data
   * @param {Object} params - Input parameters
   * @returns {Array} Feature vector for pattern matching
   */
  static extract({
    candles,
    trend,
    macd,
    signal,
    rsi,
    lastTrade = null,
    useOptimizedIndicators,
    flatCandleWickRatio,
    optimizedVolatilityCeiling
  }) {
    const patternConfig = ConfigLoader.get('patternRecognition');
    useOptimizedIndicators ??= patternConfig.useOptimizedIndicators;
    flatCandleWickRatio ??= patternConfig.flatCandleWickRatio;
    optimizedVolatilityCeiling ??= patternConfig.optimizedVolatilityCeiling;
    if (!candles || candles.length === 0) {
      return FeatureExtractor.unavailable('missing_pattern_candles', {
        candleCount: 0,
      });
    }

    const latestCandle = candles[candles.length - 1];
    const previousCandle = candles.length > 1 ? candles[candles.length - 2] : latestCandle;

    // Use optimized indicators if available
    if (useOptimizedIndicators && typeof indicators !== 'undefined') {
      // Technical indicators (use provided values or calculate)
      const macdPacket = (typeof macd === 'number' && typeof signal === 'number')
        ? null
        : indicators.calculateMACD(candles);
      const calculatedRsi = typeof rsi === 'number' ? rsi : indicators.calculateRSI(candles);
      const calculatedMacd = typeof macd === 'number' ? macd : macdPacket?.macdLine;
      const calculatedSignal = typeof signal === 'number' ? signal : macdPacket?.signalLine;
      const calculatedTrend = typeof trend === 'string' && trend.trim()
        ? trend
        : indicators.determineTrend(candles);

      // Bollinger data for volatility context
      const bb = indicators.calculateBollingerBands(candles);
      const bbWidth = bb?.width;

      // Volatility measure - FIX 2026-02-26 P1: Normalize to 0-1 scale
      // Raw stddev ~0.02 for normal, ~0.05 for high vol. Cap at 1.0
      const rawVol = indicators.calculateVolatility(candles);
      const unavailableFields = [];
      if (!FeatureExtractor.isFiniteNumber(calculatedRsi)) unavailableFields.push('rsi');
      if (!FeatureExtractor.isFiniteNumber(calculatedMacd)) unavailableFields.push('macd');
      if (!FeatureExtractor.isFiniteNumber(calculatedSignal)) unavailableFields.push('macdSignal');
      if (typeof calculatedTrend !== 'string' || !calculatedTrend.trim()) unavailableFields.push('trend');
      if (!FeatureExtractor.isFiniteNumber(bbWidth)) unavailableFields.push('bollingerWidth');
      if (!FeatureExtractor.isFiniteNumber(rawVol)) unavailableFields.push('volatility');

      if (unavailableFields.length > 0) {
        return FeatureExtractor.unavailable('indicator_feature_unavailable', {
          unavailableFields,
          candleCount: candles.length,
        });
      }

      const vol = Math.min(rawVol / optimizedVolatilityCeiling, 1.0);

      // Normalize and encode features
      const rsiNormalized = calculatedRsi / 100;  // Scale to 0-1
      const macdDelta = calculatedMacd - calculatedSignal;
      // CHANGE 614: Fix case-sensitivity
      const trendName = calculatedTrend.toLowerCase();
      const trendEncoded = ['up', 'uptrend'].includes(trendName) ? 1 : ['down', 'downtrend'].includes(trendName) ? -1 : 0;

      // Candle pattern features
      const bodySize = Math.abs(c(latestCandle) - o(latestCandle)) / c(latestCandle);
      const wickRatio = h(latestCandle) !== l(latestCandle)
        ? (Math.abs(c(latestCandle) - o(latestCandle)) / (h(latestCandle) - l(latestCandle)))
        : flatCandleWickRatio;

      // Price momentum
      const priceChange = previousCandle && c(previousCandle) > 0
        ? (c(latestCandle) - c(previousCandle)) / c(previousCandle)
        : 0;

      // Position context
      // CHANGE 614: Fix case-sensitivity
      const lastDirection = lastTrade?.direction?.toLowerCase?.() === 'buy' ? 1 : lastTrade?.direction?.toLowerCase?.() === 'sell' ? -1 : 0;

      // Volume features if available
      const volumeChange = v(latestCandle) && v(previousCandle) && v(previousCandle) > 0
        ? v(latestCandle) / v(previousCandle) - 1
        : 0;

      // Return comprehensive feature vector
      return [
        rsiNormalized,           // Normalized RSI (0-1)
        macdDelta,               // MACD line - Signal line
        trendEncoded,            // -1, 0, 1 for down/side/up
        bbWidth,                 // Bollinger band width (relative)
        vol,                     // Market volatility
        wickRatio,               // Candle body to range ratio
        priceChange * 100,       // Price change percentage
        volumeChange,            // Volume momentum
        lastDirection            // Position context
      ];
    }
    // Fallback to basic calculation if optimized indicators not available
    else {
      const unavailableFields = [];
      if (!FeatureExtractor.isFiniteNumber(rsi)) unavailableFields.push('rsi');
      if (!FeatureExtractor.isFiniteNumber(macd)) unavailableFields.push('macd');
      if (!FeatureExtractor.isFiniteNumber(signal)) unavailableFields.push('macdSignal');
      if (typeof trend !== 'string' || !trend.trim()) unavailableFields.push('trend');

      if (unavailableFields.length > 0) {
        return FeatureExtractor.unavailable('provided_feature_unavailable', {
          unavailableFields,
          candleCount: candles.length,
        });
      }

      // Simple feature vector with provided data
      return [
        rsi / 100,                                                   // Normalized RSI
        macd - signal,                                               // MACD delta
        // CHANGE 614: Fix case-sensitivity
        ['up', 'uptrend'].includes(trend.toLowerCase()) ? 1 : ['down', 'downtrend'].includes(trend.toLowerCase()) ? -1 : 0,  // Trend
        0,                                                           // BB width unavailable outside optimized path
        0,                                                           // Volatility unavailable outside optimized path
        flatCandleWickRatio,
        0,                                                           // No price change
        0,                                                           // No volume change
        // CHANGE 614: Fix case-sensitivity
        lastTrade?.direction?.toLowerCase?.() === 'buy' ? 1 : lastTrade?.direction?.toLowerCase?.() === 'sell' ? -1 : 0  // Position
      ];
    }
  }

  /**
   * Extract multi-timeframe features
   * @param {Object} params - Multi-timeframe parameters
   * @returns {Array} Combined feature vector
   */
  static extractMultiTimeframe({
    candles1m,
    candles5m,
    candles15m,
    trend,
    macd,
    signal,
    rsi,
    lastTrade
  }) {
    // Extract features from each timeframe
    const features1m = this.extract({
      candles: candles1m,
      trend,
      macd,
      signal,
      rsi,
      lastTrade
    });
    if (FeatureExtractor.isUnavailable(features1m)) {
      return features1m;
    }

    const features5m = candles5m?.length >= 30 ? this.extract({
      candles: candles5m,
      trend,
      macd,
      signal,
      rsi,
      lastTrade
    }) : [];
    if (FeatureExtractor.isUnavailable(features5m)) {
      return features5m;
    }

    const features15m = candles15m?.length >= 30 ? this.extract({
      candles: candles15m,
      trend,
      macd,
      signal,
      rsi,
      lastTrade
    }) : [];
    if (FeatureExtractor.isUnavailable(features15m)) {
      return features15m;
    }

    // Combine features with precedence to higher timeframes for trend/context
    const combinedFeatures = [...features1m];

    // Add multi-timeframe alignment features if available
    if (features5m.length > 0 && features15m.length > 0) {
      // Calculate trend alignment across timeframes
      const trendAlign = Math.sign(features1m[2]) + Math.sign(features5m[2]) + Math.sign(features15m[2]);

      // Add alignment feature to vector
      combinedFeatures.push(trendAlign / 3); // Normalized to -1 to 1
    }

    return combinedFeatures;
  }
}


// CHANGE 2026-03-18: PatternMemorySystem class removed - replaced by UnifiedPatternMemory


/**
 * Enhanced Pattern Checker with advanced analysis and prediction
 */
class EnhancedPatternChecker {
  /**
   * Create a new pattern checker
   */
  constructor() {
    // Initialize pattern memory system - uses UnifiedPatternMemory singleton
    // CHANGE 2026-03-18: Replaced PatternMemorySystem with UnifiedPatternMemory
    // One store for pipeline writes + TRAI reads. DTW and exact matching available.
    this.memory = getUnifiedPatternMemory();

    // Stats
    this.stats = {
      evaluations: 0,
      highConfidenceSignals: 0,
      tradeResults: 0
    };

    // Store last evaluated features for reference
    this.lastEvaluatedFeatures = null;
  }

  get options() {
    return {
      ...ConfigLoader.get('patternRecognition'),
      signatureQuantizationSteps: ConfigLoader.get('internals.patternRecognition.signatureQuantizationSteps'),
    };
  }

  /**
   * Analyze patterns from market data - MAIN METHOD FOR BOT
   * @param {Object} marketData - Market data object
   * @returns {Array} Array of detected patterns
   */
  analyzePatterns(marketData) {
    // FIX 2026-02-24: Validate marketData input (Phase 12 fuzzing)
    if (!marketData || typeof marketData !== 'object') {
      return [{ name: 'Invalid Input', confidence: 0, direction: 'hold' }];
    }

    const patterns = [];

    // Extract features from market data
    const features = FeatureExtractor.extract({
      candles: marketData.candles || [],
      trend: marketData.trend,
      macd: marketData.macd,
      signal: marketData.macdSignal,
      rsi: marketData.rsi,
    });

    if (FeatureExtractor.isUnavailable(features)) {
      console.error(`[PatternRecognition] PATTERN_FEATURES_UNAVAILABLE: ${features.reason}`);
      emitTrace({}, 'PATTERN_FEATURES_UNAVAILABLE', {
        traceId: createTraceId('pattern_features_unavailable'),
        reason: features.reason,
        code: features.code,
        unavailableFields: features.unavailableFields || [],
        candleCount: features.candleCount ?? (marketData.candles || []).length,
      });
      return [];
    }

    // Evaluate the pattern
    const result = this.evaluatePattern(features, marketData);

    // CRITICAL FIX: Always create pattern for learning, even with 0 confidence
    // The bot needs to see patterns to learn from them!
    patterns.push({
      name: result?.bestMatch?.pattern || 'Learning Pattern',
      confidence: result?.confidence ?? 0,
      direction: result?.direction || 'neutral',
      signature: EnhancedPatternChecker._signatureFromFeatures(
        features,
        this.options.signatureQuantizationSteps
      ),
      features: features,
      quality: result?.quality ?? this.options.defaultPatternQuality,
      isNew: true,  // Always flag as new for learning
      reason: result?.reason || 'New pattern being learned'
    });

    return patterns;
  }

  /**
   * Build a bounded signature from features. Quantizes continuous values
   * (RSI/MACD/trend deltas) to 0.05 buckets so the same broad market state
   * collapses to the same key — preserves DTW-style matching while bounding
   * pattern_performance map size to a few hundred unique keys regardless of
   * candle count. Original implementation (JSON.stringify(features).substring(0,50))
   * produced unique-per-candle keys → memory flood (2026-03-20 ceb0ffb incident).
   */
  static _signatureFromFeatures(features, quantizationSteps) {
    const arr = Array.isArray(features)
      ? features
      : (features && Array.isArray(features.features) ? features.features : []);
    const quantized = arr.map(v =>
      typeof v === 'number' && !Number.isNaN(v)
        ? Math.round(v * quantizationSteps) / quantizationSteps
        : 0
    );
    return JSON.stringify(quantized);
  }

  /**
   * Get pattern history - REQUIRED BY BOT
   * @param {String} signature - Pattern signature
   * @returns {Object} Pattern history data
   */
  getPatternHistory(signature) {
    // Search memory for similar patterns
    const similar = this.memory.findSimilarPatterns(
      { signature },
      this.options.historySimilarityThreshold
    );
    if (similar && similar.length > 0) {
      const stats = similar[0];

      // Apply exponential time decay to success rate
      const currentTime = Date.now();
      let decayedSuccessRate = stats.successRate || 0;

      // If pattern has results with timestamps, apply time-weighted decay
      if (stats.results && stats.results.length > 0) {
        let weightedWins = 0;
        let totalWeight = 0;

        stats.results.forEach(result => {
          const ageHours = (currentTime - result.timestamp) / (1000 * 60 * 60);
          const timeWeight = Math.exp(-ageHours * this.options.decayRate);

          if (result.success) {
            weightedWins += timeWeight;
          }
          totalWeight += timeWeight;
        });

        if (totalWeight > 0) {
          decayedSuccessRate = weightedWins / totalWeight;
        }
      } else {
        // Fallback: apply simple decay based on pattern age
        const patternAge = similar[0].lastSeen ? (currentTime - similar[0].lastSeen) / (1000 * 60 * 60) : 0;
        const decayMultiplier = Math.exp(-patternAge * this.options.decayRate);
        decayedSuccessRate = (stats.successRate || 0) * Math.max(
          this.options.minimumDecayMultiplier,
          decayMultiplier
        );
      }

      return {
        timesSeen: stats.seenCount || 0,
        wins: stats.successCount || 0,
        successRate: decayedSuccessRate,
        originalSuccessRate: stats.successRate || 0, // Keep original for comparison
        decayApplied: true
      };
    }
    return null;
  }

  /**
   * Record pattern result - REQUIRED BY BOT
   * @param {String} signature - Pattern signature
   * @param {Object} result - Trade result
   */
  recordPatternResult(featuresOrSignature, result) {
    // CHANGE 659: Features array required - strict validation
    if (!Array.isArray(featuresOrSignature)) {
      console.error('recordPatternResult: Expected features array, got:', typeof featuresOrSignature);
      console.error('   Value received:', featuresOrSignature);
      console.error('   Stack trace:', new Error().stack);
      return false;
    }

    // Skip empty arrays (no features to record)
    if (featuresOrSignature.length === 0) {
      console.warn('recordPatternResult: Empty features array, skipping');
      return false;
    }
    
    const recorded = this.memory.recordPattern(featuresOrSignature, result);
    if (!recorded) return false;
    this.stats.tradeResults++;
    // CHANGE 2026-01-21: Removed aggressive saveToDisk() call
    // PatternMemorySystem already has 5-minute periodic saves (line 234-236)
    // Calling saveToDisk on every recordPatternResult caused massive I/O spam
    // DEBUG 2026-02-02: Confirm pattern was recorded
    // BACKTEST_FAST: Skip verbose logging
    if (ConfigLoader.get('backtest.fast') !== true) {
      console.log(`Pattern RECORDED: features[${featuresOrSignature.length}], pnl=${result?.pnl?.toFixed(2) || '?'}%, total=${this.stats.tradeResults}`);
    }
    return true;
  }

  /**
   * Apply exponential falloff to pattern confidence based on time
   * @param {Object} pattern - Pattern data with lastSeen timestamp
   * @param {number} currentTime - Current timestamp
   * @returns {number} Time decay multiplier (0-1)
   */
  applyTimeDecay(pattern, currentTime = Date.now()) {
    if (!pattern.lastSeen) return 1.0; // No decay for patterns without timestamp

    const ageHours = (currentTime - pattern.lastSeen) / (1000 * 60 * 60); // Age in hours
    // Exponential falloff: newer patterns retain more confidence
    // After 24 hours: ~90% confidence retained
    // After 168 hours (1 week): ~50% confidence retained
    // After 720 hours (1 month): ~10% confidence retained
    const decayMultiplier = Math.exp(-ageHours * this.options.decayRate);

    return Math.max(this.options.minimumDecayMultiplier, decayMultiplier);
  }

  /**
   * Evaluate a pattern for trading decision
   * @param {Array} features - Feature vector
   * @param {Object} options - Evaluation options
   * @returns {Object} Evaluation result with confidence and direction
   */
  evaluatePattern(features, options = {}) {
    this.stats.evaluations++;
    this.lastEvaluatedFeatures = features;

    // Merge default options with provided options
    const evalOptions = {
      ...this.options,
      ...options
    };

    // SCALPER FAST PATH: Skip complex similarity matching for speed
    if (evalOptions.scalperMode || evalOptions.fastPath) {
      return this.evaluatePatternFastPath(features, evalOptions);
    }

    // Delegate to memory system for evaluation
    const evaluation = this.memory.evaluatePattern(features, evalOptions);

    // Track high confidence signals
    if (evaluation.confidence >= evalOptions.confidenceThreshold) {
      this.stats.highConfidenceSignals++;
    }

    return evaluation;
  }

  /**
   * SCALPER FAST PATH: Lightning-fast pattern evaluation for high-frequency trading
   * @param {Array} features - Feature vector
   * @param {Object} options - Evaluation options
   * @returns {Object} Fast evaluation result
   */
  evaluatePatternFastPath(features, options = {}) {
    if (!this.memory.decisionReadsEnabled) return this.memory.evaluatePattern(features, options);
    // Check for exact match first (O(1) lookup)
    const exactStats = this.memory.getPatternStats(features, options);

    if (exactStats && exactStats.timesSeen >= this.options.fastPathMinTradeHistory) {
      const winRate = exactStats.wins / exactStats.timesSeen;
      const avgPnL = exactStats.totalPnL / exactStats.timesSeen;

      // CHANGE 614: Fix case-sensitivity
      const direction = (avgPnL > 0 ? 'buy' : avgPnL < 0 ? 'sell' : 'hold').toLowerCase();

      // Fast confidence calculation
      let confidence = winRate;

      // Use the canonical memory window and contribution for this optional shortcut.
      if (exactStats.results.length > 0) {
        const recentResults = exactStats.results.slice(-this.memory.config.recentResultCount);
        const recentSuccesses = recentResults.filter(r => r.success).length;
        const recentWinRate = recentSuccesses / recentResults.length;
        confidence = (
          winRate * (1 - this.memory.config.unweightedResultWeight)
          + recentWinRate * this.memory.config.unweightedResultWeight
        );
      }

      this.stats.highConfidenceSignals++;

      return {
        confidence: confidence >= options.confidenceThreshold ? confidence : 0,
        direction,
        exactMatch: true,
        timesSeen: exactStats.timesSeen,
        winRate,
        avgPnL,
        reason: `FAST: Exact match, ${exactStats.timesSeen} trades, ${(winRate * 100).toFixed(1)}% WR`,
        fastPath: true
      };
    }

    // No exact match - return minimal confidence for speed
    return {
      confidence: this.options.fastPathNewPatternConfidence,
      // CHANGE 614: Fix case-sensitivity
      direction: 'hold'.toLowerCase(),
      exactMatch: false,
      timesSeen: 0,
      reason: "FAST: No exact pattern match, minimal confidence for speed",
      fastPath: true
    };
  }

  /**
   * Record a trade result for learning
   * @param {Array} features - Feature vector when decision was made
   * @param {Object} result - Trade result
   * @returns {boolean} Success
   */
  recordTradeResult(features, result) {
    const recorded = this.memory.recordPattern(features, result);
    if (recorded) this.stats.tradeResults++;
    return recorded;
  }

  /**
   * Find similar patterns to the current market state
   * @param {Array} features - Feature vector
   * @param {number} threshold - Similarity threshold
   * @param {number} limit - Maximum number of results
   * @returns {Array} Similar patterns
   */
  findSimilarPatterns(features, threshold = ConfigLoader.get('patternMemory.querySimilarityThreshold'), limit = ConfigLoader.get('internals.patternMemory.matching.similarityLimitDefault')) {
    return this.memory.findSimilarPatterns(features, threshold, limit);
  }

  /**
   * Get memory size statistics
   * @returns {Object} Memory statistics
   */
  getMemoryStats() {
    return {
      ...this.memory.getStats(),
      evaluations: this.stats.evaluations,
      highConfidenceSignals: this.stats.highConfidenceSignals,
      tradeResults: this.stats.tradeResults,
      signalRatio: this.stats.evaluations > 0 ?
        (this.stats.highConfidenceSignals / this.stats.evaluations) : 0
    };
  }

  /**
   * Clean up resources
   */
  // FIX 2026-02-19: Make async to await memory cleanup
  async cleanup() {
    return this.memory.cleanup();
  }
}

/**
 * Track pattern trade result
 * @param {string} patternId - Pattern identifier
 * @param {number} entryTime - Entry timestamp
 * @param {number} exitTime - Exit timestamp
 * @param {number} pnl - Profit and loss
 * @param {number} confidence - Trade confidence score
 */
function trackPatternResult(patternId, entryTime, exitTime, pnl, confidence) {
  // Create pattern entry if it doesn't exist
  if (!pattern_performance[patternId]) {
    pattern_performance[patternId] = {
      id: patternId,
      name: patternId.split('_')[0], // Extract name from ID
      trades: [],
      stats: {
        winRate: 0,
        totalPnL: 0,
        averagePnL: 0
      }
    };
    patternCount++;
  }

  // Add the trade to the pattern
  pattern_performance[patternId].trades.push({
    entryTime,
    exitTime,
    pnl,
    confidence,
    holdTime: (exitTime - entryTime) / (60 * 1000) // Hold time in minutes
  });

  // Update stats
  const pattern = pattern_performance[patternId];
  const trades = pattern.trades;

  // Calculate win rate
  const winCount = trades.filter(t => t.pnl > 0).length;
  pattern.stats.winRate = winCount / trades.length;

  // Calculate total PnL
  pattern.stats.totalPnL = trades.reduce((sum, t) => sum + t.pnl, 0);

  // Calculate average PnL
  pattern.stats.averagePnL = pattern.stats.totalPnL / trades.length;

  // Log result for marketing
  const isWin = pnl > 0;
  console.log(`Pattern ${patternId} trade result: ${pnl.toFixed(2)}`);

  return true;
}

// Export the enhanced pattern recognition components
// CHANGE 2026-03-18: PatternMemorySystem removed - replaced by UnifiedPatternMemory
module.exports = {
  EnhancedPatternChecker,
  FeatureExtractor,
  pattern_performance,
  trackPatternResult
};
