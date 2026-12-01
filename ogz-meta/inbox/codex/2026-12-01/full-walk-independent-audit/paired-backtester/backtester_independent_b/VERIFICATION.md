# Isolated execution receipts — investigator B

All trading-module execution occurred inside `scripts/test-isolated.py`. The host wrapper only launched that helper, captured its complete transport, decoded synthetic artifacts, and checked their SHA-256 hashes. No timeout wrapped any replay. Each fixture version and every emitted artifact are preserved; no fixture was revised after its execution. All paths below are relative to this packet unless stated otherwise.

**Exact outer commands.** Each run directory contains its command array, fixture hash, exit code, full `stdout` and full `stderr`. The outer commands all completed with exit 0; that means the observation fixture completed, not that all child outcomes passed.

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-backtester/backtester_independent_b/fixtures/native_replay_v1.py -- python3 ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-backtester/backtester_independent_b/fixtures/native_replay_v1.py
```
Receipt: `native-replay-v1/command.json`; fixture SHA-256 `746f6fdbf441a70da89ab826e2b8c5a32fe48154b740dcb19cc2245efcacf7bc`.

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-backtester/backtester_independent_b/fixtures/native_consumers_v2.py -- python3 ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-backtester/backtester_independent_b/fixtures/native_consumers_v2.py
```
Receipt: `native-consumers-v2/command.json`; fixture SHA-256 `e726965636c3759be4061c270060cc6f59d18ee8818e4c51272654e9ad95a51c`.

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-backtester/backtester_independent_b/fixtures/harvest_consumers_v3.py -- python3 ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-backtester/backtester_independent_b/fixtures/harvest_consumers_v3.py
```
Receipt: `harvest-consumers-v3/command.json`; fixture SHA-256 `3de960da1c9dcc9ba6bb3b005200f2fb7312cf24e46f13f9d04e2c33ae9d5228`.

**Actual native replays.** All five ran `node run-empire-v2.js` inside the helper, with declared file input, static synthetic Alpaca/stocks/TSLA/15m identity, new account/data paths, and simulated execution. The four directly constructed descriptors use `backtest-all`; the Python tool derives its own replay profile from `backtest-all`. No tuning profile was silently substituted.

| Case | Rows / native exit | Normal closes / terminal rows | Recorded net / fees | Exact report |
|---|---|---|---|---|
| prop-percent-05 | 360 / 0 | 3 / 0 | -19.182445021764096 / 4.5 | `native-consumers-v2/artifacts/prop-percent-05/reports/runs/1796113668721-3-prop-percent-05-98c1b3b2-9085-4c35-92ab-2b4038ce97aa/report-TSLA.json` |
| prop-percent-50 | 360 / 0 | 3 / 0 | -19.182445021764096 / 4.5 | `native-consumers-v2/artifacts/prop-percent-50/reports/runs/1796113672834-14-prop-percent-50-8c0aae79-19fa-41c1-809e-cd1cc9022572/report-TSLA.json` |
| python-cell-native | 360 / 0 | 8 / 0 | -30.69943464966292 / 12 | `native-consumers-v2/artifacts/python-cell-native/reports/runs/1796113677528-39-580c6e436a40eba6-50700144-69c5-46de-a350-a07b8f2109d0/report-TSLA.json` |
| invalid-payload-3 | 3 / 0 | 0 / 0 | 0 / 0 | `native-replay-v1/artifacts/invalid-payload-3/reports/runs/1796113045862-14-invalid-payload-3-ffedc061-bd6c-45b2-8f8b-c09cfc1703e9/report-TSLA.json` |
| ordinary-360 | 360 / 0 | 18 / 1 | -45.836986288967594 / 0 | `native-replay-v1/artifacts/ordinary-360/reports/runs/1796113044533-3-ordinary-360-964a5136-8aa6-48f2-a96e-5227a92e03cb/report-TSLA.json` |

The deterministic 360-row source begins at 1736173800000 ms (2025-01-06T14:30Z), advances 900000 ms per row, and uses open = 100 + 3 sin(0.23 i) + 0.008 i; close uses i+1; high/low are extrema ±0.45; volume is 100000. It crosses nights and sessions without an exchange calendar. This is a controlled synthetic mechanical probe, not a historical performance estimate. The malformed three-row case deliberately conflicts on symbol/frame/completion, repeats a timestamp and includes close zero. Input JSON and descriptors are preserved beside each run.

The ordinary replay produced 18 normal closes (13 long, 5 short), three wins, 15 losses, six strategy identities, 15 stop exits, one TP and two trailing exits. It also produced one terminal EMA close whose +0.6506086643304059 gross at the reported terminal price is absent from headline Recorder PnL. Its ledger uses wall-clock exitTime 1796113044530, while the report labels 2025-01-10T08:15Z. The malformed case declared complete coverage and zero execution errors; `native-replay-v1/artifacts/python-validation.json` records the actual Python validator rejecting its row identity. These are findings, not accepted replay results.

The PropSafe pair changes only the generic percent stop axis (-0.5 versus -5) in two otherwise identical synthetic native descriptors. Both produced three identical closes and effective ATR-owned stops [-1.97606293241173,-1.9634304813684709,-1.9498650787697902]. This uses the same descriptor field as the JS generator; it does not claim the JS worker scheduler itself was exercised. The Python cell used its actual validate_plan and run_cell methods: confidence .5, ATR minimum .4, EMA percent stop -.8 and ttp_real fees. Eight policies reflected those values; the tool correctly returned consumerEvidence.status = partially_verified with compatible_trigger_unverified stop checks. The full result, plan, native run descriptor, merged runner log, reports and ledgers are preserved under `native-consumers-v2/artifacts/`.

**Consumer observations and child status.**

| Executed boundary | Child outcome | Preserved receipt |
|---|---|---|
| Actual JS NoWick conf CLI, with synthetic file and zero fee profile | Exit 1 before workers: exitContracts.NoWickImbalance.targetRR violates the strategies.NoWickImbalance prefix restriction. | `native-replay-v1/artifacts/nowick-cli-command.json`, `.stdout` and `.stderr` |
| Actual Recorder + FeeModel, one 10-share entry and two 5-share closes | Consumer child exit 0; Recorder charges 3 versus actual three-order fee 2.25. No full replay partial close was observed. | `native-consumers-v2/artifacts/consumer-observations.json`, `native-consumers.js`, `consumers-command.json` |
| Actual Recorder CSV to exact command-center detectFormat/parseCSV/processOGZPrime functions | RangeError: Invalid time value for ISO timestamp. No browser or DOM integration executed. | `native-consumers-v2/artifacts/native-recorder.csv`, consumer observations and script |
| Actual harvester on two duplicate 20-row reports marked executionComplete:false/errors:1 | Child exit 0, two files accepted, 40 trades counted, one pattern with 100% win rate and 1.2 boost. | `harvest-consumers-v3/artifacts/inputs/`, `harvest/`, `harvest-observations.json` |
| Actual TRAIPatternIntegration loads the generated pack and evaluates supplied matching nominal dimensions | Zero matches; produced confTier low for fractional confidence .9. Future hold/exit values were deliberately supplied to show mismatch persists even then. | `harvest-consumers-v3/artifacts/harvest-consumers.js`, `harvest-observations.json` |

**Isolation, mocks and unavailable components.** The helper supplies a disposable source snapshot, separate filesystem/process/network namespaces, read-only dependencies and no operator environment/state. The fixtures supplied explicitly inert strings only through disposable dotenv files because the real adapter/model constructors require fields even in file mode. No actual credentials, broker state, learned banks, private datasets or external replies were supplied. Configured TRAI participation was retained. Native initialization and async observations attempted provider access inside the offline namespace, failed DNS (EAI_AGAIN), and retained the resulting errors; no provider call reached the service. This is an unavailable component, not a fabricated successful model response or complete model parity proof. Dashboard, notifications, Sentry and webhook services were explicitly disabled in descriptors.

No method under verification was mocked. The only substituted function was the terminal display buildMetrics sink so the exact browser CSV parser functions could be called in a Node VM; parsing/date conversion were the real extracted functions. Partial-trade rows and harvest reports were synthetic inputs to actual consumers, not claims that the full native runner emitted those partials or harvest failures. The native simulator is the existing implementation, not a fixture broker-response stub. The v3 test constructed the pack consumer without initializing external TRAI providers.

Native reports count trading execution errors separately from feature/observer warnings. Their zero executionErrors therefore does not mean every configured component succeeded. Full stdout/stderr and synthetic autopsy/decision ledgers remain available; no repetitive error lines were removed. Every file generated beneath the disposable work directories was emitted; no account JSON appeared among the emitted native replay files. State/account correctness is consequently limited to source paths, trade/ledger receipts and the explicit discrepancies, not an independently persisted final account snapshot.

**Evidence integrity.** `execute_probe.py` preserves base64 transport plus decoded bytes, checking hashes on extraction. `SOURCE-MANIFEST.json` records exact inspected source spans and first/current raw hashes; `SOURCE-DRIFT.json` records the final comparison and Git metadata. `FREEZE.json` hashes this report, every fixture, command, log and synthetic artifact. No claim of a full matrix, seven-frame input, multi-asset admission, external broker/model parity, every indicator formula, every partial/tier variant, campaign holdout or browser publication follows from these bounded observations.
