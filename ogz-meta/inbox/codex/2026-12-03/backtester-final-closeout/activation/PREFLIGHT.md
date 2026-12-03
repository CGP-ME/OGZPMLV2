# Read-only activation preflight — December 3, 2026

The canonical restart path resolves to **paper execution with persisted state**, and all four current processes use the expected checkout, scripts and launch environment. The inherited source boundary is mostly attributed to previously activated bytes. One source-history question remains for the parent to close: the exact older `OrderExecutor.js` working bytes. This receipt does not activate anything or certify every inherited behavior.

Captured at **15:11:13 UTC**, on `codex/archive-legacy-env`, HEAD `d72f1d19f7c0170bdff33f6659913dd7962bfb9c`. The [machine receipt](preflight.json) contains all 20 inherited file identities, current/HEAD/previous hashes, process metadata and redacted state. Parent subsequently delivered CLI commit `0149f2e8434b4588be84e83915eb211025b7153e`; the final source check records that HEAD, the 20 inherited tracked differences plus the parent's active finish-plan edit, and no inherited production-source drift from this capture. Accepted governing files, the full Mercury guide/config/ignore and four current rule files are unchanged from the alignment base `00e49464`.

| PM2 name | PID | Script relative to checkout | ConfigLoader role |
| --- | ---: | --- | --- |
| ogz-prime-v2 | 589396 | run-empire-v2.js | bot |
| ogz-websocket | 589394 | ogzprime-ssl-server.js | dashboard |
| ogz-stripe | 589395 | public/stripe-checkout.js | checkout |
| ogz-supervisor | 589393 | scripts/supervisor-daemon.js | supervisor |

All are online, have zero PM2 restart counts, and started between **06:35:40.102 and 06:35:40.141 UTC**. Their cwd is `/opt/ogzprime/OGZPMLV2`. PM2 metadata and the actual process environments match the explicit canonical launch keys. Only the bot has `PROFILE=paper`; all four have `NODE_ENV=production`, which is the Node environment label, not live trading. No alternate dotenv path or backtest descriptor is registered. Process identities/status/restart counts remained unchanged throughout this inspection.

## What the restart would read

`ecosystem.config.js:3–7,12–99` obtains launch behavior from `config/internals.json` and selects the four scripts above. Each script loads its explicit role (`run-empire-v2.js:119–125`, `ogzprime-ssl-server.js:80–85`, `public/stripe-checkout.js:51–55`, `scripts/supervisor-daemon.js:72–79`). It would read current working files, including the inherited edits below.

`foundation/ConfigLoader.js:2282–2328` reads canonical `config/settings.json` and `config/internals.json`, selects the bot profile from `PROFILE`, and reads credentials from the configured `.env`. The file exists with mode `0600`; its modification time precedes these processes. No credential values were copied to these receipts. Existing PM2 registrations merge environment on restart (`ecosystem.config.js:20–22` and corresponding comments); the parent should supply the existing canonical launch environment plus canonical PM2 home when using `--update-env`.

The current paper profile resolves `mode=paper`, `confirmLive=false`, scheduled SessionRouter and TTP master disabled. `internals.backtest.freshStart=false`; state remains `data/state-paper.json`, data root `data`, journal root `data/journal`. The backtest/fresh-start branches are therefore not selected. `core/StateManager.js:4380–4460` restores the saved state and serialized trade map; `run-empire-v2.js:1210–1227` retains it for non-backtest startup. This establishes the selected preservation path. Actual preservation still requires the parent's fresh before/after activation comparison.

## Current runtime and account scope

The [bounded startup extraction](boot-proof.redacted.json) found the current-start proof at **06:35:41.655 UTC**, stdout byte **21,328,908,502**, line SHA-256 `e503efd92d78b4e4b86aa5f06b3c9758315bbb9aa44a9c79a0539a3a2bfef743`. It reports `paper=true`, `live=false`, `backtest=false`, Alpaca paper mode, five stock symbols and TTP disabled. Configuration fingerprint is `f53966f53aa1391e070811dee1aeee896ef73439af8025bcad9d0b8d3011a831`. The earlier proof at 06:35:25 precedes the present PM2 uptime and is retained separately without attributing it to this process.

At the fixed 15:11:13 capture, the saved state has **one open MARA short**, paper execution, **1,436 closed records**, no quarantined trades, no symbol-entry halts and no global pause. Earlier read-only samples contained two positions; the running bot changed state naturally during inspection. The router is `stocks / TARGET_ACTIVATED`, entries unfrozen, scope complete. The position's Alpaca account identity is present and exactly matches the router account; identifiers are omitted. No broker REST/account request was made, so this is persisted local scope evidence.

The position's frozen policy carries the current-start fingerprint and these canonical config hashes:

| Configuration | Current-start / preserved pre-correction hash | Current working hash |
| --- | --- | --- |
| settings | `55b40be1d414558c2faa9ffd5b6f2d7ef8e83b15b397662f9902135a2a55d5f1` | `9326c48ce3fcf543e0e3e1fc4c4b8fbc2c7e11e072b1081f44fb01ffbc79a56e` |
| internals | `e83b5126028d7958b061b065ae3e1417951099c7ceb9c6876e9a2351dd4719bf` | same |

Settings differs only by the delivered NoWick configuration removal from the preserved 09:58:58 starting copy. Frozen policies on existing positions remain identified by their entry hashes; they are not evidence that today's replacement settings already loaded. Canonical hashes use ConfigLoader's sorted JSON algorithm (`foundation/ConfigLoader.js:2197–2210`), separately from raw-file hashes in `preflight.json`.

## Disposition of the 20 inherited modified files

The latest curated activation packet is [November 29 preflight](../../../2026-11-29/stop3-selection-activation/preflight.json), source `9d07c4bd1cb5a0899031361d7f17da3d9b129309`, captured 05:54:10 UTC, with its [activation and preservation receipt](../../../2026-11-29/stop3-selection-activation/RECEIPTS.md). It records 58 working-file hashes and acknowledges inherited edits. Today 41 match exactly; committed later changes explain much of the remaining whole-file drift. The December 3 [starting-source manifest](../../closure-corrections/private/starting-source.json) and its preserved copies independently pin the inherited boundary at 09:58:58 UTC. Private source copies are not publication artifacts.

“Reconstructed” below means reversing only later committed differences in memory and obtaining the **exact recorded November 29 SHA-256**. No shared source was reverted. Four files matched using unique full-context inverse hunks; the parent's [source attribution](parent-source-attribution.json) resolves ConfigLoader's overlapping unchanged context. Previously loaded means prior activation evidence, not a new correctness verdict.

| Inherited path | Classification and evidence |
| --- | --- |
| CHANGELOG.md | Documentation history; not loaded by these services. |
| config/internals.json | Formatting-only residual versus HEAD; parsed JSON is identical, and canonical hash matches current-start/position receipts. |
| config/settings.json | Previously loaded risk/fee/invalidation edits; November 29 bytes reconstruct exactly. Current additional delta is delivered NoWick. |
| core/ExitContractManager.js | Comment only; exact November 29 activated bytes. |
| core/OrderExecutor.js | Pending-entry ownership, equity/share/exposure budgets and receipts are inherited; current-to-starting changed lines exactly equal delivered NoWick. Exact November 29 source attribution remains with parent. |
| core/StateManager.js | Position projection of strategy stop loss; November 29 bytes reconstruct exactly. |
| core/StrategyOrchestrator.js | Two residual blank lines; November 29 bytes reconstruct exactly. |
| core/TradingLoop.js | Same-symbol/global-position refusal and property ordering; November 29 bytes reconstruct exactly. |
| core/dto/DecisionLedgerSchema.js | Comments only; exact November 29 activated bytes. |
| foundation/ConfigLoader.js | Launch/validation/registry changes; parent reconstruction exactly matches November 29. Current-to-starting delta is delivered NoWick registry removal. |
| modules/DonchianBreakout.js | Validator exposure; exact November 29 activated bytes. |
| modules/EMATrendRetest.js | Validator/input assignment ordering; exact November 29 activated bytes. |
| modules/PropSafeEMAPullback.js | Validator/input assignment ordering; exact November 29 activated bytes. |
| modules/RSI2MeanReversion.js | Validator/input assignment ordering; exact November 29 activated bytes. |
| modules/TimeSeriesMomentum.js | Validator exposure; exact November 29 activated bytes. |
| ogzprime-ssl-server.js | Bot-identify authentication check and comment movement; exact November 29 activated bytes. |
| test/mercury-astra-challenger.test.js | Verification-only; no ecosystem startup consumer. |
| test/session-router-fail-safe.test.js | Verification-only; no ecosystem startup consumer. |
| test/trade-replay-capture-contract.test.js | Verification-only; no ecosystem startup consumer. |
| trai_brain/mercury-bridge/react-loop.js | Review-tool receipt enforcement, exact November 29 inventoried bytes; not launched by ecosystem. |

The inherited settings differences versus HEAD are explicit: absolute position cap 7.5% versus 15%; `maxTotalExposure=25%`; percent/zero fee fields; eight empty strategy invalidation lists. The existing November 29 activation and current-start config evidence show these are not newly introduced by this restart proposal. Their broader policy correctness remains outside this preflight.

## Activation boundary and limits

The remaining source-attribution gap is `OrderExecutor.js`. The [bounded retained-body search](executor-body-search.json) checked 96 files across the named November 29 selection-activation, November 28 selection-repair and November 28 confidence-activation roots. Neither direct files nor two embedded pinned source bodies match the expected activated SHA-256 `dbb04abbff6ed43171087791ae34a2623547a31d095f88d70fbf92da55ced8a1`; the known December 3 starting copy also differs. Parent's inverse attempts and their mismatches remain recorded. This does not establish a new executor defect, but it leaves exact historical attribution incomplete. A current-process full code-byte manifest was not found in the bounded boot region. Current boot configuration proof and historical source reconstruction answer different questions and are kept separate. Parent owns the final activation boundary; restart approval must not be treated as permission to absorb an unexplained source change.

After the parent completes the command repair and replay, it must pin the final working-source/HEAD boundary and take a fresh state/position/journal preservation snapshot immediately before activation. State is active, so the counts above are time-specific. No state, journal, account, learned bank, credential or halt was altered by this lane. There was no restart, provider/paid call, trading-module probe, staging or commit.

Paper's TTP master remains disabled. A restart in this profile can verify boot and ordinary paper management, but cannot exercise the repaired enabled-TTP request timeout; that branch already has the separate candidate-only isolated HTTP receipt. This preflight does not establish full runtime/browser acceptance, live fills, profitability, or correctness of all inherited risk/strategy behavior.

Collector failures are retained in `preflight.json`: the first log helper read the full 22.8 GB file before slicing and exited 137; later reads were seek-bounded, and all four PM2 identities stayed unchanged. The first state-shape collector emitted a serialized trade tuple; corrected collection and these artifacts use only explicit safe fields. An initial reverse-diff script had a syntax error before execution. The successful boot lookup used eight 64-KiB timestamp samples and a 12-MiB local window after a bounded 512-MiB search found no marker. None of the failed collectors supplies acceptance evidence.
