'use strict';

// Authorized read-only runtime observation. No trading-module import or order mutation.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const dotenv = require('dotenv');
const root = process.cwd();
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const settings = JSON.parse(fs.readFileSync('config/settings.json'));
const internals = JSON.parse(fs.readFileSync('config/internals.json'));
const profile = internals.deployment.pm2.bot.launchProfile;
assert.equal(profile, 'paper');
assert.equal(settings.launchProfiles[profile].mode, 'paper');
assert.equal(settings.launchProfiles[profile].confirmLive, false);
const endpoint = internals.broker.alpacaEndpoints.paper.tradingUrl;
assert.equal(new URL(endpoint).protocol, 'https:');
const credentials = dotenv.parse(fs.readFileSync('.env'));
assert.ok(credentials.ALPACA_API_KEY && credentials.ALPACA_API_SECRET, 'Alpaca credentials absent');
const stateBytes = fs.readFileSync('data/state-paper.json');
const state = JSON.parse(stateBytes);
assert.ok(Array.isArray(state.activeTrades));
const trades = state.activeTrades.map(([, trade]) => trade);
const prior = fs.readFileSync('data/session-router/transition-events.jsonl', 'utf8')
  .trim().split('\n').map(line => JSON.parse(line)).filter(event => event.event === 'SESSION_TARGET_ACTIVATED').at(-1);
assert.ok(prior?.runtimeScope?.accountId, 'Prior account identity missing');
const privateDir = path.join(__dirname, '..', 'private');
fs.mkdirSync(privateDir, { recursive: true, mode: 0o700 });

(async () => {
  const result = {};
  for (const [name, route] of [['account', '/v2/account'], ['positions', '/v2/positions'], ['orders', '/v2/orders?status=open']]) {
    const response = await fetch(endpoint + route, { method: 'GET',
      headers: { 'APCA-API-KEY-ID': credentials.ALPACA_API_KEY,
        'APCA-API-SECRET-KEY': credentials.ALPACA_API_SECRET },
      signal: AbortSignal.timeout(20000) });
    assert.equal(response.status, 200, name + ' HTTP status ' + response.status);
    result[name] = await response.json();
  }
  assert.ok(Array.isArray(result.positions) && Array.isArray(result.orders));
  const accountId = result.account.id || result.account.account_number;
  assert.ok(accountId, 'Broker response lacks account identity');
  const observedAt = new Date().toISOString();
  const raw = JSON.stringify({ observedAt, endpoint, result }, null, 2) + '\n';
  const rawName = 'account-' + observedAt.replaceAll(':', '-') + '.json';
  fs.writeFileSync(path.join(privateDir, rawName), raw, { mode: 0o600 });
  const currentStateUnchanged = hash(fs.readFileSync('data/state-paper.json')) === hash(stateBytes);
  const receipt = { observedAt, profile, brokerMode: 'paper', endpoint,
    accountStatus: result.account.status, accountIdentitySha256: hash(accountId),
    priorAccountMatches: accountId === prior.runtimeScope.accountId,
    everySavedTradeAccountMatches: trades.every(trade => trade.accountId === accountId),
    localSimulatedPositions: trades.length,
    allSavedTradesAreSimulatedPaperStocks: trades.every(trade => trade.executionMode === 'paper'
      && trade.executionRoute === 'simulated' && trade.brokerId === 'alpaca' && trade.assetClass === 'stocks'),
    nativeBrokerPositions: result.positions.length, nativeBrokerOpenOrders: result.orders.length,
    localPaperStateSha256: hash(stateBytes), stateUnchangedDuringRead: currentStateUnchanged,
    privateResponseFile: 'private/' + rawName, privateResponseSha256: hash(raw),
    limits: 'Read-only broker snapshot. No reconciliation event, restart, order, position or state mutation.' };
  fs.writeFileSync(path.join(__dirname, '..', 'paper-account-observation.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify(receipt, null, 2));
})().catch(error => { console.error(error.message); process.exitCode = 1; });
