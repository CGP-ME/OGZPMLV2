# Independent coverage and proof limits

This is the first independent sizing/fills report for the 2026-12-11 wave. Artifact assembly crossed UTC midnight into 2026-12-12; receipt timestamps and the freeze manifest record actual times. The parent verified alignment and released research before source investigation. No peer report or prior topic audit was read before freeze.

[REPORT.md](REPORT.md) contains conclusions, producer/consumer evidence, contrary evidence and required acceptance proof. [ARCHITECTURE.md](ARCHITECTURE.md) contains the complete lifecycle map. [SOURCE-MANIFEST.json](SOURCE-MANIFEST.json) is the authoritative file/hash/actual-read-range record. Targeted reads are labeled as such; this is not a claim to have read every line of every large file.

## Coverage matrix

| Topic | Current source coverage | Isolated evidence | Remaining boundary |
| --- | --- | --- | --- |
| Startup/profile/route identity | Runner constructors/callers; ConfigLoader accepted modes, runtime scope and historical overlay precedence; selected settings/profile fields | Real ConfigLoader receipt from fixture; paper launch mode | No running process/environment inspection; direct/webhook contexts explicitly synthetic |
| Strategy entry intent | All registration wrappers; common confidence, ranking, confirmation, selection and exit-contract handoff; ORB/FVG producer | Actual ORB/FVG update returns limit entry, actual executor consumes selected handoff | Full competing-strategy selection and internal math of other strategies not executed |
| Confidence/pattern/other factors | Inline confidence multiplier, confluence, regime and strategy confirmation; shadow learning snapshot; orphan sizing-module search | Exact factors retained in entry-plan/ledger receipts | No calibration, performance distribution, learning-bank inputs or profitable-policy assertion |
| Capital and allocation | StateManager equity/marks/available capital; open and unsettled reservations; executor pending-plan accounting; caps before/after strategy multiplier | Concurrent reordered gates, duplicate/opposite entry, max occupied assets, gate refusal/release | Missing-symbol marks, real account financing and cross-process concurrency untested |
| Quantity/caps | Dollar-to-share/base conversion, stock minimum/maximum/notional/risk bounds, adverse simulation budget price | Real plan method at full budget, below minimum, near/exhausted aggregate cap, long/short | Synthetic financial method inputs; no assertion those exact balances arise in default full loop |
| Tick/lot/provider constraints | Alpaca/Kraken request/evidence construction; Kraken lot flooring/minimum | Consumer quantities and stock rounding | No native exchange metadata, network/order validation, currency/contract multiplier or real fractional/borrow proof |
| Acceptance versus fill | Paper simulation; direct durable intent/evidence; webhook acknowledgment branches | Accepted zero-fill order creates no direct position; webhook 202 creates an unproven position | Webhook/direct routes inactive in canonical startup; no provider contract verified |
| Partial/duplicate/out-of-order fills | Cumulative-delta validation and atomic StateManager progress; journal consumers | Partial → duplicate → stale lower cumulative → save/load → final; exact size/VWAP/trade count | No fill replacement/correction event, late fee-only event, or provider-native malformed payload execution |
| Cancellation/race | Persist cancellation before worker lock check; post-cancel reread; terminal reservation handling | Request during held read; terminal canceled order still contributes three shares | Full cancel/replace protocols and concurrent exit/scale-out interleaving untested |
| Interrupted submission/retry | Intent persists before POST; same client identity lookup; per-intent worker; unresolved evidence retained | Lost POST response → lookup without duplicate POST | No actual process kill at each instruction, provider visibility delay, disk failure or power-loss proof |
| Position ownership | Required symbol/account/broker/asset/mode/timeframe/strategy/exit contract; one-asset rule; first versus incremental open | Actual long/short opens, duplicate blocks, one persisted cumulative position | No complete SessionRouter transition rehearsal |
| Persistence/recovery | Atomic save/update and scoped load validation/quarantine; broker order progress and journal receipt queue | Actual disposable StateManager save/load after partial fill | Error injection and journal failure/retry are static-only; no real state/banks consumed |
| Fees | Frozen fee model, cumulative estimate/delta, broker fee metadata, StateManager debit | Reported synthetic $3 fee versus accounted $0 under selected zero model | Account fee amount/currency/finality not established; fee calibration not authorized |
| Receipt truth/operator controls | Trace plan/trade receipts; decision ledger; journal ENTRY_FILL; state projection; settings owner/revision/hash path | Emitted source-generated plan/state/journal proof | No browser/live settings response; cumulative ledger discrepancy and max-exposure UI omission explicit |
| Filled-position to exit boundary | Exit contract/policy ownership, updated VWAP, fixed stop computation and managed-stop gating | First/final position fields only | Full trailing, tiers, scale-out, exit order reconciliation and recovery delegated to parent comparison |

## Executed diagnostic

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-11-wave/sizing-fills/fixtures/lifecycle-probe.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-11-wave/sizing-fills/fixtures/lifecycle-probe.cjs
```

Attempt 1 stopped at ConfigLoader validation because the synthetic fixture omitted a required dashboard token. It did not complete a scenario. The fixture supplied a synthetic token in its disposable dotenv, alongside synthetic broker credentials. Attempt 2 completed four scenarios with exit 0. Attempt 3, fixture version 2, completed six scenarios with exit 0 and is the authoritative diagnostic. Earlier attempts are retained; they are not additional current acceptance runs.

| Scenario | Actual event order/result |
| --- | --- |
| `paper_concurrent_and_reordered_gates` | Hold AAPL long, MSFT short and TSLA long at the gate; block same-asset opposite and fourth asset; release MSFT first; reject TSLA; release AAPL last. Two intended positions remain, no pending-map reservation remains; repeat AAPL blocked. |
| `broker_lost_response_partial_duplicate_stale_reload_full` | Persist intent → one POST loses response → lookup new/zero-fill → partial 2/$20 → identical duplicate → stale 1/$10 refused → actual save/load → final 15/$163. One position/trade count; stale first-fill ledger and reported-versus-accounted fee retained as findings. |
| `cancel_requested_during_order_read_then_terminal_partial_fill` | Hold broker read worker → request cancel → release read → one cancel → reread terminal canceled/3 filled shares. Filled $30.30 remains, unfilled reservation settles. |
| `webhook_202_acknowledgment_without_order_id_or_fill` | Actual adapter/executor with synthetic HTTP 202 accepted-only response creates 15/$150 position despite false fill-confirmed field. Conditional route only. |
| `real_plan_method_budget_rounding_boundaries` | $500 long/short budget, budget below two-share minimum, $10 remaining aggregate room, then exhausted aggregate room. Actual plan method, deliberately synthetic financial inputs. |
| `actual_orb_fvg_limit_signal_consumed_as_immediate_paper_fill` | Actual ORB/FVG consumes four synthetic bars → limit $10.21; valid manually selected winner handoff → actual executor immediately fills ten shares at $10.30515. No post-decision limit crossing supplied; no full TradingLoop/competition replay. |

The actual methods under the launcher include ConfigLoader, OrderExecutor, StateManager with save/load, OrderRouter, TradeJournalBridge/TradeJournal, WebhookOrderAdapter and ORB/FVG. The broker adapter is a synthetic contract implementation; webhook `_post` is replaced; the winner handoff and selected price history are synthetic. No real state, learned bank, credential, broker/provider service or operator environment was supplied. No heavy/full replay, Jest suite, PM2, paid model or Mercury run occurred. Required launcher isolation, not a raw host trading import, enclosed every native diagnostic.

The raw synthetic result is large because it retains repeated source-generated frozen policies and decision ledgers. [DIAGNOSTIC-SUMMARY.json](receipts/DIAGNOSTIC-SUMMARY.json) extracts named fields without rerunning or modifying trading results. [DIAGNOSTIC-RUN.json](receipts/DIAGNOSTIC-RUN.json) records command, fixture hash and attempt statuses. Exit 0 indicates the scripted assertions completed; it is not provider or whole-bot correctness proof.

## Source byte and inherited-work coverage

Source baseline remains `b5a0e5d936b5da06fe21492626b0f113c06c9fae`. The only HEAD advance was documentation commit `03c585502445a6541e06b2c666665b052be676aa`. All production files pinned in the manifest matched their read-time hashes at final recheck. The tracked status still listed the ten inherited paths and the index was empty. The nine non-CHANGELOG inherited byte hashes match BASELINE.json; CHANGELOG's full-file hash differs during the documentation advance and is separately recorded.

The complete inherited diffs actually read and saved in [inherited-topic-differences.patch](receipts/inherited-topic-differences.patch) cover:

- `core/OrderExecutor.js`: equity-based base/absolute sizing, available-capital position maximum, aggregate/pending exposure cap, slippage-aware budget, strict share minimum-versus-budget behavior, pending-dollar reservation and expanded sizing trace.
- `config/settings.json`: aggregate exposure 0.25, absolute cap 0.075, zero-fee working values and other inherited contract edits. These were observed, not authored or endorsed.
- `core/StateManager.js`: dashboard projection adds the strategy stop-loss percentage.
- `foundation/ConfigLoader.js`: paper/backtest-only modes, changed validation and settings descriptor ordering/limits.
- `ogzprime-ssl-server.js`: bot identification now requires authenticated bot ownership, plus comment movement near the settings relay.

Other inherited test/Mercury changes were hash-qualified only. Their content is not evidence for these findings. Source snapshots include exact current working bodies; the old committed OrderExecutor/config behavior must not be substituted for the audited implementation.

The manifest contains targeted numbered range coverage for production source and complete reads of the assigned wave README, BASELINE and assignment. Selected current JSON fields additionally have a structured extraction receipt; parsing a file to retrieve those fields is not claimed as reading every line. The routing search receipt provides explicit search scope and matches for alternate sizing/tracker names. Unread strategy internals and untracked historical reports were not absorbed into the map.

## Independence, governing constraints and no-write boundary

The parent verified complete governing/Mercury alignment before release. Mandatory reads exposed historical technical claims, including duplicate positions, sizing, pattern/strategy authority, fee assumptions and prior fixes. Current source comments/config profile descriptions also include history. None substitutes for the current producer/consumer proofs or synthetic receipts here. The collection's historical root README, prior topic audit reports, peer reports and postponed unlinked architecture memory were not read before freeze.

No production implementation, tuning, instrumentation, account access, runtime activation, git mutation, commit or push was performed. Writes are restricted to this lane's allowed report/map/coverage/manifest, synthetic fixtures and receipts; the launcher creates and removes its own disposable outputs. No additional agent was spawned. Parent owns comparison, external catalog/register updates and final delivery. Any future production change still needs actual behavior verification, neutral independent Mercury review under current rules, an atomic scoped delivery, and separately authorized activation. Mercury was unpaid and not authorized in this research.

Potential future failures must be evaluated under the Fourth Shape, with producer repair for internal invalid state and explicit external detect/flatten/symbol-halt/trace handling as applicable. The present report proposes no new throws or silent substitutes. It preserves one trade per asset, selected-strategy ownership, current-vs-historical precedence and the distinction between confirmed execution facts and simulation/estimates.

The first-report freeze manifest lists each report, source manifest, fixture and receipt hash. Cross-report comparison begins only after that freeze; any later correction must be labeled as such rather than silently rewriting the independent conclusions.
