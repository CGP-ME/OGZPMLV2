'use strict';
const fs = require('fs');
const path = require('path');
require(path.resolve('test/helpers/require-isolation.cjs'))();

// Stop at the actual production spawn boundary. No worker or trading loop runs.
require('child_process').spawn = (command, args, options) => {
  const descriptorPath = options.env.BACKTEST_RUN_DESCRIPTOR_PATH;
  const descriptor = JSON.parse(fs.readFileSync(descriptorPath, 'utf8'));
  const ConfigLoader = require(path.resolve('foundation/ConfigLoader'));
  const snapshot = ConfigLoader.snapshot(options.env, {
    role: 'bot', loadDotenv: false, silent: true, runDescriptorPath: descriptorPath,
  });
  process.env.BACKTEST_RUN_DESCRIPTOR_PATH = descriptorPath;
  ConfigLoader.load({ force: true, silent: true, loadDotenv: false, runDescriptorPath: descriptorPath });
  const { StrategyOrchestrator } = require(path.resolve('core/StrategyOrchestrator'));
  const { CandleAggregator } = require(path.resolve('core/CandleAggregator'));
  const aggregator = new CandleAggregator();
  const orchestrator = new StrategyOrchestrator({
    mtfBaseTimeframe: [...ConfigLoader.get('orchestrator.mtfTimeframes')].sort(
      (a, b) => aggregator.getIntervalMs(a) - aggregator.getIntervalMs(b)
    )[0],
  });
  fs.writeSync(1, 'MEMBERSHIP_CAPTURE=' + JSON.stringify({
    command, args, requestedSoloFilter: descriptor.overrides['strategies.soloFilter'],
    resolvedSoloFilter: snapshot.config.strategies.soloFilter,
    validationErrors: snapshot.errors,
    soloStrategies: orchestrator.soloStrategies,
    registeredStrategies: orchestrator.registeredStrategies.map(strategy => strategy.name),
    activeStrategies: orchestrator.strategies.map(strategy => strategy.name),
    workerProcessesCreated: 0,
  }) + '\n');
  process.exit(73);
};
