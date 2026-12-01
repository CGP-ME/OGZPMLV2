'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('fs');
const assert = require('assert/strict');
const root = process.cwd();
const internals = JSON.parse(fs.readFileSync('config/internals.json'));
const p = require.resolve(root + '/foundation/ConfigLoader');
require.cache[p] = { id: p, filename: p, loaded: true, exports: {
  getInternalsFileValue: key => key.split('.').reduce((o, k) => o?.[k], internals)
} };
for (const transport of [require('http'), require('https')]) transport.request = () => { throw new Error('NETWORK_BLOCKED'); };
global.fetch = async () => { throw new Error('NETWORK_BLOCKED'); };
const Core = require(root + '/core/trai_core');
const core = Object.create(Core.prototype);
core.llmReady = true;
core.staticBrain = { trading: { messages: [{ content: 'SYNTHETIC_STATIC_FACT_42' }] } };
core.processPool = { maxConcurrent: 4, activeProcesses: 0, queue: [], totalCompleted: 0, totalTimedOut: 0 };
let toolExecutions = 0;
core.readOnlyTools = { listTools: () => ['openFile'], run: () => { toolExecutions++; } };
const pending = [];
const prompts = [];
core.persistentLLM = { generateResponse: prompt => { prompts.push(prompt); return new Promise(resolve => pending.push(resolve)); } };
(async () => {
  const tasks = Array.from({ length: 6 }, (_, i) => core.executeWithPersistentLLM('Explain synthetic item ' + i, { primaryCategory: 'trading', context: {} }, []));
  assert.equal(pending.length, 6);
  assert.ok(prompts.every(p => !p.includes('SYNTHETIC_STATIC_FACT_42')));
  assert.equal(toolExecutions, 0);
  console.log('RECEIPT ' + JSON.stringify({ name: 'pool_limit_and_static_prompt_contract', advertisedLimit: core.processPool.maxConcurrent, outstandingProviderCalls: pending.length, activeProcessesCounter: core.processPool.activeProcesses, queueLength: core.processPool.queue.length, firstPrompt: prompts[0], actualStaticFactIncluded: prompts[0].includes('SYNTHETIC_STATIC_FACT_42'), toolExecutions }));
  pending.forEach(resolve => resolve('Synthetic response.'));
  await Promise.all(tasks);
  assert.equal(core.processPool.totalCompleted, 6);
  console.log('ALL_SYNTHETIC_PROMPT_CONCURRENCY_ASSERTIONS_PASSED');
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
