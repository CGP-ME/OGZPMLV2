'use strict';

const fs = require('node:fs');
const crypto = require('node:crypto');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();

// These credentials exist only in the disposable, network-isolated helper.
process.env.PROFILE = 'paper';
for (const key of ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY',
  'KRAKEN_API_SECRET', 'WEBSOCKET_AUTH_TOKEN']) process.env[key] = 'synthetic-register-inspection';

const Config = require(root + '/foundation/ConfigLoader');
Config.load({ role: 'bot', silent: true, loadDotenv: false });
const view = Config.getSettingsView();
const sources = Object.fromEntries([
  'foundation/ConfigLoader.js', 'config/settings.json', 'config/internals.json',
].map(file => [file, crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')]));
const fields = Object.fromEntries(Object.entries(view.fields).map(([name, field]) => [name, {
  type: field.type, unit: field.unit, label: field.label, effect: field.effect,
  editable: field.editable, source: field.source,
  ...(typeof field.value === 'number' ? { numericValue: field.value } : {}),
}]));
process.stdout.write(JSON.stringify({
  kind: 'isolated_working_source_settings_view', profile: view.profile,
  sources, fieldCount: Object.keys(fields).length, fields,
  limits: 'Read only: no save, consumer effect, browser, production environment or runtime activation verified. Working dependencies include inherited changes.',
}, null, 2) + '\n');
