# Strategy-owned exit selection — December 9, 2026

Trey authorized the selection scaffolding now, with profitable defaults decided
later. Every strategy keeps ownership from entry through final exit. Every
declared exit variant receives its full baseline, earlier, later and cross-ticker
schedule; there is no baseline shortlist.

## Delivered mechanism

`tools/backtest-matrix.py` accepts `mode: strategy_exits` in an ordinary plan or
the existing gauntlet. Each named variant selects one strategy and explicit
leaves of its own exit contract. The worker changes a disposable configuration
copy and uses the existing production runner, strategy producer, contract
manager, policy builder, executor and recorder. No second exit controller or
global strategy rule was added. Canonical settings and entry/sizing rules were
not edited by this task.

Receipts retain requested changes, resolved values, frozen trade policies,
strategy ownership, source/input identity and reconciled account outcomes. The
comparison CSV includes strategy, variant and serialized requested changes.
Failures remain failures while independent exit-variant cases finish their
declared schedule. The existing numeric and competition modes remain supported.

The operator reference and copyable examples are in
[backtester/README.md](../../../../../backtester/README.md#select-exit-variants),
[exit-variants-example.json](../../../../../backtester/exit-variants-example.json)
and [exit-gauntlet-example.json](../../../../../backtester/exit-gauntlet-example.json).

## What was actually demonstrated

[RESULTS.json](RESULTS.json) preserves the measured results, hashes, examples and
limitations. No Jest suite was added or run.

| Evidence | Observation | What it establishes |
|---|---|---|
| Actual production replay, CandlePattern target 0.25% | 4,831 RIOT candles; 891 completed positions; zero execution/input/window-end errors; account reconciled | Selected target reaches frozen policy and actual exits |
| Actual production replay, CandlePattern target 1.5% | Same 4,831 candles; 612 completed positions; zero execution/input/window-end errors; account reconciled | Different selected target changes actual exit behavior |
| Planner checks | All 16 strategy owners, 32 variants, 192 planned cases; other owners, entries and canonical settings unchanged | Per-owner selection and complete declared schedule construction |
| Controlled scheduler/publication check | All 12 cases recorded despite one deliberately failed baseline worker; aggregate remains failed | One variant cannot cancel other variants' later phases or erase a failure |
| CSV publication | Named variants, numeric grid and competition results publish their correct columns | Result publication supports all three modes |
| Actual public CLI, two real isolated workers | 256 native RIOT rows per case; 39 and 33 completed positions; JSON and CSV agree; no worker/publication failures | Command-to-worker handoff and persisted results work together on the reviewed source |

The two actual replays entered the same first long at 2025-10-10 13:45 UTC,
eight shares at $23.781885. The 0.25% variant took profit at 14:00; the 1.5%
variant remained open and hit its stop at 14:15. Both entire samples lost money
(-$161.98 and -$119.36). These are mechanism probes, not recommended settings.
The three profit-management toggles used to isolate this comparison were
explicitly disabled in both experiment variants, not changed in live config.

The final short public-command check used the real `dispatch_cell` transport and
isolation launcher, not the controlled driver substitute. Its source manifest
pins the reviewed tool; the saved per-case reports, aggregate and CSV reconcile.
This closes the ordinary CLI handoff gap while leaving the full multi-frame
performance gauntlet unperformed.

An earlier TSLA replay processed the same count of candles but opened no trades:
the selected profile's share limits could not admit the observed price/size.
It is retained as `no_trades`, not exit proof. The RIOT probes retained that
profile and changed the historical asset rather than loosening sizing rules.

## Source, review and runtime boundaries

Base HEAD: `e2f2d07d846aa1a10757d0a45c8319840ba7ad66` on
`codex/archive-legacy-env`. Reviewed replacement tree:
`aeb42ed38a0f468acb3ce3d8e57ad33ae8881d47`. The final tool SHA-256 is
`00ee35d2ddf35fad7bb0e0d9f75491d58e1cfc4b82359ab84692cb2c4e268b7b`.

The isolated working snapshot included inherited edits in ten tracked files.
Their captured hashes and preservation check are in RESULTS.json; this change
does not deliver those unrelated edits. The first RIOT fixture omitted its tool
hash, so it is supporting evidence with that limitation. The second replay and
final planner/driver probes explicitly record the final reviewed tool hash.
Do not describe these runs as proof of an unchanged clean checkout of the base
commit alone.

The independent aligned Astra review found and then rechecked three concrete
defects: a shadowed numeric helper, the old CSV schema, and cross-variant phase
cancellation. All were corrected in this candidate. [REVIEW.md](REVIEW.md)
records source identities, findings, resolutions and the evidence-review result.
Mercury was not called under Trey's existing clean-Astra exception. There was
one independent reviewer, not a fabricated full-panel vote.

This CLI change needs no PM2 restart. No running service, position, journal,
learned bank, canonical configuration or trading default was changed. No live
or natural paper-runtime claim is made for the new experiment mode.

## Remaining boundaries

- Only CandlePattern received historical trade proof here. All-16 coverage is
  planning/configuration evidence, not proof that every strategy fired every exit.
- The two historical probes used one broker-native 15m stream. They do not prove
  full MTF performance; unavailable higher frames and offline TrAI remain explicit.
  The independent evidence check counted 4,817 offline TrAI cycle errors, 82
  feature-vector-unavailable and 82 pattern-feature-unavailable messages per run.
  Zero execution errors is the replay executor's result, not a claim that every
  optional subsystem was available.
- The 12-case scheduling drill used controlled worker outcomes and sparse
  synthetic input. It is not a historical or profitability gauntlet.
- The complete two-year/before/after/cross-ticker campaign, sufficient native
  history and profitable customer defaults remain later work. Inspecting data to
  choose a default does not make the same data an untouched validation set.
- Existing native stop/trail families remain intact. ATR-multiple targets,
  session-boundary holds, remainder-trail switching and native family replacement
  are not implemented alternatives. The planner rejects these requests rather
  than silently substituting an ineffective seed. Existing owned geometry,
  target, scale-out and profit-management controls can be selected where their
  producers support them; this is not universal support for every exit type.
- Direct policy matches cannot alone establish derived geometry, adapted tiers
  or the volatility trigger. Those receipts retain their verification limits.
- Stop 3's upside comparison, higher-timeframe tie-break policy and profitable
  default selection are not closed by this work.

## Reproduction

Fixtures run only through `python3 scripts/test-isolated.py`. The plan and driver
probes need their two explicitly supplied example fixtures. The historical probe
needs `replay-plan.json` and `market.json`; the latter is the last 4,831 native
rows of the existing VPS file `tuning/alpaca-riot-15m-2y.json`. RESULTS.json records
the source and selected-row hashes. Market data and full raw logs remain local
under this packet's private/fixture paths; no credentials or real account state
were imported. Fixture reconstruction uses the exact source bytes/row selection,
not locally aggregated candles.

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-09/strategy-exit-selectability/fixtures/plan_probe.py \
  --fixture ogz-meta/inbox/codex/2026-12-09/strategy-exit-selectability/fixtures/gauntlet-example.json \
  --fixture ogz-meta/inbox/codex/2026-12-09/strategy-exit-selectability/fixtures/competition-example.json \
  -- python3 ogz-meta/inbox/codex/2026-12-09/strategy-exit-selectability/fixtures/plan_probe.py
```

Substitute `driver_probe.py` in that command for the controlled controller check.
For a historical probe, supply `replay_probe.py`, `replay-plan.json` and
`market.json`, then execute `replay_probe.py 0` or `replay_probe.py 1` inside the
same launcher. The fixture emits the full worker result for capture outside the
disposable sandbox. Never import the trading modules directly on the host.
