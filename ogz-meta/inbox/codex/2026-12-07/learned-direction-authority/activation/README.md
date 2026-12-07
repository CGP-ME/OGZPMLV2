# Paper activation of historical-direction repair

Activated pushed source `3e572a277a8346e3d4d1c7c0884b581ba38cd573` on `codex/archive-legacy-env` at **2026-12-07 06:46:38–39 UTC** under Trey's standing restart/reload approval. This followed the isolated behavior proof and clean independent Astra review under the Mercury exception. The source commit and remote SHA matched before activation.

The canonical `ecosystem.config.js --update-env` command restarted `ogz-supervisor`, `ogz-websocket`, `ogz-stripe` and `ogz-prime-v2`. All four had one new PID/start time and exactly one restart-count increment, with no further restart between the after/final captures. Each launch environment matches its canonical configuration. The bot's runtime receipt reports paper mode, live trading false and backtest false. No alternate execution/descriptor/dotenv override key was present in the launch environment.

## Loaded source and natural operation

The 854-file preflight found only the three reviewed runtime changes since the prior activation, plus documented changelog updates. The ten inherited working differences remain present and preserved; this is an identified working source, not a claim that every running file equals the clean commit. Source and `.env` remained unchanged across the observation window.

The fixed logs end at **06:47:53 UTC**, approximately 74 seconds after the bot process started:

- Broker-native hydration reports all seven BTC frames, 1m through 1d, ready with 250 requested/delivered bars each. No unavailable frame or pending hydration recovery was reported.
- One natural 1m analysis joins `ANALYSIS_START`, `STRATEGY_DECISION`, `DECISION_AUTOPSY` and its saved paper decision. No started analysis is incomplete in the captured window.
- Bot, saved autopsy and relay agree on the effective fingerprint and the current canonical settings/internals hashes.
- No observed Kraken no-data reconnect, dashboard heartbeat timeout or trace-backpressure warning occurred in this window.
- One untimestamped stderr line reports a dashboard socket closure within the restart window. The retained stdout then records dashboard connection and authentication after boot. It is disclosed, not counted as a clean empty error log. The other three services have empty captured stderr.
- Supervisor stdout also records the SSL server changing from healthy to unhealthy on HTTP 502, then returning to healthy within the same captured restart window. The initial summary omitted this recovered health failure; independent artifact review caught it, and this receipt now includes it.
- An open receipt-attribution defect is visible: `DECISION_SKIP` says 15m for the trace whose analysis, strategy decision and persisted autopsy say 1m. The natural decision was HOLD with no strategy candidate. This packet proves the specifically named three-stage join, not that every notification has correct scope; the cause and repair remain separate work.

These receipts establish the identified source loading and natural paper continuity. They do **not** show a naturally occurring profitable-history direction case, a new order/fill, every strategy, a browser rendering result or profitability. The actual adverse producer/candidate cases are proved separately by the isolated before/after results.

## State and learning custody

The preflight had one BTC paper long. It remains open with the same identity, quantity, entry terms and frozen exit policy; ordinary excursion/high-water tracking fields changed. All 1,780 pre-existing completed-position rows compare equal. The collector records all 2,985 captured journal paths remaining with unchanged captured prefixes. Complete post-window journal bodies are not retained for a separate independent byte comparison, and unchanged `.env` is likewise a collector-recorded digest check. No saved pause, symbol halt or session entry freeze is present.

All 314 prior crypto and 151 prior stock outcome-bearing records compare equal in both primary and backup bank artifacts. Existing observation retention rotated four outcome-free records in the primary crypto bank and six in the backup. This does not establish that historical data can never be pruned; it records this window only. No new completed-position learning or exactly-once persistence claim is made.

## Receipts and reproduction

- [Summary](SUMMARY.json), [activation command](activation-command.json), [source preflight](source-preflight.json).
- [Before](before-boundary.json), [after](after-boundary.json) and [final](final-boundary.json) process/configuration/state boundaries.
- [Fixed log custody](log-windows.json), [natural runtime verification](runtime-verification.json), [history preservation](history-preservation.json).
- The artifact readers are under `fixtures/`. They read JSON, process metadata and captured logs; they do not import trading modules. Raw state, bank, journal custody, autopsy and log artifacts remain private and local.
- Independent activation-artifact review is recorded separately in [REVIEW.md](REVIEW.md).

This closes activation of the historical-direction repair only. Configurable qualified sizing and the other separately tracked learning defects remain open. Stop 3 remains open, and the branch has not changed.
