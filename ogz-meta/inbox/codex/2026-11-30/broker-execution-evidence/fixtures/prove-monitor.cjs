'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
if (process.argv.includes('--candidate')) {
  const overlay = JSON.parse(fs.readFileSync(path.join(__dirname, 'candidate-overlay.json'), 'utf8'));
  for (const file of overlay) {
    const bytes = fs.readFileSync(file.fixture);
    assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'), file.sha256);
    fs.copyFileSync(file.fixture, file.target);
  }
}
// Extract the actual runner methods without importing the executable runner,
// which would start a bot. Only the external operations are synthetic here.
const source = fs.readFileSync('run-empire-v2.js', 'utf8');
const ast = require('@babel/parser').parse(source, { sourceType: 'script' });
const wanted = new Set(['_runExitMonitorCycle', '_trackRuntimeOperation', '_settleRuntimeOperations']);
const methods = [];
require('@babel/traverse').default(ast, { ClassMethod(p) {
  if (wanted.has(p.node.key.name)) methods.push(source.slice(p.node.start, p.node.end));
} });
assert.equal(methods.length, wanted.size);
const Runner = new Function(`return class Runner { ${methods.join('\n')} }`)();
async function main() {
  const runner = new Runner();
  runner._runtimeOperations = new Map();
  let releaseRead;
  const pendingRead = new Promise(resolve => { releaseRead = resolve; });
  runner.orderExecutor = { reconcileBrokerOrders: () => pendingRead };
  const events = [];
  runner.ttpCutoffEnforcer = { enforce: async () => { events.push('cutoff'); } };
  runner._exitMonitorSymbolsFromState = () => ['TSLA', 'NVDA'];
  runner._syncExitMonitorTradingLoopContext = () => { events.push('sync'); };
  runner._runExitMonitorForSymbol = async symbol => { events.push('exit:' + symbol); };
  const cycle = runner._runExitMonitorCycle();
  const completed = await Promise.race([cycle.then(() => true), new Promise(resolve => setTimeout(() => resolve(false), 1000))]);
  assert.equal(completed, true, 'unresolved broker read must not block healthy position monitoring');
  assert.deepEqual(events, ['cutoff', 'sync', 'exit:TSLA', 'exit:NVDA']);
  assert.equal(runner._runtimeOperations.size, 1, 'read must remain tracked for shutdown');
  releaseRead([]);
  const settled = await runner._settleRuntimeOperations();
  assert.equal(settled.success, true);
  assert.equal(runner._runtimeOperations.size, 0);
  console.log('MONITOR_PROOF_JSON=' + JSON.stringify({ healthyExitsWhileReadPending: events,
    brokerReadTrackedUntilSettlement: true, sourceSha256: require('node:crypto').createHash('sha256').update(source).digest('hex') }));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
