# Stop 6 isolated behavior evidence

All three behavior runs used `python3 scripts/test-isolated.py --fixture <explicit repo-relative fixture> -- node <same fixture>`. The exact argument arrays, UTC start/end, exit code and fixture/stdout/stderr hashes are in the corresponding `runs/*.json`. No timeout was set. No backtest, Jest suite, production process, broker/provider call, real state, journal, credential or learned bank was used. The launcher and unchanged imported source hashes are recorded. These are component probes with synthetic boundaries, not a launch rehearsal.

| Run | Fixture | Exit | Result |
|---|---|---:|---|
| `run-v1` | `fixtures/exit-probe-v1.cjs` | 0 | Eight cases completed; actual StateManager reserve/apply/release, ProfitExitPlanner, PolicyBuilder normalization, ECM invalidation, TakeProfitChecker, TtpCutoffEnforcer.enforce methods. |
| `alternate-v1` | `fixtures/alternate-exit-probe-v1.cjs` | 1 | Setup failure after the fill-price extraction case: synthetic exit plan omitted remainingOrderQuantity, so the full-exit verifier returned null and the fixture dereferenced brokerFlatVerified. This is a fixture failure, not a production failure. Exact failed version and all output retained. |
| `alternate-v2` | `fixtures/alternate-exit-probe-v2.cjs` | 0 | Adds the missing synthetic remainingOrderQuantity=10 and changes the fixture version label. Three cases completed: webhook price extraction, wrong-account flatness query, actual legacy UI command production in a synthetic DOM/socket. |

The first fixture replaces StateManager construction/locking/filesystem persistence with explicit memory-only objects and a memory sink. ConfigLoader reads the source settings/internals JSON through a stub; narrator and trace side effects are stubbed. It imports unchanged source methods inside the isolation launcher. It does not prove durable writes, concurrent locking, actual broker timing, or startup behavior.

The alternate fixture instantiates OrderExecutor by its prototype, stubs side-effectful modules (listed in stdout), supplies synthetic router responses, and runs the actual trade-manager source in a VM with a synthetic DOM and WebSocket. It does not establish authentication, browser rendering, network delivery, or actual customer/account connectivity. Those reachability steps are source evidence in REPORT.md.

| Case name | Observation | Interpretation / limit |
|---|---|---|
| `partial_observed_before_cancel` | Original 10 shares, partial target 5, confirmed fill 2, terminal cancel with no further fill: feature returns to idle retaining filled=2; planner proposes 4 more from the remaining 8. | EX04; potential total 6 against original target 5. Actual share accounting remains 8 after the first fill. |
| `terminal_partial_first_observation` | Same target/fill, but first observed terminal: pending reservation clears; feature remains partial; next planner action none. | EX04; observation order changes retry behavior. |
| `whole_trade_outcome_versus_final_fill` | Entry 10 at 100; exits 5 at 110 and 5 at 99: accumulated realizedPnL=45; closedTrades.pnl=-5; win/loss consumer counts a loss. | EX03; fixture entry fee is zero. |
| `closed_trade_gross_versus_net` | Entry 10 at 100; exit at 100.01 with synthetic fee 1: realizedPnL=-0.90; closedTrades.pnl=+0.10. | EX03; synthetic fee demonstrates gross/net mismatch, not current configured rate. |
| `live_trade_accepts_simulated_fill_DTO` | A contradictory live/simulated DTO is accepted by the isolated StateManager method. | Rejected as proof of canonical boot failure: SessionRouter blocks incompatible persisted trades before the runner starts. Retained as a latent boundary observation. |
| `regime_change_input_contract` | Producer-shaped regimeAtEntry and separate current regime do not trigger; placing both values inside the exact `.regime` indicator fields does. | EX02; source proves missing producer contract. |
| `atr_multiple_target_contract` | Normalization accepts atrMultiple and sets takeProfitPercent=null; checker at 10% profit does not exit. | D01; no current active producer of this mode established. |
| `cutoff_orphan_retries_without_terminal_order_receipt` | Two enforce cycles, broker position remains long 10, both cancellation acknowledgments nonterminal, each accepts raw sell 10. | EX05; accepted aggregate 20. Overshoot requires the first cancellation to lose a fill race; fixture does not claim a real broker overshot. |
| `webhook_fill_proof_discards_price` | Response contains fillPrice=92 but extracted proof contains only ID, quantity and status. | EX07; actual order completion source later uses quote context. |
| `webhook_full_exit_flatness_scope` | Truth helper says SignalStack/TTP unavailable; verifier queries Alpaca without account identity and treats an empty result as verified flat. | EX06; synthetic adapter response, no account queried. |
| `rendered_close_controls_emit_unhandled_contract` | UI emits command.action=close_half / close_all without command.command. | EX01; no server/browser integration run. |

Every complete stdout, stderr and exit code is preserved. `run-v1.stdout` and `alternate-v2.stdout` include all loaded repository module SHA256 values and explicit stubs/boundaries. Any result not listed above is source analysis only. No claim is made that exit 0 means the bot is correct or launch-ready.
