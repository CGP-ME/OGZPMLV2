#!/usr/bin/env node
/**
 * OGZPrime MATRIX SWEEP BACKTESTER
 * =================================
 *
 * THE FULL OPTIMIZATION MATRIX.
 *
 * Tests every strategy individually x every honored tier config x every confidence level.
 * Each combination runs in isolation through the descriptor's typed soloFilter.
 *
 * What this produces:
 *   A complete Strategy x Tier Targets x Confidence config matrix telling you
 *   the best honored tunables for each strategy, backed by data not guesses.
 *
 * Dimensions (full grid):
 *   Strategies:  five validated strategies plus ten explicitly exploratory strategies
 *   Tier targets: MPM profit tier target presets or strict-monotonic tier cube
 *   Confidence:  [0.30, 0.40, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75] (8 values)
 *
 *   Structural-exit strategies are skipped for phases where module overrideLevels
 *   would make tier geometry false data.
 *
 * Metrics captured per run (FIX 2026-04-21):
 *   finalBalance, trades, winRate, netPnl, fees,
 *   maxDrawdown, profitFactor, expectancy, avgWin, avgLoss
 *   (previously only 5 of 10 — stdout regex + JSON read now both emit full set)
 *
 * Usage:
 *   node tools/matrix-sweep.js --data tsla --fee-profile=ttp_real              # Full matrix, all strategies
 *   node tools/matrix-sweep.js --data tsla --solo=RSI --fee-profile=ttp_real   # RSI only
 *   node tools/matrix-sweep.js --data tsla --phase exits --fee-profile=ttp_real # Tier-target sweep, locked conf
 *   node tools/matrix-sweep.js --data tsla --phase conf --fee-profile=ttp_real  # Just confidence, locked exits
 *   # ATR dimension tuning: use `node tools/parallel-backtest.js --atr --data <ticker> --fee-profile=ttp_real`
 *   node tools/matrix-sweep.js --data tsla --quick --fee-profile=ttp_real       # Reduced grid (fast sanity check)
 *
 * Output:
 *   backtest-results/matrix-{timestamp}.json    Full results
 *   backtest-results/matrix-{timestamp}.csv     Spreadsheet-friendly
 *   Console: Per-strategy leaderboard + best config per strategy
 *
 * WORKFLOW (from handoff doc):
 *   1. Isolate one strategy
 *   2. Tune entries: confidence sweep (--phase conf)
 *   3. Tune honored exit targets: tier-target sweep (--phase exits)
 *   4. Retest combined: stacked winners dont always stay winners
 *   5. Validate on unseen data: train/validate/test split
 *
 * @author Claude Opus (Architect) for Trey / OGZPrime
 * @date 2026-03-20
 */

'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { createHash } = require('crypto');
const ConfigLoader = require('../foundation/ConfigLoader');
const { validateDatasetReceipt, validateNativeDatasetReport, validatePositionResults } = require('./campaign-integrity');

// ===================================================================
// HARDWARE DETECTION
// ===================================================================
const cpuModel = os.cpus()[0]?.model || 'Unknown';
const threadCount = os.cpus().length;
const is7800X3D = cpuModel.includes('7800X3D');
const MAX_WORKERS = Math.max(1, is7800X3D ? 14 : threadCount - 2);

// ===================================================================
// PATHS
// ===================================================================
const PROJECT_ROOT = path.resolve(__dirname, '..');
const RUNNER = path.join(PROJECT_ROOT, 'run-empire-v2.js');
// FIX 2026-04-16: Route matrix output to unified output directory
const { getMatrixDir } = require('../core/OutputPaths');
const { resolveInstrumentFromDataFile } = require('./instrument-env');
const {
  buildBacktestWorkerEnv,
  summarizeWorkerEnv,
  removeBacktestRunDescriptor,
} = require('./backtest-worker-env');
const {
  DEFAULT_TUNING_PROFILE,
  listTuningProfileNames,
  resolveTuningProfile,
  summarizeTuningProfile,
} = require('./tuning-profiles');
const {
  listFeeProfileNames,
  resolveFeeProfile,
  summarizeFeeProfile,
} = require('./fee-profiles');
const RESULTS_DIR = getMatrixDir();
const WORKER_LOG_DIR = path.join(RESULTS_DIR, 'worker-logs');
const MATRIX_SWEEP_CONFIG = ConfigLoader.getMatrixSweepConfig();
const DEFAULT_DATA = MATRIX_SWEEP_CONFIG.defaultData;
const EXIT_CONTRACTS = ConfigLoader.getConfigFileValue('exitContracts');

function normalizeWorkerErrors(value) {
  if (value == null || value === false) return 0;
  if (Array.isArray(value)) return value.length;
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0;
  }
  if (typeof value === 'bigint') {
    return value > 0n ? Math.min(Number(value), Number.MAX_SAFE_INTEGER) : 0;
  }
  if (typeof value === 'string') {
    var trimmed = value.trim();
    if (!trimmed) return 0;
    var count = Number(trimmed);
    if (Number.isFinite(count)) return count > 0 ? Math.trunc(count) : 0;
    return 1;
  }
  if (value) return 1;
  return 0;
}

function hasWorkerError(result) {
  return normalizeWorkerErrors(result && result.workerErrors) > 0
    || (result && result.error)
    || (result && result.exitCode !== undefined && result.exitCode !== 0);
}

function isCleanParsedResult(result) {
  return result && result.netPnl != null && !hasWorkerError(result);
}

function getWorkerFailureReason(result) {
  var workerErrors = normalizeWorkerErrors(result && result.workerErrors);
  if (workerErrors > 0) {
    return 'Worker reported ' + workerErrors + ' candle processing error(s)';
  }
  if (result && result.exitCode !== undefined && result.exitCode !== 0) {
    return 'Worker exited with code ' + result.exitCode;
  }
  if (result && result.error) return result.error;
  return null;
}

function writeWorkerOutputLog(reportTag, output, workerLogDir) {
  var targetDir = workerLogDir || WORKER_LOG_DIR;
  fs.mkdirSync(targetDir, { recursive: true });
  var contents = output == null ? '' : String(output);
  var safeTag = String(reportTag || ('worker-' + Date.now())).replace(/[^a-zA-Z0-9_.-]/g, '_');
  for (var attempt = 0; attempt < 1000; attempt += 1) {
    var suffix = attempt === 0 ? '' : '-' + attempt;
    var logPath = path.join(targetDir, safeTag + suffix + '.log');
    try {
      fs.writeFileSync(logPath, contents, { flag: 'wx' });
      return logPath;
    } catch (error) {
      if (error && error.code === 'EEXIST') continue;
      throw error;
    }
  }
  throw new Error('Unable to allocate worker log path for ' + safeTag);
}

function summarizeFailedResult(result) {
  var error = result.error || getWorkerFailureReason(result);
  return {
    name: result.name,
    nameMeaning: result.nameMeaning,
    strategy: result.strategy,
    lockedSL: result.lockedSL,
    lockedSLMeaning: result.lockedSLMeaning,
    stopLossPercent: result.stopLossPercent,
    stopLossMeaning: result.stopLossMeaning,
    elapsed: result.elapsed,
    exitCode: result.exitCode,
    exitSignal: result.exitSignal || null,
    workerErrors: normalizeWorkerErrors(result.workerErrors),
    error: error || null,
    netPnl: result.netPnl != null ? result.netPnl : null,
    trades: result.trades != null ? result.trades : null,
    winRate: result.winRate != null ? result.winRate : null,
    reportPath: result.reportPath || null,
    workerLogPath: result.workerLogPath || null,
    requestedOverrides: { ...((result.config && result.config.overrides) || {}) },
    resolvedWorkerConfig: result.workerEnv || null,
    dataset: result.dataset || null,
    overrideReceipt: result.overrideReceipt || null,
    inputAdmission: result.inputAdmission || null,
    dataCoverage: result.dataCoverage || null,
    configuration: result.configuration || null,
    frameScope: result.frameScope || null,
    failureStage: result.failureStage || null,
  };
}

function buildWorkerProcessErrorResult(config, env, reportTag, output, err, elapsed, workerLogDir, workerEnvReceipt) {
  var workerLogPath = writeWorkerOutputLog(reportTag, output, workerLogDir);
  return {
    ...buildWorkerResult(config, workerEnvReceipt?.stopInput),
    exitCode: null,
    exitSignal: null,
    config: config,
    workerEnv: workerEnvReceipt || summarizeWorkerEnv(env),
    error: err.message,
    elapsed: elapsed,
    workerLogPath: workerLogPath,
  };
}

// ===================================================================
// DATA FILE SHORTCUTS
// ===================================================================
const DATA_SHORTCUTS = Object.freeze({ ...MATRIX_SWEEP_CONFIG.dataShortcuts });
const STOCK_TICKERS = Object.freeze([...MATRIX_SWEEP_CONFIG.stockTickers]);

function isStockTickerShortcut(key) {
  return STOCK_TICKERS.includes(key);
}

// Extract human-readable label from data file path
// 'tuning/tsla-15m-2y.json'    → 'tsla-2y'
// 'tuning/tsla-15m-train.json' → 'tsla-train'
// 'data/polygon-btc-1y.json'   → 'btc-1y'
function getDataLabel(dataFile) {
  var base = path.basename(dataFile, '.json');
  base = base.replace(/^polygon-/, '');
  base = base.replace(/^alpaca-/, '');
  base = base.replace(/-15m-/, '-');
  base = base.replace(/-1m-/, '-');
  base = base.replace(/-5m-/, '-');
  base = base.replace(/-1h-/, '-');
  return base;
}

// The input projection carries only native identity/data and declared overrides.
// Profiles, worker paths and services remain owned by the existing launcher.
function prepareMatrixDataset(dataFile, descriptorPath) {
  const errors = [];
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const exactKeys = (value, allowed, required, label) => {
    if (!object(value)) { errors.push(label + ' must be an object'); return false; }
    for (const key of Object.keys(value)) if (!allowed.includes(key)) errors.push(label + ' unknown field ' + key);
    for (const key of required) if (!Object.hasOwn(value, key)) errors.push(label + ' missing ' + key);
    return true;
  };
  const hash = bytes => createHash('sha256').update(bytes).digest('hex');
  try {
    let identity, data, declaredOverrides, source;
    if (descriptorPath) {
      const sourcePath = path.resolve(PROJECT_ROOT, descriptorPath);
      const bytes = fs.readFileSync(sourcePath);
      const supplied = JSON.parse(bytes);
      if (!exactKeys(supplied, ['schemaVersion', 'identity', 'data', 'overrides'], ['schemaVersion', 'identity', 'data', 'overrides'], 'dataset')) {
        return { ok: false, errors };
      }
      if (supplied.schemaVersion !== 1) errors.push('dataset schemaVersion must be 1');
      const identityKeys = ['broker', 'assetClass', 'tradingPair', 'symbols', 'candleTimeframe'];
      if (exactKeys(supplied.identity, identityKeys, identityKeys, 'identity')) {
        for (const key of identityKeys.filter(key => key !== 'symbols')) {
          if (typeof supplied.identity[key] !== 'string' || !supplied.identity[key].trim()) errors.push('identity ' + key + ' must be a nonempty string');
        }
        if (!Array.isArray(supplied.identity.symbols) || !supplied.identity.symbols.length
            || supplied.identity.symbols.some(value => typeof value !== 'string' || !value.trim())) errors.push('identity symbols must be nonempty strings');
      }
      if (exactKeys(supplied.data, ['candleFile', 'streams'], [], 'data')) {
        if (Object.keys(supplied.data).length !== 1) errors.push('data requires exactly one of candleFile/streams');
        if (Object.hasOwn(supplied.data, 'candleFile')) {
          if (typeof supplied.data.candleFile !== 'string' || !supplied.data.candleFile.trim()) errors.push('data candleFile must be a nonempty path');
        } else if (!Array.isArray(supplied.data.streams) || !supplied.data.streams.length) errors.push('data streams must be a nonempty array');
        else supplied.data.streams.forEach((stream, index) => {
          const required = ['candleFile', 'symbol', 'timeframe', 'provider'];
          if (exactKeys(stream, [...required, 'feed', 'adjustment', 'sessionProfile'], required, 'stream ' + index)) {
            for (const key of Object.keys(stream)) if (typeof stream[key] !== 'string' || !stream[key].trim()) errors.push('stream ' + index + ' ' + key + ' must be a nonempty string');
          }
        });
      }
      if (!object(supplied.overrides)) errors.push('overrides must be an object');
      if (errors.length) return { ok: false, errors };
      identity = supplied.identity;
      data = supplied.data;
      declaredOverrides = supplied.overrides;
      source = { kind: 'dataset_descriptor', path: sourcePath, sha256: hash(bytes) };
    } else {
      identity = resolveInstrumentFromDataFile(dataFile);
      data = { candleFile: dataFile };
      declaredOverrides = {};
      source = { kind: 'single_file', path: path.resolve(PROJECT_ROOT, dataFile) };
    }
    const bundle = Array.isArray(data.streams);
    data = bundle ? { streams: data.streams.map(stream => ({ ...stream, candleFile: path.resolve(PROJECT_ROOT, stream.candleFile) })) }
      : { candleFile: path.resolve(PROJECT_ROOT, data.candleFile) };
    const declarations = bundle ? data.streams : [{ candleFile: data.candleFile, symbol: identity.tradingPair,
      timeframe: identity.candleTimeframe, broker: identity.broker }];
    const files = declarations.map(stream => ({ ...stream, sha256: hash(fs.readFileSync(stream.candleFile)) }));
    if (!descriptorPath) source.sha256 = files[0].sha256;
    const receipt = { schemaVersion: 1, source, identity, data, declaredOverrides, files };
    const dataset = { serialization: 'JSON.stringify(receipt)', sha256: hash(JSON.stringify(receipt)), receipt };
    const checked = validateDatasetReceipt(dataset);
    if (!checked.ok) return checked;
    const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
    return { ok: true, dataset: freeze(dataset) };
  } catch (error) {
    return { ok: false, errors: ['dataset input unreadable/invalid: ' + error.message] };
  }
}

// Build the full strict-monotonic tier cube (tier1 < tier2 < tier3) from a
// single grid of decimal percentages. N values produce C(N,3) tier combinations.
// e.g. 10 values → 120 combos. Each combo is a {t1, t2, t3, label} object that
// matches the existing tierPreset contract in generateMatrix.
function buildMonotonicTierCube(grid) {
  var combos = [];
  for (var i = 0; i < grid.length - 2; i++) {
    for (var j = i + 1; j < grid.length - 1; j++) {
      for (var k = j + 1; k < grid.length; k++) {
        combos.push({
          t1: grid[i],
          t2: grid[j],
          t3: grid[k],
          label: 't' + (grid[i] * 100).toFixed(2) + '_' + (grid[j] * 100).toFixed(2) + '_' + (grid[k] * 100).toFixed(2),
        });
      }
    }
  }
  return combos;
}

function freezeTierPreset(tier) {
  if (tier == null) return null;
  return Object.freeze({ ...tier });
}

function freezeTierPresetList(tiers) {
  if (tiers == null) return null;
  return Object.freeze(tiers.map(freezeTierPreset));
}

function freezeStrategyParams(strategyParams) {
  if (strategyParams == null) return Object.freeze({});
  const result = {};
  for (const [strategyName, params] of Object.entries(strategyParams)) {
    const frozenParams = {};
    for (const [configPath, values] of Object.entries(params || {})) {
      if (!Array.isArray(values) || values.length === 0) {
        throw new Error('Matrix strategy param ' + strategyName + '.' + configPath + ' must provide a non-empty value list');
      }
      frozenParams[configPath] = Object.freeze([...values]);
    }
    result[strategyName] = Object.freeze(frozenParams);
  }
  return Object.freeze(result);
}

function freezeGlobalParams(globalParams) {
  if (globalParams == null) return Object.freeze({});
  const result = {};
  for (const [configPath, values] of Object.entries(globalParams)) {
    if (!Array.isArray(values) || values.length === 0) {
      throw new Error('Matrix global param ' + configPath + ' must provide a non-empty value list');
    }
    result[configPath] = Object.freeze([...values]);
  }
  return Object.freeze(result);
}

function buildGridPhaseFromConfig(phaseConfig) {
  const tierPresets = Object.prototype.hasOwnProperty.call(phaseConfig, 'tierGrid')
    ? buildMonotonicTierCube(phaseConfig.tierGrid)
    : phaseConfig.tierPresets;

  return Object.freeze({
    stopLoss: phaseConfig.stopLoss == null ? null : Object.freeze([...phaseConfig.stopLoss]),
    tierPresets: freezeTierPresetList(tierPresets),
    confidence: Object.freeze([...phaseConfig.confidence]),
    strategyParams: freezeStrategyParams(phaseConfig.strategyParams),
    globalParams: freezeGlobalParams(phaseConfig.globalParams),
  });
}

function buildGridFromConfig(config) {
  const grid = {};
  for (const [phase, phaseConfig] of Object.entries(config.grid)) {
    grid[phase] = buildGridPhaseFromConfig(phaseConfig);
  }
  return Object.freeze(grid);
}

// ===================================================================
// MATRIX DIMENSIONS - The search space
// ===================================================================

const VALIDATED_STRATEGIES = Object.freeze([...MATRIX_SWEEP_CONFIG.validatedStrategies]);
const ALL_STRATEGIES = Object.freeze([
  ...VALIDATED_STRATEGIES,
  ...MATRIX_SWEEP_CONFIG.exploratoryStrategies,
]);
const GRID = buildGridFromConfig(MATRIX_SWEEP_CONFIG);

// Locked exits per strategy — pulled from canonical source ConfigLoader.exitContracts
// (DEC-013: contracts are sealed with _validated markers). Previously this was a hardcoded
// dict that had drifted from ConfigLoader — 4 strategies (MultiTimeframe, OGZTPO,
// OpeningRangeBreakout, SmartMoneySweep) had values that didn't match the real contract,
// so sweeps were using the wrong locked-SL baseline. Reading through ConfigLoader keeps the
// two in sync automatically.
//
// ConfigLoader stores stopLossPercent as negative (e.g. -0.5 = "stop 0.5% below entry for long").
// Matrix-sweep changes strategy-owned stop geometry through a backtest-only config
// override payload, not global STOP_LOSS_PERCENT.
function getLockedSL(strat) {
  const contract = EXIT_CONTRACTS[strat] || EXIT_CONTRACTS.default;
  return Math.abs(contract.stopLossPercent);
}

function isAllowedGlobalParamOverride(configPath, strategyName) {
  const path = String(configPath);
  if (path.startsWith('orchestrator.mtfConfluenceService.')) return true;
  const boostPrefix = 'strategies.' + strategyName + '.confluenceBoost.';
  return path.startsWith(boostPrefix);
}

function buildBacktestOverrides(strategyName, stopLoss, confidence, strategyParamOverrides, globalParamOverrides, tiers) {
  const numericConfidence = Number(confidence);
  if (!Number.isFinite(numericConfidence) || numericConfidence < 0 || numericConfidence > 1) {
    throw new Error('Matrix confidence must be a finite 0-1 value, got ' + confidence);
  }

  const overrides = {
    'confidence.minTradeConfidence': numericConfidence,
  };

  // Establish generated leaves before validating additional parameter owners.
  if (stopLoss != null) {
    const numericStop = Number(stopLoss);
    if (!Number.isFinite(numericStop) || numericStop <= 0) {
      throw new Error('Matrix stopLoss must be a positive finite percentage, got ' + stopLoss);
    }
    overrides[`exitContracts.${strategyName}.stopLossPercent`] = -Math.abs(numericStop);
  }

  if (tiers) {
    const tierPath = `exitContracts.${strategyName}.profitManagement.tieredExit`;
    overrides[`${tierPath}.enabled`] = true;
    overrides[`${tierPath}.profitTiers.tier1`] = tiers.t1;
    overrides[`${tierPath}.profitTiers.tier2`] = tiers.t2;
    overrides[`${tierPath}.profitTiers.tier3`] = tiers.t3;
  }

  if (strategyParamOverrides) {
    const entryPrefix = 'strategies.' + strategyName + '.';
    // The canonical NoWick grid tunes the structural target consumed by its module.
    const exitLeaf = strategyName === 'NoWickImbalance' ? 'exitContracts.NoWickImbalance.targetRR' : null;
    for (const [configPath, value] of Object.entries(strategyParamOverrides)) {
      if (!String(configPath).startsWith(entryPrefix) && configPath !== exitLeaf) {
        throw new Error('Matrix strategy param override must stay under ' + entryPrefix + (exitLeaf ? ' or equal ' + exitLeaf : '') + ', got ' + configPath);
      }
      if (Object.prototype.hasOwnProperty.call(overrides, configPath)) {
        throw new Error('Matrix strategy param override duplicates ' + configPath);
      }
      overrides[configPath] = value;
    }
  }

  if (globalParamOverrides) {
    for (const [configPath, value] of Object.entries(globalParamOverrides)) {
      if (!isAllowedGlobalParamOverride(configPath, strategyName)) {
        throw new Error('Matrix global param override is not allowed for ' + strategyName + ': ' + configPath);
      }
      if (Object.prototype.hasOwnProperty.call(overrides, configPath)) {
        throw new Error('Matrix global param override duplicates ' + configPath);
      }
      overrides[configPath] = value;
    }
  }

  return overrides;
}

function sanitizeParamLabel(value) {
  return String(value).replace(/[^a-zA-Z0-9_.-]/g, '_');
}

function getStrategyParamCombos(grid, strategyName) {
  const params = (grid.strategyParams && grid.strategyParams[strategyName]) || null;
  const entries = params ? Object.entries(params) : [];
  if (entries.length === 0) {
    return [{ label: '', overrides: null, values: null }];
  }

  let combos = [{ label: '', overrides: {}, values: {} }];
  for (const [configPath, values] of entries) {
    const keyLabel = sanitizeParamLabel(String(configPath).split('.').pop());
    const nextCombos = [];
    for (const combo of combos) {
      for (const value of values) {
        nextCombos.push({
          label: combo.label + '_' + keyLabel + sanitizeParamLabel(value),
          overrides: { ...combo.overrides, [configPath]: value },
          values: { ...combo.values, [configPath]: value },
        });
      }
    }
    combos = nextCombos;
  }
  return combos;
}

function getGlobalParamCombos(grid, strategyName) {
  const params = grid.globalParams || null;
  const entries = params ? Object.entries(params) : [];
  if (entries.length === 0) {
    return [{ label: '', overrides: null, values: null }];
  }

  let combos = [{ label: '', overrides: {}, values: {} }];
  for (const [configPath, values] of entries) {
    if (!isAllowedGlobalParamOverride(configPath, strategyName)) {
      throw new Error('Matrix global param override is not allowed for ' + strategyName + ': ' + configPath);
    }
    const keyLabel = sanitizeParamLabel(String(configPath).split('.').pop());
    const nextCombos = [];
    for (const combo of combos) {
      for (const value of values) {
        nextCombos.push({
          label: combo.label + '_' + keyLabel + sanitizeParamLabel(value),
          overrides: { ...combo.overrides, [configPath]: value },
          values: { ...combo.values, [configPath]: value },
        });
      }
    }
    combos = nextCombos;
  }
  return combos;
}

function formatTiers(tiers) {
  if (!tiers) return 'default';
  return tiers.label + '(' + tiers.t1 + '/' + tiers.t2 + '/' + tiers.t3 + ')';
}

function usesStructuralExits(strat) {
  const contract = EXIT_CONTRACTS[strat] || EXIT_CONTRACTS.default || {};
  return contract.useStructuralExits === true;
}

function phaseSweepsExitGeometry(phase) {
  return phase !== 'conf';
}

function filterStrategiesForPhase(strategies, phase) {
  const skipped = [];
  const runnable = strategies.filter(function(strat) {
    if (phaseSweepsExitGeometry(phase) && usesStructuralExits(strat)) {
      skipped.push(strat);
      return false;
    }
    return true;
  });
  return { runnable, skipped };
}

// ===================================================================
// MATRIX GENERATOR - Builds the combinatorial config list
// ===================================================================

function generateMatrix(strategies, grid, phase, candleTimeframe) {
  const configs = [];
  const phaseStrategies = filterStrategiesForPhase(strategies, phase).runnable;
  const resolvedTimeframe = candleTimeframe == null ? null : String(candleTimeframe).trim();

  for (const strat of phaseStrategies) {
    // Confidence phase tests entry threshold against the locked exit contract.
    // Full/exits phases sweep strategy-owned stop geometry through backtest-only
    // config overrides so workers exercise the same frozen-policy path as live.
    const slValues = phase === 'conf' || !grid.stopLoss ? [null] : grid.stopLoss;
    const tierPresets = grid.tierPresets || [null];
    const strategyParamCombos = getStrategyParamCombos(grid, strat);
    const globalParamCombos = getGlobalParamCombos(grid, strat);
    const lockedSL = getLockedSL(strat);

    for (const sl of slValues) {
      const effectiveSL = sl == null ? lockedSL : sl;
      for (const tiers of tierPresets) {
        for (const conf of grid.confidence) {
          for (const paramCombo of strategyParamCombos) {
            for (const globalCombo of globalParamCombos) {
              const shortName = strat.substring(0, 4);
              const tierLabel = tiers ? tiers.label : 'def';
              const slLabel = sl == null ? 'lockedsl' + lockedSL : 'sl' + effectiveSL;
              const name = shortName + '_' + slLabel + '_' + tierLabel + paramCombo.label + globalCombo.label + '_c' + (conf * 100).toFixed(0);

              const overrides = {
                'strategies.soloFilter': [strat],
                ...buildBacktestOverrides(strat, sl, conf, paramCombo.overrides, globalCombo.overrides, tiers),
              };

              configs.push({
                name,
                nameMeaning: 'generated_trial_request',
                strategy: strat,
                timeframe: resolvedTimeframe,
                strategyParams: paramCombo.values,
                globalParams: globalCombo.values,
                lockedSL,
                sl: effectiveSL,
                tiers,
                conf,
                overrides,
              });
            }
          }
        }
      }
    }
  }

  return configs;
}

// ===================================================================
// WORKER - Runs a single backtest as child process
// (Same pattern as parallel-backtest.js)
// ===================================================================

function runWorker(config, dataset, stockMode, profileName, feeProfileName, resultsDir) {
  return new Promise(function(resolve) {
    var startTime = Date.now();
    var uid = 'matrix-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
    var dataDir = path.join(resultsDir, 'worker-state', uid);
    var stateFile = path.join(dataDir, 'account.json');

    var declared = dataset.receipt.declaredOverrides;
    var effective = { ...declared, ...config.overrides };
    var overrideReceipt = { declared, generated: config.overrides, effective,
      replacedDeclared: Object.keys(config.overrides).filter(key => Object.hasOwn(declared, key))
        .map(key => ({ path: key, declaredValue: declared[key], generatedValue: config.overrides[key] })), resolved: null };
    var env, workerEnv;
    try {
      env = buildBacktestWorkerEnv({
        sourceEnv: process.env,
        projectRoot: PROJECT_ROOT,
        ...(dataset.receipt.data.streams ? { streams: dataset.receipt.data.streams } : { dataFile: dataset.receipt.data.candleFile }),
        stateFile: stateFile,
        dataDir: dataDir,
        reportTag: uid,
        outputDir: resultsDir,
        freshStart: true,
        profileName: profileName,
        feeProfileName: feeProfileName,
        overrides: effective,
        instrumentIdentity: dataset.receipt.identity,
      });
      workerEnv = summarizeWorkerEnv(env);
      workerEnv.fingerprintScope = 'descriptor_preflight_without_dotenv';
      // Use the exact child environment and ConfigLoader's normal dotenv path.
      // Persist identities only; the resolved configuration contains credentials.
      var runtimeSnapshot = ConfigLoader.snapshot(env, {
        role: 'bot', silent: true, runDescriptorPath: env.BACKTEST_RUN_DESCRIPTOR_PATH,
      });
      workerEnv.runtimeConfiguration = {
        fingerprint: runtimeSnapshot.fingerprint,
        role: runtimeSnapshot.role,
        revisions: runtimeSnapshot.revisions,
        descriptorPath: runtimeSnapshot.runDescriptor.path,
        descriptorHash: runtimeSnapshot.runDescriptor.hash,
        validation: { errors: [...runtimeSnapshot.errors], warnings: [...runtimeSnapshot.warnings] },
      };
      workerEnv.stopInput = buildStopInputReceipt(config, runtimeSnapshot);
      overrideReceipt.resolved = workerEnv.overrides;
    } catch (error) {
      if (env) removeBacktestRunDescriptor(env);
      resolve({ ...buildWorkerResult(config, workerEnv?.stopInput), config, dataset, overrideReceipt, workerEnv: workerEnv || null,
        failureStage: 'worker_descriptor', error: error.message, exitCode: null, elapsed: ((Date.now() - startTime) / 1000).toFixed(1) });
      return;
    }

    var output = '';
    var settled = false;
    var child = spawn(process.execPath, [RUNNER], {
      cwd: PROJECT_ROOT,
      env: env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    child.stdout.on('data', function(d) { output += d.toString(); });
    child.stderr.on('data', function(d) { output += d.toString(); });

    function finish(result) {
      if (settled) return;
      settled = true;
      removeBacktestRunDescriptor(env);
      try { fs.unlinkSync(stateFile); } catch (e) {}
      resolve(result);
    }

    child.on('close', function(code, signal) {
      if (settled) return;
      var elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      var result = buildWorkerResult(config, workerEnv.stopInput);
      var reportResult = tryReadReport(PROJECT_ROOT, uid, resultsDir, { dataset, workerEnv });
      if (reportResult) Object.assign(result, reportResult);
      if (!reportResult || code !== 0) result.error = code === 0
        ? 'No completed worker report with required financial metrics'
        : (signal ? 'Worker terminated by ' + signal : 'Worker exited with code ' + code);

      result.elapsed = elapsed;
      result.exitCode = code;
      result.exitSignal = signal || null;
      result.config = config;
      result.workerEnv = workerEnv;
      result.dataset = dataset;
      result.overrideReceipt = overrideReceipt;
      result.workerErrors = normalizeWorkerErrors(result.workerErrors);
      result.workerLogPath = writeWorkerOutputLog(uid, output, path.join(resultsDir, 'worker-logs'));
      if (hasWorkerError(result)) {
        if (!result.error) result.error = getWorkerFailureReason(result);
      }

      finish(result);
    });

    child.on('error', function(err) {
      var failure = buildWorkerProcessErrorResult(
        config,
        env,
        uid,
        output,
        err,
        ((Date.now() - startTime) / 1000).toFixed(1),
        path.join(resultsDir, 'worker-logs'),
        workerEnv
      );
      Object.assign(failure, { dataset, overrideReceipt, workerEnv });
      finish(failure);
    });
  });
}

function buildStopInputReceipt(config, runtimeSnapshot) {
  var stopPath = 'exitContracts.' + config.strategy + '.stopLossPercent';
  var resolved = runtimeSnapshot.config.exitContracts?.[config.strategy]?.stopLossPercent;
  return {
    path: stopPath,
    scope: 'strategy_configuration_before_trade_contract',
    resolvedPercent: Number.isFinite(resolved) ? resolved : null,
    source: Number.isFinite(resolved) ? (runtimeSnapshot.sources[stopPath] ?? null) : null,
    canonicalBaselineMagnitudePercent: config.lockedSL,
    generatedOverridePercent: Object.hasOwn(config.overrides, stopPath) ? config.overrides[stopPath] : null,
  };
}

function buildWorkerResult(config, stopInput) {
  return {
    name: config.name,
    nameMeaning: 'generated_trial_request',
    strategy: config.strategy,
    timeframe: config.timeframe || null,
    lockedSL: config.lockedSL,
    lockedSLMeaning: 'canonical_baseline_magnitude',
    stopLossPercent: Number.isFinite(stopInput?.resolvedPercent) ? Math.abs(stopInput.resolvedPercent) : null,
    stopLossMeaning: 'strategy_configuration_magnitude_before_trade_contract',
    tiers: config.tiers,
    conf: config.conf,
    finalBalance: null,
    startingBalance: null,
    trades: null,
    winRate: null,
    netPnl: null,
    fees: null,
    maxDrawdown: null,
    profitFactor: null,
    expectancy: null,
    avgWin: null,
    avgLoss: null,
    workerErrors: 0,
  };
}

function formatConfiguredStopInput(value) {
  return value == null ? 'unavailable' : value + '%';
}

function finiteNumber(value) {
  if (value == null || (typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') return null;
  var number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function listTaggedReports(scanDir, tag) {
  if (!scanDir || !fs.existsSync(scanDir)) return [];
  var reports = [];
  for (var entry of fs.readdirSync(scanDir, { withFileTypes: true })) {
    var full = path.join(scanDir, entry.name);
    if (entry.isDirectory()) {
      reports = reports.concat(listTaggedReports(full, tag));
      continue;
    }
    var matchesLegacyName = entry.name.startsWith('backtest-report-') && entry.name.endsWith('.json');
    var matchesCampaignName = entry.name.startsWith('report-') && entry.name.endsWith('.json');
    if (!matchesLegacyName && !matchesCampaignName) continue;
    if (tag && full.indexOf(tag) === -1) continue;
    reports.push({ name: entry.name, path: full, mtime: fs.statSync(full).mtimeMs });
  }
  return reports;
}

function tryReadReport(projectRoot, tag, outputRoot, expected = null) {
  try {
    if (!tag) return null;
    // FIX 2026-04-22: per-worker tag filter — prevents race condition under parallelism.
    // The tag is mandatory: a latest-by-mtime fallback can silently attach another
    // worker's report to the current descriptor.
    // FIX 2026-04-22 (2nd pass): scan backtest-results/worker-reports/ first (new routing
    // for tagged workers), fall back to project root for legacy files still lingering there.
    var workerDir = path.join(projectRoot, 'backtest-results', 'worker-reports');
    var reports = []
      .concat(listTaggedReports(outputRoot, tag))
      .concat(listTaggedReports(workerDir, tag))
      .concat(listTaggedReports(projectRoot, tag))
      .sort(function(a, b) { return b.mtime - a.mtime; });

    if (reports.length === 0) return null;
    var reportPath = reports[0].path;
    var data = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    // FIX 2026-04-21: removed unlinkSync — per-worker reports are kept for postmortem analysis.
    // Race fix (2026-04-22, commit 747909d): workers route to backtest-results/worker-reports/
    // via BACKTEST_REPORT_TAG uid, and tryReadReport filters by tag (scanDir logic above).

    var summary = data.summary || {};
    var evidence = expected ? {
      reportPath, dataset: expected.dataset, inputAdmission: data.inputAdmission || null,
      dataCoverage: data.dataCoverage || null, configuration: data.configuration || null,
      executionComplete: summary.executionComplete === true,
      frameScope: { observationTimeframes: data.dataCoverage?.scheduling?.observationOrder || null,
        entryTimeframes: data.dataCoverage?.scheduling?.entryOrder || null },
    } : {};
    if (expected) {
      var admitted = validateNativeDatasetReport(data, expected);
      if (!admitted.ok) return { ...evidence, error: admitted.errors.join('; '), failureStage: 'worker_report' };
    }
    if (summary.executionComplete !== true) return null;
    var totalTrades = finiteNumber(data.metrics && data.metrics.totalTrades);
    var reportedWinRate = finiteNumber(data.metrics && data.metrics.winRate);
    var netPnl = finiteNumber(summary.totalPnL);
    if (totalTrades == null || reportedWinRate == null || netPnl == null) return expected
      ? { ...evidence, error: 'Completed worker report missing required financial metrics', failureStage: 'worker_report' } : null;
    var positionEvidence = validatePositionResults(data);
    if (!positionEvidence.ok) return { ...evidence, error: positionEvidence.errors.join('; '), failureStage: 'worker_report' };
    var tradeList = positionEvidence.positions;

    // CC-A Change 3 (Option B): aggregate pattern dimensions per (strategy,
    // dayOfWeek, session, holdBucket, confidenceTier, exitType) instead of
    // carrying raw trades through (Option A bloats sweep JSON to GBs).
    // The pattern-pack harvester consumes these exact accepted result aggregates.
    var dimensionAgg = {};
    tradeList.forEach(function(t) {
      var key = [
        t.strategyName || 'unknown',
        t.dayOfWeek || 'unknown',
        t.session || 'unknown',
        t.holdBucket || 'unknown',
        t.confidenceTier || 'unknown',
        t.exitType || 'unknown'
      ].join('|');
      if (!dimensionAgg[key]) {
        dimensionAgg[key] = {
          strategy: t.strategyName || 'unknown',
          dayOfWeek: t.dayOfWeek || 'unknown',
          session: t.session || 'unknown',
          holdBucket: t.holdBucket || 'unknown',
          confidenceTier: t.confidenceTier || 'unknown',
          exitType: t.exitType || 'unknown',
          count: 0, wins: 0, losses: 0, totalPnl: 0
        };
      }
      var pnl = t.netPnlDollars;
      dimensionAgg[key].count++;
      if (pnl > 0) dimensionAgg[key].wins++;
      else if (pnl < 0) dimensionAgg[key].losses++;
      dimensionAgg[key].totalPnl += pnl;
    });

    // Financial fields come from the completed runner report, never console text.
    return {
      ...evidence,
      finalBalance: finiteNumber(summary.finalBalance),
      startingBalance: finiteNumber(summary.initialBalance),
      trades: totalTrades,
      winRate: reportedWinRate * 100,
      netPnl: netPnl,
      fees: finiteNumber(summary.totalFeesPaid),
      maxDrawdown: finiteNumber(summary.maxDrawdownPercent),
      profitFactor: finiteNumber(summary.profitFactor),
      expectancy: finiteNumber(summary.expectancy),
      avgWin: finiteNumber(summary.avgWinnerDollars),
      avgLoss: finiteNumber(summary.avgLoserDollars),
      workerErrors: normalizeWorkerErrors(summary.errors),
      executionComplete: true,
      reportPath: reportPath,
      // CC-A Change 3: aggregated pattern dimensions for harvester
      dimensionAgg: Object.values(dimensionAgg),
    };
  } catch (e) { return expected ? { error: 'Worker report unreadable: ' + e.message, failureStage: 'worker_report' } : null; }
}

// ===================================================================
// PARALLEL RUNNER
// ===================================================================

async function runMatrix(configs, dataset, stockMode, soloStrategy, phase, profileName, feeProfileName, resultsDir = RESULTS_DIR, harvestOptions = {}) {
  var bundle = Array.isArray(dataset.receipt.data.streams);
  var dataFile = bundle ? null : dataset.receipt.data.candleFile;
  var tuningProfile = resolveTuningProfile(profileName);
  var feeProfile = resolveFeeProfile(feeProfileName);
  var totalStart = Date.now();

  console.log('\n' + '='.repeat(72));
  console.log('  OGZPrime MATRIX SWEEP' + (stockMode ? ' [STOCK MODE]' : ''));
  console.log('  ' + cpuModel + ' | ' + threadCount + ' threads | ' + MAX_WORKERS + ' workers');
  console.log('  ' + configs.length + ' configurations to test');
  console.log('  Data: ' + (bundle ? 'native streams ' + dataset.sha256 : dataFile));
  console.log('  Profile: ' + tuningProfile.name);
  console.log('  Fee profile: ' + feeProfile.name);
  console.log('  ETA: ~' + Math.ceil(configs.length / MAX_WORKERS * 30 / 60) + ' minutes');
  console.log('='.repeat(72) + '\n');

  // Show strategy breakdown
  var stratCounts = {};
  configs.forEach(function(c) { stratCounts[c.strategy] = (stratCounts[c.strategy] || 0) + 1; });
  Object.entries(stratCounts).forEach(function(e) { console.log('  ' + e[0] + ': ' + e[1] + ' configs'); });
  console.log('');

  var results = [];
  var completed = 0;

  for (var i = 0; i < configs.length; i += MAX_WORKERS) {
    var batch = configs.slice(i, i + MAX_WORKERS);
    var batchNum = Math.floor(i / MAX_WORKERS) + 1;
    var totalBatches = Math.ceil(configs.length / MAX_WORKERS);
    var pct = ((completed / configs.length) * 100).toFixed(0);

    process.stdout.write('  Batch ' + batchNum + '/' + totalBatches + ' (' + pct + '% done, ' + batch.length + ' workers)...');

    var batchResults = await Promise.all(
      batch.map(function(c) { return runWorker(c, dataset, stockMode, tuningProfile.name, feeProfile.name, resultsDir); })
    );

    batchResults.forEach(function(r) { results.push(r); });
    completed += batch.length;

    // Quick status line
    var successes = batchResults.filter(isCleanParsedResult).length;
    var bestInBatch = batchResults
      .filter(isCleanParsedResult)
      .sort(function(a, b) { return b.netPnl - a.netPnl; })[0];
    var bestStr = bestInBatch ? 'best=$' + bestInBatch.netPnl.toFixed(0) : 'no results';
    console.log(' ' + successes + '/' + batch.length + ' parsed, ' + bestStr);
  }

  var totalTime = ((Date.now() - totalStart) / 1000).toFixed(1);

  // -- Per-strategy analysis --
  var strategies = [];
  results.forEach(function(r) { if (strategies.indexOf(r.strategy) === -1) strategies.push(r.strategy); });
  var parsed = results.filter(isCleanParsedResult);
  var failed = results.filter(function(r) { return r.netPnl == null || hasWorkerError(r); });

  console.log('\n' + '='.repeat(72));
  console.log('  MATRIX RESULTS - ' + parsed.length + '/' + results.length + ' parsed in ' + totalTime + 's');
  console.log('='.repeat(72));
  if (failed.length > 0) {
    console.log('  ' + failed.length + ' configs failed or reported worker errors');
  }

  var bestPerStrategy = {};

  for (var si = 0; si < strategies.length; si++) {
    var strat = strategies[si];
    var stratResults = parsed
      .filter(function(r) { return r.strategy === strat; })
      .sort(function(a, b) { return b.netPnl - a.netPnl; });

    if (stratResults.length === 0) {
      console.log('\n  ' + strat + ': No parseable results');
      continue;
    }

    var best = stratResults[0];
    var worst = stratResults[stratResults.length - 1];
    var profitable = stratResults.filter(function(r) { return r.netPnl > 0; });
    var median = stratResults[Math.floor(stratResults.length / 2)];

    bestPerStrategy[strat] = best;

    console.log('\n  +-- ' + strat + ' (' + stratResults.length + ' configs tested) -----');
    console.log('  |');
    console.log('  |  BEST:   GeneratedTrial=' + best.name + ' ConfiguredStopInput=' + formatConfiguredStopInput(best.stopLossPercent) + ' CanonicalStopBaselineMagnitude=' + best.lockedSL + '% Tiers=' + formatTiers(best.tiers) + ' Conf=' + (best.conf * 100).toFixed(0) + '%');
    console.log('  |          P&L: $' + best.netPnl.toFixed(2) + ' | ' + (best.trades != null ? best.trades : '?') + ' trades | WR: ' + (best.winRate != null ? best.winRate.toFixed(1) : '?') + '%');
    if (best.maxDrawdown != null) {
      console.log('  |          DD: ' + best.maxDrawdown.toFixed(1) + '% | PF: ' + (best.profitFactor != null ? best.profitFactor.toFixed(2) : '?'));
    }
    console.log('  |');
    console.log('  |  Median: P&L $' + median.netPnl.toFixed(2) + ' | Worst: $' + worst.netPnl.toFixed(2));
    console.log('  |  Profitable: ' + profitable.length + '/' + stratResults.length + ' (' + (profitable.length / stratResults.length * 100).toFixed(0) + '%)');
    console.log('  |');

    // Show top 5
    console.log('  |  Top 5:');
    stratResults.slice(0, 5).forEach(function(r, idx) {
      console.log('  |   #' + (idx + 1) + ' GeneratedTrial=' + r.name + ' TF=' + (r.timeframe || (bundle ? 'native-streams' : 'unavailable')) + ' ConfiguredStopInput=' + formatConfiguredStopInput(r.stopLossPercent) + ' CanonicalStopBaselineMagnitude=' + r.lockedSL + '% Tiers=' + formatTiers(r.tiers) + ' C=' + (r.conf * 100).toFixed(0) + '%  ->  $' + r.netPnl.toFixed(2) + ' | ' + (r.trades != null ? r.trades : '?') + ' trades | WR ' + (r.winRate != null ? r.winRate.toFixed(1) : '?') + '%');
    });

    // Report the measured top-three profitability without turning it into an
    // agent-authored robustness or promotion verdict.
    if (stratResults.length >= 3) {
      var top3 = stratResults.slice(0, 3);
      var allClose = top3.every(function(r) { return r.netPnl > 0; });
      console.log('  |');
      console.log('  |  Observed top 3 all profitable: ' + (allClose ? 'yes' : 'no'));
    }
    console.log('  +------------------------------------------------------');
  }

  // -- Cross-strategy summary --
  console.log('\n' + '='.repeat(72));
  console.log('  BEST MEASURED GENERATED TRIAL PER STRATEGY');
  console.log('='.repeat(72));
  console.log('  ConfiguredStopInput is the resolved configuration magnitude before each trade contract; it is not every frozen trade stop.');

  Object.entries(bestPerStrategy).forEach(function(e) {
    var stName = e[0], b = e[1];
    console.log('  ' + stName + ': GeneratedTrial=' + b.name + ' timeframe=' + (b.timeframe || (bundle ? 'native-streams' : 'unavailable')) + ' conf=' + (b.conf * 100).toFixed(0) + '% tiers=' + formatTiers(b.tiers) + ' ConfiguredStopInput=' + formatConfiguredStopInput(b.stopLossPercent) + ' CanonicalStopBaselineMagnitude=' + b.lockedSL + '% -> $' + b.netPnl.toFixed(2));
  });

  // -- Save results --
  // FIX 2026-04-22: human-readable leaderboard filenames — ticker/strategy/phase/date
  // before the timestamp suffix so multiple sweeps in a day don't collide but are
  // still identifiable at a glance.
  var dataLabel = bundle ? 'native-streams-' + dataset.sha256.slice(0, 12) : getDataLabel(dataFile);
  var stratLabel = soloStrategy || 'all';
  var phaseLabel = phase || 'full';
  var dateStr = new Date().toISOString().slice(0, 10);
  var sweepName = dataLabel + '-' + stratLabel + '-' + phaseLabel + '-' + dateStr;
  var timestamp = Date.now();
  fs.mkdirSync(resultsDir, { recursive: true });
  var reportPath = path.join(resultsDir, 'matrix-' + sweepName + '-' + timestamp + '.json');
  var csvPath = path.join(resultsDir, 'matrix-' + sweepName + '-' + timestamp + '.csv');

  // JSON report
  var report = {
    timestamp: new Date().toISOString(),
    hardware: { cpu: cpuModel, threads: threadCount, workers: MAX_WORKERS },
    dataFile: dataFile,
    dataset: dataset,
    stockMode: stockMode,
    tuningProfile: summarizeTuningProfile(tuningProfile),
    feeProfile: summarizeFeeProfile(feeProfile),
    totalConfigs: configs.length,
    parsedConfigs: parsed.length,
    erroredConfigs: failed.length,
    totalTime: totalTime + 's',
    bestPerStrategy: bestPerStrategy,
    results: parsed.sort(function(a, b) { return b.netPnl - a.netPnl; }),
    failed: failed.map(summarizeFailedResult),
  };
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log('\nJSON: ' + reportPath);

  // CSV for spreadsheet analysis
  var csvHeader = 'strategy,configurationName,timeframe,lockedStopLoss,stopLossPercent,tierLabel,tier1Target,tier2Target,tier3Target,confidence,netPnl,trades,winRate,maxDrawdown,profitFactor,expectancy,avgWin,avgLoss,fees,elapsed,coverageMode,datasetSha256,configurationNameMeaning,lockedStopLossMeaning,stopLossMeaning';
  var csvRows = parsed.map(function(r) {
    var tiers = r.tiers || {};
    return [r.strategy, r.name, r.timeframe || '', r.lockedSL, r.stopLossPercent == null ? '' : r.stopLossPercent, tiers.label || 'default', tiers.t1 || '', tiers.t2 || '', tiers.t3 || '', r.conf,
      r.netPnl != null ? r.netPnl.toFixed(2) : '',
      r.trades != null ? r.trades : '', r.winRate != null ? r.winRate.toFixed(2) : '',
      r.maxDrawdown != null ? r.maxDrawdown.toFixed(2) : '',
      r.profitFactor != null ? r.profitFactor.toFixed(2) : '',
      r.expectancy != null ? r.expectancy.toFixed(2) : '',
      r.avgWin != null ? r.avgWin.toFixed(2) : '',
      r.avgLoss != null ? r.avgLoss.toFixed(2) : '',
      r.fees != null ? r.fees.toFixed(2) : '',
      r.elapsed, r.dataCoverage?.coverageMode || '', dataset.sha256, r.nameMeaning, r.lockedSLMeaning, r.stopLossMeaning].join(',');
  });
  fs.writeFileSync(csvPath, [csvHeader].concat(csvRows).join('\n'));
  console.log('CSV: ' + csvPath);

  // -- Summary --
  var overallBest = parsed.sort(function(a, b) { return b.netPnl - a.netPnl; })[0];
  if (overallBest) {
    console.log('\nOVERALL BEST: ' + overallBest.strategy + ' GeneratedTrial=' + overallBest.name + ' TF=' + (overallBest.timeframe || (bundle ? 'native-streams' : 'unavailable')) + ' ConfiguredStopInput=' + formatConfiguredStopInput(overallBest.stopLossPercent) + ' CanonicalStopBaselineMagnitude=' + overallBest.lockedSL + '% Tiers=' + formatTiers(overallBest.tiers) + ' Conf=' + (overallBest.conf * 100).toFixed(0) + '%');
    console.log('   P&L: $' + overallBest.netPnl.toFixed(2) + ' | Trades: ' + overallBest.trades + ' | WR: ' + (overallBest.winRate != null ? overallBest.winRate.toFixed(1) : '?') + '%');
  }

  if (harvestOptions.enabled === true) {
    harvestMatrixResults(report, reportPath, {
      minTrades: harvestOptions.minTrades,
      boostThreshold: harvestOptions.boostThreshold,
      penaltyThreshold: harvestOptions.penaltyThreshold,
      source: 'matrix-sweep:' + (soloStrategy || 'all') + ':' + phase,
    });
  }

  return report;
}

function harvestMatrixResults(report, reportPath, options) {
  var packOutputPath = path.join(path.dirname(reportPath), 'harvest', path.basename(reportPath, '.json'), 'pattern-pack.json');
  console.log('\n[TRAI] Auto-harvesting from accepted Matrix results...');
  try {
    report.harvest = require('./harvest-pattern-pack').harvestAcceptedReports(report.results, packOutputPath, {
      ...options, excludedReports: report.failed,
    });
    if (report.harvest.status === 'skipped_no_eligible_reports') {
      console.log('[TRAI] No eligible worker reports; pattern pack not written.');
    } else {
      console.log('[TRAI] Pattern pack: ' + report.harvest.patterns + ' patterns, ' +
        report.harvest.antiPatterns + ' anti-patterns from ' +
        report.harvest.totalTrades.toLocaleString() + ' close outcomes (' +
        report.harvest.dimensionCount + ' dimensions)');
      console.log('[TRAI] Output: ' + report.harvest.outputPath);
    }
    console.log('[TRAI] Harvest receipt: ' + report.harvest.reportPath);
  } catch (e) {
    report.harvest = { status: 'failed', evidenceBasis: 'matrix_accepted_results',
      requestedOutputPath: packOutputPath, error: e.message };
    console.error('[TRAI] Auto-harvest failed: ' + e.message);
  }
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  return report.harvest;
}

// ===================================================================
// CLI
// ===================================================================

async function main() {
  var args = process.argv.slice(2);
  var dataFile = DEFAULT_DATA;
  var datasetDescriptorPath = null;
  var datasetDescriptorCount = 0;
  var explicitData = false;
  var explicitProfile = false;
  var inputErrors = [];
  var stockMode = false;
  var phase = 'full';       // full | exits | conf | quick
  var soloStrategy = null;  // null = all validated strategies
  var useAllStrategies = false;
  var profileName = DEFAULT_TUNING_PROFILE;
  var feeProfileName = null;
  var resultsDir = RESULTS_DIR;
  var harvestOptions = { ...MATRIX_SWEEP_CONFIG.harvestDefaults };
  var valueOptions = ['--dataset-descriptor', '--data', '--phase', '--profile', '--fee-profile', '--output-dir', '--solo',
    '--harvest-min-trades', '--harvest-boost-threshold', '--harvest-penalty-threshold'];

  for (var i = 0; i < args.length; i++) {
    var option = args[i].split('=', 1)[0];
    var inlineValue = args[i].slice(option.length + 1);
    var value = args[i] === option ? args[i + 1] : inlineValue;
    if (valueOptions.includes(option)
        && (typeof value !== 'string' || !value.trim() || value.startsWith('--'))) {
      console.error(JSON.stringify({ stage: 'cli_input', errors: [option + ' requires a nonempty value'] }));
      process.exitCode = 1;
      return;
    }
    if (args[i] === '--dataset-descriptor' || args[i].startsWith('--dataset-descriptor=')) {
      datasetDescriptorCount += 1;
      if (args[i] === '--dataset-descriptor') {
        if (!args[i + 1] || args[i + 1].startsWith('--')) inputErrors.push('--dataset-descriptor requires a path');
        else datasetDescriptorPath = args[++i];
      } else datasetDescriptorPath = args[i].slice('--dataset-descriptor='.length);
      if (!datasetDescriptorPath?.trim()) inputErrors.push('--dataset-descriptor requires a nonempty path');
    } else if (args[i] === '--data' && args[i + 1]) {
      explicitData = true;
      var val = args[++i].toLowerCase();
      dataFile = DATA_SHORTCUTS[val] || args[i];
      if (isStockTickerShortcut(val)) stockMode = true;
    } else if (args[i].indexOf('--data=') === 0) {
      explicitData = true;
      var dval = inlineValue.toLowerCase();
      dataFile = DATA_SHORTCUTS[dval] || inlineValue;
      if (isStockTickerShortcut(dval)) stockMode = true;
    } else if (args[i] === '--phase' && args[i + 1]) {
      phase = args[++i];
    } else if (args[i].indexOf('--phase=') === 0) {
      phase = inlineValue;
    } else if (args[i] === '--profile' && args[i + 1]) {
      explicitProfile = true;
      profileName = args[++i];
    } else if (args[i].indexOf('--profile=') === 0) {
      explicitProfile = true;
      profileName = inlineValue;
    } else if (args[i] === '--fee-profile' && args[i + 1]) {
      feeProfileName = args[++i];
    } else if (args[i].indexOf('--fee-profile=') === 0) {
      feeProfileName = inlineValue;
    } else if (args[i] === '--output-dir' && args[i + 1]) {
      resultsDir = path.resolve(PROJECT_ROOT, args[++i]);
    } else if (args[i].indexOf('--output-dir=') === 0) {
      resultsDir = path.resolve(PROJECT_ROOT, inlineValue);
    } else if (args[i] === '--trai-auto-harvest') {
      harvestOptions.enabled = true;
    } else if (args[i].indexOf('--harvest-min-trades=') === 0) {
      harvestOptions.minTrades = Number(inlineValue);
    } else if (args[i].indexOf('--harvest-boost-threshold=') === 0) {
      harvestOptions.boostThreshold = Number(inlineValue);
    } else if (args[i].indexOf('--harvest-penalty-threshold=') === 0) {
      harvestOptions.penaltyThreshold = Number(inlineValue);
    } else if (args[i] === '--quick') {
      phase = 'quick';
    } else if (args[i] === '--full') {
      phase = 'full';
    } else if (args[i] === '--exits') {
      phase = 'exits';
    } else if (args[i] === '--conf') {
      phase = 'conf';
    } else if (args[i].indexOf('--solo=') === 0) {
      soloStrategy = inlineValue;
    } else if (args[i] === '--solo' && args[i + 1]) {
      soloStrategy = args[++i];
    } else if (args[i] === '--all-strategies') {
      useAllStrategies = true;
    } else if (args[i] === '--stocks') {
      stockMode = true;
    } else if (DATA_SHORTCUTS[args[i] ? args[i].toLowerCase() : '']) {
      explicitData = true;
      var key = args[i].toLowerCase();
      dataFile = DATA_SHORTCUTS[key];
      if (isStockTickerShortcut(key)) stockMode = true;
    } else if (args[i] === '--help') {
      console.log('\nOGZPrime Matrix Sweep Backtester');
      console.log('================================\n');
      console.log('Usage: node tools/matrix-sweep.js [options]\n');
      console.log('Phases (what to sweep):');
      console.log('  --full         Full matrix: Tier targets x Confidence (default)');
      console.log('  --quick        Reduced grid (fast sanity check)');
      console.log('  --exits        Tier-target sweep only (confidence locked; skips structural-exit strategies)');
      console.log('  --conf         Confidence sweep only (tier targets locked)\n');
      console.log('Strategy Selection:');
      console.log('  --solo=RSI          Test only RSI');
      console.log('  --solo=EMA          Test only EMASMACrossover');
      console.log('  --all-strategies    Test ALL strategies\n');
      console.log('Profiles:');
      console.log('  --profile=NAME      Tuning profile (' + listTuningProfileNames().join(', ') + ')\n');
      console.log('  --fee-profile=NAME  Required venue fee profile (' + listFeeProfileNames().join(', ') + ')\n');
      console.log('  --output-dir=PATH   Directory for reports and per-worker artifacts\n');
      console.log('  --trai-auto-harvest Explicitly harvest a pattern pack after the sweep\n');
      console.log('Data:');
      console.log('  --data tsla    TSLA 15m 2-year (default)');
      console.log('  --data spy     SPY, --data qqq, nvda, riot, etc.');
      console.log('  --dataset-descriptor PATH  Native identity/data/overrides projection; requires explicit --profile and --fee-profile');
      console.log('                             Relative descriptor and candle paths resolve from PROJECT_ROOT');
      console.log('  --stocks       Force stock instrument validation\n');
      console.log('Examples:');
      console.log('  node tools/matrix-sweep.js --data tsla --fee-profile=ttp_real');
      console.log('  node tools/matrix-sweep.js --data tsla --solo=RSI --conf --fee-profile=ttp_real');
      console.log('  node tools/matrix-sweep.js --data tsla --solo=EMA --exits --profile=current-eval --fee-profile=ttp_real');
      console.log('  node tools/matrix-sweep.js --data tsla --quick --fee-profile=ttp_real');
      console.log('  node tools/matrix-sweep.js --data spy --stocks --fee-profile=ttp_real\n');
      console.log('Walk-Forward Workflow:');
      console.log('  Supply explicit train/test files with --data. This tool does not select');
      console.log('  retired train/test shortcuts or impose an unruled robustness threshold.');
      process.exit(0);
    } else {
      console.error(JSON.stringify({ stage: 'cli_input', errors: ['Unsupported argument: ' + args[i] + '. Use --help for supported options.'] }));
      process.exitCode = 1;
      return;
    }
  }

  if (datasetDescriptorCount > 1) inputErrors.push('--dataset-descriptor may be supplied only once');
  if (datasetDescriptorCount && explicitData) inputErrors.push('--dataset-descriptor conflicts with --data or a data shortcut');
  if (datasetDescriptorCount && (!explicitProfile || !profileName?.trim() || profileName.startsWith('--')
      || !feeProfileName?.trim() || feeProfileName.startsWith('--'))) inputErrors.push('--dataset-descriptor requires explicit --profile and --fee-profile');
  if (inputErrors.length) {
    console.error(JSON.stringify({ stage: 'dataset_input', errors: inputErrors }));
    process.exitCode = 1;
    return;
  }
  var prepared = prepareMatrixDataset(dataFile, datasetDescriptorPath);
  if (!prepared.ok) {
    console.error(JSON.stringify({ stage: 'dataset_input', errors: prepared.errors }));
    process.exitCode = 1;
    return;
  }
  var dataset = prepared.dataset;
  var resolvedInstrument = dataset.receipt.identity;
  if (stockMode && resolvedInstrument.assetClass !== 'stocks') {
    throw new Error('--stocks conflicts with ' + dataFile + ', which resolves to ' + resolvedInstrument.assetClass);
  }
  stockMode = resolvedInstrument.assetClass === 'stocks';

  if (!feeProfileName) {
    console.error('Missing required --fee-profile. Available: ' + listFeeProfileNames().join(', '));
    process.exit(1);
  }

  // Resolve solo strategy (prefix match)
  var strategies = useAllStrategies ? ALL_STRATEGIES : VALIDATED_STRATEGIES;
  if (soloStrategy) {
    var match = ALL_STRATEGIES.find(function(s) {
      return s.toLowerCase().indexOf(soloStrategy.toLowerCase()) === 0;
    });
    if (!match) {
      console.error('Unknown strategy: ' + soloStrategy);
      console.error('Available: ' + ALL_STRATEGIES.join(', '));
      process.exit(1);
    }
    strategies = [match];
    console.log('[SOLO] Testing only: ' + match);
  }

  // Validate phase
  if (!GRID[phase]) {
    console.error('Unknown phase: ' + phase);
    console.error('Available: ' + Object.keys(GRID).join(', '));
    process.exit(1);
  }

  var phaseStrategyFilter = filterStrategiesForPhase(strategies, phase);
  if (phaseStrategyFilter.skipped.length > 0) {
    console.log('[SKIP] Structural-exit strategies excluded from ' + phase + ' exit-geometry sweep: ' + phaseStrategyFilter.skipped.join(', '));
  }

  // Generate matrix
  var configs = generateMatrix(strategies, GRID[phase], phase, dataset.receipt.data.streams ? null : resolvedInstrument.candleTimeframe);

  if (configs.length === 0) {
    console.error('No configurations generated. Check strategy name and phase.');
    if (phaseStrategyFilter.skipped.length > 0) {
      console.error('Skipped structural-exit strategies because this phase sweeps exit geometry that their overrideLevels ignore. Use --conf or the ATR sweep instead.');
    }
    process.exit(1);
  }

  console.log('\n  Phase: ' + phase);
  console.log('  Strategies: ' + strategies.join(', '));
  console.log('  Profile: ' + resolveTuningProfile(profileName).name);
  console.log('  Fee profile: ' + resolveFeeProfile(feeProfileName).name);
  console.log('  Total configs: ' + configs.length);

  for (var optionName of ['minTrades', 'boostThreshold', 'penaltyThreshold']) {
    if (!Number.isFinite(harvestOptions[optionName])) {
      throw new Error('Invalid harvest option ' + optionName);
    }
  }
  var report = await runMatrix(configs, dataset, stockMode, soloStrategy, phase, profileName, feeProfileName, resultsDir, harvestOptions);
  if (report.erroredConfigs > 0 || report.harvest?.status === 'failed') process.exitCode = 1;
}

if (require.main === module) {
  main().catch(function(err) {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}

module.exports = {
  DEFAULT_DATA,
  DATA_SHORTCUTS,
  STOCK_TICKERS,
  VALIDATED_STRATEGIES,
  ALL_STRATEGIES,
  GRID,
  usesStructuralExits,
  filterStrategiesForPhase,
  getDataLabel,
  buildMonotonicTierCube,
  tryReadReport,
  harvestMatrixResults,
  isCleanParsedResult,
  getWorkerFailureReason,
  writeWorkerOutputLog,
  buildWorkerProcessErrorResult,
  listTuningProfileNames,
  resolveTuningProfile,
  summarizeTuningProfile,
};
