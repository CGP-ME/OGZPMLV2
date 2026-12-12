# TRAI outcome interface comparison — December 12, 2026

**Conclusion:** the two reports agree on the source mechanics but require a reachability qualification. Exit F1 establishes a defective outcome contract **when a pending TRAI decision already exists**. The mapped current trading loop does not create that prerequisite: it calls TRAI asynchronously as an observer, then passes null to execution. The exit fixture explicitly seeded the pending entry. Multiple fills alone do not establish that current observer decisions reach this learner.

This is the authorized post-freeze comparison of topic 2 only. The first reports remain unchanged. Source HEAD is still `03c585502445a6541e06b2c666665b052be676aa`; all five source files checked below match the frozen TRAI working-source manifest, including inherited OrderExecutor bytes.

## Prerequisites and ownership

| Boundary | Current evidence | Comparison result |
|---|---|---|
| Observer → execution | `TradingLoop.js:1491–1492,2160–2173` starts async observation and stores its result as `_lastTraiDecision`. `1903–1914` passes null as the TRAI argument. Runner `3368–3393` forwards that argument unchanged. | The currently mapped caller does not attach the observer decision to an order. Changing the module's mode alone does not change this null argument. |
| Execution → pending outcome entry | Runner constructs a new Map (`run-empire-v2.js:1217`) and shares it with executor/loop (`1319,1400`). The mapped writer is `OrderExecutor.js:4072–4087`: it uses the explicit argument, requires order ID and `_shouldStoreTraiDecisionForOrder`, and clears rather than adopts the arbitrary last observer result. Guard `441–455` requires decision ID, nonpassive mode, same symbol/action and valid configured maximum age. | F1's pending-entry prerequisite is absent from this current call path. No newly asserted restoration, external caller or runtime injection is assumed. |
| Pending entry → exit callback | SELL `5217–5267` and COVER `5747–5803` require an advisor and matching trade order ID in the map. They pass current-leg PnL and remove the map entry after the callback returns, including false. They do not wait for `closeResult.completedTrade`. Main pattern recording separately does (`5081–5085,5714–5717`). | The conditional first-leg contract defect is supported. A single exit order with several broker fills can trigger it **after the pending-entry prerequisite is supplied**; a partial-profit strategy is unnecessary. |
| Callback → learned outcome | `TRAIDecisionModule.js:1103–1128` requires initialized core and forwards to `recordTradeResult`. Core `737–796` requires pattern memory, valid entry features, finite PnL/percentage/hold time, exit reason and strategy before forwarding scope and outcome fields. | Finite-value/feature validation does not establish completed-position economics. A callback invocation is not proof of a learned-bank write; a false result still consumes the pending entry in the executor. |
| Learned outcome → observer history | `recordTradeOutcome` does not call the separate `updateOutcome` method (`TRAIDecisionModule.js:953–975`). Core's bank payload contains outcome/features/scope, without forwarding the decision ID. The frozen caller inventory found no production `updateOutcome` caller. | Even the optional bridge is not a demonstrated completion of the observer's decision-history/counter record. This agrees with TRAI T06 and remains separate from the main completed-position learner. |

## Qualifications to carry into synthesis

- **Exit F1:** retain the demonstrated conditional defect. Its report already states the pending-decision trigger and mocked downstream learning. Qualify the index/headline and architecture's “production trigger” wording so they do not imply observed corruption on the current null-argument observer path. The packet reports +30/+10% at the TRAI callback versus −40/−4% for the completed position; its coverage expressly says the pending entry was seeded and the TRAI sink mocked. This comparison adds no actual bank-write evidence.
- **TRAI architecture paragraph at line 62:** “realized outcome fields” must not imply correct whole-position net outcomes. The optional branch forwards current-leg fields and consumes its pending association on the first normal return. Core's strict input validation remains correct contrary evidence, but cannot repair the producer's outcome meaning.
- **No mechanical contradiction:** one report maps current caller reachability; the other exercises a guarded branch after supplying its prerequisite. Preserve both results. The TRAI portion of exit F8 also depends on a pending entry; its broader performance/risk delivery claims are outside this comparison.
- **No new authority:** correcting this contract does not authorize wiring observer opinions into execution or adopting `_lastTraiDecision`. Any later authorized outcome association must prove exact decision/order identity and completed-result ownership independently.

## Evidence accounting

Peer packet SHA256 values:

| Exit packet | SHA256 | Numbered comparison read |
|---|---|---|
| `REPORT.md` | `1ed19880f2fae30f3f4e387c746fbef434fe46948ffb38c45d91d8498b0d616a` | 69–79, plus TRAI-related matching lines |
| `ARCHITECTURE.md` | `b38928a6c0ebf4a6c74b86383c35ead282c95077ead7bea0215f45dca071f368` | 103–126, plus matching lines |
| `COVERAGE.md` | `8c0df92452c10ad552138c6cabe9276b02b04ec272af9948202ff5ae9f09ad28` | 75–96, plus matching lines |

Current source SHA256 and actual comparison read ranges:

| Source | SHA256 | Numbered ranges |
|---|---|---|
| `core/OrderExecutor.js` | `20a6206ae7a9cd1da652fb12e232e627413bff045fea1f4a547b8f47f246cdec` | 425–460, 526–540, 4058–4090, 4980–5085, 5140–5270, 5588–5640, 5700–5805 |
| `core/TradingLoop.js` | `b4c0a12592dba50128ea62123936bd22a7b8de7c413b8ae62553fc5465e675f3` | 1486–1495, 1895–1917, 2157–2175 |
| `core/TRAIDecisionModule.js` | `0a288f0ee0273cac089de9727db2dfdfc6733377d36db8b023cbc052c55c1655` | 948–975, 1100–1132 |
| `core/trai_core.js` | `c8fdc877805e0ae992d6638c2c933203d323dbc9698bf6ae70ecd219a0880b92` | 737–800 |
| `run-empire-v2.js` | `ed07be9a56a21823e9c4bb27c170d229d4414c5c9b320da9f136d9c5a221739e` | 1209–1220, 1312–1323, 1394–1405, 3368–3394 |

Own frozen comparison anchors: `ARCHITECTURE.md:54–62` and `REPORT.md:73–81`; hashes remain those in `receipts/FREEZE.json`. Scoped symbol searches rechecked pending-map writers, callback and history-method references in the five files above. An initial overbroad packet search also exposed matching excerpts from other exit findings; those were not adjudicated. The sizing packet was not needed or opened for topic 2.

**Limits:** no new diagnostic, fixture rerun, bank/state inspection, provider/broker call, runtime operation, source edit, git mutation, peer message or delegation occurred. Peer isolated observations are reported with their explicit substitutions; this comparison did not independently execute or fully review that fixture. Actual running-process version, pending-map population, bank acceptance/durability, restart behavior and paid-model behavior remain unverified. Fee ownership and cumulative-receipt correctness belong to topic 1 and were not re-audited here.
