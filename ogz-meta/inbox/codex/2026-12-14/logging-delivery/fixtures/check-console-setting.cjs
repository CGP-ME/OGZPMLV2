'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const acorn = require('acorn');
if (process.argv[2]) {
 const candidate = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
 for (const [file, source] of Object.entries(candidate.files)) fs.writeFileSync(file, source);
 console.log(JSON.stringify({candidateTree:candidate.tree}));
}
fs.writeFileSync(__dirname + '/synthetic.env', 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = __dirname + '/synthetic.env';
const Config = require(process.cwd() + '/foundation/ConfigLoader');
let resolvedConfig = Config.load({ role: 'bot', silent: true });
const view = Config.getSettingsView();
const field = view.fields['observability.evalTraceEnabled'];
assert.equal(field.value, false);
assert.equal(field.source, 'config:settings.json:observability.evalTraceEnabled');
assert.equal(field.editable, true);
const source = fs.readFileSync('run-empire-v2.js', 'utf8');
let property;
function visit(node) {
 if (!node || typeof node !== 'object') return;
 if (node.type === 'Property' && node.key.name === 'evalTraceEnabled' && node.kind === 'get') property = node;
 for (const value of Object.values(node)) if (Array.isArray(value)) value.forEach(visit); else if (value && typeof value === 'object') visit(value);
}
visit(acorn.parse(source, {ecmaVersion:'latest'}));
assert(property);
const context = {get resolvedConfig() {return resolvedConfig;}};
const runtimeConfig = vm.runInNewContext('({' + source.slice(property.start,property.end) + '})', context);
assert.equal(runtimeConfig.evalTraceEnabled, false);
const before = Config.getReceipt();
const result = Config.saveSettings({requestId:'synthetic-console-setting', expectedRevision:before.settings, expectedSettingsHash:before.settingsHash, changes:{'observability.evalTraceEnabled':true}});
assert.equal(result.success, true, JSON.stringify(result));
resolvedConfig = Config.getCachedSnapshot();
assert.equal(runtimeConfig.evalTraceEnabled, true);
assert.equal(JSON.parse(fs.readFileSync('config/settings.json')).observability.evalTraceEnabled, true);
assert.equal(Object.hasOwn(JSON.parse(fs.readFileSync('config/internals.json')).observability,'evalTraceEnabled'),false);
console.log(JSON.stringify({status:'verified',source:field.source,customerField:field.label,initialConsole:false,afterHotEdit:true,noInternalsDuplicate:true,actualRunnerGetter:true,configurationReceipt:Config.getReceipt()}));
