'use strict';

// Isolated configuration observation, not a trading or profitability test.
const path = require('path');
const root = process.cwd();
// Explicitly inert constructor inputs inside the network-isolated fixture only.
Object.assign(process.env, {
  WEBSOCKET_AUTH_TOKEN: 'offline-unusable-no-network',
  ALPACA_API_KEY: 'offline-unusable-no-network',
  ALPACA_API_SECRET: 'offline-unusable-no-network',
  KRAKEN_API_KEY: 'offline-unusable-no-network',
  KRAKEN_API_SECRET: 'offline-unusable-no-network',
});
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
ConfigLoader.load({ loadDotenv: false, silent: true });
const matrix = require(path.join(root, 'tools/matrix-sweep'));
const parallel = require(path.join(root, 'tools/parallel-backtest'));

const phases = Object.fromEntries(Object.entries(matrix.GRID).map(([name, grid]) => [name, {
  confidence: grid.confidence,
  stopLoss: grid.stopLoss,
  targetPresetCount: grid.tierPresets === null ? null : grid.tierPresets.length,
  strategyParameters: grid.strategyParams,
  globalParameters: grid.globalParams,
  strategyAdmission: matrix.filterStrategiesForPhase(matrix.ALL_STRATEGIES, name),
}]));
const sweeps = Object.fromEntries(Object.entries(parallel.SWEEP_PRESETS).map(([name, value]) => {
  const configs = typeof value === 'function' ? value() : value;
  return [name, { count: configs.length, configs }];
}));

console.log('MATRIX_CATALOG ' + JSON.stringify({
  matrixStrategies: matrix.ALL_STRATEGIES,
  parallelStrategies: parallel.STRATEGIES,
  phases,
  sweeps,
  tuningProfiles: matrix.listTuningProfileNames().map(name => matrix.summarizeTuningProfile(name)),
  limits: [
    'Actual exported catalog and phase admission were called in isolation.',
    'No matrix worker or trading run was dispatched by this observation.',
    'Presence of a configuration value does not prove its final consumer honors it.',
  ],
}));
