'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const fixtureDir = __dirname;
const originalWrite = fs.writeFileSync;
const writes = [];
fs.writeFileSync = function(file, ...args) {
  writes.push(typeof file === 'string' ? path.relative(root, file) : String(file));
  return originalWrite.call(this, file, ...args);
};
let workerRequests = 0;
require('child_process').spawn = function(command, args, options) {
  workerRequests += 1;
  const descriptor = JSON.parse(fs.readFileSync(options.env.BACKTEST_RUN_DESCRIPTOR_PATH, 'utf8'));
  const summary = require(path.join(root, 'tools/backtest-worker-env')).summarizeWorkerEnv(options.env);
  // Exercise the actual registration consumer with this exact CLI descriptor.
  // No runner, strategy evaluation, broker, or order submission is invoked.
  const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
  ConfigLoader.load({ silent: true, loadDotenv: false,
    runDescriptorPath: options.env.BACKTEST_RUN_DESCRIPTOR_PATH });
  const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
  const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: descriptor.identity.candleTimeframe });
  console.log('CLI_WORKER_REQUEST ' + JSON.stringify({
    registeredStrategies: orchestrator.registeredStrategies.map(strategy => strategy.name),
    enabledStrategies: orchestrator.strategies.map(strategy => strategy.name),
    command, args, descriptor, validation: summary.validation,
    resolvedOverrides: summary.overrides, identity: summary.identity,
    profiles: summary.profiles,
    resolved: {
      minTradeConfidence: summary.resolved.minTradeConfidence,
      maxPositionSize: summary.resolved.maxPositionSize,
      atrEnabled: summary.resolved.atrEnabled,
      atrMinPercent: summary.resolved.atrMinPercent,
      soloFilter: summary.resolved.soloFilter,
      fees: summary.resolved.fees,
    },
  }));
  // This fixture observes the real CLI/descriptor boundary and never runs a worker.
  process.exit(73);
};

process.on('exit', () => {
  const modules = Object.keys(require.cache)
    .filter(file => file.startsWith(root + path.sep) && !file.includes('/node_modules/'))
    .sort().map(file => ({
      path: path.relative(root, file),
      sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
    }));
  originalWrite(path.join(fixtureDir, 'observed-modules.json'), JSON.stringify(modules));
  console.log('CLI_EXIT_OBSERVATION ' + JSON.stringify({ workerRequests, writes }));
});
