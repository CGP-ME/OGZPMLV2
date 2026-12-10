# Paper activation of the flat-candle learning producer

Source commit `7c840f3930a23375d2da33b7c4753a8f386c19d1` was pushed and its
remote SHA confirmed before activation. Under Trey's standing restart/reload
authorization, only `ogz-prime-v2` was restarted through `ecosystem.config.js`
with `--update-env` at **21:16:54 UTC / 1:16:54 PM PST on December 10, 2026**.
The fixed observation window ends at 21:20:12 UTC / 1:20:12 PM PST.

## Observed runtime

| Check | Receipt |
| --- | --- |
| Processes | All four are online with canonical launch environments; only the bot changes PID and increments its restart count |
| Source | All 854 inventoried source bodies stay unchanged across activation; extractor matches the reviewed/replayed SHA256 |
| Configuration | Bot resolves paper, live trading false; authenticated dashboard configuration fingerprint and canonical file hashes match the bot |
| Customer settings transport | All 144 existing entry-confirmation values match their canonical settings; no values were changed by this repair |
| Native data | All seven BTC-USD frames hydrate and persist; 1m/5m explicitly report less requested history than fetched |
| Decisions and recording | Five natural analyses join to saved autopsies; 17 new autopsies include entry-analysis and exit-monitor observations; four recorded strategy decisions are HOLD with no candidates |
| Paper position | The existing BTC-USD short remains open with unchanged immutable entry/owner/exit fields |
| Closed positions | All 2,029 preexisting rows are unchanged; no new position completes in the window |
| Journals | All 3,483 captured paths remain; 3,482 prefixes are unchanged and one existing mutable replay JSON updates |
| Live banks | Active crypto and stock pattern records remain unchanged; total outcome counters remain 577 and 1,363 respectively |
| Session | Crypto active, entries unfrozen, no pause; the two existing COIN/MARA native-feed halts remain preserved |
| This repaired branch | Zero flat-candle partial events, zero unavailable-feature events, zero completed or skipped learning events in the bounded post-boot logs |

The last row matters: this is activation, custody, real-data/decision and dashboard
transport proof. No flat-candle trade completes naturally during this window, so
it is not a new live reproduction of the repaired outcome. That behavior is
proven by the [completed replays and focused production methods](../README.md).
The bot is running paper and managing its retained position; no new entry/fill is
inferred from an online process or a HOLD decision.

## Visible limits and warnings

- SmartMoneySweep's 1m profile remains unavailable with 1,560 qualified bars
  against 1,950 required; the observed 5m profile is ready at 391 against 390.
  Native transport readiness does not certify every strategy's history requirement.
- The captured stderr contains the startup dashboard-WebSocket-close warning and
  three explicit SmartMoneySweep history warnings. The dashboard subsequently
  reconnects and delivers state, market, trace, pattern-analysis and narrator messages.
  No TypeError, ReferenceError, SyntaxError or RangeError appears in the captured logs.
- The single changed replay JSON is an existing mutable replay artifact. The
  prefix inventory proves its change and continued presence, not its exact
  before/after content; no claim that every journal-related file is immutable is made.
- Backup-bank snapshots have older baselines. The crypto backup changes seven
  records, including a record-level total of one win and two losses, while active
  crypto records are unchanged. This does not establish new active-bank outcome
  loss during this window. The existing retention-priority defect remains recorded
  separately; this repair does not approve that policy.
- No independent resolved fingerprint was collected for the other three roles,
  no browser rendering/public-host test was performed, and no full-gauntlet,
  profitability, crash-safe exactly-once or whole-bot acceptance is claimed.

## Evidence and delivery

- [Source delivery and remote confirmation](delivery.json), [source preflight](source-preflight.json),
  [restart receipt](restart.json).
- [Before](before-boundary.json), [after](after-boundary.json) and [final boundary](final-boundary.json).
- [Runtime joins and checks](runtime-verification.json), [dashboard observation](dashboard-observation.json),
  [log window hashes](log-windows.json), [bank comparison](bank-observation.json).
- Read-only capture/verification programs are retained under `fixtures/`.
  Raw credentials, state, journals, banks, autopsies and log bodies stay private.

The preflight compared the actual checkout with both the previous activated
manifest and this repair's verified replay manifest. Relative to the prior
activation, only FeatureExtractor, the already-pushed offline Matrix planner and
CHANGELOG differ. Relative to this repair's replays, only CHANGELOG differs.
All inherited production bodies remain preserved. The inherited changelog content
is preserved separately from this task's staged entries.

The source review is [the independent Astra review](../review.md) under Trey's
Mercury exception. This activation packet was checked through the retained
read-only runtime, hash, bank and provenance comparisons; it makes no additional
production edit. Deliver it as its own atomic documentation/receipt commit and push.
No paid-model call or RAG rebuild occurred. Stop 3 remains open.
