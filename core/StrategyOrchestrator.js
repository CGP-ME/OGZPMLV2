/**
 * StrategyOrchestrator.js — Isolated Strategy Entry Pipeline
 * ============================================================
 * 
 * THE FIX FOR THE SOUPY POOLED CONFIDENCE PROBLEM.
 * 
 * BEFORE (broken):
 *   All signals → blend into one number → trade on that number
 *   Result: 8 weak signals = high confidence = bad trade
 * 
 * AFTER (this file):
 *   Each strategy evaluates independently → highest confidence WINS →
 *   winner OWNS the trade (its exit contract, its SL/TP) →
 *   confluence only affects POSITION SIZING (2x for 2 agree, 3x for 3)
 * 
 * INTEGRATION:
 *   const orchestrator = new StrategyOrchestrator(config);
 *   const result = orchestrator.evaluate(indicators, patterns, regime, priceHistory, extras);
 *   // result = { action, direction, confidence, winnerStrategy, exitContract, sizingMultiplier, ... }
 * 
 * WIRING INTO run-empire-v2.js:
 *   Replace the tradingBrain.getDecision() call in analyzeAndTrade() with:
 *     const orchResult = this.strategyOrchestrator.evaluate(indicators, patterns, regime, priceHistory, extras);
 *   Then use orchResult.direction, orchResult.confidence, orchResult.exitContract, orchResult.sizingMultiplier
 * 
 * @module core/StrategyOrchestrator
 */

'use strict';

const { getInstance: getExitContractManager } = require('./ExitContractManager');
const { getNarrator } = require('./TradeNarrator');
// Cache singleton at module load — narrator.enabled is sealed from env vars
// in the constructor, so one lookup lasts the process lifetime. Hot-path
// hooks below check `narrator.enabled` directly; when OFF, the try/catch
// frame is never entered (zero allocation per C1 contract).
const narrator = getNarrator();
const ConfigLoader = require('../foundation/ConfigLoader');
const { TIMEFRAME_MS } = require('./TimeframeEngine');
const { createTraceId, emitTrace } = require('./TraceSpine');
const OpeningRangeBreakout = require('../modules/OpeningRangeBreakout');
const BreakAndRetest = require('../modules/BreakAndRetest');
const MISSING_EXIT_CONTRACT_VALUE = Symbol('missing_exit_contract_value');

// FIX 2026-03-19: Self-contained strategies — each computes its own signals
// No more ctx.extras handoff — each strategy owns its signal computation
const EMASMACrossoverSignal = require('../modules/EMASMACrossoverSignal');
const MADynamicSR = require('../modules/MADynamicSR');
const LiquiditySweepDetector = require('../modules/LiquiditySweepDetector');
const MultiTimeframeAdapter = require('../modules/MultiTimeframeAdapter');
const OgzTpoIntegration = require('./OgzTpoIntegration');
const SmartMoneySweep = require('../modules/SmartMoneySweep');
const DonchianBreakout = require('../modules/DonchianBreakout');
const PropSafeEMAPullback = require('../modules/PropSafeEMAPullback');
const EMATrendRetest = require('../modules/EMATrendRetest');
const RSIStrategy = require('../modules/RSIStrategy');
const RSI2MeanReversion = require('../modules/RSI2MeanReversion');
const TimeSeriesMomentum = require('../modules/TimeSeriesMomentum');
const MTF_CONFLUENCE_STATS_KEY = '__OGZ_MTF_CONFLUENCE_STATS';
const STRATEGY_UNAVAILABLE = 'strategy_unavailable';

function assertBaseConfidence01(confidence, label) {
  if (!Number.isFinite(confidence)) {
    throw new Error(`[HIGH-25] ${label} non-finite (got ${confidence})`);
  }
  if (confidence < 0 || confidence > 1) {
    throw new Error(`[HIGH-25] ${label} outside 0..1 (got ${confidence})`);
  }
  return confidence;
}

function assertRankingScore(score, label) {
  if (!Number.isFinite(score)) {
    throw new Error(`[HIGH-25] ${label} non-finite (got ${score})`);
  }
  if (score < 0) {
    throw new Error(`[HIGH-25] ${label} negative (got ${score})`);
  }
  return score;
}

function boundedConfidenceFromRankingScore(score, label = 'publicConfidence') {
  return Math.min(1.0, assertRankingScore(score, label));
}

function parseStructuralPrice(value, label, strategyName) {
  const type = typeof value;
  let numeric;

  if (type === 'number') {
    numeric = value;
  } else if (type === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return {
        ok: false,
        reason: `[EXIT-GEOMETRY] ${strategyName} ${label} must be a finite positive price (got empty string)`,
      };
    }
    numeric = Number(trimmed);
  } else {
    return {
      ok: false,
      reason: `[EXIT-GEOMETRY] ${strategyName} ${label} must be a finite positive price (got ${String(value)})`,
    };
  }

  if (!Number.isFinite(numeric) || numeric <= 0) {
    return {
      ok: false,
      reason: `[EXIT-GEOMETRY] ${strategyName} ${label} must be a finite positive price (got ${String(value)})`,
    };
  }

  return { ok: true, value: numeric };
}

function formatStructuralPriceForLog(value) {
  return Number.isFinite(value) ? value.toFixed(2) : 'n/a';
}

function hasStructuralLevelOverride(result) {
  const levels = result?.overrideLevels;
  return Boolean(
    levels &&
    typeof levels === 'object' &&
    (
      Object.prototype.hasOwnProperty.call(levels, 'stopLoss') ||
      Object.prototype.hasOwnProperty.call(levels, 'takeProfit')
    )
  );
}

function validateStructuralLevelOverride(result, entryPriceInput) {
  if (!hasStructuralLevelOverride(result)) return { ok: true, signalOverrides: {} };

  const strategyName = result.strategyName || result.name || 'unknown_strategy';
  const exitContractHint = result.exitContractHint || result.signalData?.exitContractHint;
  if (exitContractHint || strategyName === 'OpeningRangeBreakout') {
    return { ok: true, signalOverrides: {}, ignored: true };
  }

  const isShort = result.direction === 'sell';
  const hasStopLossLevel = Object.prototype.hasOwnProperty.call(result.overrideLevels, 'stopLoss');
  const hasTakeProfitLevel = Object.prototype.hasOwnProperty.call(result.overrideLevels, 'takeProfit');
  if (!hasStopLossLevel && !hasTakeProfitLevel) return { ok: true, signalOverrides: {} };

  // Limit geometry belongs to the requested entry, not the signal candle's close.
  const entryPriceBasis = result.orderTypeHint === 'LIMIT' ? result.limitPrice : entryPriceInput;
  const parsedEntry = parseStructuralPrice(entryPriceBasis, 'entry price', strategyName);
  if (!parsedEntry.ok) return parsedEntry;
  const entryPrice = parsedEntry.value;
  const signalOverrides = {};
  let stopLossLevel;
  let takeProfitLevel;

  if (hasStopLossLevel) {
    const parsedStop = parseStructuralPrice(result.overrideLevels.stopLoss, 'stopLoss', strategyName);
    if (!parsedStop.ok) return parsedStop;
    stopLossLevel = parsedStop.value;
    const rawSL = ((stopLossLevel - entryPrice) / entryPrice) * 100;
    if ((!isShort && rawSL >= 0) || (isShort && rawSL <= 0)) {
      return {
        ok: false,
        reason: `[EXIT-GEOMETRY] ${strategyName} stopLoss ${stopLossLevel} is on the wrong side of entry ${entryPrice} for ${result.direction}`,
      };
    }
    signalOverrides.stopLossPercent = isShort ? -rawSL : rawSL;
  }

  if (hasTakeProfitLevel) {
    const parsedTarget = parseStructuralPrice(result.overrideLevels.takeProfit, 'takeProfit', strategyName);
    if (!parsedTarget.ok) return parsedTarget;
    takeProfitLevel = parsedTarget.value;
    const rawTP = ((takeProfitLevel - entryPrice) / entryPrice) * 100;
    if ((!isShort && rawTP <= 0) || (isShort && rawTP >= 0)) {
      return {
        ok: false,
        reason: `[EXIT-GEOMETRY] ${strategyName} takeProfit ${takeProfitLevel} is on the wrong side of entry ${entryPrice} for ${result.direction}`,
      };
    }
    signalOverrides.takeProfitPercent = isShort ? -rawTP : rawTP;
  }

  return {
    ok: true,
    signalOverrides,
    stopLossLevel,
    takeProfitLevel,
    entryPrice,
  };
}

function cloneDecisionAttribution(attribution) {
  if (!attribution || typeof attribution !== 'object') return null;
  return {
    ...attribution,
    contributors: Array.isArray(attribution.contributors)
      ? attribution.contributors.map((item) => ({ ...item }))
      : [],
  };
}

function deepFreezePlain(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) {
      deepFreezePlain(child);
    }
  }
  return value;
}

function refreshDecisionAttribution(result) {
  if (!result.decisionAttribution) return;
  if (!result.decisionAttribution.selectionScore) {
    result.decisionAttribution.selectionScore = {
      scale: 'nonnegative_selector',
      initial: result.decisionAttribution.baseConfidence,
      final: result.decisionAttribution.baseConfidence,
    };
  }
  result.decisionAttribution.selectionScore.final = result.rankingScore;
  result.decisionAttribution.finalConfidence = boundedConfidenceFromRankingScore(
    result.rankingScore,
    `${result.strategyName}.attributionRankingScore`
  );
  result.decisionAttribution.publicConfidence = result.decisionAttribution.finalConfidence;
}

function createDecisionAttribution(strategyName, baseConfidence) {
  return {
    strategyName,
    baseConfidence,
    confidenceScale: '0..1',
    selectionScore: {
      scale: 'nonnegative_selector',
      initial: baseConfidence,
      final: baseConfidence,
    },
    finalConfidence: baseConfidence,
    publicConfidence: baseConfidence,
    contributors: [{
      name: 'strategy_signal',
      type: 'base',
      confidence: baseConfidence,
      score: baseConfidence,
    }],
  };
}

function addDecisionContributor(result, contributor) {
  if (!result.decisionAttribution) {
    result.decisionAttribution = createDecisionAttribution(result.strategyName, result.confidence);
  }
  result.decisionAttribution.contributors.push(contributor);
  refreshDecisionAttribution(result);
}

function recordRankingScoreChange(result, nextRankingScore, label, contributor) {
  const previousRankingScore = result.rankingScore;
  const updatedRankingScore = assertRankingScore(nextRankingScore, label);
  result.rankingScore = updatedRankingScore;
  addDecisionContributor(result, {
    ...contributor,
    previousSelectionScore: previousRankingScore,
    nextSelectionScore: updatedRankingScore,
    selectionMultiplier: previousRankingScore > 0 ? updatedRankingScore / previousRankingScore : null,
  });
}

function getMtfConfluenceStats() {
  if (!globalThis[MTF_CONFLUENCE_STATS_KEY]) {
    globalThis[MTF_CONFLUENCE_STATS_KEY] = {
      boosterEvaluations: 0,
      candidatesSeen: 0,
      appliedContributors: 0,
      alignedBoosts: 0,
      conflictPenalties: 0,
      conflictFloorProtections: 0,
    };
  }
  return globalThis[MTF_CONFLUENCE_STATS_KEY];
}

function publicResult(result) {
  const { rankingScore, ...publicFields } = result;
  return {
    ...publicFields,
    decisionAttribution: cloneDecisionAttribution(result.decisionAttribution),
    confidence: boundedConfidenceFromRankingScore(result.rankingScore, `${result.strategyName}.publicRankingScore`),
  };
}

function errorMessage(error) {
  return error && error.message ? error.message : String(error);
}

function isStrategyUnavailableRecord(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    value.code === STRATEGY_UNAVAILABLE &&
    value.status === 'unavailable'
  );
}

function normalizeTimeframeValue(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function mtfTrendDirection(indicators) {
  const trend = typeof indicators?.trend === 'string' ? indicators.trend.toLowerCase() : '';
  if (trend === 'bullish' || trend === 'uptrend' || trend === 'buy' || trend === 'long') return 'buy';
  if (trend === 'bearish' || trend === 'downtrend' || trend === 'sell' || trend === 'short') return 'sell';
  return null;
}

function isMtfTrendAligned(indicators, direction) {
  const trendDirection = mtfTrendDirection(indicators);
  return trendDirection != null && trendDirection === direction;
}

function isMtfTrendConflicting(indicators, direction) {
  const trendDirection = mtfTrendDirection(indicators);
  return trendDirection != null && trendDirection !== direction;
}

function isMtfMacdAligned(indicators, direction) {
  if (!indicators?.macd || typeof indicators.macd.bullish !== 'boolean') return false;
  return direction === 'buy' ? indicators.macd.bullish : !indicators.macd.bullish;
}

function requireOptionalTimeframe(value, label) {
  if (value === undefined || value === null) {
    return null;
  }
  const normalized = normalizeTimeframeValue(value);
  if (!normalized) {
    throw new Error(`[TIMEFRAME-CONTRACT] ${label} must be a non-empty string when provided (got ${typeof value}: ${value})`);
  }
  return normalized;
}

function resolveSignalTimeframe(result, ctx, strategyName = 'strategy') {
  return requireOptionalTimeframe(result?.timeframe, `${strategyName}.timeframe`)
    || requireOptionalTimeframe(result?.sourceTimeframe, `${strategyName}.sourceTimeframe`)
    || requireOptionalTimeframe(result?.signalData?.timeframe, `${strategyName}.signalData.timeframe`)
    || requireOptionalTimeframe(ctx?.extras?.timeframe, 'extras.timeframe')
    || requireOptionalTimeframe(ctx?.priceHistory?.[ctx.priceHistory.length - 1]?.timeframe, 'latestCandle.timeframe')
    || null;
}

function finiteConfigNumber(value, label, min = null) {
  if (!Number.isFinite(value)) {
    throw new Error(`[MTF-BOOSTER] ${label} must be a finite number (got ${value})`);
  }
  if (min != null && value < min) {
    throw new Error(`[MTF-BOOSTER] ${label} must be >= ${min} (got ${value})`);
  }
  return value;
}

function booleanConfigValue(value, label) {
  if (value === true || value === false) return value;
  throw new Error(`[STRATEGY-CONFIG] ${label} must be boolean (got ${value})`);
}

function getEmaCrossoverConfig() {
  return {
    ...ConfigLoader.get('strategies.EMASMACrossover'),
    entryEventsOnly: booleanConfigValue(ConfigLoader.get('strategyBehavior.emaCrossover.entryEventsOnly'), 'emaCrossover.entryEventsOnly'),
    confirmBars: finiteConfigNumber(ConfigLoader.get('strategyBehavior.emaCrossover.confirmBars'), 'emaCrossover.confirmBars', 0),
    warmupBars: finiteConfigNumber(ConfigLoader.get('strategyBehavior.emaCrossover.warmupBars'), 'emaCrossover.warmupBars', 1),
  };
}

function getTrendRegimeGateConfig() {
  const strategyListConfig = ConfigLoader.get('strategyBehavior.trendRegimeGate.strategies');
  const strategyList = strategyListConfig;
  return {
    enabled: booleanConfigValue(ConfigLoader.get('strategyBehavior.trendRegimeGate.enabled'), 'trendRegimeGate.enabled'),
    minConfidence: finiteConfigNumber(ConfigLoader.get('strategyBehavior.trendRegimeGate.minConfidence'), 'trendRegimeGate.minConfidence', 0),
    strategies: new Set(strategyList.map(name => String(name || '').trim()).filter(Boolean)),
  };
}

function getAtrContractConfig() {
  return {
    enabled: booleanConfigValue(ConfigLoader.get('strategyBehavior.atrContracts.enabled'), 'atrContracts.enabled'),
    stopMultiplier: finiteConfigNumber(ConfigLoader.get('strategyBehavior.atrContracts.stopMultiplier'), 'atrContracts.stopMultiplier', 0),
    trailMultiplier: finiteConfigNumber(ConfigLoader.get('strategyBehavior.atrContracts.trailMultiplier'), 'atrContracts.trailMultiplier', 0),
    trailingActivationR: finiteConfigNumber(ConfigLoader.get('strategyBehavior.atrContracts.trailingActivationR'), 'atrContracts.trailingActivationR', 0),
  };
}

function buildAtrContractOverrides({ indicators, price, strategyName }) {
  const cfg = getAtrContractConfig();
  if (!cfg.enabled) return null;
  const atr = Number(indicators?.atr);
  const entryPrice = Number(price);
  if (!Number.isFinite(atr) || atr <= 0 || !Number.isFinite(entryPrice) || entryPrice <= 0) {
    return null;
  }

  const atrPercent = (atr / entryPrice) * 100;
  const stopLossPercent = -Math.abs(atrPercent * cfg.stopMultiplier);
  const trailingStopPercent = Math.abs(atrPercent * cfg.trailMultiplier);
  return {
    stopLossPercent,
    trailingStopPercent,
    trailingActivation: Math.abs(stopLossPercent) * cfg.trailingActivationR,
    atrContract: {
      strategyName,
      atr,
      price: entryPrice,
      atrPercent,
      stopMultiplier: cfg.stopMultiplier,
      trailMultiplier: cfg.trailMultiplier,
      trailingActivationR: cfg.trailingActivationR,
    },
  };
}

function firstFiniteNumber(...values) {
  for (const value of values) {
    if (value === undefined || value === null || value === '') continue;
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return numeric;
  }
  return null;
}

function firstFeatureVector(result, ctx) {
  const candidates = [
    { source: 'signalData.features', value: result?.signalData?.features, featureSchema: result?.signalData?.featureSchema, featureOrigin: result?.signalData?.featureOrigin },
    { source: 'result.features', value: result?.features, featureSchema: result?.featureSchema, featureOrigin: result?.featureOrigin },
  ];

  if (Array.isArray(ctx?.patterns)) {
    ctx.patterns.forEach((pattern, index) => {
      candidates.push({ source: `patterns[${index}].features`, value: pattern?.features, featureSchema: pattern?.featureSchema, featureOrigin: pattern?.featureOrigin });
    });
  }

  for (const candidate of candidates) {
    if (Array.isArray(candidate.value) && candidate.value.length > 0) {
      return { source: candidate.source, features: candidate.value, featureSchema: candidate.featureSchema, featureOrigin: candidate.featureOrigin };
    }
  }

  return null;
}

function qualifyLearnedSizing(learned, configuration, unavailableReason = null) {
  const evidence = learned?.stats?.completedEvidence || null;
  const similarity = Number.isFinite(learned?.similarity) ? learned.similarity : null;
  let reason = unavailableReason;
  if (!configuration.enabled) reason = 'disabled_by_customer_setting';
  else if (!reason && !evidence) reason = 'no_completed_outcome_evidence';
  else if (!reason && (similarity === null || similarity < configuration.minimumSimilarity)) reason = 'match_similarity_below_requirement';
  else if (!reason && evidence.sampleCount < configuration.minimumSamples) reason = 'insufficient_completed_outcomes';
  let selectedTier = null;
  if (!reason) {
    Object.entries(configuration.tiers).forEach(([index, tier]) => {
      if (evidence.successRate >= tier.minimumSuccessRate) selectedTier = { index, ...tier };
    });
    if (!selectedTier) reason = 'historical_success_rate_below_tiers';
  }
  return {
    configuration: structuredClone(configuration), evidence, similarity,
    eligible: selectedTier !== null,
    reason: reason || 'qualified_completed_history',
    selectedTier,
    multiplier: selectedTier ? selectedTier.multiplier : 1,
    directionAuthority: 'none', rankingImpact: 'none',
  };
}

function buildLearningSnapshot(result, ctx) {
  const sizingConfiguration = ConfigLoader.get('positionSizing.learningSizing');
  const memory = ctx?.extras?.patternMemory;
  if (!memory || typeof memory.getConfidence !== 'function') {
    return null;
  }

  const featureVector = firstFeatureVector(result, ctx);
  if (!featureVector) {
    return {
      mode: 'shadow',
      applied: false,
      decisionImpact: 'none_shadow_only',
      featureSource: null,
      source: 'no_features',
      sizingQualification: qualifyLearnedSizing(null, sizingConfiguration, 'no_entry_features'),
      status: 'unavailable',
      confidence: null,
      wins: null,
      losses: null,
      sampleCount: null,
      modifier: null,
    };
  }

  try {
    const learned = memory.getConfidence(featureVector.features, {
      ...ctx.extras?.patternScope, featureSchema: featureVector.featureSchema,
    }, {
      sameDirectionOnly: sizingConfiguration.sameDirectionOnly,
      sameStrategyOnly: sizingConfiguration.sameStrategyOnly,
      direction: result.direction === 'buy' ? 'long' : result.direction === 'sell' ? 'short' : null,
      strategy: result.strategyName,
    });
    const stats = learned?.stats || null;
    const wins = firstFiniteNumber(stats?.wins, stats?.successCount);
    const losses = firstFiniteNumber(stats?.losses, stats?.failureCount);
    const sampleCount = Number.isFinite(wins) && Number.isFinite(losses)
      ? wins + losses
      : firstFiniteNumber(stats?.totalTrades, stats?.seenCount, stats?.timesSeen);

    return {
      mode: 'shadow',
      applied: false,
      decisionImpact: 'none_shadow_only',
      featureSource: featureVector.source,
      featureSchema: featureVector.featureSchema ?? null,
      featureOrigin: featureVector.featureOrigin == null ? null : structuredClone(featureVector.featureOrigin),
      matchedMeasurementOrigins: stats?.measurementOrigins ?? null,
      source: learned?.source || 'unknown',
      sizingQualification: qualifyLearnedSizing(learned, sizingConfiguration),
      status: learned?.status || stats?.status || 'unknown',
      confidence: firstFiniteNumber(learned?.confidence),
      wins,
      losses,
      sampleCount,
      modifier: null,
    };
  } catch (error) {
    return {
      mode: 'shadow',
      applied: false,
      decisionImpact: 'none_shadow_only',
      featureSource: featureVector.source,
      source: 'lookup_error',
      sizingQualification: qualifyLearnedSizing(null, sizingConfiguration, 'lookup_error'),
      status: 'error',
      confidence: null,
      wins: null,
      losses: null,
      sampleCount: null,
      modifier: null,
      error: error.message,
    };
  }
}

function getEffectiveExitContractValue(strategyName, key, timeframe = null) {
  const normalizedTimeframe = normalizeTimeframeValue(timeframe);
  if (normalizedTimeframe) {
    const timeframeValue = ConfigLoader.get(`exitContracts.${strategyName}.timeframes.${normalizedTimeframe}.${key}`, MISSING_EXIT_CONTRACT_VALUE);
    if (timeframeValue !== MISSING_EXIT_CONTRACT_VALUE) {
      return { value: timeframeValue, source: 'strategy_timeframe', timeframe: normalizedTimeframe };
    }
  }
  const strategyValue = ConfigLoader.get(`exitContracts.${strategyName}.${key}`, MISSING_EXIT_CONTRACT_VALUE);
  if (strategyValue !== MISSING_EXIT_CONTRACT_VALUE) {
    return { value: strategyValue, source: 'strategy', timeframe: normalizedTimeframe };
  }
  const strategyContract = ConfigLoader.get(`exitContracts.${strategyName}`, MISSING_EXIT_CONTRACT_VALUE);
  if (strategyContract !== MISSING_EXIT_CONTRACT_VALUE) {
    throw new Error(`[EXIT-CONTRACT] ${strategyName}.${key} must be explicit null or a finite number; key is missing from strategy contract`);
  }
  if (normalizedTimeframe) {
    const defaultTimeframeValue = ConfigLoader.get(`exitContracts.default.timeframes.${normalizedTimeframe}.${key}`, MISSING_EXIT_CONTRACT_VALUE);
    if (defaultTimeframeValue !== MISSING_EXIT_CONTRACT_VALUE) {
      return { value: defaultTimeframeValue, source: 'default_timeframe', timeframe: normalizedTimeframe };
    }
  }
  return {
    value: ConfigLoader.get(`exitContracts.default.${key}`, null),
    source: 'default',
    timeframe: normalizedTimeframe,
  };
}

function getContractMinConfidence(strategyName, timeframe = null) {
  const { value: minConfidence } = getEffectiveExitContractValue(strategyName, 'minConfidence', timeframe);
  if (minConfidence == null) return null;
  if (!Number.isFinite(minConfidence) || minConfidence < 0 || minConfidence > 1) {
    throw new Error(`[EXIT-CONTRACT] ${strategyName}.minConfidence must be null or a finite 0..1 number (got ${minConfidence})`);
  }
  return minConfidence;
}

function getContractAtrMinPercent(strategyName, timeframe = null) {
  const contractAtrMin = getEffectiveExitContractValue(strategyName, 'atrMinPercent', timeframe);
  if (contractAtrMin.value == null) return contractAtrMin;
  if (!Number.isFinite(contractAtrMin.value) || contractAtrMin.value < 0) {
    throw new Error(`[EXIT-CONTRACT] ${strategyName}.atrMinPercent must be null or a finite non-negative number (got ${contractAtrMin.value})`);
  }
  return contractAtrMin;
}

function requireExitHintEnum(hint, strategyName, key, allowed) {
  if (hint[key] === undefined) return null;
  if (typeof hint[key] !== 'string' || !allowed.includes(hint[key])) {
    throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.${key} must be one of ${allowed.join(', ')} (got ${hint[key]})`);
  }
  return hint[key];
}

function validateExitHintFamilyShape(hint, strategyName) {
  if (strategyName === 'DonchianBreakout') {
    if (
      hint.stopType !== 'structural'
      || hint.trailType !== 'channel'
      || hint.tpMode !== 'off'
      || hint.maxHoldMode !== 'off'
    ) {
      throw new Error('[EXIT-HINT] DonchianBreakout exitContractHint must remain structural/channel/tp-off/maxHold-off');
    }
  }
  if (strategyName === 'TimeSeriesMomentum') {
    if (hint.tpMode !== 'off' || hint.maxHoldMode !== 'off') {
      throw new Error('[EXIT-HINT] TimeSeriesMomentum exitContractHint must keep tpMode/maxHoldMode off');
    }
  }
}

function normalizeExitHintPartialExit(partialExit, strategyName) {
  if (partialExit === undefined) return undefined;
  if (!partialExit || typeof partialExit !== 'object' || Array.isArray(partialExit)) {
    throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.partialExit must be an object when provided`);
  }
  const triggerR = Number(partialExit.triggerR);
  if (!Number.isFinite(triggerR) || triggerR <= 0) {
    throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.partialExit.triggerR must be positive when provided (got ${partialExit.triggerR})`);
  }
  const fraction = Number(partialExit.fraction);
  if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) {
    throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.partialExit.fraction must be between 0 and 1 when provided (got ${partialExit.fraction})`);
  }
  if (typeof partialExit.enabled !== 'boolean') {
    throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.partialExit.enabled must be boolean when provided`);
  }
  if (!['terrain', 'atr'].includes(partialExit.remainderTrail)) {
    throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.partialExit.remainderTrail must be terrain or atr when provided`);
  }
  return {
    enabled: partialExit.enabled,
    triggerR,
    fraction,
    remainderTrail: partialExit.remainderTrail,
  };
}

function normalizeExitContractHint(hint, strategyName) {
  if (!hint || typeof hint !== 'object') {
    throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint must be an object`);
  }

  const stopLossPercent = Number(hint.stopLossPercent);
  if (!Number.isFinite(stopLossPercent) || stopLossPercent >= 0) {
    throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.stopLossPercent must be a negative finite risk distance (got ${hint.stopLossPercent})`);
  }

  const stopType = requireExitHintEnum(hint, strategyName, 'stopType', ['structural', 'atr', 'percent']);
  const trailType = requireExitHintEnum(hint, strategyName, 'trailType', ['percent', 'atr', 'channel']);
  const explicitTpMode = requireExitHintEnum(hint, strategyName, 'tpMode', ['off', 'atrMultiple', 'percent']);
  const maxHoldMode = requireExitHintEnum(hint, strategyName, 'maxHoldMode', ['off', 'session', 'minutes']);
  validateExitHintFamilyShape({
    ...hint,
    ...(stopType !== null ? { stopType } : {}),
    ...(trailType !== null ? { trailType } : {}),
    ...(explicitTpMode !== null ? { tpMode: explicitTpMode } : {}),
    ...(maxHoldMode !== null ? { maxHoldMode } : {}),
  }, strategyName);

  const tpMode = explicitTpMode || 'percent';
  const takeProfitPercent = hint.takeProfitPercent === null && tpMode === 'off'
    ? null
    : Number(hint.takeProfitPercent);
  if (tpMode !== 'off' && (!Number.isFinite(takeProfitPercent) || takeProfitPercent <= 0)) {
    throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.takeProfitPercent must be a positive finite target distance (got ${hint.takeProfitPercent})`);
  }

  const normalized = {
    ...hint,
    stopLossPercent,
    takeProfitPercent,
  };
  if (stopType !== null) normalized.stopType = stopType;
  if (trailType !== null) normalized.trailType = trailType;
  if (explicitTpMode !== null) normalized.tpMode = explicitTpMode;
  if (maxHoldMode !== null) normalized.maxHoldMode = maxHoldMode;

  const optionalPositiveFields = new Set(['maxHoldTimeMinutes']);
  const optionalNonNegativeFields = new Set(['trailingStopPercent', 'trailingActivation']);
  for (const key of [...optionalPositiveFields, ...optionalNonNegativeFields]) {
    if (hint[key] === undefined) continue;
    // Channel/ATR trailing has no percent distance or activation to transport.
    if (hint[key] === null && (key === 'trailingStopPercent' || key === 'trailingActivation')
        && (trailType === 'channel' || trailType === 'atr')) {
      normalized[key] = null;
      continue;
    }
    if (key === 'maxHoldTimeMinutes' && hint.maxHoldMode === 'off' && hint[key] === null) {
      normalized[key] = null;
      continue;
    }
    if (hint[key] === null) {
      throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.${key} must be numeric when provided (got null)`);
    }
    const numericValue = Number(hint[key]);
    if (!Number.isFinite(numericValue)) {
      throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.${key} must be finite when provided (got ${hint[key]})`);
    }
    if (optionalPositiveFields.has(key) && numericValue <= 0) {
      throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.${key} must be positive when provided (got ${hint[key]})`);
    }
    if (optionalNonNegativeFields.has(key) && numericValue < 0) {
      throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.${key} must be non-negative when provided (got ${hint[key]})`);
    }
    normalized[key] = numericValue;
  }

  for (const key of ['atrStopMult', 'trailAtrMult', 'trailChannelBars', 'tpAtrMultiple', 'donchianChannelUpper', 'donchianChannelLower', 'tsmLookback', 'tsmEntryTrailingReturn']) {
    if (hint[key] === undefined || hint[key] === null) continue;
    const numericValue = Number(hint[key]);
    if (!Number.isFinite(numericValue)) {
      throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.${key} must be finite when provided (got ${hint[key]})`);
    }
    normalized[key] = numericValue;
  }
  if (tpMode === 'atrMultiple' && normalized.tpAtrMultiple === undefined) {
    throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.tpAtrMultiple is required when tpMode is atrMultiple`);
  }
  const partialExit = normalizeExitHintPartialExit(hint.partialExit, strategyName);
  if (partialExit !== undefined) {
    normalized.partialExit = partialExit;
  }

  if (hint.invalidationConditions !== undefined) {
    if (!Array.isArray(hint.invalidationConditions)) {
      throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.invalidationConditions must be an array when provided`);
    }
    for (const condition of hint.invalidationConditions) {
      if (typeof condition !== 'string' || condition.trim() === '') {
        throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.invalidationConditions entries must be non-empty strings`);
      }
    }
    normalized.invalidationConditions = [...hint.invalidationConditions];
  }
  if (hint.rsiExitLong !== undefined) {
    const rsiExitLong = Number(hint.rsiExitLong);
    if (!Number.isFinite(rsiExitLong) || rsiExitLong < 1 || rsiExitLong > 99) {
      throw new Error(`[EXIT-HINT] ${strategyName}.exitContractHint.rsiExitLong must be between 1 and 99 when provided (got ${hint.rsiExitLong})`);
    }
    normalized.rsiExitLong = rsiExitLong;
  }

  return normalized;
}

class StrategyOrchestrator {
  constructor(config = {}) {
    this.strategyDiagnostics = ConfigLoader.get('observability.strategyDiagnostics') === true;
    // Minimum confidence a single strategy needs to fire a trade
    // This is PER-STRATEGY, not aggregate — much more meaningful
    // TUNE 2026-02-27: Raised from 0.25 to filter garbage signals

    this.mtfBaseTimeframe = typeof config.mtfBaseTimeframe === 'string' && config.mtfBaseTimeframe.trim()
      ? config.mtfBaseTimeframe.trim()
      : null;

    // Strategy definitions — each has an evaluate function
    // These are pluggable: add/remove strategies by editing this array
    this.strategies = [];
    this.symbolStrategyModules = new Map();

    // Opening Range Breakout stateful strategy instance
    // MUST be initialized BEFORE _registerBuiltinStrategies() so closure captures it
    this.openingRangeBreakoutEntryConfigProvider = () => ConfigLoader.get('strategies.OpeningRangeBreakout');
    this.openingRangeBreakoutExitConfigProvider = () => ConfigLoader.get('exitContracts.OpeningRangeBreakout');
    this.orbStrategy = new OpeningRangeBreakout(
      this.openingRangeBreakoutEntryConfigProvider,
      this.openingRangeBreakoutExitConfigProvider
    );

    // FIX 2026-03-19: Self-contained signal modules
    // Each strategy owns its signal computation — no ctx.extras handoff
    this.emaCrossoverConfigProvider = getEmaCrossoverConfig;
    this.emaCrossoverModule = new EMASMACrossoverSignal(
      this.emaCrossoverConfigProvider(),
      this.emaCrossoverConfigProvider
    );
    this.maDynamicSRModule = new MADynamicSR(
      ConfigLoader.get('strategies.MADynamicSR'),
      () => ConfigLoader.get('strategies.MADynamicSR')
    );
    this.liquiditySweepConfigProvider = () => ({
      ...ConfigLoader.get('strategies.LiquiditySweep'),
      verbose: ConfigLoader.get('observability.backtestVerbose') === true,
    });
    this.liquiditySweepModule = new LiquiditySweepDetector(this.liquiditySweepConfigProvider(), this.liquiditySweepConfigProvider, TIMEFRAME_MS[this.mtfBaseTimeframe]);
    this.breakAndRetestConfigProvider = () => ConfigLoader.get('strategies.BreakRetest');
    this.breakAndRetestExitConfigProvider = () => ConfigLoader.get('exitContracts.BreakRetest');
    this.breakAndRetestModule = new BreakAndRetest(this.breakAndRetestConfigProvider, this.breakAndRetestExitConfigProvider);
    const NoWickImbalance = require('../modules/NoWickImbalance');
    const noWickConfig = ConfigLoader.get('strategies.NoWickImbalance');
    const noWickExitConfig = () => ConfigLoader.get('exitContracts.NoWickImbalance');
    this.noWickModule = new NoWickImbalance(
      noWickConfig,
      () => Number(ConfigLoader.get('strategies.NoWickImbalance.confidence')),
      () => ConfigLoader.get('strategies.NoWickImbalance'),
      noWickExitConfig
    );
    this.mtfAdapter = new MultiTimeframeAdapter(this._buildMtfAdapterConfig());
    this.ogzTpoConfigProvider = () => ConfigLoader.get('strategies.OGZTPO');
    this.tpoIntegration = new OgzTpoIntegration(this.ogzTpoConfigProvider);
    this.smartMoneySweepConfigProvider = () => ({ ...ConfigLoader.get('strategies.SmartMoneySweep'), debug: ConfigLoader.get('observability.smartMoneyDebug') === true });
    this.smartMoneySweepModule = new SmartMoneySweep(this.smartMoneySweepConfigProvider);
    this.donchianEntryConfigProvider = () => ConfigLoader.get('strategies.DonchianBreakout');
    this.donchianExitConfigProvider = () => ConfigLoader.get('exitContracts.DonchianBreakout');
    this.donchianBreakoutModule = new DonchianBreakout(
      this.donchianEntryConfigProvider(), this.donchianExitConfigProvider()
    );
    // Solo strategy mode is resolved by ConfigLoader as strategies.soloFilter.
    const soloFilter = ConfigLoader.get('strategies.soloFilter');
    this.soloStrategies = Array.isArray(soloFilter) && soloFilter.length > 0
      ? soloFilter.map(s => String(s).trim().toLowerCase()).filter(Boolean)
      : null;
    if (this.soloStrategies) {
      console.log(`[StrategyOrchestrator] SOLO MODE: Only ${this.soloStrategies.join(', ')} enabled`);
    }

    // Stats tracking
    this.lastEvaluation = null;
    this.evalCount = 0;
    this.mtfEvaluationCache = null;
    this.currentEvaluationUnavailableStrategies = null;

    // DIAGNOSTIC FUNNELS - track where signals die (MUST be before _registerBuiltinStrategies)
    this.diagFunnel = {
      EMASMACrossover: {
        evaluated: 0,
        moduleNonNull: 0,
        nonNeutral: 0,
        passedConf: 0,
        traded: 0,
        crossesDetected: 0,
        eventsFresh: 0,
        filtersComputed: 0,
        velocityFired: 0,
        elasticityFired: 0,
        decayFired: 0,
        votesEmitted: 0,
      },
      MADynamicSR: { evaluated: 0, moduleNonNull: 0, nonNeutral: 0, passedConf: 0, traded: 0 },
      RSI: { evaluated: 0, moduleNonNull: 0, nonNeutral: 0, passedConf: 0, traded: 0 },
      LiquiditySweep: { evaluated: 0, moduleNonNull: 0, nonNeutral: 0, passedConf: 0, traded: 0 },
      OGZTPO: { evaluated: 0, moduleNonNull: 0, nonNeutral: 0, passedConf: 0, traded: 0 },
      SmartMoneySweep: { evaluated: 0, moduleNonNull: 0, nonNeutral: 0, passedConf: 0, traded: 0 },
    };

    // Register built-in strategies (uses diagFunnel, so must come after)
    this._registerBuiltinStrategies();
  }

  get minStrategyConfidence() {
    return ConfigLoader.get('confidence.minStrategyConfidence');
  }

  _buildMtfAdapterConfig() {
    const serviceConfig = ConfigLoader.get('orchestrator.mtfConfluenceService');
    return {
      ...(this.mtfBaseTimeframe ? { baseTimeframe: this.mtfBaseTimeframe } : {}),
      activeTimeframes: ConfigLoader.get('orchestrator.mtfTimeframes'),
      minReadyTimeframes: serviceConfig.minReadyTimeframes,
      weights: serviceConfig.weights,
      maxCandlesByTimeframe: ConfigLoader.get('internals.multiTimeframe.maxCandlesByTimeframe'),
    };
  }

  _getSymbolStrategyModule(strategyName, symbol, timeframe, fallbackModule, factory) {
    if (typeof symbol !== 'string' || !symbol) return fallbackModule;
    if (typeof factory !== 'function') {
      throw new Error(`[STRATEGY-SCOPE] ${strategyName} requires a module factory for symbol-scoped state`);
    }

    const canonicalSymbol = symbol.toUpperCase();
    if (!this.symbolStrategyModules.has(strategyName)) {
      this.symbolStrategyModules.set(strategyName, new Map());
    }
    const bySymbol = this.symbolStrategyModules.get(strategyName);
    if (!bySymbol.has(canonicalSymbol)) {
      bySymbol.set(canonicalSymbol, new Map());
    }
    const byTimeframe = bySymbol.get(canonicalSymbol);
    if (!byTimeframe.has(timeframe)) {
      const module = factory();
      byTimeframe.set(timeframe, module);
    }
    return byTimeframe.get(timeframe);
  }

  _resolveStrategyStateSymbol(ctx, latestCandle = null) {
    const candidates = [
      ctx?.extras?.symbol,
      ctx?.symbol,
      latestCandle?.symbol,
      latestCandle?.asset,
      latestCandle?.ticker,
    ];

    for (const candidate of candidates) {
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim();
      }
    }
    return null;
  }

  _getMtfConfluenceAdapter(symbol) {
    return this._getSymbolStrategyModule(
      'MtfConfluenceService',
      symbol,
      null,
      this.mtfAdapter,
      () => new MultiTimeframeAdapter(this._buildMtfAdapterConfig())
    );
  }

  ingestMarketCandle(symbol, candle) {
    const scopedMtfAdapter = this._getMtfConfluenceAdapter(symbol);
    scopedMtfAdapter.ingestCandle(candle, candle.timeframe);
    this.mtfEvaluationCache = null;
    return scopedMtfAdapter;
  }

  captureDecisionMtf(symbol, closedCandle) {
    return this._getMtfConfluenceAdapter(symbol).captureDecisionSnapshot(closedCandle);
  }

  getHistoryRequirements(timeframe) {
    return this.strategies.some(strategy => strategy.name === 'SmartMoneySweep')
      ? [this.smartMoneySweepModule.getHistoryRequirement(timeframe)] : [];
  }

  describeStrategyHistory(candle, history) {
    return this.strategies.some(strategy => strategy.name === 'SmartMoneySweep')
      ? [this.smartMoneySweepModule.describeHistory(candle, history)] : [];
  }

  _getMtfConfluenceForEvaluation(ctx) {
    if (this.mtfEvaluationCache && this.mtfEvaluationCache.evalCount === this.evalCount) {
      return this.mtfEvaluationCache.confluence;
    }
    const input = ctx.extras.mtf;
    const timeframeAbsence = this._recordLatestCandleTimeframeAbsence(ctx);
    const unavailableReason = timeframeAbsence ? 'mtf_missing_candle_timeframe'
      : ctx.priceHistory.length < ConfigLoader.get('orchestrator.minCandlesMTF') ? 'insufficient_candles' : null;
    const confluence = unavailableReason ? null : input.confluence;
    this.mtfEvaluationCache = {
      evalCount: this.evalCount,
      confluence,
      input,
      snapshot: confluence
        ? this._buildMtfConfluenceSnapshot(confluence)
        : this._buildMtfUnavailableSnapshot(unavailableReason),
    };
    return confluence;
  }

  _getMtfIndicatorsForEvaluation(ctx, timeframe) {
    this._getMtfConfluenceForEvaluation(ctx);
    return this.mtfEvaluationCache.input.indicators[timeframe] ?? null;
  }

  _getMtfCandlesForEvaluation(ctx, timeframe) {
    this._getMtfConfluenceForEvaluation(ctx);
    return this.mtfEvaluationCache.input.candles[timeframe] ?? [];
  }

  _buildMtfUnavailableSnapshot(reason = null) {
    return deepFreezePlain({
      source: 'StrategyOrchestrator.mtfConfluence',
      available: false,
      unavailableReason: reason || 'unavailable',
      direction: 'neutral',
      confluenceScore: null,
      confidence: null,
      readyTimeframes: [],
      totalTimeframes: null,
      shouldTrade: null,
      overallBias: null,
    });
  }

  _buildMtfConfluenceSnapshot(confluence) {
    if (!confluence || typeof confluence !== 'object') {
      return this._buildMtfUnavailableSnapshot('invalid_confluence');
    }
    const score = firstFiniteNumber(confluence.confluenceScore, confluence.score);
    const readyTimeframes = Array.isArray(confluence.readyTimeframes)
      ? confluence.readyTimeframes.slice()
      : Array.isArray(confluence.timeframes)
        ? confluence.timeframes.slice()
        : [];
    const direction = confluence.direction || 'neutral';
    const available = typeof confluence.available === 'boolean'
      ? confluence.available
      : direction !== 'neutral' || (score != null && score !== 0) || readyTimeframes.length > 0;

    return deepFreezePlain({
      source: 'StrategyOrchestrator.mtfConfluence',
      available,
      unavailableReason: available
        ? null
        : (Array.isArray(confluence.reasoning) && confluence.reasoning.length > 0
          ? confluence.reasoning[0]
          : 'no_ready_timeframes'),
      direction,
      confluenceScore: score == null ? null : score,
      confidence: firstFiniteNumber(confluence.confidence, score == null ? null : Math.abs(score)),
      readyTimeframes,
      totalTimeframes: Number.isInteger(confluence.totalTimeframes) && confluence.totalTimeframes >= 0
        ? confluence.totalTimeframes
        : null,
      shouldTrade: typeof confluence.shouldTrade === 'boolean' ? confluence.shouldTrade : null,
      overallBias: typeof confluence.overallBias === 'string' ? confluence.overallBias : null,
    });
  }

  _getCachedMtfConfluenceSnapshot() {
    if (!this.mtfEvaluationCache || this.mtfEvaluationCache.evalCount !== this.evalCount) {
      return null;
    }
    return this.mtfEvaluationCache.snapshot || null;
  }

  _recordLatestCandleTimeframeAbsence(ctx) {
    const candles = ctx?.priceHistory;
    if (!Array.isArray(candles) || candles.length === 0) {
      return null;
    }
    const latestCandle = candles[candles.length - 1];
    if (latestCandle && typeof latestCandle.timeframe === 'string' && latestCandle.timeframe.trim()) {
      return null;
    }
    return this._recordStrategyUnavailable({
      strategyName: 'MultiTimeframe',
      source: 'mtf_confluence.latestCandle',
      reason: 'mtf_missing_candle_timeframe',
      error: new Error('latest candle missing timeframe'),
      ctx,
    });
  }

  _recordStrategyUnavailable({
    strategyName,
    source,
    reason,
    error = null,
    ctx = null,
    timeframe = null,
    configurationIssues = null,
    history = null,
  }) {
    const message = error ? errorMessage(error) : null;
    const record = {
      strategyName: strategyName || 'unknown_strategy',
      status: 'unavailable',
      code: STRATEGY_UNAVAILABLE,
      reason,
      source,
      errorMessage: message,
      symbol: ctx?.extras?.symbol || ctx?.symbol || null,
      timeframe: timeframe || ctx?.extras?.timeframe || null,
      evalCount: this.evalCount,
      ...(configurationIssues ? { configurationIssues, manualReconciliationRequired: true } : {}),
      ...(history ? { history } : {}),
    };
    const sink = Array.isArray(this.currentEvaluationUnavailableStrategies)
      ? this.currentEvaluationUnavailableStrategies
      : null;
    if (sink) {
      const existing = sink.find(item => (
        item.strategyName === record.strategyName &&
        item.source === record.source &&
        item.reason === record.reason &&
        item.errorMessage === record.errorMessage
      ));
      if (existing) {
        return existing;
      }
      sink.push(record);
    }
    console.error(`[StrategyOrchestrator] STRATEGY_UNAVAILABLE strategy=${record.strategyName} source=${source} reason=${reason}${message ? ` error=${message}` : ''}`);
    emitTrace({}, 'STRATEGY_UNAVAILABLE', {
      traceId: createTraceId('strategy_unavailable'),
      ...record,
    });
    return record;
  }

  _shouldObserveMtfConfluence() {
    const booster = ConfigLoader.get('orchestrator.mtfConfluenceBooster');
    const strategyMtf = ConfigLoader.get('orchestrator.strategyMtfConfluence');
    return booster.enabled === true || strategyMtf.enabled === true;
  }

  _applyMtfConfluenceBooster(results, ctx) {
    const config = ConfigLoader.get('orchestrator.mtfConfluenceBooster');
    if (config.enabled !== true) return false;
    if (results.length === 0) return false;

    const minScore = finiteConfigNumber(config.minScore, 'minScore', 0);
    const minConfidence = finiteConfigNumber(config.minConfidence, 'minConfidence', 0);
    const strengthMultiplier = finiteConfigNumber(config.strengthMultiplier, 'strengthMultiplier', 0);
    const maxMultiplier = finiteConfigNumber(config.maxMultiplier, 'maxMultiplier', 1);
    const conflictMultiplier = finiteConfigNumber(config.conflictMultiplier, 'conflictMultiplier', 0);
    const penalizeConflicts = config.penalizeConflicts !== false;
    const confluence = this._getMtfConfluenceForEvaluation(ctx);
    const signedScore = firstFiniteNumber(confluence?.confluenceScore, confluence?.score);
    if (signedScore == null || signedScore === 0) return false;

    const scoreMagnitude = Math.abs(signedScore);
    const confidence = firstFiniteNumber(confluence?.confidence, scoreMagnitude);
    if (scoreMagnitude < minScore || confidence < minConfidence) return false;

    const mtfDirection = signedScore > 0 ? 'buy' : 'sell';
    const stats = getMtfConfluenceStats();
    stats.boosterEvaluations += 1;
    let changed = false;
    for (const result of results) {
      const strategyConfig = ConfigLoader.get(`strategies.${result.strategyName}`);
      const strategyBoost = strategyConfig.confluenceBoost;
      if (strategyBoost.enabled !== true) continue;
      stats.candidatesSeen += 1;

      const aligned = result.direction === mtfDirection;
      const strategyWeight = finiteConfigNumber(strategyBoost.weight, `${result.strategyName}.confluenceBoost.weight`, 0);
      const multiplier = aligned
        ? Math.min(maxMultiplier, 1 + (scoreMagnitude * strengthMultiplier * strategyWeight))
        : (penalizeConflicts ? conflictMultiplier : 1);

      if (multiplier === 1) continue;
      const previousRankingScore = result.rankingScore;
      const boostedScore = previousRankingScore * multiplier;
      const conflictFloor = previousRankingScore >= this.minStrategyConfidence
        ? this.minStrategyConfidence
        : 0;
      const floorProtected = !aligned && boostedScore < conflictFloor;
      const cappedScore = aligned
        ? Math.min(boostedScore, Math.max(previousRankingScore, 1))
        : Math.max(boostedScore, conflictFloor);
      if (cappedScore === previousRankingScore) continue;
      recordRankingScoreChange(
        result,
        cappedScore,
        `${result.strategyName}.mtfConfluenceRankingScore`,
        {
          name: 'mtf_confluence_booster',
          type: 'multiplier',
          direction: mtfDirection,
          score: signedScore,
          confidence,
          configuredMultiplier: multiplier,
          aligned,
        }
      );
      result.mtfConfluenceBooster = {
        direction: mtfDirection,
        score: signedScore,
        confidence,
        multiplier: cappedScore / previousRankingScore,
        configuredMultiplier: multiplier,
        strategyWeight,
        aligned,
        floorProtected,
      };
      stats.appliedContributors += 1;
      if (aligned) {
        stats.alignedBoosts += 1;
      } else {
        stats.conflictPenalties += 1;
        if (floorProtected) stats.conflictFloorProtections += 1;
      }
      changed = true;
    }

    if (changed) results.sort((a, b) => b.rankingScore - a.rankingScore);
    return changed;
  }

  _applyStrategyMtfConfluence(result, ctx, strategy) {
    const strategyMtfConfig = ConfigLoader.get('orchestrator.strategyMtfConfluence');
    if (strategyMtfConfig.enabled !== true) {
      return { disabled: true };
    }

    const applyPenalty = (name, multiplier, reason, extra = {}) => {
      const safeMultiplier = Number.isFinite(Number(multiplier)) ? Number(multiplier) : 1;
      const contributor = {
        name,
        type: 'mtf_confluence',
        passed: false,
        reason,
        configuredMultiplier: safeMultiplier,
        ...extra,
      };
      const floor = result.rankingScore >= this.minStrategyConfidence ? this.minStrategyConfidence : 0;
      const nextScore = Math.max(result.rankingScore * safeMultiplier, floor);
      if (nextScore !== result.rankingScore) {
        recordRankingScoreChange(
          result,
          nextScore,
          `${result.strategyName}.${name}`,
          contributor
        );
      } else {
        addDecisionContributor(result, contributor);
      }
      return { adjusted: nextScore !== result.rankingScore };
    };
    const add = (name, amount, extra = {}) => {
      if (!Number.isFinite(amount) || amount === 0) return;
      const nextScore = Math.max(0, Math.min(1, result.rankingScore + amount));
      if (nextScore === result.rankingScore) return;
      recordRankingScoreChange(
        result,
        nextScore,
        `${result.strategyName}.${name}`,
        {
          name,
          type: 'additive',
          amount,
          ...extra,
        }
      );
    };
    const multiply = (name, multiplier, extra = {}) => {
      if (!Number.isFinite(multiplier) || multiplier === 1) return;
      recordRankingScoreChange(
        result,
        result.rankingScore * multiplier,
        `${result.strategyName}.${name}`,
        {
          name,
          type: 'multiplier',
          configuredMultiplier: multiplier,
          ...extra,
        }
      );
    };

    if (typeof strategy.applyMtfConfluence === 'function') {
      strategy.applyMtfConfluence(result, ctx, {
        applyPenalty, add, finiteConfigNumber, isMtfTrendConflicting,
      });
      return { applied: true };
    }

    switch (result.strategyName) {
      case 'EMASMACrossover': {
        const cfg = ConfigLoader.get('orchestrator.emaCrossoverMtf');
        const tf1h = this._getMtfIndicatorsForEvaluation(ctx, '1h');
        const tf4h = this._getMtfIndicatorsForEvaluation(ctx, '4h');
        if (tf1h && isMtfTrendConflicting(tf1h, result.direction)) {
          const multiplier = finiteConfigNumber(cfg.hourlyTrendVetoMultiplier, 'emaCrossoverMtf.hourlyTrendVetoMultiplier', 0);
          addDecisionContributor(result, {
            name: 'ema_mtf_1h_trend_conflict_context',
            type: 'annotation',
            passed: false,
            configuredMultiplier: multiplier,
            timeframe: '1h',
            mtfTrend: tf1h.trend,
            direction: result.direction,
          });
        }
        if (tf4h && isMtfMacdAligned(tf4h, result.direction)) {
          const multiplier = finiteConfigNumber(cfg.fourHourMacdBoostMultiplier, 'emaCrossoverMtf.fourHourMacdBoostMultiplier', 1);
          addDecisionContributor(result, {
            name: 'ema_mtf_4h_macd_alignment_context',
            type: 'annotation',
            configuredMultiplier: multiplier,
            timeframe: '4h',
            direction: result.direction,
            macdBullish: tf4h.macd?.bullish,
          });
        }
        const minTrendStrength = finiteConfigNumber(cfg.freshLongTermCrossoverMinTrendStrength, 'emaCrossoverMtf.freshLongTermCrossoverMinTrendStrength', 0);
        const crossovers = Array.isArray(result.signalData?.crossovers) ? result.signalData.crossovers : [];
        const matchingLongCrosses = crossovers.filter((crossover) => (
          crossover?.pair === 'ema50_200' &&
          ((result.direction === 'buy' && crossover.type === 'golden') ||
            (result.direction === 'sell' && crossover.type === 'death'))
        ));
        if (matchingLongCrosses.length > 0 && (!tf1h || !Number.isFinite(tf1h.trendStrength) || tf1h.trendStrength <= minTrendStrength)) {
          addDecisionContributor(result, {
            name: 'ema_mtf_fresh_50_200_unconfirmed',
            type: 'annotation',
            passed: false,
            timeframe: '1h',
            requiredTrendStrength: minTrendStrength,
            actualTrendStrength: Number.isFinite(tf1h?.trendStrength) ? tf1h.trendStrength : null,
            crossoverCount: matchingLongCrosses.length,
          });
        }
        break;
      }
      case 'MADynamicSR': {
        const cfg = ConfigLoader.get('orchestrator.maDynamicSRMtf');
        const tf1h = this._getMtfIndicatorsForEvaluation(ctx, '1h');
        const tf4h = this._getMtfIndicatorsForEvaluation(ctx, '4h');
        if (cfg.requireHourlyTrendAlign === true && tf1h && isMtfTrendConflicting(tf1h, result.direction)) {
          const multiplier = finiteConfigNumber(cfg.hourlyTrendConflictMultiplier, 'maDynamicSRMtf.hourlyTrendConflictMultiplier', 0);
          applyPenalty('masr_mtf_1h_trend_conflict_penalty', multiplier, 'MADynamicSR 1h trend conflicts with entry direction', {
            timeframe: '1h',
            mtfTrend: tf1h.trend,
            direction: result.direction,
          });
        }
        if (result.timeframe === '1h' && tf4h && isMtfTrendAligned(tf4h, result.direction)) {
          const boost = finiteConfigNumber(cfg.fourHourAlignBoost, 'maDynamicSRMtf.fourHourAlignBoost', 0);
          add('masr_mtf_4h_trend_boost', boost, {
            timeframe: '4h',
            mtfTrend: tf4h.trend,
            direction: result.direction,
          });
        }
        const compressionThreshold = finiteConfigNumber(cfg.compressionBandwidthThreshold, 'maDynamicSRMtf.compressionBandwidthThreshold', 0);
        const bandwidth = tf4h?.bollinger?.bandwidth;
        if (Number.isFinite(bandwidth) && bandwidth < compressionThreshold) {
          addDecisionContributor(result, {
            name: 'masr_mtf_4h_compression_annotation',
            type: 'annotation',
            timeframe: '4h',
            bandwidth,
            threshold: compressionThreshold,
          });
        }
        break;
      }
      case 'OGZTPO': {
        const cfg = ConfigLoader.get('orchestrator.ogzTpoMtf');
        const tf4h = this._getMtfIndicatorsForEvaluation(ctx, '4h');
        if (tf4h && isMtfTrendAligned(tf4h, result.direction)) {
          const multiplier = finiteConfigNumber(cfg.fourHourTrendBoostMultiplier, 'ogzTpoMtf.fourHourTrendBoostMultiplier', 1);
          multiply('ogztpo_mtf_4h_trend_boost', multiplier, {
            timeframe: '4h',
            mtfTrend: tf4h.trend,
            direction: result.direction,
          });
        }
        const tf1h = this._getMtfIndicatorsForEvaluation(ctx, '1h');
        if (tf1h && isMtfMacdAligned(tf1h, result.direction)) {
          const multiplier = finiteConfigNumber(cfg.hourlyMacdAlignBoost, 'ogzTpoMtf.hourlyMacdAlignBoost', 1);
          multiply('ogztpo_mtf_1h_macd_boost', multiplier, {
            timeframe: '1h',
            direction: result.direction,
            macdBullish: tf1h.macd?.bullish,
          });
        }
        const bandwidth = tf4h?.bollinger?.bandwidth;
        const bandwidthThreshold = finiteConfigNumber(cfg.bandwidthThreshold, 'ogzTpoMtf.bandwidthThreshold', 0);
        if (Number.isFinite(bandwidth) && bandwidth > bandwidthThreshold) {
          addDecisionContributor(result, {
            name: 'ogztpo_mtf_4h_volatility_context',
            type: 'annotation',
            timeframe: '4h',
            bandwidth,
            threshold: bandwidthThreshold,
          });
        }
        break;
      }
      default:
        break;
    }

    return { applied: true };
  }

  _evaluateEntryConfirmation(result, ctx, input) {
    const policy = input.policy;
    const decisionInput = ctx.extras.mtf;
    const entryDuration = TIMEFRAME_MS[result.timeframe];
    const checks = policy.timeframes.map(timeframe => {
      const receipt = { timeframe, check: policy.check, status: 'unavailable', values: null,
        candleEndTime: null, reason: null };
      if (!Number.isFinite(entryDuration)) return { ...receipt, reason: 'entry_timeframe_unavailable' };
      if (TIMEFRAME_MS[timeframe] <= entryDuration) {
        return { ...receipt, status: 'not_applicable', reason: 'not_a_higher_timeframe' };
      }
      const frame = decisionInput.indicators[timeframe];
      const candles = decisionInput.candles[timeframe];
      receipt.candleEndTime = candles?.length ? candles[candles.length - 1].etime : null;
      if (!frame) return { ...receipt, reason: 'higher_frame_indicators_unavailable' };
      let confirmed;
      if (policy.check === 'trend_alignment') {
        if (!Number.isFinite(frame.smaFast) || !Number.isFinite(frame.smaSlow)) {
          return { ...receipt, reason: 'higher_frame_moving_averages_unavailable' };
        }
        receipt.values = { smaFast: frame.smaFast, smaSlow: frame.smaSlow };
        confirmed = result.direction === 'buy' ? frame.smaFast > frame.smaSlow : frame.smaFast < frame.smaSlow;
      } else if (policy.check === 'macd_alignment') {
        if (!Number.isFinite(frame.macd?.macdLine)) return { ...receipt, reason: 'higher_frame_macd_unavailable' };
        receipt.values = { macdLine: frame.macd.macdLine };
        confirmed = result.direction === 'buy' ? frame.macd.macdLine > 0 : frame.macd.macdLine < 0;
      } else if (policy.check === 'rsi_extreme') {
        if (!Number.isFinite(frame.rsi)) return { ...receipt, reason: 'higher_frame_rsi_unavailable' };
        receipt.values = { rsi: frame.rsi, threshold: result.direction === 'buy' ? policy.rsiBuyMax : policy.rsiSellMin };
        confirmed = result.direction === 'buy' ? frame.rsi <= policy.rsiBuyMax : frame.rsi >= policy.rsiSellMin;
      }
      return { ...receipt, status: confirmed ? 'confirmed' : 'not_confirmed' };
    });
    const confirmedCount = checks.filter(check => check.status === 'confirmed').length;
    const unavailableCount = checks.filter(check => check.status === 'unavailable').length;
    const eligible = Number.isFinite(entryDuration) && confirmedCount >= policy.minimumConfirmations;
    const receipt = {
      owner: result.strategyName, configurationPath: input.path, policy: structuredClone(policy),
      entryTimeframe: result.timeframe, direction: result.direction,
      decisionCandleEndTime: decisionInput.candleEndTime, checks, confirmedCount, unavailableCount,
      eligible, reason: !Number.isFinite(entryDuration) ? 'entry_timeframe_unavailable'
        : eligible ? (policy.minimumConfirmations === 0 ? 'no_additional_confirmation_required' : 'required_confirmations_met')
          : 'required_confirmations_not_met',
      scoreBonus: confirmedCount * policy.scoreBonusPerConfirmation,
      sizingMultiplier: policy.baseSizeMultiplier + confirmedCount * policy.sizeBonusPerConfirmation,
    };
    result.entryConfirmation = deepFreezePlain(receipt);
    result.decisionAttribution.entryConfirmation = receipt;
    recordRankingScoreChange(result, result.rankingScore + receipt.scoreBonus,
      `${result.strategyName}.entryConfirmation`, {
        name: 'strategy_entry_confirmation', type: 'additive', amount: receipt.scoreBonus,
        configurationPath: input.path, confirmedCount, unavailableCount, passed: eligible,
      });
    return receipt;
  }

  /**
   * Print diagnostic funnel at end of backtest
   */
  printDiagnosticFunnel() {
    console.log('\n═══════════════════════════════════════════════════════════════');
    console.log('  STRATEGY DIAGNOSTIC FUNNEL - Where Signals Die');
    console.log('═══════════════════════════════════════════════════════════════');
    for (const [name, f] of Object.entries(this.diagFunnel)) {
      if (f.evaluated === 0) continue;
      const pctNonNull = f.evaluated > 0 ? (f.moduleNonNull / f.evaluated * 100).toFixed(2) : 0;
      const pctNonNeutral = f.moduleNonNull > 0 ? (f.nonNeutral / f.moduleNonNull * 100).toFixed(2) : 0;
      const pctConf = f.nonNeutral > 0 ? (f.passedConf / f.nonNeutral * 100).toFixed(2) : 0;
      console.log(`\n  ${name}:`);
      console.log(`    Candles evaluated:     ${f.evaluated}`);
      console.log(`    Module returned value: ${f.moduleNonNull} (${pctNonNull}%)`);
      console.log(`    Non-neutral direction: ${f.nonNeutral} (${pctNonNeutral}% of above)`);
      console.log(`    Passed confidence:     ${f.passedConf} (${pctConf}% of above)`);
      console.log(`    Actually traded:       ${f.traded}`);
    }
    console.log('\n═══════════════════════════════════════════════════════════════\n');
  }

  _logNoSignalSummary(ctx, noSignalStrategies, thrownStrategies) {
    const verbose = this.strategyDiagnostics;
    const shouldLog = verbose || this.evalCount <= 3 || this.evalCount % 25 === 0;
    if (!shouldLog) return;

    const candles = Array.isArray(ctx.priceHistory) ? ctx.priceHistory.length : 0;
    const patterns = Array.isArray(ctx.patterns) ? ctx.patterns.length : 0;
    const rsi = Number.isFinite(ctx.indicators?.rsi) ? ctx.indicators.rsi.toFixed(1) : 'n/a';
    const trend = ctx.indicators?.trend || 'n/a';
    const regime = ctx.regime?.currentRegime || 'n/a';
    const minStrategyPct = (this.minStrategyConfidence * 100).toFixed(0);
    const nullList = noSignalStrategies.slice(0, 12).join(',');
    const thrownList = thrownStrategies.slice(0, 5).join(',');

    console.log(
      `[ORCH][NO_SIGNAL] eval=${this.evalCount} candles=${candles} patterns=${patterns} rsi=${rsi} trend=${trend} regime=${regime} minStrategy=${minStrategyPct}% returnedNull=${noSignalStrategies.length}/${this.strategies.length}${nullList ? ` nullStrategies=${nullList}` : ''}${thrownList ? ` thrown=${thrownList}` : ''}`
    );
  }

  /**
   * Register the built-in strategies that map to existing modules.
   * Each strategy has:
   *   - name: identifier (matches ExitContractManager DEFAULT_CONTRACTS keys)
   *   - evaluate(ctx): returns an entry candidate or a directionless evaluation record
   */
  _registerBuiltinStrategies() {
    // Helper: check if strategy should be registered (respects strategies.soloFilter)
    const shouldRegister = (name) => {
      if (!this.soloStrategies) return true;  // No filter — register all
      return this.soloStrategies.includes(name.toLowerCase());
    };
    // ─── 1. EMA/SMA Crossover Strategy ───
    // FIX 2026-03-19: Self-contained — computes crossovers internally from raw candles
    const emaCrossoverModule = this.emaCrossoverModule;
    const diagEMA = this.diagFunnel.EMASMACrossover;
    if (shouldRegister('EMASMACrossover')) this.strategies.push({
      name: 'EMASMACrossover',
      evaluate: (ctx) => {
        diagEMA.evaluated++;
        // Self-contained: compute signal from raw candle data
        const candles = ctx.priceHistory;
        if (!candles || candles.length < ConfigLoader.get('orchestrator.minCandlesEMA')) return { evaluation: {
          status: 'no_signal', reason: `EMA crossover needs ${ConfigLoader.get('orchestrator.minCandlesEMA')} candles`,
        } };

        const latestCandle = candles[candles.length - 1];
        const scopedEmaCrossover = this._getSymbolStrategyModule(
          'EMASMACrossover',
          ctx.extras?.symbol,
          ctx.extras?.timeframe,
          emaCrossoverModule,
          () => new EMASMACrossoverSignal(
            this.emaCrossoverConfigProvider(),
            this.emaCrossoverConfigProvider
          )
        );
        if (ctx.entriesEnabled === false) {
          scopedEmaCrossover.observe(latestCandle, candles);
          return null;
        }
        const sig = scopedEmaCrossover.update(latestCandle, candles);
        if (sig) diagEMA.moduleNonNull++;
        if (sig?.diagnostics) {
          for (const key of ['crossesDetected', 'eventsFresh', 'filtersComputed', 'velocityFired', 'elasticityFired', 'decayFired', 'votesEmitted']) {
            diagEMA[key] = (diagEMA[key] || 0) + (Number(sig.diagnostics[key]) || 0);
          }
        }

        // DIAGNOSTIC: Log signal computation
        if (this.strategyDiagnostics && sig && sig.direction !== 'neutral') {
          console.log(`[DIAG] EMACrossover computed: dir=${sig.direction} conf=${(sig.confidence||0).toFixed(2)}`);
        }
        if (!sig || sig.direction === 'neutral' || !sig.direction) return { evaluation: {
          status: 'no_signal', reason: sig?.reason || null,
        } };
        const crossoverCount = Array.isArray(sig.crossovers) ? sig.crossovers.length : 0;
        const signalBasis = crossoverCount > 0 ? 'fresh_crossover' : 'ma_alignment';
        const basisLabel = signalBasis === 'fresh_crossover' ? 'Crossover' : 'Alignment';
        const triggerDetail = signalBasis === 'fresh_crossover'
          ? `${crossoverCount} fresh cross${crossoverCount === 1 ? '' : 'es'}`
          : 'no fresh crosses';
        diagEMA.nonNeutral++;
        let conf = Number.isFinite(Number(sig.confidence)) ? Number(sig.confidence) : 0;
        if (conf < this.minStrategyConfidence) return { evaluation: {
          status: 'rejected', direction: sig.direction, confidence: conf,
          rejectedBy: 'strategy_confidence_threshold',
          reason: `Base confidence ${(conf * 100).toFixed(1)}% below configured strategy minimum ${(this.minStrategyConfidence * 100).toFixed(1)}%`,
        } };
        diagEMA.passedConf++;

        // Fib level boost: if price is bouncing at a fib level, this is a stronger setup
        const fib = ctx.extras?.nearestFibLevel;
        let fibBoost = '';
        if (fib && fib.distance < ConfigLoader.get('orchestrator.fibDistanceEMA')) {
          // Price is within fib distance — boost confidence
          const boost = fib.isGoldenZone ? ConfigLoader.get('orchestrator.fibBoostGolden') : ConfigLoader.get('orchestrator.fibBoostNormal');
          conf = Math.min(1.0, conf + boost);
          fibBoost = ` + Fib ${(fib.level * 100).toFixed(1)}% (${fib.isGoldenZone ? 'GOLDEN ZONE' : 'near level'})`;
        }

        return {
          direction: sig.direction,
          confidence: conf,
          reason: `EMA/SMA ${basisLabel} ${sig.direction} (${triggerDetail})${fibBoost}`,
          signalData: { ...sig, signalBasis, crossoverCount }
        };
      }
    });

    // ─── 2. MA Dynamic S/R Strategy ───
    // FIX 2026-03-19: Self-contained — computes S/R levels internally from raw candles
    const maDynamicSRModule = this.maDynamicSRModule;
    const diagMASR = this.diagFunnel.MADynamicSR;
    if (shouldRegister('MADynamicSR')) this.strategies.push({
      name: 'MADynamicSR',
      evaluate: (ctx) => {
        diagMASR.evaluated++;
        // Self-contained: compute signal from raw candle data
        const candles = ctx.priceHistory;
        if (!candles || candles.length < ConfigLoader.get('orchestrator.minCandlesMASR')) return { evaluation: {
          status: 'no_signal', reason: `MA Dynamic S/R needs ${ConfigLoader.get('orchestrator.minCandlesMASR')} candles`,
        } };

        const latestCandle = candles[candles.length - 1];
        const scopedMaDynamicSR = this._getSymbolStrategyModule(
          'MADynamicSR',
          ctx.extras?.symbol,
          ctx.extras?.timeframe,
          maDynamicSRModule,
          () => new MADynamicSR(
            ConfigLoader.get('strategies.MADynamicSR'),
            () => ConfigLoader.get('strategies.MADynamicSR')
          )
        );
        if (ctx.entriesEnabled === false) {
          scopedMaDynamicSR.observe(latestCandle, candles, ConfigLoader.get('orchestrator.minCandlesMASR'));
          return null;
        }
        const sig = scopedMaDynamicSR.update(latestCandle, candles, ConfigLoader.get('orchestrator.minCandlesMASR'));
        if (sig && sig.direction) diagMASR.moduleNonNull++;

        // DIAGNOSTIC: Log signal computation
        if (this.strategyDiagnostics && sig && sig.direction !== 'neutral') {
          console.log(`[DIAG] MADynamicSR computed: dir=${sig.direction} conf=${(sig.confidence||0).toFixed(2)}`);
        }
        if (!sig || sig.direction === 'neutral' || !sig.direction) return { evaluation: {
          status: 'no_signal', reason: sig?.reason || null,
        } };
        diagMASR.nonNeutral++;
        let conf = sig.confidence || 0;
        if (conf < this.minStrategyConfidence) return { evaluation: {
          status: 'rejected', direction: sig.direction, confidence: conf,
          rejectedBy: 'strategy_confidence_threshold',
          reason: `Base confidence ${(conf * 100).toFixed(1)}% below configured strategy minimum ${(this.minStrategyConfidence * 100).toFixed(1)}%`,
        } };
        diagMASR.passedConf++;

        // MADynamicSR handles extension detection internally (slope detection, first-touch skip)
        const price = candles.length > 0 ? candles[candles.length - 1]?.c : null;

        // Fib level boost: bounce at MA + fib level = very strong S/R
        const fib = ctx.extras?.nearestFibLevel;
        let fibBoost = '';
        if (fib && fib.distance < ConfigLoader.get('orchestrator.fibDistanceMASR')) {
          const boost = fib.isGoldenZone ? ConfigLoader.get('orchestrator.fibBoostGolden') : ConfigLoader.get('orchestrator.fibBoostNormal');
          conf = Math.min(1.0, conf + boost);
          fibBoost = ` + Fib ${(fib.level * 100).toFixed(1)}%${fib.isGoldenZone ? ' GOLDEN' : ''}`;
        }

        // FIX 2026-03-20: sl/tp extraction removed - exit contracts handle exits now

        return {
          direction: sig.direction,
          confidence: conf,
          reason: sig.reason || `MA Dynamic S/R ${sig.direction} (level touch)${fibBoost}`,
          signalData: sig,
          // FIX 2026-03-20: Removed overrideLevels - let exit contracts handle SL/TP
        };
      }
    });

    // ─── 3. Liquidity Sweep Strategy ───
    // The strategy owns sweep state and consumes captured native daily history.
    const liquiditySweepModule = this.liquiditySweepModule;
    if (shouldRegister('LiquiditySweep')) this.strategies.push({
      name: 'LiquiditySweep',
      evaluate: (ctx) => {
        // Entry bars drive session phases; native daily bars supply ATR and prior levels.
        const candles = ctx.priceHistory;
        if (!candles || candles.length < ConfigLoader.get('orchestrator.minCandlesSweep')) {
          if (this.strategyDiagnostics) console.log(`[DIAG] LiquiditySweep: NOT ENOUGH CANDLES (${candles?.length || 0} < ${ConfigLoader.get('orchestrator.minCandlesSweep')})`);
          return { evaluation: {
            status: 'no_signal', reason: `Liquidity sweep needs ${ConfigLoader.get('orchestrator.minCandlesSweep')} candles`,
          } };
        }

        const latestCandle = candles[candles.length - 1];
        const scopedLiquiditySweep = this._getSymbolStrategyModule(
          'LiquiditySweep',
          ctx.extras?.symbol,
          ctx.extras?.timeframe,
          liquiditySweepModule,
          () => new LiquiditySweepDetector(this.liquiditySweepConfigProvider(), this.liquiditySweepConfigProvider, TIMEFRAME_MS[ctx.extras?.timeframe])
        );
        const dailyCandles = ctx.extras.mtf.candles['1d'];
        if (ctx.entriesEnabled === false) {
          scopedLiquiditySweep.observe(latestCandle, candles, dailyCandles, ConfigLoader.get('orchestrator.minCandlesSweep'));
          return null;
        }
        const sig = scopedLiquiditySweep.feedCandle(latestCandle, candles, dailyCandles, ConfigLoader.get('orchestrator.minCandlesSweep'));

        // DIAGNOSTIC: Log every call to see why no signals
        if (this.strategyDiagnostics) {
          console.log(`[DIAG] LiquiditySweep: called, sig=${sig ? JSON.stringify({hasSignal: sig.hasSignal, direction: sig.direction, confidence: sig.confidence}) : 'null'}`);
        }
        if (!sig || !sig.hasSignal) return { evaluation: {
          status: 'no_signal', reason: sig?.reason || null,
        } };
        if (typeof scopedLiquiditySweep.consumeSignal === 'function') {
          scopedLiquiditySweep.consumeSignal();
        }
        if (!sig.direction || sig.direction === 'neutral') return null;
        let conf = sig.confidence || 0;
        if (conf < this.minStrategyConfidence) return { evaluation: {
          status: 'rejected', direction: sig.direction, confidence: conf,
          rejectedBy: 'strategy_confidence_threshold',
          reason: `Base confidence ${(conf * 100).toFixed(1)}% below configured strategy minimum ${(this.minStrategyConfidence * 100).toFixed(1)}%`,
        } };

        // Fib level boost: sweep reversal at a fib level = institutional level
        const fib = ctx.extras?.nearestFibLevel;
        let fibBoost = '';
        if (fib && fib.distance < ConfigLoader.get('orchestrator.fibDistanceSweep')) {
          const boost = fib.isGoldenZone ? ConfigLoader.get('orchestrator.fibBoostGolden') : ConfigLoader.get('orchestrator.fibBoostNormal');
          conf = Math.min(1.0, conf + boost);
          fibBoost = ` @ Fib ${(fib.level * 100).toFixed(1)}%${fib.isGoldenZone ? ' GOLDEN' : ''}`;
        }

        return {
          direction: sig.direction,
          confidence: conf,
          reason: `Liquidity Sweep ${sig.direction} (${sig.sweepType || 'institutional'})${fibBoost}`,
          signalData: sig,
          orderTypeHint: sig.orderTypeHint,
          limitPrice: sig.limitPrice,
          entryTiming: sig.entryTiming,
          // Producer only exposes overrideLevels when entry-relative geometry is valid.
          overrideLevels: sig.overrideLevels || null
        };
      }
    });

    // ─── 4. Break & Retest Strategy (Desi Trades) ───
    // 2026-05-04: Migrated to self-contained pattern (was return-null disabled
    // since 2026-02-23). Calls BreakAndRetest.update() inline like LiquiditySweep.
    if (shouldRegister('BreakRetest')) {
      const breakAndRetestModule = this.breakAndRetestModule;
      this.strategies.push({
        name: 'BreakRetest',
        evaluate: (ctx) => {
          const candles = ctx.priceHistory;
          if (!candles || candles.length === 0) return { evaluation: {
            status: 'no_signal', reason: 'Break and retest has no entry candle to evaluate',
          } };
          const latestCandle = candles[candles.length - 1];
          const scopedBreakAndRetest = this._getSymbolStrategyModule(
            'BreakRetest',
            ctx.extras?.symbol,
            ctx.extras?.timeframe,
            breakAndRetestModule,
            () => new BreakAndRetest(this.breakAndRetestConfigProvider, this.breakAndRetestExitConfigProvider)
          );
          if (ctx.entriesEnabled === false) {
            scopedBreakAndRetest.observe(latestCandle, candles);
            return null;
          }
          const sig = scopedBreakAndRetest.update(latestCandle, candles);
          if (!sig || !sig.direction || sig.direction === 'neutral') return { evaluation: {
            status: 'no_signal', reason: sig?.reason || null,
          } };
          let conf = sig.confidence || 0;
          if (conf < this.minStrategyConfidence) return { evaluation: {
            status: 'rejected', direction: sig.direction, confidence: conf,
            rejectedBy: 'strategy_confidence_threshold',
            reason: `Base confidence ${(conf * 100).toFixed(1)}% below configured strategy minimum ${(this.minStrategyConfidence * 100).toFixed(1)}%`,
          } };
          const fib = ctx.extras?.nearestFibLevel;
          let fibBoost = '';
          const breakAndRetestConfig = this.breakAndRetestConfigProvider();
          if (fib && fib.distance < breakAndRetestConfig.fibDistance) {
            const boost = fib.isGoldenZone
              ? breakAndRetestConfig.fibBoostGolden
              : breakAndRetestConfig.fibBoostNormal;
            conf = Math.min(1.0, conf + boost);
            fibBoost = ` @ Fib ${(fib.level * 100).toFixed(1)}%${fib.isGoldenZone ? ' GOLDEN' : ''}`;
          }
          return {
            direction: sig.direction,
            confidence: conf,
            reason: sig.reason || `Break & Retest ${sig.direction}${fibBoost}`,
            signalData: sig,
            overrideLevels: sig.overrideLevels || null
          };
        }
      });
    }

    // ─── 5. RSI Mean Reversion Strategy ───
    if (shouldRegister('RSI')) this.strategies.push(new RSIStrategy({
      diagnostics: this.diagFunnel.RSI,
      getMtfCandles: this._getMtfCandlesForEvaluation.bind(this),
      getMtfIndicators: this._getMtfIndicatorsForEvaluation.bind(this),
    }));

    // ─── 5. Pattern Recognition Strategy ───
    if (shouldRegister('CandlePattern')) this.strategies.push({
      name: 'CandlePattern',
      evaluate: (ctx) => {
        // Rank entry directions only; non-entry observations remain in ctx.patterns.
        const patterns = (ctx.patterns || []).filter(pattern =>
          pattern.direction === 'buy' || pattern.direction === 'sell'
          || pattern.direction === 'bullish' || pattern.direction === 'bearish');
        if (patterns.length === 0) return { evaluation: {
          status: 'no_signal', reason: 'No bullish or bearish candle pattern detected',
        } };

        // Use the highest-confidence pattern
        const best = patterns.reduce((a, b) =>
          (b.confidence || 0) > (a.confidence || 0) ? b : a, patterns[0]);

        const conf = best.confidence || 0;
        if (conf < this.minStrategyConfidence) return { evaluation: {
          status: 'rejected',
          direction: best.direction === 'bullish' ? 'buy' : best.direction === 'bearish' ? 'sell' : best.direction,
          confidence: conf, rejectedBy: 'strategy_confidence_threshold',
          reason: `Base confidence ${(conf * 100).toFixed(1)}% below configured strategy minimum ${(this.minStrategyConfidence * 100).toFixed(1)}%`,
        } };

        return {
          direction: best.direction === 'bullish' ? 'buy' : best.direction === 'bearish' ? 'sell' : best.direction,
          confidence: conf,
          reason: `Pattern: ${best.name || best.type || 'detected'} (${(conf * 100).toFixed(0)}%)`,
          signalData: best
        };
      }
    });

    // ─── 6. Market Regime + Trend Strategy ───
    if (shouldRegister('MarketRegime')) this.strategies.push({
      name: 'MarketRegime',
      evaluate: (ctx) => {
        const regime = ctx.regime;
        const trend = ctx.indicators?.trend;
        const marketRegimeVote = ConfigLoader.get('internals.orchestrator.marketRegimeVote');

        // DIAGNOSTIC: Log why no signals
        if (this.strategyDiagnostics) {
          console.log(`[DIAG] MarketRegime: regime=${regime?.currentRegime || 'null'} trend=${trend || 'null'} conf=${regime?.confidence || 0}`);
        }

        // Structural: no regime data at all → can't vote
        if (!regime || !regime.currentRegime) return { evaluation: {
          status: 'no_signal', reason: 'Directional regime measurement is unavailable',
        } };

        const regimeConf = regime.confidence || 0;
        const regimeName = regime.currentRegime.toLowerCase();
        // TradingLoop preserves RegimeDetector's directional labels here.
        const isBullRegime = regimeName === 'trending_up' || regimeName.includes('bull') || regimeName.includes('uptrend') || regimeName.includes('accumulation');
        const isBearRegime = regimeName === 'trending_down' || regimeName.includes('bear') || regimeName.includes('downtrend') || regimeName.includes('distribution');

        // Structural: no directional regime (ranging/volatile/unknown) → no directional vote
        if (!isBullRegime && !isBearRegime) return { evaluation: {
          status: 'no_signal', reason: `Regime ${regime.currentRegime} has no directional entry`,
        } };

        // IndicatorEngine SuperTrend reaches this strategy as 'up' or 'down'.
        const isBullTrend = trend === 'up' || trend === 'bullish' || trend === 'uptrend';
        const isBearTrend = trend === 'down' || trend === 'bearish' || trend === 'downtrend';

        // Trend alignment modulates confidence — multipliers, not gates (let it flow)
        let trendMult;
        if ((isBullRegime && isBullTrend) || (isBearRegime && isBearTrend)) {
          trendMult = marketRegimeVote.aligned;   // full agreement
        } else if ((isBullRegime && isBearTrend) || (isBearRegime && isBullTrend)) {
          trendMult = marketRegimeVote.conflict;   // direct conflict — signal survives, heavily damped
        } else {
          trendMult = marketRegimeVote.partial;   // trend unknown/neutral — moderate damping
        }

        const direction = isBullRegime ? 'buy' : 'sell';
        const finalConf = regimeConf * marketRegimeVote.confidenceScale * trendMult;
        const agreementLabel = trendMult === marketRegimeVote.aligned ? 'aligned' : trendMult === marketRegimeVote.conflict ? 'conflict' : 'partial';

        return {
          direction,
          confidence: finalConf,
          reason: `Regime: ${regime.currentRegime} + Trend: ${trend || 'unknown'} [${agreementLabel}]`,
          signalData: regime
        };
      }
    });

    // ─── 8. OGZ TPO Strategy ───
    // FIX 2026-03-19: Self-contained — owns its TPO integration internally
    const tpoIntegrationModule = this.tpoIntegration;
    if (shouldRegister('OGZTPO')) this.strategies.push({
      name: 'OGZTPO',  // OGZ TPO strategy
      evaluate: (ctx) => {
        // Self-contained: compute TPO signal from raw candle data
        const candles = ctx.priceHistory;
        if (!candles || candles.length < ConfigLoader.get('orchestrator.minCandlesTPO')) return { evaluation: {
          status: 'no_signal', reason: `TPO needs ${ConfigLoader.get('orchestrator.minCandlesTPO')} candles`,
        } };

        const latestCandle = candles[candles.length - 1];
        const scopedTpoIntegration = this._getSymbolStrategyModule(
          'OGZTPO',
          ctx.extras?.symbol,
          ctx.extras?.timeframe,
          tpoIntegrationModule,
          () => new OgzTpoIntegration(this.ogzTpoConfigProvider)
        );
        const tpoBarTimestamp = latestCandle.etime
          ?? latestCandle.timestamp
          ?? latestCandle.time
          ?? latestCandle.t
          ?? candles.length - 1;
        const tpo = scopedTpoIntegration.update({
          ...latestCandle,
          t: tpoBarTimestamp,
        }, ctx.entriesEnabled, candles);

        if (tpo?.evaluation) return { evaluation: tpo.evaluation };
        if (!tpo || !tpo.signal) return null;

        const action = tpo.signal.action;
        const strength = tpo.signal.strength || 0;

        const direction = action === 'BUY' ? 'buy' : action === 'SELL' ? 'sell' : null;
        if (!direction) return { evaluation: {
          status: 'no_signal', reason: `TPO action ${action} is not a buy or sell entry`,
        } };

        // DIAGNOSTIC: Log TPO signal computation
        if (this.strategyDiagnostics) {
          console.log(`[DIAG] OGZTPO computed: dir=${direction} strength=${(strength * 100).toFixed(1)}%`);
        }

        return {
          direction,
          confidence: Math.min(1.0, strength * this.ogzTpoConfigProvider().strengthConfidenceMultiplier),
          reason: `OGZ TPO ${tpo.signal.zone} (strength: ${(strength * 100).toFixed(1)}%)`,
          signalData: tpo.signal,
          // TPO provides its own levels
          overrideLevels: tpo.signal.levels ? {
            stopLoss: tpo.signal.levels.stopLoss,
            takeProfit: tpo.signal.levels.takeProfit,
          } : null
        };
      }
    });

    // ─── 9. Opening Range Breakout Strategy ───
    // ICT-style session-based strategy with FVG entry
    const orbInstance = this.orbStrategy;
    if (shouldRegister('OpeningRangeBreakout')) this.strategies.push({
      name: 'OpeningRangeBreakout',
      evaluate: (ctx) => {
        // ORB needs the latest candle from priceHistory
        const candles = ctx.priceHistory;
        if (!candles || candles.length === 0) return { evaluation: {
          status: 'no_signal', reason: 'Opening range breakout has no entry candle to evaluate',
        } };

        const latestCandle = candles[candles.length - 1];
        const orbSymbol = this._resolveStrategyStateSymbol(ctx, latestCandle);
        const scopedOrb = this._getSymbolStrategyModule(
          'OpeningRangeBreakout',
          orbSymbol,
          ctx.extras?.timeframe,
          orbInstance,
          () => new OpeningRangeBreakout(
            this.openingRangeBreakoutEntryConfigProvider,
            this.openingRangeBreakoutExitConfigProvider
          )
        );
        if (ctx.entriesEnabled === false) {
          scopedOrb.observe(latestCandle, ctx.extras?.mtf, candles);
          return null;
        }
        const signal = scopedOrb.update(latestCandle, ctx.extras?.mtf, candles);

        // DIAGNOSTIC: Log every call
        if (this.strategyDiagnostics) {
          console.log(`[DIAG] OpeningRangeBreakout: signal=${signal ? JSON.stringify({dir: signal.direction, conf: signal.confidence}) : 'null'} candle_time=${latestCandle?.time || 'unknown'}`);
        }

        if (signal?.evaluation) return signal;
        if (!signal) return null;

        // Consume the signal so it doesn't fire again
        scopedOrb.consumeSignal();

        return {
          direction: signal.direction,
          confidence: signal.confidence,
          reason: signal.reason,
          signalData: signal,
          exitContractHint: signal.exitContractHint,
          // Pass order type hint
          orderTypeHint: signal.orderType,
          limitPrice: signal.limitPrice,
        };
      }
    });

    // ─── 10. Smart Money Sweep Strategy (Fabio + Marco Composite) ───
    // Self-contained: computes VP, IVB, sweep detection, candle classification internally
    const smartMoneySweepModule = this.smartMoneySweepModule;
    const diagSMS = this.diagFunnel.SmartMoneySweep;
    if (shouldRegister('SmartMoneySweep')) this.strategies.push({
      name: 'SmartMoneySweep',
      evaluate: (ctx) => {
        const smartMoneyFib = ConfigLoader.get('internals.orchestrator.smartMoneyFib');
        diagSMS.evaluated++;
        const candles = ctx.priceHistory;
        if (!candles || candles.length < ConfigLoader.get('orchestrator.minCandlesSmartMoneySweep')) return { evaluation: {
          status: 'no_signal', reason: `Smart Money Sweep needs ${ConfigLoader.get('orchestrator.minCandlesSmartMoneySweep')} candles`,
        } };

        const latestCandle = candles[candles.length - 1];
        const scopedSmartMoneySweep = this._getSymbolStrategyModule(
          'SmartMoneySweep',
          ctx.extras?.symbol,
          ctx.extras?.timeframe,
          smartMoneySweepModule,
          () => new SmartMoneySweep(this.smartMoneySweepConfigProvider)
        );
        const history = ctx.extras.strategyHistory;
        const sig = ctx.entriesEnabled === false
          ? scopedSmartMoneySweep.observe(latestCandle, candles, history, ctx.extras.mtf, ConfigLoader.get('orchestrator.minCandlesSmartMoneySweep'))
          : scopedSmartMoneySweep.update(latestCandle, candles, history, ctx.extras.mtf, ConfigLoader.get('orchestrator.minCandlesSmartMoneySweep'));
        const readiness = scopedSmartMoneySweep.historyStatus;
        ctx.historyReadiness.push({ ...readiness });
        if (readiness.status !== 'ready') return this._recordStrategyUnavailable({
          strategyName: 'SmartMoneySweep', source: 'native_profile_history',
          reason: readiness.reason, ctx, history: readiness,
        });

        if (sig?.evaluation) return sig;
        if (sig) diagSMS.moduleNonNull++;

        if (this.strategyDiagnostics && sig) {
          console.log(`[DIAG] SmartMoneySweep: dir=${sig.direction} conf=${(sig.confidence||0).toFixed(2)} conds=${sig.conditionsMet}`);
        }
        if (!sig || !sig.direction) return { evaluation: {
          status: 'no_signal', reason: sig?.reason || null,
        } };
        diagSMS.nonNeutral++;

        let conf = sig.confidence || 0;
        if (conf < this.minStrategyConfidence) return { evaluation: {
          status: 'rejected', direction: sig.direction, confidence: conf,
          rejectedBy: 'strategy_confidence_threshold',
          reason: `Base confidence ${(conf * 100).toFixed(1)}% below configured strategy minimum ${(this.minStrategyConfidence * 100).toFixed(1)}%`,
        } };
        diagSMS.passedConf++;

        // Fib level boost (same pattern as other strategies)
        const fib = ctx.extras?.nearestFibLevel;
        let fibBoost = '';
        if (fib && fib.distance < smartMoneyFib.distancePercent) {
          const boost = fib.isGoldenZone ? ConfigLoader.get('orchestrator.fibBoostGolden') : ConfigLoader.get('orchestrator.fibBoostNormal');
          conf = Math.min(1.0, conf + boost);
          fibBoost = ` + Fib ${(fib.level * 100).toFixed(1)}%${fib.isGoldenZone ? ' GOLDEN' : ''}`;
        }

        return {
          direction: sig.direction,
          confidence: conf,
          reason: sig.reason + fibBoost,
          signalData: sig.signalData,
          overrideLevels: sig.overrideLevels,
        };
      }
    });

    const noWickModule = this.noWickModule;
    if (shouldRegister('NoWickImbalance')) this.strategies.push({
      name: 'NoWickImbalance',
      evaluate: (ctx) => {
        try {
          if (ctx.entriesEnabled === false) {
            noWickModule.observe(ctx);
            return null;
          }
          return noWickModule.evaluate(ctx);
        } catch (e) {
          if (e.message && e.message.startsWith('[STRATEGY-SCOPE]')) {
            throw e;
          }
          return this._recordStrategyUnavailable({
            strategyName: 'NoWickImbalance',
            source: 'NoWickImbalance.evaluate',
            reason: 'strategy_exception',
            error: e,
            ctx,
          });
        }
      }
    });

    const donchianBreakoutModule = this.donchianBreakoutModule;
    if (shouldRegister('DonchianBreakout')) this.strategies.push({
      name: 'DonchianBreakout',
      evaluate: (ctx) => this._getSymbolStrategyModule(
        'DonchianBreakout',
        ctx.extras?.symbol,
        ctx.extras?.timeframe,
        donchianBreakoutModule,
        () => new DonchianBreakout(
          this.donchianEntryConfigProvider(), this.donchianExitConfigProvider()
        )
      ).evaluate(ctx, this.donchianEntryConfigProvider(), this.donchianExitConfigProvider())
    });

    if (shouldRegister('PropSafeEMAPullback')) {
      const propSafeEmaPullbackModule = new PropSafeEMAPullback(
        ConfigLoader.get('strategies.PropSafeEMAPullback'),
        ConfigLoader.get('exitContracts.PropSafeEMAPullback')
      );
      this.strategies.push({
        name: 'PropSafeEMAPullback',
        evaluate: (ctx) => this._getSymbolStrategyModule(
          'PropSafeEMAPullback',
          ctx.extras?.symbol,
          ctx.extras?.timeframe,
          propSafeEmaPullbackModule,
          () => new PropSafeEMAPullback(
            ConfigLoader.get('strategies.PropSafeEMAPullback'),
            ConfigLoader.get('exitContracts.PropSafeEMAPullback')
          )
        ).evaluate(
          ctx,
          ConfigLoader.get('strategies.PropSafeEMAPullback'),
          ConfigLoader.get('exitContracts.PropSafeEMAPullback')
        )
      });
    }

    if (shouldRegister('EMATrendRetest')) {
      const emaTrendRetestModule = new EMATrendRetest(
        ConfigLoader.get('strategies.EMATrendRetest'),
        ConfigLoader.get('exitContracts.EMATrendRetest')
      );
      this.strategies.push({
        name: 'EMATrendRetest',
        evaluate: (ctx) => this._getSymbolStrategyModule(
          'EMATrendRetest',
          ctx.extras?.symbol,
          ctx.extras?.timeframe,
          emaTrendRetestModule,
          () => new EMATrendRetest(
            ConfigLoader.get('strategies.EMATrendRetest'),
            ConfigLoader.get('exitContracts.EMATrendRetest')
          )
        ).evaluate(
          ctx,
          ConfigLoader.get('strategies.EMATrendRetest'),
          ConfigLoader.get('exitContracts.EMATrendRetest')
        )
      });
    }

    if (shouldRegister('RSI2MeanReversion')) {
      const rsi2MeanReversionModule = new RSI2MeanReversion(
        ConfigLoader.get('strategies.RSI2MeanReversion'),
        ConfigLoader.get('exitContracts.RSI2MeanReversion')
      );
      this.strategies.push({
        name: 'RSI2MeanReversion',
        evaluate: (ctx) => this._getSymbolStrategyModule(
          'RSI2MeanReversion',
          ctx.extras?.symbol,
          ctx.extras?.timeframe,
          rsi2MeanReversionModule,
          () => new RSI2MeanReversion(
            ConfigLoader.get('strategies.RSI2MeanReversion'),
            ConfigLoader.get('exitContracts.RSI2MeanReversion')
          )
        ).evaluate(
          ctx,
          ConfigLoader.get('strategies.RSI2MeanReversion'),
          ConfigLoader.get('exitContracts.RSI2MeanReversion')
        )
      });
    }

    if (shouldRegister('TimeSeriesMomentum')) {
      const timeSeriesMomentumEntryConfigProvider = () => ConfigLoader.get('strategies.TimeSeriesMomentum');
      const timeSeriesMomentumExitConfigProvider = () => ConfigLoader.get('exitContracts.TimeSeriesMomentum');
      const timeSeriesMomentumModule = new TimeSeriesMomentum(
        timeSeriesMomentumEntryConfigProvider(), timeSeriesMomentumExitConfigProvider()
      );
      this.strategies.push({
        name: 'TimeSeriesMomentum',
        evaluate: (ctx) => this._getSymbolStrategyModule(
          'TimeSeriesMomentum',
          ctx.extras?.symbol,
          ctx.extras?.timeframe,
          timeSeriesMomentumModule,
          () => new TimeSeriesMomentum(
            timeSeriesMomentumEntryConfigProvider(), timeSeriesMomentumExitConfigProvider()
          )
        ).evaluate(ctx, timeSeriesMomentumEntryConfigProvider(), timeSeriesMomentumExitConfigProvider())
      });
    }

    // Apply canonical pipeline settings to the retained strategy registrations.
    // Keep the registered closures and per-symbol state when an operator
    // changes which strategies may supply NEW entries.
    this.registeredStrategies = this.strategies.slice();
    this.builtinStrategies = new Set(this.registeredStrategies);
    this._applyPipelineToggles();
  }

  /**
   * Filter registered strategies based on pipeline toggles.
   * Called at construction and before the first decision after a settings save.
   * Logs exactly which strategies are active/disabled - no silent failures.
   */
  _applyPipelineToggles() {
    const pipeline = ConfigLoader.get('pipeline');
    const toggleMap = {
      'RSI': pipeline.enableRSI,
      'MADynamicSR': pipeline.enableMADynamicSR,
      'EMASMACrossover': pipeline.enableEMACrossover,
      'LiquiditySweep': pipeline.enableLiquiditySweep,
      'CandlePattern': pipeline.enableCandlePattern,
      'BreakRetest': pipeline.enableBreakRetest,
      'MarketRegime': pipeline.enableMarketRegime,
      'OGZTPO': pipeline.enableOGZTPO,
      'OpeningRangeBreakout': pipeline.enableOpeningRangeBreakout,
      'SmartMoneySweep': pipeline.enableSmartMoneySweep,
      'NoWickImbalance': pipeline.enableNoWickImbalance,
      'DonchianBreakout': pipeline.enableDonchianBreakout,
      'PropSafeEMAPullback': pipeline.enablePropSafeEMAPullback,
      'EMATrendRetest': pipeline.enableEMATrendRetest,
      'RSI2MeanReversion': pipeline.enableRSI2MeanReversion,
      'TimeSeriesMomentum': pipeline.enableTimeSeriesMomentum,
    };
    const before = this.registeredStrategies.length;
    const disabled = [];

    this.strategies = this.registeredStrategies.filter(s => {
      // The explicit custom-strategy API has no built-in pipeline switch.
      if (!this.builtinStrategies.has(s)) return true;
      const toggle = toggleMap[s.name];
      if (toggle === false) {
        disabled.push(s.name);
        return false;
      }
      return true;
    });

    if (disabled.length > 0) {
      console.log(`[PIPELINE] Disabled ${disabled.length} strategies: ${disabled.join(', ')}`);
    }
    console.log(`[PIPELINE] Active strategies: ${this.strategies.map(s => s.name).join(', ')} (${this.strategies.length}/${before})`);
    this.pipelineConfiguration = ConfigLoader.load().fingerprint;
  }

  /**
   * Main entry point — evaluate all strategies independently, pick winner.
   * 
   * @param {Object} indicators - From IndicatorEngine.getSnapshot()
   * @param {Array} patterns - From EnhancedPatternRecognition.analyzePatterns()
   * @param {Object} regime - TradingLoop projection of RegimeDetector.detect()
   * @param {Array} priceHistory - Candle history
   * @param {Object} extras - { emaCrossoverSignal, maDynamicSRSignal, mtf, price }
   * @returns {Object} { action, direction, confidence, winnerStrategy, exitContract, sizingMultiplier, confluence, allResults }
   */
  evaluate(indicators, patterns = [], regime = null, priceHistory = [], extras = {}) {
    if (this.pipelineConfiguration !== ConfigLoader.load().fingerprint) this._applyPipelineToggles();
    this.evalCount++;

    const entrySizingInput = ConfigLoader.getEntrySizingInput();
    const historyReadiness = [];
    const ctx = { indicators, patterns, regime, priceHistory, extras, entriesEnabled: true, historyReadiness };
    const unavailableStrategies = [];
    this.currentEvaluationUnavailableStrategies = unavailableStrategies;
    if (entrySizingInput.issues.length > 0) {
      this._recordStrategyUnavailable({
        strategyName: 'EntrySizing',
        source: 'config/settings.json',
        reason: entrySizingInput.issues.map(issue => `${issue.path}:${issue.reason}`).join(', '),
        configurationIssues: entrySizingInput.issues,
        ctx,
      });
    }
    this._recordLatestCandleTimeframeAbsence(ctx);

    // Narrator: pattern-spotted event. narrator is the module-cached
    // singleton; disabled path is property-access + branch-taken (zero
    // allocation). Try/catch only entered when enabled AND patterns
    // present so a formatter throw on unexpected shape can't interrupt
    // evaluate().
    if (narrator.enabled && Array.isArray(patterns) && patterns.length > 0) {
      try {
        narrator.patternSpotted(patterns);
      } catch (e) {
        console.warn('[Narrator] patternSpotted hook failed:', e && e.message);
      }
    }

    // ═══════════════════════════════════════════════════════════════════════
    // CHANGE 2026-02-23: Volume Profile Chop Filter (Fabio Valentino)
    // Only trend follow when OUT OF BALANCE (price outside value area)
    // When BALANCED (inside VA) = choppy market, trend strategies bleed fees
    // ═══════════════════════════════════════════════════════════════════════
    // DISABLED 2026-03-09: VP chop filter was one of 6 stacked gates killing signals
    // MADynamicSR now has its own slope/extension filters. VP chop filter is redundant.
    // TODO: Full gate audit needed — one filter, one job, no overlap.
    // const TREND_STRATEGIES = ['MADynamicSR', 'EMASMACrossover', 'MarketRegime'];
    let vpMarketState = null;
    let skipTrendStrategies = false;  // Always false now — strategies handle their own filtering

    // ─── Step 1: Run ALL strategies independently ───
    const results = [];
    const filteredResults = [];
    const nonCandidateResults = [];
    const noSignalStrategies = [];
    const thrownStrategies = [];
    const contractConfidenceDropped = [];
    // Quarantine malformed external entry configuration before routing strategies.
    // Existing positions retain their own exit contracts and exit processing.
    // These retained modules own candle-by-candle state even while entries are disabled.
    const statefulNames = ['EMASMACrossover', 'MADynamicSR', 'LiquiditySweep', 'BreakRetest',
      'OGZTPO', 'OpeningRangeBreakout', 'SmartMoneySweep', 'NoWickImbalance'];
    const entryStrategies = entrySizingInput.multipliers === null ? [] : this.registeredStrategies.filter(
      strategy => this.strategies.includes(strategy)
        || (this.builtinStrategies.has(strategy) && statefulNames.includes(strategy.name))
    );
    for (const strategy of entryStrategies) {
      // DISABLED 2026-03-09: VP chop filter removed — strategies handle own filtering
      // if (skipTrendStrategies && TREND_STRATEGIES.includes(strategy.name)) {
      //   continue;
      // }

      try {
        const entriesEnabled = this.strategies.includes(strategy);
        const result = strategy.evaluate(entriesEnabled ? ctx : { ...ctx, entriesEnabled: false });
        if (!entriesEnabled) continue;
        if (isStrategyUnavailableRecord(result)) {
          noSignalStrategies.push(`${strategy.name}:unavailable:${result.reason}`);
          continue;
        }
        if (!result || !result.direction) {
          noSignalStrategies.push(strategy.name);
          nonCandidateResults.push({
            strategyName: strategy.name, timeframe: extras.timeframe,
            status: 'no_signal', direction: null, confidence: null,
            reason: null, rejectedBy: null,
            ...result?.evaluation,
          });
          continue;
        }
        if (result && result.direction) {
          const confidence = assertBaseConfidence01(result.confidence, `${strategy.name}.confidence`);
          if (confidence <= 0) {
            noSignalStrategies.push(`${strategy.name}:conf<=0`);
            nonCandidateResults.push({
              strategyName: strategy.name, timeframe: extras.timeframe,
              status: 'rejected', direction: result.direction, confidence,
              rejectedBy: 'nonpositive_strategy_confidence',
              reason: `Strategy confidence ${confidence * 100}% is not positive`,
            });
            continue;
          }
          const signalTimeframe = resolveSignalTimeframe(result, ctx, strategy.name);
          const contractMinConfidence = getContractMinConfidence(strategy.name, signalTimeframe);
          if (contractMinConfidence != null && confidence < contractMinConfidence) {
            const rejectedCandidate = {
              ...result,
              confidence,
              rankingScore: confidence,
              strategyName: strategy.name,
              timeframe: signalTimeframe,
              decisionAttribution: createDecisionAttribution(strategy.name, confidence),
              learningSnapshot: buildLearningSnapshot({ ...result, strategyName: strategy.name }, ctx),
              rejectedBy: 'exit_contract_confidence_gate',
              rejectReason: `confidence ${(confidence * 100).toFixed(1)}% below exit contract min ${(contractMinConfidence * 100).toFixed(1)}%`,
            };
            addDecisionContributor(rejectedCandidate, {
              name: 'exit_contract_confidence_gate',
              type: 'gate',
              minConfidence: contractMinConfidence,
              actualConfidence: confidence,
              timeframe: signalTimeframe,
              passed: false,
            });
            filteredResults.push(rejectedCandidate);
            contractConfidenceDropped.push(`${strategy.name}:${result.direction}:${(confidence * 100).toFixed(1)}%<min${(contractMinConfidence * 100).toFixed(1)}%`);
            if (this.strategyDiagnostics || this.evalCount % 200 === 0) {
              console.log(`[FILTER:contract-confidence] Skipped ${strategy.name} — confidence ${(confidence * 100).toFixed(1)}% below exit contract min ${(contractMinConfidence * 100).toFixed(1)}%`);
            }
            continue;
          }
          const candidate = {
            ...result,
            confidence,
            rankingScore: confidence,
            strategyName: strategy.name,
            timeframe: signalTimeframe,
            decisionAttribution: createDecisionAttribution(strategy.name, confidence),
            learningSnapshot: buildLearningSnapshot({ ...result, strategyName: strategy.name }, ctx),
          };
          if (contractMinConfidence != null) {
            addDecisionContributor(candidate, {
              name: 'exit_contract_confidence_gate',
              type: 'gate',
              minConfidence: contractMinConfidence,
              actualConfidence: confidence,
              timeframe: signalTimeframe,
              passed: true,
            });
          }
          const structuralPriceBasis = extras.price ?? (priceHistory.length > 0 ? priceHistory[priceHistory.length - 1]?.c : null);
          const structuralValidation = validateStructuralLevelOverride(candidate, structuralPriceBasis);
          if (!structuralValidation.ok) {
            addDecisionContributor(candidate, {
              name: 'exit_geometry',
              type: 'gate',
              passed: false,
              reason: structuralValidation.reason,
              timeframe: signalTimeframe,
            });
            filteredResults.push({
              ...candidate,
              rejectedBy: 'exit_geometry',
              rejectReason: structuralValidation.reason,
            });
            console.warn(`[EXIT-GEOMETRY] Rejected ${strategy.name}: ${structuralValidation.reason}`);
            continue;
          }
          if (structuralValidation.signalOverrides && Object.keys(structuralValidation.signalOverrides).length > 0) {
            candidate.structuralExitOverrides = structuralValidation.signalOverrides;
            candidate.structuralExitLevels = {
              entryPrice: structuralValidation.entryPrice,
              stopLoss: structuralValidation.stopLossLevel,
              takeProfit: structuralValidation.takeProfitLevel,
            };
            addDecisionContributor(candidate, {
              name: 'exit_geometry',
              type: 'gate',
              passed: true,
              timeframe: signalTimeframe,
            });
          }
          this._applyStrategyMtfConfluence(candidate, ctx, strategy);
          const entryInput = ConfigLoader.getStrategyEntryInput(strategy.name);
          if (entryInput.policy === null) {
            this._recordStrategyUnavailable({ strategyName: strategy.name, source: entryInput.path,
              reason: 'entry_confirmation_configuration_unavailable', configurationIssues: entryInput.issues, ctx });
            filteredResults.push({ ...candidate, rejectedBy: 'strategy_entry_confirmation',
              rejectReason: entryInput.issues.map(issue => `${issue.path}:${issue.reason}`).join(', ') });
            continue;
          }
          const entryConfirmation = this._evaluateEntryConfirmation(candidate, ctx, entryInput);
          if (!entryConfirmation.eligible) {
            filteredResults.push({ ...candidate, rejectedBy: 'strategy_entry_confirmation',
              rejectReason: entryConfirmation.reason });
            continue;
          }
          results.push(candidate);
        }
      } catch (err) {
        if (err.message && (
          err.message.startsWith('[EXIT-CONTRACT]') ||
          err.message.startsWith('[STRATEGY-SCOPE]') ||
          err.message.startsWith('[TIMEFRAME-CONTRACT]')
        )) {
          throw err;
        }
        const absence = this._recordStrategyUnavailable({
          strategyName: strategy.name,
          source: 'strategy.evaluate',
          reason: 'strategy_exception',
          error: err,
          ctx,
        });
        thrownStrategies.push(`${absence.strategyName}:${absence.reason}:${absence.errorMessage}`);
      }
    }

    const rawStrategyResults = results.map(r => ({
      strategyName: r.strategyName,
      direction: r.direction,
      timeframe: r.timeframe,
      confidence: r.confidence,
      rankingScore: r.rankingScore,
    }));
    if (this.strategyDiagnostics && rawStrategyResults.length > 0) {
      const rawList = rawStrategyResults
        .slice(0, 8)
        .map(r => `${r.strategyName}:${r.direction}:${(r.confidence * 100).toFixed(1)}%`)
        .join(',');
      console.log(`[ORCH][RAW_CANDIDATES] eval=${this.evalCount} count=${rawStrategyResults.length} ${rawList}`);
    }
    if (this.strategyDiagnostics && contractConfidenceDropped.length > 0) {
      console.log(`[ORCH][FILTER_DROP] eval=${this.evalCount} filter=contract-confidence dropped=${contractConfidenceDropped.join(',')}`);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ATR PRE-ENTRY FILTER — Data-driven threshold from backtest analysis
    // FIX 2026-03-13: 0.40% killed 74% of 15m BTC candles. Lowered to 0.15%
    // Original: Winners at 0.58%, losers at 0.34%, midpoint 0.40%
    // ═══════════════════════════════════════════════════════════════════════
    // CRIT-09: Pre-money fail-loud on missing price. Previously
    // `extras.price || (priceHistory[last]?.c ?? 0)` silently degraded
    // to filterPrice=0, which short-circuited the ATR filter (gate
    // `filterATRpct > 0`) and let strategies fire into dead-market
    // state. Now: switch to `??` to distinguish "missing" from
    // "explicit zero", then halt all candidates if price is unusable.
    const filterPrice = extras.price ?? (priceHistory.length > 0 ? priceHistory[priceHistory.length - 1]?.c : null);
    if (!Number.isFinite(filterPrice) || filterPrice <= 0) {
      console.warn('[FILTER:atr] HALT — no valid price (extras.price + priceHistory both unusable). Clearing all candidates.');
      for (const r of results) {
        addDecisionContributor(r, {
          name: 'atr_pre_entry_filter',
          type: 'gate',
          enabled: true,
          passed: false,
          reason: 'invalid_price',
        });
        filteredResults.push({
          ...r,
          rejectedBy: 'atr_pre_entry_filter',
          rejectReason: 'ATR filter could not evaluate because price was invalid',
        });
      }
      results.length = 0;
    }
    // Zero is a measured ATR and must be compared with the configured floor.
    // Unavailable ATR retains the existing explicitly reported skip policy;
    // its percentage is unknown, not a measured zero.
    const filterATR = indicators?.atr ?? null;
    if (filterATR === null) {
      console.warn('[FILTER:atr] ATR unavailable — filter cannot evaluate (likely warmup or upstream gap). Skipping ATR gate.');
    }
    const hasFiniteFilterAtr = Number.isFinite(filterATR);
    const filterATRpct = (hasFiniteFilterAtr && filterATR >= 0 && filterPrice > 0)
      ? (filterATR / filterPrice) * 100 : null;

    // ATR filter: Per-strategy threshold via effective exitContracts.{strategy}.atrMinPercent
    // null = fall back to global filters.atrMinPercent (zero behavior change default)
    const atrFilterEnabled = ConfigLoader.get('filters.atrEnabled');
    const globalAtrMin = ConfigLoader.get('filters.atrMinPercent');
    const atrDropped = [];
    if (atrFilterEnabled && filterATRpct !== null && results.length > 0) {
      for (let i = results.length - 1; i >= 0; i--) {
        const r = results[i];
        const contractAtrMin = getContractAtrMinPercent(r.strategyName, r.timeframe);
        const threshold = contractAtrMin.value != null ? contractAtrMin.value : globalAtrMin;
        if (filterATRpct < threshold) {
          addDecisionContributor(r, {
            name: 'atr_pre_entry_filter',
            type: 'gate',
            atrPercent: filterATRpct,
            threshold,
            thresholdSource: contractAtrMin.value != null ? contractAtrMin.source : 'global',
            timeframe: r.timeframe || null,
            passed: false,
          });
          filteredResults.push({
            ...r,
            rejectedBy: 'atr_pre_entry_filter',
            rejectReason: `ATR ${filterATRpct.toFixed(3)}% below ${threshold}%`,
          });
          atrDropped.push(`${r.strategyName}:${r.direction}:${(r.confidence * 100).toFixed(1)}%<atr${threshold}%`);
          if (this.strategyDiagnostics || this.evalCount % 200 === 0) {
            console.log(`[FILTER:atr] Skipped ${r.strategyName} — ATR ${filterATRpct.toFixed(3)}% below ${threshold}% (${contractAtrMin.value != null ? contractAtrMin.source : 'global'})`);
          }
          results.splice(i, 1);
        } else {
          addDecisionContributor(r, {
            name: 'atr_pre_entry_filter',
            type: 'gate',
            atrPercent: filterATRpct,
            threshold,
            thresholdSource: contractAtrMin.value != null ? contractAtrMin.source : 'global',
            timeframe: r.timeframe || null,
            passed: true,
          });
        }
      }
    } else if (atrFilterEnabled && results.length > 0) {
      for (const r of results) {
        addDecisionContributor(r, {
          name: 'atr_pre_entry_filter',
          type: 'gate',
          enabled: true,
          atrPercent: filterATRpct,
          passed: null,
          reason: filterATR === null ? 'atr_unavailable' : (filterATR === 0 ? 'atr_zero' : 'atr_percent_unavailable'),
        });
      }
    }
    if (this.strategyDiagnostics && atrDropped.length > 0) {
      console.log(`[ORCH][FILTER_DROP] eval=${this.evalCount} filter=atr atrPct=${filterATRpct.toFixed(3)} dropped=${atrDropped.join(',')}`);
    }

    // ─── Step 2: Sort by ranking score (highest first) ───
    results.sort((a, b) => b.rankingScore - a.rankingScore);

    // ─── Step 2.5: Regime-based strategy boosting ───
    // FIX 2026-04-05: Read from ConfigLoader for matrix sweep optimization
    // Multipliers, not gates. Losers still fire, just sized smaller.
    // HIGH-23: throw if regimeBoosts config missing or non-object.
    // ConfigLoader.js:108 already defines this as an object, so the throw
    // only fires on genuine config breakage. Per Rule #1 — refusing to fall
    // back to {} which silently disables boosts.
    const regimeBoosts = ConfigLoader.get('regimeBoosts');
    if (regimeBoosts == null || typeof regimeBoosts !== 'object') {
      throw new Error(`[HIGH-23] ConfigLoader.regimeBoosts must be an object (got ${typeof regimeBoosts})`);
    }

    // Classify regime name to category (trending_up/trending_down → trending, etc.)
    const rawRegime = regime?.currentRegime?.toLowerCase() || 'unknown';
    // HIGH-04: throw when regime object is present but confidence is non-finite
    // (RegimeDetector regression). The ?? 0 below remains for the case where
    // regime itself is null/undefined (legitimate 'no regime detected' signal,
    // common during warmup) — that semantically means "no regime boosting" and
    // is distinct from "regime detector returned a broken object."
    if (regime != null && !Number.isFinite(regime.confidence)) {
      throw new Error(`[HIGH-04] regime.confidence non-finite (currentRegime=${regime.currentRegime}, got ${regime.confidence}) — RegimeDetector regression`);
    }
    const regimeConfidence = regime?.confidence ?? 0;
    let detectedRegimeType = 'unknown';
    if (rawRegime.includes('bull') || rawRegime.includes('uptrend') ||
        rawRegime.includes('bear') || rawRegime.includes('downtrend') ||
        rawRegime.includes('trending') || rawRegime.includes('momentum')) {
      detectedRegimeType = 'trending';
    } else if (rawRegime.includes('rang') || rawRegime.includes('sideways') ||
               rawRegime.includes('consolidat') || rawRegime.includes('accumulation')) {
      detectedRegimeType = 'ranging';
    } else if (rawRegime.includes('volat') || rawRegime.includes('chaos') ||
               rawRegime.includes('distribution') || rawRegime.includes('crash')) {
      detectedRegimeType = 'volatile';
    } else if (rawRegime.includes('dead') || rawRegime.includes('quiet') ||
               rawRegime.includes('low_vol') || rawRegime.includes('flat')) {
      detectedRegimeType = 'dead';
    }

    // Keep the existing confidence floor for boosts; entry eligibility has its own canonical threshold.
    const regimeType = regimeConfidence >= ConfigLoader.get('strategyBehavior.regimeBoostMinConfidence') ? detectedRegimeType : 'unknown';

    const boosts = regimeBoosts[regimeType] || {};
    const regimePositionMultiplier = boosts._positionSizeMultiplier || 1.0;

    const trendRegimeGate = getTrendRegimeGateConfig();
    const trendRegimeDropped = [];
    if (trendRegimeGate.enabled && results.length > 0) {
      const trendRegimePassed = detectedRegimeType === 'trending' && regimeConfidence >= trendRegimeGate.minConfidence;
      for (let i = results.length - 1; i >= 0; i -= 1) {
        const result = results[i];
        if (!trendRegimeGate.strategies.has(result.strategyName)) continue;
        addDecisionContributor(result, {
          name: 'trend_regime_entry_eligibility',
          type: 'gate',
          regimeType: detectedRegimeType,
          rawRegime,
          regimeConfidence,
          minConfidence: trendRegimeGate.minConfidence,
          passed: trendRegimePassed,
        });
        if (trendRegimePassed) continue;
        filteredResults.push({
          ...result,
          rejectedBy: 'trend_regime_entry_eligibility',
          rejectReason: `trend strategy requires trending regime with confidence >= ${trendRegimeGate.minConfidence}; got ${detectedRegimeType} at ${regimeConfidence}`,
        });
        trendRegimeDropped.push(`${result.strategyName}:${result.direction}:${detectedRegimeType}`);
        results.splice(i, 1);
      }
      if (this.strategyDiagnostics && trendRegimeDropped.length > 0) {
        console.log(`[ORCH][FILTER_DROP] eval=${this.evalCount} filter=trend-regime dropped=${trendRegimeDropped.join(',')}`);
      }
    }

    if (Object.keys(boosts).length > 0 && results.length > 0) {
      for (const result of results) {
        const boost = boosts[result.strategyName] || 1.0;
        if (boost !== 1.0) {
          recordRankingScoreChange(
            result,
            result.rankingScore * boost,
            `${result.strategyName}.regimeRankingScore`,
            {
              name: 'regime_boost',
              type: 'multiplier',
              regimeType,
              rawRegime,
              regimeConfidence,
              positionMultiplier: regimePositionMultiplier,
              configuredMultiplier: boost,
            }
          );
        }
      }
      // Re-sort after boosting
      results.sort((a, b) => b.rankingScore - a.rankingScore);
    }

    // ─── Step 2.6: Volume Profile-based strategy boosting ───
    // FIX 2026-04-05: Auction Market Theory - boost based on price position
    // HIGH-24: same halt-class throw as HIGH-23. ConfigLoader.js:146 always
    // provides volumeProfileBoosts as an object.
    const volumeProfileBoosts = ConfigLoader.get('volumeProfileBoosts');
    if (volumeProfileBoosts == null || typeof volumeProfileBoosts !== 'object') {
      throw new Error(`[HIGH-24] ConfigLoader.volumeProfileBoosts must be an object (got ${typeof volumeProfileBoosts})`);
    }
    const volumeProfile = extras.volumeProfile;
    // FIX MIRROR-CRIT-09-VP: mirror of CRIT-09 hardening at line 790. Prior code used
    // `||` which collapsed genuine zero price; VP zone math downstream produced
    // nonsense distance and zone classification when price was 0.
    const currentPrice = extras.price ?? (priceHistory.length > 0 ? priceHistory[priceHistory.length - 1]?.c : null);
    if (currentPrice != null && (!Number.isFinite(currentPrice) || currentPrice <= 0)) {
      console.warn('[FILTER:vp] currentPrice non-positive — VP zone boosting will be skipped');
    }

    if (volumeProfile && Number.isFinite(currentPrice) && currentPrice > 0 && Object.keys(volumeProfileBoosts).length > 0 && results.length > 0) {
      const vpProfile = typeof volumeProfile.getProfile === 'function' ? volumeProfile.getProfile() : volumeProfile;

      if (vpProfile && vpProfile.poc && vpProfile.vah && vpProfile.val) {
        // Classify price position relative to VP levels
        let vpZone = 'inValueArea';  // Default
        const volumeProfileZones = ConfigLoader.get('internals.orchestrator.volumeProfileZones');
        const pocThreshold = volumeProfileZones.pocProximity;  // Within 0.2% of POC = "at POC"
        const lvnProximity = volumeProfileZones.lvnProximity;  // Within 0.3% of nearest LVN = "in LVN"

        const priceToPocPct = Math.abs(currentPrice - vpProfile.poc) / vpProfile.poc;

        if (currentPrice > vpProfile.vah) {
          vpZone = 'aboveVAH';
        } else if (currentPrice < vpProfile.val) {
          vpZone = 'belowVAL';
        } else if (priceToPocPct <= pocThreshold) {
          vpZone = 'atPOC';
        } else {
          // Check if near an LVN
          const lvns = vpProfile.lvns || [];
          for (const lvn of lvns) {
            const distPct = Math.abs(currentPrice - lvn.price) / currentPrice;
            if (distPct <= lvnProximity) {
              vpZone = 'inLVN';
              break;
            }
          }
        }

        const vpBoosts = volumeProfileBoosts[vpZone] || {};

        if (Object.keys(vpBoosts).length > 0) {
          for (const result of results) {
            // Check for _allStrategies (used in inLVN)
            const boost = vpBoosts._allStrategies || vpBoosts[result.strategyName] || 1.0;
            if (boost !== 1.0) {
              recordRankingScoreChange(
                result,
                result.rankingScore * boost,
                `${result.strategyName}.volumeProfileRankingScore`,
                {
                  name: 'volume_profile_boost',
                  type: 'multiplier',
                  zone: vpZone,
                  currentPrice,
                  poc: vpProfile.poc,
                  vah: vpProfile.vah,
                  val: vpProfile.val,
                  configuredMultiplier: boost,
                }
              );
            }
          }
          // Re-sort after VP boosting
          results.sort((a, b) => b.rankingScore - a.rankingScore);
          console.log(`📊 [VP] Zone: ${vpZone} | POC: ${vpProfile.poc?.toFixed(0)} | VAH: ${vpProfile.vah?.toFixed(0)} | VAL: ${vpProfile.val?.toFixed(0)}`);
        }
      }
    }

    if (this._shouldObserveMtfConfluence()) {
      this._getMtfConfluenceForEvaluation(ctx);
    }
    this._applyMtfConfluenceBooster(results, ctx);
    const mtfConfluenceSnapshot = this._getCachedMtfConfluenceSnapshot();

    // DEBUG 2026-03-06: Why is confidence 0?
    if (results.length > 0) {
      console.log(`[ORCH] ${results.length} strategies returned signals:`);
      results.slice(0, 5).forEach(r => console.log(`   - ${r.strategyName}: ${(r.confidence * 100).toFixed(1)}% ${r.direction}`));
    } else {
      if (this.strategyDiagnostics && rawStrategyResults.length > 0) {
        const rawList = rawStrategyResults
          .slice(0, 8)
          .map(r => `${r.strategyName}:${r.direction}:${(r.confidence * 100).toFixed(1)}%`)
          .join(',');
        console.log(`[ORCH][FILTER_EMPTY] eval=${this.evalCount} rawCandidates=${rawStrategyResults.length} afterFilters=0 raw=${rawList}`);
      }
      const unavailableCount = unavailableStrategies.length;
      console.log(`[ORCH] 0 candidates reached selection (${filteredResults.length} rejected before selection; ${unavailableCount} strategy/service unavailable; ${noSignalStrategies.length} without a signal)`);
      this._logNoSignalSummary(ctx, noSignalStrategies, thrownStrategies);
    }

    // ─── Step 3: Filter by ranking score threshold ───
    // Regime/VP multipliers historically affected eligibility before winner
    // selection. Public/risk/exit confidence remains bounded by capping that
    // boosted score to 1.0 at the orchestrator boundary.
    // Every candidate here passed _evaluateEntryConfirmation before results.push.
    // Compare its actual confirmations only after an exact uncapped score tie.
    const qualified = results.filter(r => r.rankingScore >= this.minStrategyConfidence)
      .sort((a, b) => b.rankingScore - a.rankingScore
        || b.entryConfirmation.confirmedCount - a.entryConfirmation.confirmedCount);
    const winner = qualified[0];
    const scoreTies = winner ? qualified.filter(r => r.rankingScore === winner.rankingScore) : [];
    const remainingTies = winner ? scoreTies.filter(r =>
      r.entryConfirmation.confirmedCount === winner.entryConfirmation.confirmedCount) : [];
    const selectionBasis = !winner ? 'no_qualified_candidate'
      : remainingTies.length > 1 ? 'candidate_order_unresolved_upside'
        : scoreTies.length > 1 ? 'higher_timeframe_confirmations' : 'ranking_score';
    const pendingTieBreaker = remainingTies.length > 1 ? 'potential_upside' : null;
    // Record the selection outcome here, while the exact candidate and uncapped
    // ranking scores are available. Receipt consumers must not infer it by name.
    for (const result of results) {
      result.decisionAttribution.selection = {
        selected: result === winner,
        qualified: qualified.includes(result),
        threshold: this.minStrategyConfidence,
        winnerStrategy: winner ? winner.strategyName : null,
        basis: selectionBasis,
        pendingTieBreaker,
        remainingTieStrategies: remainingTies.length > 1 ? remainingTies.map(r => r.strategyName) : [],
      };
      result.rejected = result !== winner;
      if (result === winner) {
        result.rejectReason = null;
      } else if (!qualified.includes(result)) {
        result.rejectReason = `Ranking score ${result.rankingScore} did not meet selection threshold ${this.minStrategyConfidence}`;
      } else if (result.rankingScore === winner.rankingScore) {
        result.rejectReason = result.entryConfirmation.confirmedCount < winner.entryConfirmation.confirmedCount
          ? `Equal ranking score ${result.rankingScore}; fewer strategy-owned higher-timeframe confirmations (${result.entryConfirmation.confirmedCount}) than ${winner.strategyName} (${winner.entryConfirmation.confirmedCount})`
          : `Equal ranking score ${result.rankingScore} and ${result.entryConfirmation.confirmedCount} higher-timeframe confirmations; ${winner.strategyName} selected by existing candidate order; potential-upside comparison pending`;
      } else {
        result.rejectReason = `Lower ranking score ${result.rankingScore} than ${winner.strategyName} (${winner.rankingScore})`;
      }
    }
    // Narrate the qualified winner, including no winner when every signal misses
    // the threshold. The display order is not selection authority.
    if (narrator.enabled && results.length > 0) {
      try {
        narrator.strategyEval(results, winner);
      } catch (e) {
        console.warn('[Narrator] strategyEval hook failed:', e && e.message);
      }
    }
    const publicResults = results.map(publicResult);
    const publicFilteredResults = filteredResults.map(publicResult);
    const publicUnavailableStrategies = unavailableStrategies.map(item => ({ ...item }));
    const filteredReasons = publicFilteredResults.map(result => {
      const confirmation = result.rejectedBy === 'strategy_entry_confirmation' ? result.entryConfirmation : null;
      const confirmationDetails = confirmation
        ? `; confirmations ${confirmation.confirmedCount}/${confirmation.policy.minimumConfirmations} required, ${confirmation.unavailableCount} unavailable (${confirmation.checks.map(check => `${check.timeframe}: ${check.status}${check.reason ? ` - ${check.reason}` : ''}`).join(', ')})`
        : '';
      return `Rejected before selection: ${result.strategyName} ${result.timeframe} ${result.direction} by ${result.rejectedBy}: ${result.rejectReason}${confirmationDetails}`;
    });
    const unavailableReasons = publicUnavailableStrategies.map(item =>
      `Strategy unavailable: ${item.strategyName}: ${item.reason}`);
    const nonCandidateReasons = nonCandidateResults.filter(item => item.reason).map(item =>
      `${item.status === 'rejected' ? 'Rejected before candidate selection' : 'No candidate'}: ${item.strategyName} ${item.timeframe}: ${item.reason}`);

    if (qualified.length === 0) {
      const reasons = results.length > 0
        ? [`No strategy above ${(this.minStrategyConfidence * 100).toFixed(0)}% ranking threshold (best: ${results[0]?.strategyName} confidence ${(boundedConfidenceFromRankingScore(results[0]?.rankingScore, `${results[0]?.strategyName}.bestRankingScore`) * 100).toFixed(0)}%)`]
        : publicFilteredResults.length > 0 || nonCandidateResults.some(item => item.status === 'rejected')
          ? ['No candidates eligible for selection after entry filters']
          : publicUnavailableStrategies.length > 0
            ? ['No executable strategy signals']
            : ['No signals detected'];
      reasons.push(...filteredReasons, ...unavailableReasons, ...nonCandidateReasons);
      this.lastEvaluation = {
        action: 'HOLD',
        results: publicResults,
        filteredResults: publicFilteredResults,
        nonCandidateResults,
        qualified: [],
        historyReadiness,
        unavailableStrategies: publicUnavailableStrategies,
        reasons,
      };
      return {
        action: 'HOLD',
        direction: 'hold',
        confidence: 0,
        winnerStrategy: null,
        exitContract: null,
        sizingMultiplier: null,
        confluence: { count: 0, strategies: [] },
        mtfConfluenceSnapshot,
        allResults: publicResults,
        filteredResults: publicFilteredResults,
        nonCandidateResults,
        historyReadiness,
        unavailableStrategies: publicUnavailableStrategies,
        reasons
      };
    }

    // ─── Step 4: Public confidence for the selected candidate ───
    const publicWinnerConfidence = boundedConfidenceFromRankingScore(winner.rankingScore, `${winner.strategyName}.winnerRankingScore`);
    assertRankingScore(winner.rankingScore, `${winner.strategyName}.winnerRankingScore`);

    // ─── Step 5: Count confluence (how many strategies agree on direction) ───
    const agreeing = qualified.filter(r => r.direction === winner.direction);
    const confluenceCount = agreeing.length;

    // ─── Step 6: Position sizing multiplier from confluence × regime ───
    const confluenceConfig = ConfigLoader.get('internals.orchestrator.confluence');
    const cappedCount = Math.min(confluenceCount, confluenceConfig.maximumBucket);
    const confluenceSizing = entrySizingInput.multipliers;
    const rawSizingMultiplier = confluenceSizing[cappedCount];
    const learnedSizing = winner.learningSnapshot?.sizingQualification
      || qualifyLearnedSizing(null, ConfigLoader.get('positionSizing.learningSizing'), 'pattern_memory_unavailable');
    const learningMultiplier = learnedSizing.multiplier;
    if (winner.learningSnapshot && learnedSizing.eligible) {
      winner.learningSnapshot = { ...winner.learningSnapshot,
        mode: 'sizing', applied: true, decisionImpact: 'sizing_request_only', modifier: learningMultiplier };
    }
    const sizingMultiplier = rawSizingMultiplier * regimePositionMultiplier
      * winner.entryConfirmation.sizingMultiplier * learningMultiplier;
    const sizingContributors = {
      strategy: winner.strategyName,
      strategyEntryMultiplier: winner.entryConfirmation.sizingMultiplier,
      sameDirectionMultiplier: rawSizingMultiplier,
      regimeMultiplier: regimePositionMultiplier,
      learningMultiplier,
      learnedSizing,
      combinedMultiplier: sizingMultiplier,
    };

    // ─── Step 7: Create exit contract from winning strategy ───
    let exitContract = null;
    const ecm = getExitContractManager();
    const price = extras.price ?? (priceHistory.length > 0 ? priceHistory[priceHistory.length - 1]?.c : 0);

    // If the winning strategy provided its own levels (e.g. TPO), use them
    const signalOverrides = {};
    // DEBUG: Log winner object keys to trace overrideLevels flow
    console.log(`[EXIT-DEBUG] Winner "${winner.strategyName}" keys: ${Object.keys(winner).join(', ')}`);
    console.log(`[EXIT-DEBUG] Winner overrideLevels type: ${typeof winner.overrideLevels}, value: ${JSON.stringify(winner.overrideLevels)}`);
    const exitContractHint = winner.exitContractHint || winner.signalData?.exitContractHint;
    if (exitContractHint) {
      Object.assign(signalOverrides, normalizeExitContractHint(exitContractHint, winner.strategyName));
      const tpLog = Number.isFinite(Number(signalOverrides.takeProfitPercent))
        ? Number(signalOverrides.takeProfitPercent).toFixed(2)
        : String(signalOverrides.takeProfitPercent);
      console.log(`[EXIT-DEBUG] ${winner.strategyName} using exitContractHint SL%=${signalOverrides.stopLossPercent.toFixed(2)} TP%=${tpLog}`);
    } else if (winner.strategyName === 'OpeningRangeBreakout' && winner.overrideLevels) {
      console.warn('[EXIT-HINT] OpeningRangeBreakout overrideLevels ignored without entry-based exitContractHint');
    } else if (winner.structuralExitOverrides) {
      Object.assign(signalOverrides, winner.structuralExitOverrides);
      const stopLossLevel = winner.structuralExitLevels?.stopLoss;
      const takeProfitLevel = winner.structuralExitLevels?.takeProfit;
      // DEBUG: Log override level conversion
      console.log(`[EXIT-DEBUG] ${winner.strategyName} overrideLevels → Price=$${formatStructuralPriceForLog(winner.structuralExitLevels.entryPrice)} SL=$${formatStructuralPriceForLog(stopLossLevel)} TP=$${formatStructuralPriceForLog(takeProfitLevel)} → SL%=${signalOverrides.stopLossPercent?.toFixed(2)}% TP%=${signalOverrides.takeProfitPercent?.toFixed(2)}%`);
    } else {
      console.log(`[EXIT-DEBUG] ${winner.strategyName} NO overrideLevels — will use ConfigLoader defaults`);
    }

    // FIX 2026-02-23: Convert ATR to percentage (was passing raw $ causing inflation)
    // HIGH-15: resolve volatility from ATR/price or finite fallback volatility.
    // ATR=0 is a known flat-market reading, not missing data.
    let volPct;
    if (Number.isFinite(indicators?.atr) && Number.isFinite(price) && price > 0) {
      volPct = (indicators.atr / price * 100);
    } else if (Number.isFinite(indicators?.volatility)) {
      volPct = indicators.volatility;
    } else {
      throw new Error(`[HIGH-15] volPct unresolvable: ATR=${indicators?.atr} price=${price} volatility=${indicators?.volatility}`);
    }
    // HIGH-16: extras.timeframe now wired from TradingLoop (which pulls
    // ctx.candleTimeframe from resolvedConfig.config.execution.candleTimeframe).
    // Throw on missing/non-string instead of silent '15m' default.
    const timeframe = extras.timeframe;
    if (typeof timeframe !== 'string' || !timeframe) {
      throw new Error(`[HIGH-16] extras.timeframe missing or non-string (got ${typeof timeframe}: ${timeframe}) — TradingLoop must thread execution.candleTimeframe`);
    }
    const winnerTimeframe = normalizeTimeframeValue(winner.timeframe) || timeframe;
    if (winner.strategyName === 'EMASMACrossover' && winner.signalData?.emaCrossReversal) {
      signalOverrides.emaCrossReversal = {
        ...winner.signalData.emaCrossReversal,
        timeframe: winnerTimeframe,
      };
    }
    const atrContractOverrides = buildAtrContractOverrides({
      indicators,
      price,
      strategyName: winner.strategyName,
    });
    if (atrContractOverrides) {
      const { atrContract, ...contractFields } = atrContractOverrides;
      Object.assign(signalOverrides, contractFields);
      addDecisionContributor(winner, {
        name: 'atr_scaled_exit_contract',
        type: 'exit_contract',
        ...atrContract,
        stopLossPercent: signalOverrides.stopLossPercent,
        trailingStopPercent: signalOverrides.trailingStopPercent,
        trailingActivation: signalOverrides.trailingActivation,
      });
    }
    exitContract = ecm.createExitContract(
      winner.strategyName,
      { ...signalOverrides, confidence: publicWinnerConfidence },
      { volatility: volPct, timeframe: winnerTimeframe }
    );
    if (exitContract.invalidationConditions.includes('regime_change') && regime?.input) {
      exitContract.regimeChange = structuredClone(regime.input);
    }
    // ─── Step 8: Build reasons list ───
    const reasons = [
      `Winner: ${winner.strategyName} ${winnerTimeframe} (${(publicWinnerConfidence * 100).toFixed(0)}%) — ${winner.reason}`,
      `Selection: ${selectionBasis}; ranking score ${winner.rankingScore}; ${winner.entryConfirmation.confirmedCount} strategy-owned higher-timeframe confirmations${pendingTieBreaker ? '; potential-upside comparison pending' : ''}`,
      `Confluence: ${confluenceCount} strategies agree on ${winner.direction.toUpperCase()}`,
      `Sizing: ${sizingMultiplier}x base position`,
      ...filteredReasons,
      ...unavailableReasons,
      ...nonCandidateReasons,
    ];

    // Add supporting strategies
    agreeing.filter(r => r !== winner).forEach(r => {
      reasons.push(`  Supporting: ${r.strategyName}: ${r.reason}`);
    });

    // Log opposing strategies (info only)
    const opposing = qualified.filter(r => r.direction !== winner.direction);
    opposing.forEach(r => {
      reasons.push(`  Opposing: ${r.strategyName} says ${r.direction} (${(boundedConfidenceFromRankingScore(r.rankingScore) * 100).toFixed(0)}%)`);
    });

    const output = {
      action: winner.direction === 'buy' ? 'BUY' : winner.direction === 'sell' ? 'SELL' : 'HOLD',
      direction: winner.direction,
      confidence: publicWinnerConfidence * 100,
      winnerStrategy: winner.strategyName,
      timeframe: winnerTimeframe,
      orderTypeHint: winner.orderTypeHint,
      limitPrice: winner.limitPrice,
      entryTiming: winner.entryTiming,
      marketCondition: detectedRegimeType,
      exitContract,
      sizingMultiplier,
      sizingContributors,
      learningSnapshot: winner.learningSnapshot,
      entryConfirmation: winner.entryConfirmation,
      confluence: {
        count: confluenceCount,
        strategies: agreeing.map(r => r.strategyName),
        opposing: opposing.map(r => ({
          name: r.strategyName,
          direction: r.direction,
          confidence: boundedConfidenceFromRankingScore(r.rankingScore, `${r.strategyName}.opposingRankingScore`),
        })),
      },
      mtfConfluenceSnapshot,
      entryTriggerClass: winner.entryTriggerClass || winner.signalData?.triggerClass || null,
      allResults: results.map(publicResult),
      filteredResults: publicFilteredResults,
      nonCandidateResults,
      historyReadiness,
      unavailableStrategies: publicUnavailableStrategies,
      reasons,
      // Signal breakdown for trade logging (compatible with existing signalBreakdown format)
      signalBreakdown: {
        winnerStrategy: winner.strategyName,
        timeframe: winnerTimeframe,
        winnerConfidence: publicWinnerConfidence,
        confluenceCount,
        sizingMultiplier,
        sizingContributors,
        unavailableStrategies: publicUnavailableStrategies,
        nonCandidateResults,
        signals: publicResults.map(r => ({
          name: r.strategyName,
          direction: r.direction,
          timeframe: r.timeframe || null,
          confidence: r.confidence,
          reason: r.reason,
          decisionAttribution: cloneDecisionAttribution(r.decisionAttribution),
          signalBasis: r.signalData?.signalBasis || null,
          crossoverCount: Number.isFinite(r.signalData?.crossoverCount) ? r.signalData.crossoverCount : null,
        })),
      },
    };

    this.lastEvaluation = output;

    // Log decision
    console.log(`\n[ORCHESTRATOR] ${output.action} | ${winner.strategyName} @ ${(publicWinnerConfidence * 100).toFixed(0)}% | Confluence: ${confluenceCount}x (sizing: ${sizingMultiplier}x)`);
    if (agreeing.length > 1) {
      console.log(`   Supporting: ${agreeing.filter(r => r !== winner).map(r => r.strategyName).join(', ')}`);
    }

    return output;
  }

  resetNoWickState(scope = null) {
    if (!this.noWickModule || typeof this.noWickModule.reset !== 'function') {
      throw new Error('[STRATEGY-SCOPE] NoWickImbalance reset hook unavailable');
    }
    this.noWickModule.reset(scope);
  }

  /**
   * Get last evaluation for debugging / dashboard
   */
  getLastEvaluation() {
    return this.lastEvaluation;
  }

  /**
   * Register a custom strategy at runtime
   * @param {Object} strategy - { name: string, evaluate: function(ctx) }
   */
  registerStrategy(strategy) {
    if (!strategy.name || typeof strategy.evaluate !== 'function') {
      throw new Error('Strategy must have name and evaluate function');
    }
    this.registeredStrategies.push(strategy);
    this._applyPipelineToggles();
    console.log(`[StrategyOrchestrator] Registered strategy: ${strategy.name}`);
  }

  /**
   * Remove a strategy by name
   */
  removeStrategy(name) {
    for (const strategy of this.registeredStrategies) {
      if (strategy.name === name) this.builtinStrategies.delete(strategy);
    }
    this.registeredStrategies = this.registeredStrategies.filter(s => s.name !== name);
    this._applyPipelineToggles();
    console.log(`[StrategyOrchestrator] Removed strategy: ${name}`);
  }

  /**
   * Get stats for monitoring
   */
  getStats() {
    return {
      registeredStrategies: this.strategies.map(s => s.name),
      evaluationCount: this.evalCount,
      lastResult: this.lastEvaluation ? {
        action: this.lastEvaluation.action,
        winner: this.lastEvaluation.winnerStrategy,
        confluence: this.lastEvaluation.confluence?.count || 0,
      } : null,
    };
  }
}

module.exports = { StrategyOrchestrator };
