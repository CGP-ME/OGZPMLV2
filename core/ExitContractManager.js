/**
 * ExitContractManager.js - Strategy-Owned Exit System
 * =====================================================
 * Each trade stores its own exit conditions frozen at entry.
 * Exit evaluation checks ONLY the trade's contract, not aggregate confidence.
 *
 * ARCHITECTURE:
 * - Entry: Strategy generates exitContract with SL/TP/invalidation
 * - Trade: exitContract stored on trade object, immutable after entry
 * - Exit: Only check this trade's contract, ignore other strategies
 *
 * FIX 2026-02-17: Stops premature exits caused by unrelated strategy confidence drops
 *
 * @module core/ExitContractManager
 */

'use strict';

// Phase 1 REWRITE: Single source of truth for all trading params
const ConfigLoader = require('../foundation/ConfigLoader');
const { assertExplicitExitOwnership } = require('./dto/ExitContractOwnership');
const { IndicatorCalculator } = require('./IndicatorCalculator');
const PolicyBuilder = require('./PolicyBuilder');
const ProfitExitPlanner = require('./ProfitExitPlanner');
const { emitTrace } = require('./TraceSpine');
const EMASMACrossoverSignal = require('../modules/EMASMACrossoverSignal');
const { c: strategyCandleClose } = require('./CandleHelper');
const { RegimeDetector } = require('./RegimeDetector');
const { isDeepStrictEqual } = require('node:util');

// Phase 10: Delegate to individual exit checkers
const StopLossChecker = require('./exit/StopLossChecker');
const MaxHoldChecker = require('./exit/MaxHoldChecker');
// Phase 11: Break-even state machine (single source of truth)

function firstNonEmptyString(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return null;
}

function finiteOrNull(value) {
  if (value === null) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function positiveFiniteOrNull(value) {
  const numeric = finiteOrNull(value);
  return numeric !== null && numeric > 0 ? numeric : null;
}

function positiveIntegerOrNull(value) {
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric > 0 ? numeric : null;
}

function activeTradeDirection(trade) {
  const direction = typeof trade?.direction === 'string' ? trade.direction.trim() : '';
  return direction === 'long' || direction === 'short' ? direction : null;
}

function activeTradeDirectionRefusal(trade, caller) {
  const tradeId = firstNonEmptyString(trade?.id, trade?.orderId) || '<unknown>';
  const details = `[ExitContractManager] ${caller}: active trade ${tradeId} missing valid direction; refusing direction-dependent exit math`;
  console.error(details);
  return {
    code: 'active_trade_direction_unknown',
    tradeId,
    symbol: firstNonEmptyString(trade?.symbol),
    details,
  };
}

function activeTradeDirectionRefusalExitResult(trade, caller) {
  const refusal = activeTradeDirectionRefusal(trade, caller);
  return {
    shouldExit: false,
    exitReason: null,
    details: refusal.details,
    directionIntegrityRefusal: true,
    refusalCode: refusal.code,
    tradeId: refusal.tradeId,
    symbol: refusal.symbol,
  };
}

function candleClose(candle) {
  return finiteOrNull(candle?.c ?? candle?.close ?? candle?.price);
}

function candleHigh(candle) {
  return finiteOrNull(candle?.h ?? candle?.high ?? candleClose(candle));
}

function candleLow(candle) {
  return finiteOrNull(candle?.l ?? candle?.low ?? candleClose(candle));
}

function resolveRsiForPeriod(indicators, priceHistory, period) {
  const keyedValue = finiteOrNull(indicators?.[`rsi${period}`]);
  if (keyedValue !== null) return keyedValue;
  if (!Array.isArray(priceHistory)) return null;
  return finiteOrNull(IndicatorCalculator.calculateRSI(priceHistory, period));
}

function normalizeTimeframeValue(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function cloneExitContract(contract) {
  const { timeframes, profitManagement, ...runtimeContract } = contract || {};
  return { ...runtimeContract, profitManagement: structuredClone(profitManagement) };
}

function resolveTimeframeContract(contract, timeframe) {
  const baseContract = cloneExitContract(contract);
  const normalizedTimeframe = normalizeTimeframeValue(timeframe);
  const timeframeContract = normalizedTimeframe && contract?.timeframes?.[normalizedTimeframe];
  if (!timeframeContract || typeof timeframeContract !== 'object' || Array.isArray(timeframeContract)) {
    return baseContract;
  }
  return {
    ...baseContract,
    ...cloneExitContract(timeframeContract),
  };
}

const MISSING_EXIT_CONTRACT_VALUE = Symbol('missing_exit_contract_value');
const EXIT_CONTRACT_VALUE_FIELDS = [
  'strategyName',
  'stopLossPercent',
  'takeProfitPercent',
  'trailingStopPercent',
  'trailingActivation',
  'maxHoldTimeMinutes',
  'stopType',
  'atrStopMult',
  'atrPeriod',
  'trailType',
  'trailAtrMult',
  'trailChannelBars',
  'tpMode',
  'tpAtrMultiple',
  'maxHoldMode',
  'partialExit',
  'useStructuralExits',
  'maxConcurrentEntries',
  'scaleIn',
  'invalidationConditions',
  'minConfidence',
  'atrMinPercent',
  'donchianChannelUpper',
  'donchianChannelLower',
  'tsmLookback',
  'tsmEntryTrailingReturn',
  'profitManagement',
];

function readRuntimeContractValue(path) {
  return ConfigLoader.get(path, MISSING_EXIT_CONTRACT_VALUE);
}

function hasRuntimeContractOverride(strategyName, timeframe) {
  const normalizedTimeframe = normalizeTimeframeValue(timeframe);
  return EXIT_CONTRACT_VALUE_FIELDS.some((field) => (
    readRuntimeContractValue(`exitContracts.${strategyName}.${field}`) !== MISSING_EXIT_CONTRACT_VALUE
    || (
      normalizedTimeframe
      && readRuntimeContractValue(`exitContracts.${strategyName}.timeframes.${normalizedTimeframe}.${field}`) !== MISSING_EXIT_CONTRACT_VALUE
    )
  ));
}

function applyRuntimeExitContractOverrides(contract, strategyName, timeframe) {
  const normalizedTimeframe = normalizeTimeframeValue(timeframe);
  const resolved = { ...contract };

  for (const field of EXIT_CONTRACT_VALUE_FIELDS) {
    const value = readRuntimeContractValue(`exitContracts.${strategyName}.${field}`);
    if (value !== MISSING_EXIT_CONTRACT_VALUE) {
      resolved[field] = value;
    }
  }

  if (normalizedTimeframe) {
    for (const field of EXIT_CONTRACT_VALUE_FIELDS) {
      const value = readRuntimeContractValue(`exitContracts.${strategyName}.timeframes.${normalizedTimeframe}.${field}`);
      if (value !== MISSING_EXIT_CONTRACT_VALUE) {
        resolved[field] = value;
      }
    }
  }

  return resolved;
}

function normalizeRuntimeContract(contract, strategyName) {
  const normalized = PolicyBuilder.normalizeContract(strategyName, contract);
  if (strategyName === 'DonchianBreakout') {
    if (
      normalized.stopType !== 'structural'
      || normalized.trailType !== 'channel'
      || normalized.tpMode !== 'off'
      || normalized.maxHoldMode !== 'off'
    ) {
      throw new Error('[ExitContractManager] DonchianBreakout contract must remain structural/channel/tp-off/maxHold-off');
    }
  }
  if (strategyName === 'TimeSeriesMomentum') {
    if (normalized.tpMode !== 'off' || normalized.maxHoldMode !== 'off') {
      throw new Error('[ExitContractManager] TimeSeriesMomentum contract must keep tpMode/maxHoldMode off');
    }
  }
  return {
    ...contract,
    ...normalized,
  };
}

function buildStrategyContract(contract, strategyName, timeframe) {
  return normalizeRuntimeContract(applyRuntimeExitContractOverrides(
    resolveTimeframeContract(contract, timeframe),
    strategyName,
    timeframe
  ), strategyName);
}

function cloneScaleInPolicy(policy) {
  if (!policy || typeof policy !== 'object' || Array.isArray(policy)) return null;
  return {
    ...policy,
    addSizingLadder: Array.isArray(policy.addSizingLadder)
      ? policy.addSizingLadder.slice()
      : policy.addSizingLadder,
  };
}

function applyConcurrencyContractDefaults(contract, defaults) {
  const resolved = { ...contract };
  if (!Object.prototype.hasOwnProperty.call(resolved, 'maxConcurrentEntries')) {
    resolved.maxConcurrentEntries = defaults.maxConcurrentEntries;
  }
  if (!Object.prototype.hasOwnProperty.call(resolved, 'scaleIn')) {
    resolved.scaleIn = cloneScaleInPolicy(defaults.scaleIn);
  } else {
    resolved.scaleIn = cloneScaleInPolicy(resolved.scaleIn);
  }
  return resolved;
}

/**
 * Exit contracts now come from ConfigLoader (single source of truth)
 * Phase 1 REWRITE: Eliminated hardcoded duplicates - ConfigLoader owns all trading params
 */
class ExitContractManager {
  constructor() {
    // Phase 10: Delegate to individual checkers
    this.stopLossChecker = new StopLossChecker();
    this.maxHoldChecker = new MaxHoldChecker();
  }

  /**
   * Get default exit contract for a strategy type
   * @param {string} strategyName - Name of the strategy
   * @returns {Object} Exit contract with SL/TP/invalidation
   */
  getDefaultContract(strategyName, context = {}) {
    const defaultContracts = ConfigLoader.get('exitContracts');
    // FIX 2026-02-24: Validate strategyName is a string (Phase 12 fuzzing)
    if (typeof strategyName !== 'string' || !strategyName) {
      strategyName = 'default';
    }
    const timeframe = normalizeTimeframeValue(context?.timeframe);

    // Try exact match first
    if (defaultContracts[strategyName]) {
      return applyConcurrencyContractDefaults(
        buildStrategyContract(defaultContracts[strategyName], strategyName, timeframe),
        defaultContracts.default
      );
    }

    // Try partial match
    const lowerName = strategyName.toLowerCase();
    if (lowerName.includes('ema') || lowerName.includes('crossover')) {
      return applyConcurrencyContractDefaults(
        buildStrategyContract(defaultContracts.EMASMACrossover, strategyName, timeframe),
        defaultContracts.default
      );
    }
    if (lowerName.includes('sweep') || lowerName.includes('liquidity')) {
      return applyConcurrencyContractDefaults(
        buildStrategyContract(defaultContracts.LiquiditySweep, strategyName, timeframe),
        defaultContracts.default
      );
    }
    if (lowerName.includes('sr') || lowerName.includes('support') || lowerName.includes('resistance')) {
      return applyConcurrencyContractDefaults(
        buildStrategyContract(defaultContracts.MADynamicSR, strategyName, timeframe),
        defaultContracts.default
      );
    }
    if (lowerName.includes('candle') || lowerName.includes('pattern')) {
      return applyConcurrencyContractDefaults(
        buildStrategyContract(defaultContracts.CandlePattern, strategyName, timeframe),
        defaultContracts.default
      );
    }
    if (lowerName.includes('regime')) {
      return applyConcurrencyContractDefaults(
        buildStrategyContract(defaultContracts.MarketRegime, strategyName, timeframe),
        defaultContracts.default
      );
    }
    return applyConcurrencyContractDefaults(
      buildStrategyContract(defaultContracts.default, strategyName, timeframe),
      defaultContracts.default
    );
  }

  /**
   * Check if exit conditions are met for a trade
   * Phase 10: Delegates to individual checkers
   * @param {Object} trade - Trade object with exitContract
   * @param {number} currentPrice - Current market price
   * @param {Object} context - { indicators, accountBalance, initialBalance, currentTime }
   * @returns {Object} { shouldExit, exitReason, details }
   */
  checkExitConditions(trade, currentPrice, context = {}) {
    if (!trade || !trade.entryPrice) {
      return { shouldExit: false, exitReason: null, details: 'No valid trade' };
    }

    const entryPrice = trade.entryPrice;
    const direction = activeTradeDirection(trade);
    if (!direction) {
      return activeTradeDirectionRefusalExitResult(trade, 'checkExitConditions');
    }
    // PnL depends on direction: LONG = (exit-entry), SHORT = (entry-exit)
    const isShort = direction === 'short';
    const pnlPercent = isShort
      ? ((entryPrice - currentPrice) / entryPrice) * 100  // SHORT: profit when price drops
      : ((currentPrice - entryPrice) / entryPrice) * 100; // LONG: profit when price rises
    // EXIT-MED-01: throw on missing context.currentTime instead of falling back
    // to Date.now(). TradingLoop:175 always passes marketData.timestamp ?? Date.now()
    // so this throw catches genuine caller-contract violations only (backtests
    // that bypass TradingLoop).
    if (!Number.isFinite(context.currentTime)) {
      throw new Error(`[EXIT-MED-01] checkExitConditions: context.currentTime non-finite (got ${context.currentTime}) — caller must supply marketData.timestamp`);
    }
    const holdTimeMinutes = (context.currentTime - trade.entryTime) / 60000;

    if (trade.exitContract) {
      assertExplicitExitOwnership(trade.exitContract, 'ExitContractManager.checkExitConditions');
    }
    const contract = trade.exitContract || this.getDefaultContract(trade.entryStrategy || 'default', context);
    assertExplicitExitOwnership(contract, 'ExitContractManager.checkExitConditions');
    // Ensure trade has contract for checkers
    if (!trade.exitContract) trade.exitContract = contract;

    // PRIORITY ORDER: StopLoss > MaxHold > Invalidation > dynamic trailing > profit planner.
    // ExitContractManager is the single exit coordinator. ProfitExitPlanner is
    // stateless and emits intent only; OrderExecutor executes and StateManager
    // mutates from confirmed execution facts.

    // 1. Stop loss + universal circuit breakers (hard stop, account drawdown, strategy SL with BE)
    const slResult = this.stopLossChecker.check(trade, currentPrice, pnlPercent, context);
    if (slResult.shouldExit) return slResult;

    // 2. Max hold time (safety timeout)
    const mhResult = this.maxHoldChecker.check(trade, holdTimeMinutes, pnlPercent);
    if (mhResult.shouldExit) return mhResult;

    // 5. Invalidation conditions (stays in ECM — strategy-specific)
    let invalidation = null;
    if (contract.invalidationConditions && contract.invalidationConditions.length > 0) {
      invalidation = this.checkInvalidationConditions(
        contract.invalidationConditions,
        trade,
        context.indicators || {},
        { ...context, currentPrice }
      );
      if (invalidation.triggered) {
        return {
          shouldExit: true,
          exitReason: 'invalidation',
          details: `${trade.entryStrategy || 'Strategy'} invalidated: ${invalidation.reason}`,
          confidence: 90,
          ...(invalidation.emaCrossReversal ? { emaCrossReversal: invalidation.emaCrossReversal } : {}),
          ...(invalidation.regimeChange ? { regimeChange: invalidation.regimeChange } : {}),
        };
      }
    }

    const channelTrailResult = this._checkChannelTrail(contract, trade, currentPrice, context);
    if (channelTrailResult.shouldExit) return channelTrailResult;

    const profitStopResult = this._checkProfitStopState(trade, currentPrice);
    if (profitStopResult.shouldExit) return profitStopResult;

    const plannerSnapshot = this._buildProfitPlannerSnapshot(trade, currentPrice, context);
    if (plannerSnapshot.skipped) {
      return {
        shouldExit: false,
        exitReason: null,
        details: `Profit planner skipped: ${plannerSnapshot.reason}`,
        profitPlannerSkipped: plannerSnapshot.reason,
        profitPlannerMissing: plannerSnapshot.missing || null,
        ...(invalidation?.emaCrossReversal ? { emaCrossReversal: invalidation.emaCrossReversal } : {}),
        ...(invalidation?.regimeChange ? { regimeChange: invalidation.regimeChange } : {}),
      };
    }

    const profitIntent = ProfitExitPlanner.plan(plannerSnapshot.snapshot, { currentPrice });
    if (profitIntent.action === 'exit_full' || profitIntent.action === 'exit_partial') {
      return {
        shouldExit: true,
        exitReason: profitIntent.reason,
        details: `Profit planner exit: ${profitIntent.reason}`,
        confidence: 100,
        exitFraction: profitIntent.exitFraction,
        exitIntent: profitIntent,
      };
    }

    const profitStopUpdate = this._updateProfitStopState(trade, currentPrice, pnlPercent, context);

    // No exit condition met
    return {
      shouldExit: false,
      exitReason: null,
      details: `Holding: P&L ${pnlPercent.toFixed(2)}%, hold ${holdTimeMinutes.toFixed(0)} min`,
      profitPlanner: profitIntent,
      profitStopUpdate,
      ...(invalidation?.emaCrossReversal ? { emaCrossReversal: invalidation.emaCrossReversal } : {}),
      ...(invalidation?.regimeChange ? { regimeChange: invalidation.regimeChange } : {}),
    };
  }

  /**
   * Check strategy-specific invalidation conditions
   * @param {Array} conditions - Array of condition strings
   * @param {Object} trade - Trade object
   * @param {Object} indicators - Current market indicators
   * @returns {Object} { triggered, reason }
   */
  checkInvalidationConditions(conditions, trade, indicators, context = {}) {
    const invalidation = ConfigLoader.get('internals.exitPolicy.invalidation');
    let emaCrossReversal = null;
    let regimeChange = null;
    for (const condition of conditions) {
      switch (condition) {
        case 'donchian_channel_reentry': {
          const price = finiteOrNull(context.currentPrice ?? indicators.price);
          const upper = finiteOrNull(trade.exitContract?.donchianChannelUpper);
          const lower = finiteOrNull(trade.exitContract?.donchianChannelLower);
          const direction = activeTradeDirection(trade);
          if (!direction) {
            return { triggered: false, reason: 'active_trade_direction_unknown', refused: true };
          }
          const isShort = direction === 'short';
          if (!isShort && price !== null && upper !== null && price <= upper) {
            return { triggered: true, reason: 'Donchian breakout closed back inside entry channel' };
          }
          if (isShort && price !== null && lower !== null && price >= lower) {
            return { triggered: true, reason: 'Donchian breakdown closed back inside entry channel' };
          }
          break;
        }

        case 'tsm_return_flip': {
          const lookback = positiveIntegerOrNull(trade.exitContract?.tsmLookback);
          const candles = Array.isArray(context.priceHistory) ? context.priceHistory : [];
          if (lookback === null || candles.length <= lookback) break;
          const current = candleClose(candles[candles.length - 1]);
          const past = candleClose(candles[candles.length - 1 - lookback]);
          if (current === null || past === null || past <= 0) break;
          const trailingReturn = (current - past) / past;
          const direction = activeTradeDirection(trade);
          if (!direction) {
            return { triggered: false, reason: 'active_trade_direction_unknown', refused: true };
          }
          const isShort = direction === 'short';
          if (!isShort && trailingReturn <= 0) {
            return { triggered: true, reason: `TSM lookback return flipped non-positive: ${(trailingReturn * 100).toFixed(2)}%` };
          }
          if (isShort && trailingReturn >= 0) {
            return { triggered: true, reason: `TSM lookback return flipped non-negative: ${(trailingReturn * 100).toFixed(2)}%` };
          }
          break;
        }

        case 'ema_cross_reversal': {
          const direction = activeTradeDirection(trade);
          if (!direction) {
            return { triggered: false, reason: 'active_trade_direction_unknown', refused: true };
          }
          const input = trade.frozenExitPolicy?.contract?.emaCrossReversal;
          const definition = input?.definition;
          const expectedAlgorithm = EMASMACrossoverSignal.EMA_REVERSAL_ALGORITHM;
          const supportedDefinition = definition
            && Object.keys(expectedAlgorithm).every(key => definition[key] === expectedAlgorithm[key])
            && Number.isSafeInteger(definition.fastPeriod) && definition.fastPeriod > 0
            && Number.isSafeInteger(definition.slowPeriod) && definition.slowPeriod > definition.fastPeriod
            && definition.pair === `ema${definition.fastPeriod}_${definition.slowPeriod}`;
          const candles = Array.isArray(context.priceHistory) ? context.priceHistory : [];
          const closes = candles.map(strategyCandleClose);
          let unavailable = !input ? 'missing_entry_ema_reversal_input'
            : !supportedDefinition
              ? 'unsupported_entry_ema_definition'
              : !Number.isFinite(input.entry?.fastValue) || !Number.isFinite(input.entry?.slowValue)
                ? 'missing_entry_ema_values'
                : !input.timeframe || input.timeframe !== trade.timeframe || context.timeframe !== trade.timeframe
                  ? 'ema_reversal_timeframe_mismatch'
                  : closes.length < definition.slowPeriod ? 'insufficient_ema_reversal_history'
                    : !closes.every(Number.isFinite) ? 'invalid_ema_reversal_history' : null;
          const currentFastEma = unavailable ? null : EMASMACrossoverSignal.calculateEMA(closes, definition.fastPeriod);
          const currentSlowEma = unavailable ? null : EMASMACrossoverSignal.calculateEMA(closes, definition.slowPeriod);
          if (!unavailable && (!Number.isFinite(currentFastEma) || !Number.isFinite(currentSlowEma))) {
            unavailable = 'invalid_ema_reversal_measurement';
          }
          emaCrossReversal = { available: unavailable === null, reason: unavailable,
            definition: definition || null, entry: input?.entry || null, timeframe: input?.timeframe || null,
            current: { fastValue: currentFastEma, slowValue: currentSlowEma, historyLength: closes.length,
              observedAtMs: candles.at(-1)?.etime ?? null } };
          if (unavailable) {
            console.error(`[EXIT-POLICY] trade ${trade.id || trade.orderId}: ${unavailable}; EMA reversal unevaluated, other exits remain active`);
            emitTrace(context, 'EXIT_POLICY_ALARM', {
              traceId: context.traceId, signalId: context.signalId,
              tradeId: trade.id || trade.orderId, symbol: trade.symbol || context.symbol,
              reason: unavailable, policyHash: trade.frozenExitPolicy?.policyHash,
              operation: 'ema_cross_reversal', emaCrossReversal,
            });
            break;
          }
          const entryFastEma = input.entry.fastValue;
          const entrySlowEma = input.entry.slowValue;
          const enteredBullishOrFlat = entryFastEma >= entrySlowEma;
          const enteredBearishOrFlat = entryFastEma <= entrySlowEma;
          const currentBullish = currentFastEma > currentSlowEma;
          const currentBearish = currentFastEma < currentSlowEma;
          if (direction === 'long' && enteredBullishOrFlat && currentBearish) {
            return { triggered: true, reason: 'EMA cross reversed against long (bullish/flat to bearish)', emaCrossReversal };
          }
          if (direction === 'short' && enteredBearishOrFlat && currentBullish) {
            return { triggered: true, reason: 'EMA cross reversed against short (bearish/flat to bullish)', emaCrossReversal };
          }
          break;
        }

        case 'regime_change': {
          const entry = trade.frozenExitPolicy?.contract?.regimeChange;
          const current = context.regimeInput;
          const supported = RegimeDetector.INPUT_DEFINITION;
          const unavailable = !entry ? 'missing_entry_regime_provenance'
            : entry.available !== true ? `entry_${entry.reason || 'regime_unavailable'}`
              : !current ? 'missing_current_regime_input'
                : current.available !== true ? `current_${current.reason || 'regime_unavailable'}`
                  : !entry.timeframe || entry.timeframe !== trade.timeframe
                    || current.timeframe !== trade.timeframe || context.timeframe !== trade.timeframe
                    ? 'regime_timeframe_mismatch'
                    : !entry.definition || !current.definition
                      || [entry.definition, current.definition].some(definition =>
                        Object.keys(supported).some(key => definition[key] !== supported[key]))
                      ? 'unsupported_regime_definition'
                      : !isDeepStrictEqual(entry.definition, current.definition)
                        ? 'regime_definition_changed'
                        : typeof trade.regimeAtEntry !== 'string' || !trade.regimeAtEntry
                          || entry.regime !== trade.regimeAtEntry
                          ? 'entry_regime_record_mismatch'
                          : typeof current.regime !== 'string' || !current.regime
                            ? 'current_regime_label_unavailable' : null;
          regimeChange = { available: unavailable === null, reason: unavailable,
            entry: entry || null, current: current || null, regimeAtEntry: trade.regimeAtEntry ?? null };
          if (unavailable) {
            console.error(`[EXIT-POLICY] trade ${trade.id || trade.orderId}: ${unavailable}; regime change unevaluated, other exits remain active`);
            emitTrace(context, 'EXIT_POLICY_ALARM', {
              traceId: context.traceId, signalId: context.signalId,
              tradeId: trade.id || trade.orderId, symbol: trade.symbol || context.symbol,
              reason: unavailable, policyHash: trade.frozenExitPolicy?.policyHash,
              operation: 'regime_change', regimeChange,
            });
            break;
          }
          if (trade.regimeAtEntry !== current.regime) {
            return { triggered: true, reason: `Regime changed: ${trade.regimeAtEntry} → ${current.regime}`, regimeChange };
          }
          break;
        }

        case 'rsi_exit_long':
        case 'rsi2_exit_long': {
          const isLong = trade.direction === 'long' || trade.action === 'BUY';
          const threshold = finiteOrNull(trade.exitContract?.rsiExitLong);
          const period = trade.exitContract.rsiPeriod;
          const currentRsi = resolveRsiForPeriod(indicators, context.priceHistory, period);
          const thresholdReached = condition === 'rsi_exit_long'
            ? currentRsi > threshold
            : currentRsi >= threshold;
          if (isLong && threshold !== null && currentRsi !== null && thresholdReached) {
            return { triggered: true, reason: `RSI${period} long exit threshold reached: ${currentRsi.toFixed(1)} ${condition === 'rsi_exit_long' ? '>' : '>='} ${threshold}` };
          }
          break;
        }

        case 'sr_level_broken':
          // Support/resistance level that triggered entry is now broken
          if (trade.customMetadata?.srLevel) {
            const level = trade.customMetadata.srLevel;
            if (level.type === 'support' && indicators.price < level.price * invalidation.supportBreak) {
              return { triggered: true, reason: `Support broken at ${level.price}` };
            }
            if (level.type === 'resistance' && indicators.price > level.price * invalidation.resistanceBreak) {
              return { triggered: true, reason: `Resistance broken at ${level.price}` };
            }
          }
          break;

        case 'pattern_negated':
          // Candle pattern that triggered entry is negated
          // This would need pattern-specific logic
          break;

        case 'sweep_invalidated':
          // Liquidity sweep setup is invalidated
          if (trade.customMetadata?.sweepBox) {
            const box = trade.customMetadata.sweepBox;
            // If price breaks back through the box in the wrong direction
            if (trade.direction === 'buy' && indicators.price < box.low * invalidation.sweepBreak) {
              return { triggered: true, reason: 'Sweep box broken to downside' };
            }
          }
          break;

        case 'mtf_divergence':
          // Multi-timeframe alignment broke down
          if (trade.entryIndicators?.mtfAlignment &&
              indicators.mtfAlignment &&
              trade.entryIndicators.mtfAlignment !== indicators.mtfAlignment) {
            return { triggered: true, reason: 'MTF alignment diverged' };
          }
          break;
      }
    }

    if (regimeChange) {
      return { triggered: false, reason: null, regimeChange, ...(emaCrossReversal ? { emaCrossReversal } : {}) };
    }
    return { triggered: false, reason: null, ...(emaCrossReversal ? { emaCrossReversal } : {}) };
  }

  _checkChannelTrail(contract, trade, currentPrice, context = {}) {
    if (contract.trailType !== 'channel') {
      return { shouldExit: false };
    }
    const bars = positiveIntegerOrNull(contract.trailChannelBars);
    const candles = Array.isArray(context.priceHistory) ? context.priceHistory : [];
    const price = positiveFiniteOrNull(currentPrice);
    if (bars === null || candles.length <= bars || price === null) {
      return { shouldExit: false };
    }

    const completed = candles.slice(Math.max(0, candles.length - bars - 1), candles.length - 1);
    if (completed.length < bars) {
      return { shouldExit: false };
    }
    const lows = completed.map(candleLow).filter(value => value !== null);
    const highs = completed.map(candleHigh).filter(value => value !== null);
    if (lows.length !== completed.length || highs.length !== completed.length) {
      return { shouldExit: false };
    }

    const direction = activeTradeDirection(trade);
    if (!direction) {
      return activeTradeDirectionRefusalExitResult(trade, '_checkChannelTrail');
    }
    const isShort = direction === 'short';
    const channelStop = isShort ? Math.max(...highs) : Math.min(...lows);
    const crossed = isShort ? price >= channelStop : price <= channelStop;
    if (!crossed) {
      return { shouldExit: false };
    }

    return {
      shouldExit: true,
      exitReason: 'channel_trail',
      details: `${trade.entryStrategy || 'Strategy'} channel trail: current price ${price.toFixed(2)} crossed ${bars}-bar ${isShort ? 'high' : 'low'} ${channelStop.toFixed(2)}`,
      confidence: 100,
      meta: {
        trailType: 'channel',
        trailChannelBars: bars,
        channelStop,
      },
    };
  }

  /**
   * Update trade's max profit for trailing stop calculation
   * Phase 10: Delegates to TrailingStopChecker (single owner of maxProfitPercent)
   * @param {Object} trade - Trade object
   * @param {number} currentPrice - Current market price
   * @returns {number} Updated max profit percent
   */
  updateMaxProfit(trade, currentPrice) {
    if (!trade || !trade.entryPrice) return 0;

    const price = positiveFiniteOrNull(currentPrice);
    const entryPrice = positiveFiniteOrNull(trade.entryPrice);
    if (price === null || entryPrice === null) {
      return Number.isFinite(Number(trade.maxProfitPercent)) ? Number(trade.maxProfitPercent) : 0;
    }

    const previousMax = Number.isFinite(Number(trade.maxProfitPercent)) ? Number(trade.maxProfitPercent) : 0;
    const direction = activeTradeDirection(trade);
    if (!direction) {
      activeTradeDirectionRefusal(trade, 'updateMaxProfit');
      return previousMax;
    }
    const isShort = direction === 'short';
    const pnlPercent = isShort
      ? ((entryPrice - price) / entryPrice) * 100
      : ((price - entryPrice) / entryPrice) * 100;

    trade.maxProfitPercent = Math.max(previousMax, pnlPercent);
    trade.maxFavorableExcursionPercent = trade.maxProfitPercent;

    const previousAdverse = Number.isFinite(Number(trade.maxAdverseExcursionPercent))
      ? Number(trade.maxAdverseExcursionPercent)
      : 0;
    trade.maxAdverseExcursionPercent = Math.min(previousAdverse, pnlPercent);

    if (isShort) {
      const currentLow = positiveFiniteOrNull(trade.lowestPrice);
      trade.lowestPrice = currentLow === null ? price : Math.min(currentLow, price);
    } else {
      const currentHigh = positiveFiniteOrNull(trade.highestPrice);
      trade.highestPrice = currentHigh === null ? price : Math.max(currentHigh, price);
    }

    if (!Number.isFinite(Number(trade.currentStop)) || Number(trade.currentStop) <= 0) {
      const stopPercent = finiteOrNull(trade.exitContract?.stopLossPercent);
      if (stopPercent !== null && stopPercent !== 0) {
        const stopDistance = Math.abs(stopPercent) / 100;
        trade.currentStop = isShort ? entryPrice * (1 + stopDistance) : entryPrice * (1 - stopDistance);
        trade.initialStop = trade.currentStop;
      }
    }

    return trade.maxProfitPercent;
  }

  _checkProfitStopState(trade, currentPrice) {
    const stop = positiveFiniteOrNull(trade?.currentStop);
    const price = positiveFiniteOrNull(currentPrice);
    if (stop === null || price === null || (!trade.trailingActive && !trade.breakevenActive)) {
      return { shouldExit: false };
    }

    const direction = activeTradeDirection(trade);
    if (!direction) {
      return activeTradeDirectionRefusalExitResult(trade, '_checkProfitStopState');
    }
    const isShort = direction === 'short';
    const crossedStop = isShort ? price >= stop : price <= stop;
    if (!crossedStop) {
      return { shouldExit: false };
    }

    const reason = trade.trailingActive ? 'trailing_stop' : 'break_even';
    return {
      shouldExit: true,
      exitReason: reason,
      details: `${reason}: current price ${price.toFixed(2)} crossed managed stop ${stop.toFixed(2)}`,
      confidence: 100,
      meta: {
        currentStop: stop,
        trailingActive: trade.trailingActive === true,
        breakevenActive: trade.breakevenActive === true,
      },
    };
  }

  _updateProfitStopState(trade, currentPrice, pnlPercent, context = {}) {
    const price = positiveFiniteOrNull(currentPrice);
    const entryPrice = positiveFiniteOrNull(trade?.entryPrice);
    if (price === null || entryPrice === null) {
      return { updated: false, reason: 'invalid_price' };
    }

    const profitPercent = finiteOrNull(pnlPercent);
    if (profitPercent === null) {
      return { updated: false, reason: 'invalid_profit' };
    }

    const trailing = this._updateTrailingStopState(trade, price, profitPercent, context);
    const breakeven = this._updateBreakevenStopState(trade, price, profitPercent);
    const missing = [trailing, breakeven].filter(result => result.reason?.startsWith('missing_entry_'));
    if (missing.length) {
      // Legacy state has no recoverable entry settings. Quarantine only the
      // unprovable stop update; existing stops and all other exits still run.
      const reason = missing.map(result => result.reason).join(', ');
      console.error(`[EXIT-POLICY] trade ${trade.id || trade.orderId}: ${reason}; existing stops preserved, no current-config backfill`);
      emitTrace(context, 'EXIT_POLICY_ALARM', {
        traceId: context.traceId, signalId: context.signalId,
        tradeId: trade.id || trade.orderId, symbol: trade.symbol || context.symbol,
        reason, policyHash: trade.frozenExitPolicy?.policyHash,
        operation: 'managed_stop_update', currentStop: trade.currentStop ?? null,
      });
    }
    return { updated: trailing.updated || breakeven.updated, trailing, breakeven };
  }

  _updateTrailingStopState(trade, currentPrice, pnlPercent, context = {}) {
    const contract = trade.exitContract || {};
    if (contract.trailType === 'channel') {
      return { updated: false, reason: 'channel_trail_owned_by_contract' };
    }
    const trailConfig = trade.frozenExitPolicy?.profitManagement?.trail;
    if (!trailConfig) {
      return { updated: false, reason: 'missing_entry_trail_policy' };
    }
    if (trailConfig.enabled !== true) {
      return { updated: false, reason: 'trailing_disabled' };
    }

    const minActivation = finiteOrNull(contract.trailType === 'percent'
      ? contract.trailingActivation
      : trailConfig.minActivationPercent);
    if (minActivation === null || pnlPercent < minActivation) {
      return { updated: false, reason: 'insufficient_profit' };
    }

    const indicators = context.indicators || {};
    const entryAtrPeriod = trade.frozenExitPolicy?.contract?.atrPeriod;
    const atr = contract.trailType === 'atr'
      ? positiveFiniteOrNull(IndicatorCalculator.calculateATR(context.priceHistory, entryAtrPeriod))
      : (positiveFiniteOrNull(indicators.atr)
        || positiveFiniteOrNull(indicators.volatility)
        || positiveFiniteOrNull(context.volatility));
    const contractAtrMultiplier = contract.trailAtrMult === null || contract.trailAtrMult === undefined
      ? null
      : finiteOrNull(contract.trailAtrMult);
    const atrMultiplier = contractAtrMultiplier ?? finiteOrNull(trailConfig.atrMultiplier);
    if (contract.trailType === 'atr' && (atr === null || atrMultiplier === null || atrMultiplier <= 0)) {
      return { updated: false, reason: 'missing_atr' };
    }

    let trailDistance = contract.trailType === 'percent'
      ? contract.trailingStopPercent / 100
      : (atr / currentPrice) * atrMultiplier;

    const direction = activeTradeDirection(trade);
    if (!direction) {
      activeTradeDirectionRefusal(trade, '_updateTrailingStopState');
      return { updated: false, reason: 'active_trade_direction_unknown' };
    }
    const trend = String(indicators.trend || context.trend || '').toLowerCase();
    const isBullTrend = trend === 'bullish' || trend === 'uptrend' || trend === 'trending_up' || trend === 'up';
    const isBearTrend = trend === 'bearish' || trend === 'downtrend' || trend === 'trending_down' || trend === 'down';
    const trendSupportsTrade = (direction === 'long' && isBullTrend) || (direction === 'short' && isBearTrend);
    const rsi = finiteOrNull(indicators.rsi ?? context.rsi);
    const trendWidenMultiplier = finiteOrNull(trailConfig.trendWidenMultiplier);
    if (trendSupportsTrade && rsi !== null && trendWidenMultiplier !== null && trendWidenMultiplier > 1) {
      const trendStrength = direction === 'long'
        ? Math.max(0, (rsi - 50) / 50)
        : Math.max(0, (50 - rsi) / 50);
      trailDistance *= 1 + ((trendWidenMultiplier - 1) * trendStrength);
    }

    const ratchetThreshold = finiteOrNull(trailConfig.profitRatchetThreshold);
    const ratchetRate = finiteOrNull(trailConfig.profitRatchetRate);
    const ratchetFloor = finiteOrNull(trailConfig.profitRatchetFloor);
    if (ratchetThreshold !== null && ratchetRate !== null && ratchetFloor !== null && pnlPercent > ratchetThreshold && ratchetRate > 0) {
      const ratchetFactor = Math.max(ratchetFloor, 1 - ((pnlPercent - ratchetThreshold) * ratchetRate));
      trailDistance *= ratchetFactor;
    }

    const nearestStructure = context.nearestStructure || indicators.nearestStructure || null;
    const structurePrice = positiveFiniteOrNull(nearestStructure?.price);
    const suppliedStructureDistance = finiteOrNull(nearestStructure?.distance);
    const structureDistance = structurePrice !== null
      ? Math.abs(currentPrice - structurePrice) / currentPrice * 100
      : suppliedStructureDistance;
    const structureThreshold = finiteOrNull(trailConfig.structureDistanceThreshold);
    const structureTightenMultiplier = finiteOrNull(trailConfig.structureTightenMultiplier);
    if (structureDistance !== null && structureDistance >= 0 && structureThreshold !== null && structureThreshold > 0
      && structureTightenMultiplier !== null && structureDistance < structureThreshold) {
      const distanceRatio = Math.max(0, Math.min(structureDistance / structureThreshold, 1));
      trailDistance *= Math.max(0, structureTightenMultiplier + ((1 - structureTightenMultiplier) * distanceRatio));
    }

    if (currentPrice > 0) {
      const roundNumberProximity = finiteOrNull(trailConfig.roundNumberProximity);
      const roundNumberTighten = finiteOrNull(trailConfig.roundNumberTighten);
      if (roundNumberProximity !== null && roundNumberTighten !== null) {
        const roundNumbers = [...ConfigLoader.get('internals.exitPolicy.trailing.roundNumberIncrements')];
        for (const increment of roundNumbers) {
          const nearest = Math.round(currentPrice / increment) * increment;
          const distToRound = Math.abs(currentPrice - nearest) / currentPrice * 100;
          if (distToRound < roundNumberProximity) {
            trailDistance *= roundNumberTighten;
            break;
          }
        }
      }
    }

    const minTrailPercent = finiteOrNull(trailConfig.minTrailPercent);
    const maxTrailPercent = finiteOrNull(trailConfig.maxTrailPercent);
    // A configured zero tightening factor still passes through the existing
    // minimum-distance clamp; it must not silently disable the stop update.
    if (!Number.isFinite(trailDistance) || trailDistance < 0 || minTrailPercent === null || maxTrailPercent === null) {
      return { updated: false, reason: 'invalid_trail_distance' };
    }
    const minTrail = Math.max(0, minTrailPercent) / 100;
    const maxTrail = Math.max(minTrail, maxTrailPercent / 100);
    trailDistance = Math.max(minTrail, Math.min(maxTrail, trailDistance));

    const high = positiveFiniteOrNull(trade.highestPrice) || currentPrice;
    const low = positiveFiniteOrNull(trade.lowestPrice) || currentPrice;
    const newStop = direction === 'short'
      ? low * (1 + trailDistance)
      : high * (1 - trailDistance);
    const currentStop = positiveFiniteOrNull(trade.currentStop);
    const shouldImprove = currentStop === null
      || (direction === 'short' ? newStop < currentStop : newStop > currentStop);

    if (!Number.isFinite(newStop) || newStop <= 0 || !shouldImprove) {
      return { updated: false, reason: 'no_improvement' };
    }

    trade.currentStop = newStop;
    trade.trailingActive = true;
    return { updated: true, newStop, trailDistance };
  }

  _updateBreakevenStopState(trade, currentPrice, pnlPercent) {
    const breakEvenConfig = trade.frozenExitPolicy?.profitManagement?.breakEvenStop;
    if (!breakEvenConfig) {
      return { updated: false, reason: 'missing_entry_breakeven_policy' };
    }
    if (breakEvenConfig?.enabled !== true || trade.breakevenActive === true) {
      return { updated: false, reason: 'breakeven_disabled_or_active' };
    }

    const triggerPercent = finiteOrNull(breakEvenConfig.triggerPercent);
    if (triggerPercent === null || pnlPercent < triggerPercent) {
      return { updated: false, reason: 'insufficient_profit' };
    }

    const entryPrice = positiveFiniteOrNull(trade.entryPrice);
    if (entryPrice === null) {
      return { updated: false, reason: 'missing_entry_price' };
    }

    const feeBufferPercent = trade.frozenExitPolicy?.profitManagement?.trail?.feeBufferPercent;
    if (!Number.isFinite(feeBufferPercent) || feeBufferPercent < 0) {
      return { updated: false, reason: 'missing_entry_fee_buffer' };
    }
    const feeBuffer = feeBufferPercent / 100;
    const direction = activeTradeDirection(trade);
    if (!direction) {
      activeTradeDirectionRefusal(trade, '_updateBreakevenStopState');
      return { updated: false, reason: 'active_trade_direction_unknown' };
    }
    const isShort = direction === 'short';
    const breakevenStop = isShort ? entryPrice * (1 - feeBuffer) : entryPrice * (1 + feeBuffer);

    if (isShort ? !(breakevenStop > currentPrice) : !(breakevenStop < currentPrice)) {
      return { updated: false, reason: 'not_beyond_fee_buffer' };
    }

    const currentStop = positiveFiniteOrNull(trade.currentStop);
    const shouldImprove = currentStop === null
      || (isShort ? breakevenStop < currentStop : breakevenStop > currentStop);
    if (!shouldImprove) {
      return { updated: false, reason: 'no_improvement' };
    }

    trade.currentStop = breakevenStop;
    trade.breakevenActive = true;
    return { updated: true, breakevenStop };
  }

  _buildProfitPlannerSnapshot(trade, currentPrice, context) {
    const tradeId = firstNonEmptyString(trade.id, trade.orderId);
    const intentId = firstNonEmptyString(context.intentId, context.signalId, context.traceId);
    const entryPrice = finiteOrNull(trade.entryPrice ?? trade.price);
    const entryOrderQuantity = finiteOrNull(trade.entryOrderQuantity ?? trade.quantity);
    const remainingOrderQuantity = finiteOrNull(trade.remainingOrderQuantity);
    const tradeRevision = finiteOrNull(trade.tradeRevision);
    const maxProfitPercent = finiteOrNull(trade.maxProfitPercent);

    if (!trade.frozenExitPolicy) {
      return {
        skipped: true,
        reason: 'missing_frozen_exit_policy',
        tradeId,
      };
    }
    if (!tradeId || !intentId || !Number.isFinite(entryPrice) || !Number.isFinite(entryOrderQuantity)
      || !Number.isFinite(remainingOrderQuantity) || !Number.isInteger(tradeRevision)) {
      return {
        skipped: true,
        reason: 'missing_profit_planner_snapshot_field',
        tradeId,
        missing: {
          tradeId: !tradeId,
          intentId: !intentId,
          entryPrice: !Number.isFinite(entryPrice),
          entryOrderQuantity: !Number.isFinite(entryOrderQuantity),
          remainingOrderQuantity: !Number.isFinite(remainingOrderQuantity),
          tradeRevision: !Number.isInteger(tradeRevision),
        },
      };
    }

    return {
      skipped: false,
      snapshot: {
        tradeId,
        intentId,
        tradeRevision,
        executionMode: firstNonEmptyString(trade.executionMode, context.executionMode),
        brokerId: firstNonEmptyString(trade.brokerId, context.brokerId),
        accountId: firstNonEmptyString(trade.accountId, context.accountId),
        assetClass: firstNonEmptyString(trade.assetClass, context.assetClass),
        symbol: firstNonEmptyString(trade.symbol, context.symbol),
        timeframe: firstNonEmptyString(trade.timeframe, context.timeframe),
        sessionId: firstNonEmptyString(context.sessionId),
        scopeKey: firstNonEmptyString(trade.scopeKey, context.scopeKey),
        direction: firstNonEmptyString(trade.direction, trade.action),
        entryPrice,
        entryTimeMs: finiteOrNull(trade.entryTime ?? trade.timestamp),
        entryOrderQuantity,
        remainingOrderQuantity,
        quantityUnit: firstNonEmptyString(trade.remainingOrderQuantityUnit, trade.entryOrderQuantityUnit),
        currentPrice,
        maxProfitPercent: maxProfitPercent === null ? null : maxProfitPercent / 100,
        frozenExitPolicy: trade.frozenExitPolicy,
        pendingExitIntent: trade.pendingExitIntent || null,
        beScaleOutState: trade.beScaleOutState,
        tierStates: trade.tierStates,
        priceSource: firstNonEmptyString(context.priceSource),
        eventTimeMs: finiteOrNull(context.eventTimeMs ?? context.currentTime),
        receivedAtMs: finiteOrNull(context.receivedAtMs ?? context.currentTime),
        nowMs: finiteOrNull(context.nowMs ?? context.currentTime),
      },
    };
  }

  /**
   * Create an exit contract from strategy signal
   * @param {string} strategyName - Name of the triggering strategy
   * @param {Object} signal - Strategy's signal object
   * @param {Object} context - Market context at entry (includes timeframe)
   * @returns {Object} Complete exit contract
   */
  createExitContract(strategyName, signal = {}, context = {}) {
    // FIX 2026-02-24: Null safety for signal and context (Phase 12 fuzzing)
    if (!signal || typeof signal !== 'object') signal = {};
    if (!context || typeof context !== 'object') context = {};

    // Start with default contract for this strategy
    const timeframe = normalizeTimeframeValue(context.timeframe) || '15m';
    const contract = this.getDefaultContract(strategyName, { timeframe });
    contract.timeframe = timeframe;

    // FIX 2026-03-20: Only apply timeframe config for strategies WITHOUT their own exit contracts
    // Bug: Was overwriting RSI's -2.0% SL with 15m's -1.5% SL, causing premature stops on TSLA
    const hasConfiguredStrategyContract = Boolean(ConfigLoader.get('exitContracts')[strategyName]);
    const hasStrategyContract = hasConfiguredStrategyContract
      ? true
      : hasRuntimeContractOverride(strategyName, timeframe);
    const tfConfig = ConfigLoader.getTimeframeConfig(timeframe);
    if (tfConfig && !hasStrategyContract) {
      // Only apply timeframe defaults for strategies using generic 'default' contract
      contract.stopLossPercent = -1 * (tfConfig.slPct * 100);  // 0.015 → -1.5
      contract.takeProfitPercent = tfConfig.tpPct * 100;       // 0.025 → 2.5
      contract.trailingStopPercent = tfConfig.trailPct * 100;  // 0.010 → 1.0
      contract.maxHoldTimeMinutes = tfConfig.maxHoldMin;       // 120
      console.log(`[EXIT] Using ${timeframe} config: SL=${contract.stopLossPercent}%, TP=${contract.takeProfitPercent}%, Trail=${contract.trailingStopPercent}%`);
    }

    // Override with signal-specific values if provided
    if (signal.stopLossPercent !== undefined) {
      contract.stopLossPercent = signal.stopLossPercent;
    }
    if (signal.takeProfitPercent !== undefined) {
      contract.takeProfitPercent = signal.takeProfitPercent;
    }
    if (signal.trailingStopPercent !== undefined) {
      contract.trailingStopPercent = signal.trailingStopPercent;
    }
    if (signal.trailingActivation !== undefined) {
      contract.trailingActivation = signal.trailingActivation;
    }
    if (signal.invalidationConditions) {
      contract.invalidationConditions = signal.invalidationConditions;
    }
    if (signal.rsiExitLong !== undefined) {
      const rsiExitLong = Number(signal.rsiExitLong);
      if (Number.isFinite(rsiExitLong) && rsiExitLong >= 1 && rsiExitLong <= 99) {
        contract.rsiExitLong = rsiExitLong;
      }
    }
    if (signal.rsiPeriod !== undefined) {
      const rsiPeriod = positiveIntegerOrNull(signal.rsiPeriod);
      if (rsiPeriod !== null) {
        contract.rsiPeriod = rsiPeriod;
      }
    }
    if (signal.maxHoldTimeMinutes !== undefined) {
      contract.maxHoldTimeMinutes = signal.maxHoldTimeMinutes;
    }
    for (const field of [
      'stopType',
      'atrStopMult',
      'atrPeriod',
      'trailType',
      'trailAtrMult',
      'trailChannelBars',
      'tpMode',
      'tpAtrMultiple',
      'maxHoldMode',
      'partialExit',
      'donchianChannelUpper',
      'donchianChannelLower',
      'tsmLookback',
      'tsmEntryTrailingReturn',
      'emaCrossReversal',
    ]) {
      if (signal[field] !== undefined) {
        contract[field] = signal[field];
      }
    }

    // Adjust for volatility if provided
    // FIX 2026-02-21: Raised threshold from 2.0 to 5.0 for 1-minute data
    // On 1m candles, volatility 2.0 is normal - only widen on extreme vol
    // FIX 2026-03-19: Extracted hardcoded values to ConfigLoader
    // EXIT-MED-02: ?? preserves intentional zero on these thresholds (e.g.,
    // a 0 volSlMult means "no vol-based SL widening"). || coerced 0 to default.
    const { threshold: volThreshold, stopMultiplier: volSlMult, targetMultiplier: volTpMult } = contract.profitManagement.contractVolatilityAdjustment;
    if (context.volatility && context.volatility > volThreshold) {
      // High volatility - widen stops
      if (Number.isFinite(Number(contract.stopLossPercent))) {
        contract.stopLossPercent *= volSlMult;
      }
      if (contract.tpMode !== 'off' && Number.isFinite(Number(contract.takeProfitPercent))) {
        contract.takeProfitPercent *= volTpMult;
      }
    }

    // Freeze contract metadata
    contract.createdAt = Date.now();
    // FIX 2026-02-24: Ensure strategyName is string (Phase 12 fuzzing - NaN prevention)
    contract.strategyName = (typeof strategyName === 'string' && strategyName) ? strategyName : 'default';
    contract.signalConfidence = (typeof signal.confidence === 'number' && !isNaN(signal.confidence)) ? signal.confidence : 0;
    const normalizedContract = normalizeRuntimeContract(contract, contract.strategyName);

    // DEBUG: Log FINAL exit contract values after all overrides and adjustments
    const finalSl = Number.isFinite(Number(normalizedContract.stopLossPercent)) ? Number(normalizedContract.stopLossPercent).toFixed(2) : String(normalizedContract.stopLossPercent);
    const finalTp = Number.isFinite(Number(normalizedContract.takeProfitPercent)) ? Number(normalizedContract.takeProfitPercent).toFixed(2) : String(normalizedContract.takeProfitPercent);
    const finalTrail = Number.isFinite(Number(normalizedContract.trailingStopPercent)) ? Number(normalizedContract.trailingStopPercent).toFixed(2) : String(normalizedContract.trailingStopPercent);
    const signalSl = Number.isFinite(Number(signal.stopLossPercent)) ? Number(signal.stopLossPercent).toFixed(2) : String(signal.stopLossPercent);
    const signalTp = Number.isFinite(Number(signal.takeProfitPercent)) ? Number(signal.takeProfitPercent).toFixed(2) : String(signal.takeProfitPercent);
    console.log(`[ECM-FINAL] ${strategyName} → SL%=${finalSl} TP%=${finalTp} Trail%=${finalTrail} (signal had SL%=${signalSl} TP%=${signalTp})`);

    return normalizedContract;
  }
}

// Singleton instance
let instance = null;

function getInstance() {
  if (!instance) {
    instance = new ExitContractManager();
  }
  return instance;
}

module.exports = {
  ExitContractManager,
  getInstance,
};
