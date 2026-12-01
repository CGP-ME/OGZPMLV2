'use strict';
// Research only. Run exclusively with scripts/test-isolated.py --fixture ... -- node ...
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const ROOT = process.cwd();
const receipts = [];
const pins = {};
function source(name) {
  const text = fs.readFileSync(path.join(ROOT, name), 'utf8');
  pins[name] = crypto.createHash('sha256').update(text).digest('hex');
  return text;
}
function lines(name, first, last) { return source(name).split('\n').slice(first - 1, last).join('\n'); }
function context(extra = {}) {
  return vm.createContext({ console: { log() {}, warn() {}, error() {} }, setTimeout() { return 1; }, clearTimeout() {}, setInterval() { return 1; }, clearInterval() {}, Date, URL, URLSearchParams, ...extra });
}
function record(name, facts) { receipts.push({ name, evidence: 'actual source in isolated VM with synthetic inputs; no live network/browser/account', ...facts }); }

async function main() {
  // Session issue, actual logout route, and reuse of a copied synthetic cookie.
  const authFile = 'server/dashboard-session-auth.js';
  source(authFile);
  const { createDashboardSessionAuth } = require(path.join(ROOT, authFile));
  let now = 1000;
  const auth = createDashboardSessionAuth({ sessionTtlMs: 60000, ticketTtlMs: 1000, secureCookies: true, now: () => now });
  const issued = auth.issueSession();
  const request = { headers: { cookie: auth.cookieName + '=' + issued.token } };
  let logout;
  const server = source('ogzprime-ssl-server.js');
  const start = server.indexOf("app.post('/api/dashboard/logout'");
  assert(start >= 0);
  const end = server.indexOf('\n});', start) + 4;
  const logoutContext = context({ dashboardSessionAuth: auth, app: { post(route, fn) { assert.equal(route, '/api/dashboard/logout'); logout = fn; } } });
  vm.runInContext(server.slice(start, end), logoutContext);
  const response = { headers: {}, set(k, v) { this.headers[k] = v; return this; }, json(v) { this.body = v; return this; } };
  logout(request, response);
  assert.equal(auth.sessionFromRequest(request), issued.token);
  const t = auth.issueTicket().ticket;
  assert.equal(auth.consumeTicket(t), true);
  assert.equal(auth.consumeTicket(t), false);
  now += 60001;
  assert.equal(auth.validateSession(issued.token), false);
  record('logout_cookie_not_revoked', { copiedCookieValidImmediatelyAfterLogout: true, expiredSessionRejected: true, ticketConsumedOnlyOnce: true, logoutBody: response.body });

  // Exact current WS relay callback. Mock authenticated clients; no sockets.
  const callbacks = {};
  const dashboard = { readyState: 1, sent: [], on(kind, fn) { callbacks[kind] = fn; }, send(s) { this.sent.push(JSON.parse(s)); }, close() {} };
  const bot = { readyState: 1, authenticated: true, botAuthenticated: true, clientType: 'bot', connectionId: 'synthetic-owner', sent: [], send(s) { this.sent.push(JSON.parse(s)); } };
  const relayContext = context({ WebSocket: { OPEN: 1 }, dashboardRuntimeConfig: { dashboard: { websocketAuthTimeoutMs: 2000 } },
    dashboardSnapshotCache: { state_update: null, bot_thinking: null }, pendingTradeStopRequests: new Map(),
    wss: { clients: new Set([dashboard, bot]), on(kind, fn) { assert.equal(kind, 'connection'); fn(dashboard, { headers: {} }); } } });
  vm.runInContext(lines('ogzprime-ssl-server.js', 1864, 2244), relayContext);
  dashboard.authenticated = true; dashboard.clientType = 'dashboard';
  callbacks.message(JSON.stringify({ type: 'command', command: 'pause_trading' }));
  assert.equal(bot.sent.length, 0);
  assert.equal(dashboard.sent.length, 0);
  callbacks.message(JSON.stringify({ type: 'get_settings', requestId: 'synthetic-read' }));
  assert.equal(bot.sent.length, 1);
  assert.equal(bot.sent[0].type, 'get_settings');
  callbacks.message(JSON.stringify({ type: 'asset_change', asset: 'MSFT' }));
  assert.equal(bot.sent.length, 1);
  record('relay_pause_silent_drop', { pauseForwarded: false, pauseRejectionReceipt: false, getSettingsForwarded: true, chartAssetChangeRemainsDisplayOnly: true });

  // Exact proof rendering function, fake FAILED and missing gate records.
  const elements = Object.fromEntries(['lastVerified', 'verificationList', 'envGrid'].map(k => [k, { textContent: '', innerHTML: '', style: {} }]));
  const health = { timestamp: '2026-12-01T00:00:00Z', uptime: 120, memory: { heapUsed: 1, heapTotal: 2 } };
  const proof = { run_id: '2020-01-01T00:00:00Z', env: 'synthetic', instance: 'synthetic', brokers: [], commit: 'synthetic', gates: [{ id: '4C', status: 'FAIL', highlights: ['SYNTHETIC FAILURE'] }] };
  const pc = context({ document: { getElementById: id => elements[id] }, fetch: async url => ({ ok: true, json: async () => url === '/api/health' ? health : proof }) });
  vm.runInContext(lines('public/proof/index.html', 174, 291), pc);
  await vm.runInContext('loadProofData()', pc);
  const rendered = elements.verificationList.innerHTML;
  assert.equal((rendered.match(/class="checkmark"/g) || []).length, 5);
  assert(rendered.includes('SYNTHETIC FAILURE'));
  assert(rendered.includes('Restart behavior verified'));
  assert(rendered.includes('Verified'));
  assert(elements.lastVerified.textContent.includes('(live)'));
  record('proof_failure_and_missing_gate_green', { greenChecks: 5, failedGateStillChecked: true, missingGateUsesVerifiedFallback: true, currentHealthTimestampReplacesOldGateTimestamp: true });

  // Exact importer/renderer functions, inert markup instead of an executable payload.
  const cc = context({ localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} } });
  vm.runInContext(lines('public/command-center.html', 152, 768), cc);
  cc.csv = 'strategy,netPnl,profitFactor,winRate,trades,maxDrawdown\n<b>synthetic-markup</b>,10,2,50,2,1';
  const html = vm.runInContext('renderMatrixLeaderboard(processData(parseCSV(csv)), 0)', cc);
  assert(html.includes('<b>synthetic-markup</b>'));
  cc.quotedCsv = 'strategy,netPnl,profitFactor,winRate\n"alpha,beta",10,2,50';
  const parsed = vm.runInContext('parseCSV(quotedCsv)', cc);
  assert.equal(parsed.rows[0].netPnl, 'beta');
  record('csv_markup_and_quoted_field_contract', { inertMarkupPreservedAsHtml: true, quotedCommaShiftsNumericColumns: true, observedNetPnlField: parsed.rows[0].netPnl });

  // Exact aggregate and hero functions: asynchronous account timestamps and zero balance.
  const tr = context();
  vm.runInContext(lines('public/proof/track-record/app.js', 40, 549), tr);
  tr.accounts = [
    { equity_series: [{ t: '2026-01-01T00:00:00Z', balance: 100 }, { t: '2026-01-01T00:02:00Z', balance: 110 }] },
    { equity_series: [{ t: '2026-01-01T00:01:00Z', balance: 200 }, { t: '2026-01-01T00:03:00Z', balance: 210 }] }
  ];
  const points = vm.runInContext('aggregateEquity(accounts)', tr);
  assert.deepEqual(Array.from(points, p => p.balance), [100, 200, 110, 210]);
  tr.hero = { innerHTML: '' };
  vm.runInContext('renderHeroStats(hero, { starting_balance: 100, current_balance: 0 })', tr);
  assert(tr.hero.innerHTML.includes('$100.00'));
  assert(tr.hero.innerHTML.includes('$0.00'));
  record('track_record_aggregate_and_zero_balance', { renderedAggregateBalances: Array.from(points, p => p.balance), finalCombinedBalanceShouldBe: 320, zeroCurrentBalanceRenderedAsStartingBalance: true });

  // Exact header data handler. Its own producer emits null for unavailable equity.
  const hs = context({ state: { equity: 100, sessionOpenEquity: 100, domRefs: {}, externalRiskOverride: null }, recomputeRiskBudget() {}, updateDisplay() {} });
  vm.runInContext(lines('public/js/panels/header-strip.js', 804, 860), hs);
  hs.frame = { state: { equity: null, totalPnL: null, pnlStatus: 'unpriced_open_position' } };
  vm.runInContext('handleStateUpdate(frame)', hs);
  assert.equal(hs.state.equity, 100);
  hs.frame = { state: { equity: 0, totalPnL: -100, pnlStatus: 'priced' } };
  vm.runInContext('handleStateUpdate(frame)', hs);
  assert.equal(hs.state.equity, 100);
  record('header_stale_on_unavailable_or_zero_equity', { previousEquity: 100, afterUnavailableEquity: 100, afterZeroEquity: 100 });

  console.log(JSON.stringify({ completedAt: new Date().toISOString(), sourcePins: pins, receipts }, null, 2));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
