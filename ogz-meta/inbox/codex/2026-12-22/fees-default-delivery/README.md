# Deliver the operator-selected zero-fee default

Date: 2026-12-22 UTC. This reconciles an inherited configuration change under Trey's repeated instruction: no default modeled stock commission, optional fees selected explicitly for backtests. It does not select a broker rate or alter the execution fee implementation.

Base `c652b6e95458336dffddf9153fc762eeb2b70efa`; candidate `76a2c5dead16d862c804c5409741349a35c91b9f`. The only production delta is `config/settings.json.fees`: model `percent`, per-share/minimum/round-trip/buffer charges zero. Maker and taker were already zero. Slippage remains `0.0005`. Existing named fee profiles and the backtester default profile `zero` remain unchanged. The exact diff and source hashes qualify every execution.

## Actual execution

The isolated default-fee check runs the real ConfigLoader, paper OrderExecutor entry, entry journal, StateManager full close and save/reload for a long and a short. Synthetic accounts begin at $1,000 and close at the recorded entry price to isolate commission accounting.

| Source | Entry fee | Exit fee | Entry journal fee | Final and reloaded equity |
| --- | --- | --- | --- | --- |
| Committed base | $0.75 | $0.75 | $0.75 | $998.50 |
| Candidate | $0 | $0 | $0 | $1,000 |

Both directions produce those results. No market profit is claimed from this controlled fee example.

A separate completed replay executes the actual matrix worker and production runner over the same 256 retained RIOT 15m candles with explicitly selected fee profiles. Both runs complete 40 positions, finish flat and reconcile every recorded amount with StateManager:

- `zero`: modeled fees $0; net result `-20.510874999999338`.
- `ttp_real`: modeled fees $60; net result `-80.66864499999934`.

The gross results need not be identical because fees change account equity used by later order sizing. These are bounded mechanics checks, not profitable settings, a two-year gauntlet or real brokerage charges. The replay uses the worker's typed descriptor; the unchanged CLI `--fee-profile` selects that profile.

One initial probe incorrectly attempted to apply the whole fee-profile override map through the customer hot-save endpoint. That endpoint refused `fees.totalRoundTrip` because it is not hot-editable. No partial save occurred. The failed output is retained; verification then used the actual backtest descriptor path. This was a fixture-interface error, not a reason to change the bot's settings API.

## Reproduce

```sh
python3 ogz-meta/inbox/codex/2026-12-22/fees-default-delivery/fixtures/prepare-source.py
python3 ogz-meta/inbox/codex/2026-12-22/fees-default-delivery/fixtures/run-check.py base
python3 ogz-meta/inbox/codex/2026-12-22/fees-default-delivery/fixtures/run-check.py candidate
python3 ogz-meta/inbox/codex/2026-12-22/fees-default-delivery/fixtures/run-check.py replay
```

The source fixture verifies 856 files before importing modules. On a fresh clone, pass the delivered configuration commit to `prepare-source.py` if the temporary tree is unavailable. No real account, credential, broker connection, state or learned bank is used. Full commands and outputs are retained in the evidence archive.

## Review and activation

Independent Astra review is clean for the pinned configuration change under Trey's Mercury exception: [full review](../fees-default-review/README.md). Fourteen independently selected scenarios reconcile 72 completed synthetic positions and 96 exit fills; ten invalid profile/flag inputs are rejected. Explicit profiles and no-flag backtests are unchanged. No paid Mercury call was made.

The review separately reproduces a pre-existing wrong fee-notional sign in legacy StateManager direct short closes/reductions. It occurs identically on both trees, is not used by the verified normal OrderExecutor/applyFill path, and remains a distinct reachability/repair item. It is not hidden by the zero default. Actual broker charges versus configured estimates remain separate reconciliation work; zero modeled fees do not prove a fee-free broker.

The qualified working-tree probe also passed both directions through real entry/journal/close/save/reload, with source hashes in its command receipt. At 2026-12-23 00:00:41–00:00:53 UTC, an authenticated read-only dashboard observation confirmed the running bot's six exposed fee controls: percent model, maker/taker/per-share/minimum all zero, slippage 0.0005. They match canonical settings and runtime fingerprint `23af35670c403e86e119787a7f75e9008199620ba80079a4e289ff490de1ffb3`. No setting or process was changed and no natural fill occurred. This proves loaded controls and transport, not a new natural fee-accounting event or browser Save/render. The change was already inherited in the working configuration before Git delivery.
