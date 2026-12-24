# Independent Astra header account-performance review

Question: How can the customer header's account-performance reporting fail or mislead a money decision in production?

Alignment was completed and the parent verified the checkpoint before this investigation. This is the independent executable review, not a paid Mercury run. The first source investigation and baseline execution preceded reading the author's candidate. The author's probe and results were not read.

**Scoped outcome:** no material defect found in candidate `1d2d1af` for the agreed P&L owner/period, account-baseline replacement and connected header consumer correction. It corrects the account-period, retained-baseline, cold-display and browser-disconnect failures reproduced below. **Separate open finding:** pre-existing bot-to-relay disconnect leaves stale figures in a still-connected dashboard. No unconditional account-freshness claim is supported. The parent confirmed this finding and asked Trey whether to extend the repair to server-side invalidation; that extension is awaiting a decision and was not implemented here.

## Exact source and execution

- Baseline: `0b0d94e2748c258161ddee6514b4f0b2bafef70a`.
- Baseline `public/js/panels/header-strip.js`: SHA256 `eabf75976a36d0f0f1f6871dbec727295562e954065967bd9f0aeec1fc810075`.
- Candidate supplied as inert source at `../header-pnl-truth/fixtures/header-strip.candidate.js`: SHA256 `1d2d1af7a3ca32f8e80b6df9f86963e3f61afd7b58aae42fd16bca20a31ba118`. The earlier announced candidate was never executed.
- Independent fixture: `fixtures/account-performance-review.cjs`, SHA256 `5b94af185c33e42f5a7ec075df8db065fdd2a491de00478756147837117c6f64`.
- [comparison.json](comparison.json) records all 18 baseline/candidate scenario results; [source-manifest.json](source-manifest.json) records source hashes, 11 loaded production dependency hashes and verified archive members.
- [execution-evidence.tar.gz](execution-evidence.tar.gz) preserves all six raw logs and the exact reviewed inert candidate. Each archived member was read back and byte/hash verified before duplicate loose logs were removed. The archive is 15,252 bytes, SHA256 `0d8ba170154453a5114bf0e91c4a41ecca0168bde3cabc5ab12159ab1f361944`.

Final comparison commands:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/header-pnl-review/fixtures/account-performance-review.cjs -- node ogz-meta/inbox/codex/2026-12-24/header-pnl-review/fixtures/account-performance-review.cjs
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/header-pnl-review/fixtures/account-performance-review.cjs --fixture ogz-meta/inbox/codex/2026-12-24/header-pnl-truth/fixtures/header-strip.candidate.js -- node ogz-meta/inbox/codex/2026-12-24/header-pnl-review/fixtures/account-performance-review.cjs ogz-meta/inbox/codex/2026-12-24/header-pnl-truth/fixtures/header-strip.candidate.js
```

The final receipts inside the archive are `baseline-run-4.log` and `candidate-run-2.log`, both exit 0. Exit 0 means the diagnostic completed, not that every observed behavior was correct. Initial independent evidence is retained in `baseline-run-3.log`; initial candidate evidence is `candidate-run-1.log`. The two commands above are the exact commands used, with output redirected to the corresponding log names. If the author's inert candidate later changes, the archived `fixtures/header-strip.candidate-1d2d1af.js` preserves the reviewed bytes; supply that extracted repo-relative fixture path in both candidate positions in the second command.

Two earlier helper failures are preserved in `baseline-run-1.log` and `baseline-run-2.log`. Both stopped at ConfigLoader validation before account behavior ran. The first lacked synthetic credentials. The second supplied synthetic inherited credential variables, which the current private dotenv owner intentionally ignores. The fixture was corrected to create a synthetic dotenv file only inside the disposable sandbox and pass its path. No production configuration or host credentials were changed or copied. A synthetic socket initially omitted `bufferedAmount`; the final fixture supplies zero, allowing the real trace boundary to execute normally.

Real methods executed: StateManager construction, fresh initialization, runtime-scope assignment, long and short `openPosition`, symbol-price admission, `getEquity`, full `closePosition`, `resetDaily`, `getClosedTradeStatistics`, `broadcastToDashboard`; exact relay fanout/cache-replay/bot-close source fragments; complete `public/js/websocket.js`; and the complete baseline or candidate HeaderStrip module.

The DOM, WebSocket endpoints, clock and account inputs are synthetic. The relay fragments are extracted unchanged from the named current server source; the HTTP server and broker adapters are not booted. This is isolated behavior proof, not a running-bot, public-browser, outage, deployment or broker-account proof.

## Findings and dispositions

| ID | Production trigger and consequence | Baseline evidence | Candidate disposition |
| --- | --- | --- | --- |
| H1 | Open or reload a dashboard after prior account profit or the daily reset. A customer can mistake cumulative account performance for the current session. | A real $100 long close followed by `resetDaily` produces daily count 0 and account P&L $100. Existing and newly loaded pages both display `+$100.00 (+1.00%) session`. | Corrected in isolated execution: both display `since start`; the values stay aligned with the saved account baseline. |
| H2 | Retain a browser across replacement/reinitialization of the producer with a different saved starting balance. Old page state contaminates the new account percentage and loss display. | After $10,000 baseline, an owned frame with initial balance $1,000, equity $1,000, P&L $0 displays `$-9000.00 (-90.00%) session`, DANGER 90%. A fresh page receiving the same frame displays zero. | Corrected in isolated execution: each frame replaces the baseline and uses producer P&L; retained and fresh pages both display zero. Actual production account replacement was not performed. |
| H3 | Open a page before any account snapshot. Missing data is presented as SAFE zero risk. | Cold header displays 0% SAFE despite unavailable equity. | Corrected: WAIT and unavailable financial/count fields. |
| H4 | Dashboard WebSocket disconnects after a priced account frame. Financial figures stay visible without invalidation. | Actual socket close callback leaves equity $10,100, P&L $100 and SAFE visible. | Corrected: the candidate subscribes to `socket_disconnected` and clears account figures. |
| H5 | Bot-to-relay connection ends while the dashboard-to-relay socket and independent market stream remain active. A customer sees old equity/P&L as if current. | Exact relay bot-close code clears its cache but does not notify the existing page. After 120 simulated seconds of pong/market frames and execution of the real socket health callbacks, the existing page remains priced. | **Still reproduced.** Candidate retains $950 equity, -$50/-5% P&L, 5% SAFE and the old owner, while a fresh page after cache clearance shows WAIT. No browser-disconnect event occurs. |

H1/H2 source: `core/StateManager.js:603-636,779-897,2170-2175,5121-5215`; baseline header `:606-618,834-839`. StateManager's account projection computes `totalPnL = equity - initialBalance`; daily reset clears only `dailyTradeCount`. The relay forwards that snapshot and caches it at `ogzprime-ssl-server.js:2186-2214`, replaying it at `:1975-1998`.

H3/H4 source: baseline header `:108-111,554-556,985-991`; socket close notification `public/js/websocket.js:328-331,451-467`. Candidate replacement/clearing occurs at `:796-832,903-905` of the inert file.

H5 source: `ogzprime-ssl-server.js:2228-2238` clears cache without a dashboard message. Server market fanout runs at `:1490-1494,1566-1618`. `public/js/websocket.js:409-410` updates generic `lastDataAt` for price frames, so `:353-359` cannot detect missing account snapshots while market data continues. The candidate has only browser socket-disconnect invalidation at `:905` and no account-snapshot freshness mechanism. The 120 seconds is a synthetic diagnostic duration, not a proposed timeout or trading rule. This finding was reported promptly to the parent for disposition; no repair was authored by this reviewer.

## Contrasting outcomes and removed-path audit

The actual producer returns null valuation when a newly opened position lacks its own observed symbol price. Both baseline and candidate clear equity, P&L and the loss display rather than inventing a price; candidate uses explicit unavailable wording. Observing the symbol price restores the expected $100 unrealized gain. Long close yields a 100% win statistic; short close yields a 0% win statistic. A synthetic legacy record with unknown outcome causes the real statistics producer to return unknown wins, and both headers clear win percentage. This legacy record is an explicit fixture boundary, not proof that a live account contains one.

Current active sources were searched for the removed `balance_update`, `risk:update`, `setRiskBudget`, browser-session `getEquity` fields and HeaderStrip consumers. No active production sender of `balance_update` or emitter of `risk:update` was found. RiskGauge is a separate mounted module (`public/js/run-frontend-empire-v2.js:35`) and its own handlers (`public/js/panels/risk-gauge.js:451-477`) do not emit a header risk update. SystemHealth subscribes to `risk:update` but does not produce it. No active external caller of HeaderStrip's removed setter or renamed session snapshot fields was found. The generic module loader mounts HeaderStrip; it does not consume those methods. The archived design-system bundle is not the active dashboard script: HTML loads `/js/panels/header-strip.js` at `public/unified-dashboard-v2.html:1139`.

Independent compatibility diagnostics verify that candidate account figures are unchanged by synthetic legacy balance, price-equity, trade-tally and risk-update inputs after an owned snapshot. These probes establish exclusion behavior; inactive compatibility hooks are not asserted as reachable production defects. A direct state frame without relay ownership clears the candidate; the current customer relay stamps `ownerId` on every state frame (`ogzprime-ssl-server.js:2190-2196`). Partial/missing fields clear the associated figures, and a missing denominator leaves dollars visible with percentage unavailable. Those are malformed boundary cases; the current StateManager normally emits the fields.

The existing 20%/50% header display bands remain unchanged and are explicitly distinguished from execution risk limits in the candidate tooltip. This review does not establish that those numbers are calibrated trading controls, nor does it test or change backend risk policy. No multi-account selector behavior or entire-dashboard freshness guarantee is claimed.

## Boundaries

Only this review fixture and records beneath `header-pnl-review/` were authored. No production, config, runtime or other agent files were edited; no staging, commit, push, branch change, worktree, PM2 operation, paid provider call or delegated agent occurred. Historical alignment material was guidance only. Production-source hashes in the receipts were captured inside the isolated runs. The parent retains responsibility for actual public-browser observation and final disposition/delivery.
