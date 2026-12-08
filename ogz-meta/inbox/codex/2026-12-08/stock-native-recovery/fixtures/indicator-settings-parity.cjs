'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
for (const side of ['base', 'candidate']) assert.equal(digest(input[side].source), input[side].sha256);
const env = path.join(__dirname, 'synthetic.env');
fs.writeFileSync(env, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = env;
const ConfigLoader = require(process.cwd() + '/foundation/ConfigLoader');
const resolved = ConfigLoader.load({ role: 'bot', silent: true });
const filename = path.join(process.cwd(), 'core/indicators/IndicatorEngine.js');
function compile(source) {
  const mod = new Module(filename, module);
  mod.filename = filename;
  mod.paths = Module._nodeModulePaths(path.dirname(filename));
  mod._compile(source, filename);
  return mod.exports;
}
const Before = compile(input.base.source), After = compile(input.candidate.source);
Date.now = () => Date.parse('2026-12-08T18:55:00Z');
const config = { ...ConfigLoader.get('indicators.engine'),
  ...resolved.config.internals.indicators.engine, symbol: 'TSLA', tf: '1m' };
const before = new Before(config), after = new After(config);
function candle(n, change = 0) {
  const c = 100 + n / 8 + Math.sin(n / 3) * 2 + change;
  return { t: 1796300000000 + n * 60000, o: c + 0.2, h: c + 0.8, l: c - 0.7, c, v: 1000 + n * 2 };
}
let comparedEvents = 0;
function apply(row) {
  before.updateCandle(row); after.updateCandle(row);
  for (const key of Reflect.ownKeys(before)) assert.deepEqual(after[key], before[key], `event ${comparedEvents} field ${key}`);
  assert.deepEqual(after.getSnapshot(), before.getSnapshot());
  comparedEvents++;
}
for (const row of [candle(100), candle(101), ...Array.from({ length: 40 }, (_, i) => candle(i))]) apply(row);
assert.ok(after._historyReplayPrefix);
const settingsFile = path.join(process.cwd(), 'config/settings.json');
const settings = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
const priorSettingsSha256 = digest(fs.readFileSync(settingsFile));
settings.indicators.engine.emaPeriods = [7, 21];
settings.indicators.engine.rsiPeriod = 9;
settings.indicators.engine.bbPeriod = 10;
fs.writeFileSync(settingsFile, JSON.stringify(settings));
ConfigLoader.load({ role: 'bot', silent: true, force: true });
assert.equal(ConfigLoader.get('indicators.engine.rsiPeriod'), 9);
apply(candle(102));
assert.equal(after._historyReplayPrefix, null);
assert.deepEqual(after.config.emaPeriods, [7, 21]);
apply(candle(40));
assert.ok(after._historyReplayPrefix);
ConfigLoader.load({ role: 'bot', silent: true, force: true });
apply(candle(41));
apply(candle(102, 0.3));
assert.equal(after._historyReplayPrefix, null);
apply(candle(103));
console.log('INDICATOR_SETTINGS_PARITY ' + JSON.stringify({
  source: { base: input.base.sha256, candidate: input.candidate.sha256 },
  priorSettingsSha256, comparedEvents, allOriginalFieldsEqualAfterEveryEvent: true,
  changedSettingsReloadApplied: true, unchangedSettingsReloadApplied: true,
  prefixClearedBySettingsRebuild: true, prefixClearedByLatestRevision: true,
  snapshotSha256: digest(JSON.stringify(after.getSnapshot())),
  limits: 'Actual ConfigLoader and engine methods in disposable isolation. Only the sandbox settings copy changed; no host configuration, broker, order or live process changed.'
}));
