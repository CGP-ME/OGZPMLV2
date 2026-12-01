'use strict';

// Passive observation of the actual CLI singleton at exit, inside isolation.
const path = require('path');
const fs = require('fs');
const statePath = path.join(process.cwd(), 'core/StateManager.js');
process.on('exit', (exitCode) => {
  if (!require.cache[statePath]) return;
  const manager = require.cache[statePath].exports.getInstance();
  const state = manager.getState();
  const configPath = path.join(process.cwd(), 'foundation/ConfigLoader.js');
  const output = require.cache[configPath].exports.getCachedSnapshot().config.paths.backtestOutputDir;
  const ledgers = [];
  for (const file of fs.readdirSync(path.join(output, 'ledger'))) {
    if (!file.startsWith('decisions_') || !file.endsWith('.jsonl')) continue;
    for (const line of fs.readFileSync(path.join(output, 'ledger', file), 'utf8').split('\n')) {
      if (!line.trim()) continue;
      const ledger = JSON.parse(line);
      if (ledger.outcome) ledgers.push({tradeId: ledger.tradeId, exits: ledger.exits, outcome: ledger.outcome});
    }
  }
  process.stdout.write('FILL_TIME_STATE ' + JSON.stringify({
    exitCode,
    initialBalance: state.initialBalance,
    realizedPnL: state.realizedPnL,
    activeTrades: manager.getAllTrades(),
    closedTrades: state.closedTrades,
    ledgers,
  }) + '\n');
});
