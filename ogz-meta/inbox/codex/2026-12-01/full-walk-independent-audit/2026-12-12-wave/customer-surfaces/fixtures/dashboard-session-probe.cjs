'use strict';

// Synthetic helper diagnostic only. No HTTP server, real cookie or account.
// Run only via scripts/test-isolated.py with this explicit fixture.
const assert = require('node:assert/strict');
const path = require('node:path');
const { createDashboardSessionAuth } = require(path.join(process.cwd(), 'server/dashboard-session-auth.js'));
let now = 1700000000000;
const inputs = { startTime: now, sessionTtlMs: 1000, ticketTtlMs: 100, secureCookies: true };
const auth = createDashboardSessionAuth({ ...inputs, now: () => now });
const issued = auth.issueSession();
const copiedRequest = { headers: { cookie: `${auth.cookieName}=${issued.token}`, 'x-forwarded-proto': 'https' } };
const beforeClear = { valid: auth.validateSession(issued.token), requestAuthenticated: Boolean(auth.sessionFromRequest(copiedRequest)) };
const clearedCookie = auth.clearSessionCookie(copiedRequest);
const browserAfterClear = { headers: { cookie: clearedCookie.split(';')[0], 'x-forwarded-proto': 'https' } };
const afterClear = {
  copiedCredentialValid: auth.validateSession(issued.token),
  copiedRequestAuthenticated: Boolean(auth.sessionFromRequest(copiedRequest)),
  clearedBrowserRequestAuthenticated: Boolean(auth.sessionFromRequest(browserAfterClear)),
};
now = issued.expiresAt;
const atExpiry = { time: now, copiedCredentialValid: auth.validateSession(issued.token), copiedRequestAuthenticated: Boolean(auth.sessionFromRequest(copiedRequest)) };
assert.equal(beforeClear.valid, true);
assert.equal(beforeClear.requestAuthenticated, true);
assert.equal(afterClear.copiedCredentialValid, true);
assert.equal(afterClear.copiedRequestAuthenticated, true);
assert.equal(afterClear.clearedBrowserRequestAuthenticated, false);
assert.equal(atExpiry.copiedCredentialValid, false);
assert.equal(atExpiry.copiedRequestAuthenticated, false);
console.log(JSON.stringify({
  diagnostic: 'Synthetic dashboard-session helper; copied bearer validity is distinct from cleared-browser logout',
  inputs, issuedSyntheticSession: issued, beforeClear,
  clearCookieOperation: clearedCookie, afterClear, atExpiry,
  limitations: 'No real session, HTTP logout route, browser, WebSocket expiry, deployment, account or production runtime was exercised.',
}, null, 2));
