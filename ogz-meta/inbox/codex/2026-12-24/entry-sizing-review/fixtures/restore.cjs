'use strict';
const b = require('./bootstrap.cjs');
const state = require(b.path.join(b.root, 'core/StateManager')).getInstance();
const messages = [];
state.dashboardWs = {readyState: 1, send: text => messages.push(JSON.parse(text))};
b.assert.equal(state.broadcastToDashboard({}, {source: 'isolated-cold-reload'}), true);
const value = {trades: [...state.get('activeTrades')], messages, imports: b.imports()};
process.stdout.write('RELOADED ' + JSON.stringify(value) + '\n', () => process.exit(0));
