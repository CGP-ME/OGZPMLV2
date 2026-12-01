The authorized Phase 10 consumer correction is implemented and has actual before/after isolated evidence. Only `ogz-meta/pipeline-phase10-statemachine.js` was changed outside this implementation lane. This is the writer's verification packet; independent review, staging, commit, push and runtime activation have not occurred.

**Behavior changed.** Native BacktestRecorder CSV rows now undergo explicit row validation. They no longer manufacture entry, fill, exit, cooldown or remaining-position history. The consumer validates the nine selected native columns and row width, reports missing optional context without supplying replacements, and leaves all other fields uncertified. Valid partial and full counts count rows passing the selected checks. A row labelled full is a reported full-close outcome; it is not independent proof of successful state mutation or final flatness.

The [file argument parser](/opt/ogzprime/OGZPMLV2/ogz-meta/pipeline-phase10-statemachine.js:34) accepts `--file path` and `--file=path`, including equals signs inside filenames. Empty, missing or repeated explicit file arguments yield named input failures. A missing default CSV retains code-analysis-only behavior with outcome validation explicitly `not_performed`. Explicit missing/unreadable input, empty input, unsupported schemas and malformed rows cannot become successful empty event histories.

The [row validator](/opt/ogzprime/OGZPMLV2/ogz-meta/pipeline-phase10-statemachine.js:54) checks nonblank finite positive prices, finite net P&L, positive integer row number, long/short direction with matching close effect, native ISO timestamps with exit not preceding entry, and literal partial booleans. Negative/zero P&L and equal timestamps are accepted. Missing optional IDs/quantities/fraction remain named absences. There is no quantity reconciliation, default fraction, inferred trade identity, unique-trade-ID requirement or financial recalculation.

The [static scanner](/opt/ogzprime/OGZPMLV2/ogz-meta/pipeline-phase10-statemachine.js:186) is byte-identical to its original block. Its output is separate from `closedOutcomeValidation`, and the [report](/opt/ogzprime/OGZPMLV2/ogz-meta/pipeline-phase10-statemachine.js:267) calls it a legacy heuristic. Existing transition fields and pass rate are retained as `null`; no outcome counts are disguised as transition counts. Output no longer claims that a state machine or all guards are clean. Legacy suggestions do not authorize trading-policy changes. No new throw, trading module, adapter, event-log format or static-guard rewrite was added.

**Original and candidate identities.**

| Artifact | SHA-256 |
| --- | --- |
| Clean original consumer, saved before edits | `9a2a51c9f2f473c406534eb340dee598f61372144ea1607dbbe40d72f9cd4fa0` |
| Verified candidate consumer | `2c47c7c5254f91c8a8b8ce2cddbb9168bafe2a5b68957e137b78f3af15625936` |
| Identical static scanner block | `b52f60342453e36488e85fe7f099983b3fc5722c092452e99bb604b5603d40d8` |
| Same explicit fixture used before and after | `5494dbdf73d7e7e5b48bc85a4044d20f15869469970a56f829898744c2a3e669` |
| Actual BacktestRecorder in both isolated snapshots | `a0aec68cd1851a98d9b886138e5691b0ef4e8381b854f1ba240fda2182cacd87` |

The [scoped diff](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-phase10-contract/implementation/candidate.diff) is preserved for parent review, alongside exact original and candidate source copies. The source-level whitespace check exited 0. Before editing, all ten current operating hashes and counts matched the completed parent-accepted reads; [CONTINUITY.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-phase10-contract/implementation/CONTINUITY.json) records the ranges and boundaries. No new alignment packet or incomplete read claim was substituted for those completed reads.

**Actual verification.** Two attempts ran, with no timeout and no retries: `baseline-01` before editing, then `candidate-01` after editing. Each used the actual BacktestRecorder constructor, `recordTrade` and CSV exporter with fully synthetic scope, prices, quantities, fees and ISO times inside `scripts/test-isolated.py`. No broker or strategy runner was constructed. Derived malformed cases alter emitted native CSV bytes explicitly; they are not alternative recorder implementations.

Each attempt executed 39 JSON CLI cases plus one text-output case. Both fixture harnesses exited 0 with no assertion failures. All 39 input records, including their full contents and SHA-256 hashes where a file exists, are identical between attempts. The candidate has 13 `valid_rows`, 14 `invalid_rows`, 10 `invalid_input`, one `no_outcomes` and one `not_performed` result. Ten pinned dependencies, including the native source fixture, are identical between the actual snapshots; only the consumer differs. Node was `v22.22.1` in both.

| Native or explicit input case | Actual baseline observation | Actual candidate observation |
| --- | --- | --- |
| One long full-close row | Two manufactured transitions and `DANGLING_POSITION` | One valid full-close row; no lifecycle verdict |
| Two long rows for distinct symbols with overlapping times | `DOUBLE_ENTRY` and `DANGLING_POSITION` | Two valid rows |
| One short full-close row | `SELL_NOTHING` | One valid row with `close_short` |
| Unrelated long then short | Five supposedly valid transitions, zero invalid transitions | Two valid outcomes; all transition counters `null` |
| Partial and final closes sharing the same trade ID | Row direction drives fabricated entry logic | Two valid rows, one partial and one full |
| Partial-only file | `DANGLING_POSITION` | One valid partial row; final position unknown |
| Tier-like reason on a full close | Direction/reason feed the event model | Literal false partial flag yields one full row |
| Negative/zero P&L and equal entry/exit times | No reliable native-field validation | Corresponding facts accepted |
| Blank/suffixed/nonfinite numbers, bad row number, bad ISO/calendar/chronology, direction/effect mismatch or partial flag | Native facts incompletely or incorrectly consumed | Named field findings at the correct CSV line |
| Wrong row width, including a later valid row | No reliable structural validation | Malformed row counted and reported; later valid row retained |
| Header-only native input | Zero transition history | `no_outcomes`, no lifecycle claim |
| Empty, unsupported event-log, missing/duplicate/blank headers | Empty/assumed event history | Named input/schema failure |
| Both file forms with an equals sign in the filename | Spaced form ignored; equals form truncates the value | Exact intended file selected |
| Explicit missing path or directory | Missing input falls into code-only mode; directory causes uncaught read failure | `INPUT_NOT_FOUND` or `INPUT_READ_ERROR` in structured result |
| Missing default | Code-only output with zero event counts | `not_performed`, input `missing` |
| Empty/missing/repeated explicit file arguments, synthetic default present | Cannot reliably distinguish intended input | `INVALID_FILE_ARGUMENT`; no default substitution |

**Child exits are deliberately reported separately.** Every actual CLI child exited 1 in both attempts because the unchanged scanner produced four findings from the pinned runner source. That does not make a valid CSV invalid. Candidate assertions independently checked the row result, named errors, selected file, unavailable facts and absence of fabricated lifecycle claims. Static findings were identical for every JSON candidate case and matched the baseline findings. The four findings concern a BUY guard, SELL guard, cooldown and close-position check; this task did not verify their actual reachability or correctness.

Because real static findings remained present, these runs did not behaviorally exercise a static-clean exit-0 result or isolate invalid-CSV-only exit contribution. The consumer's exit expression includes invalid input/rows and static issues separately. The scanner was not stubbed, altered or fed fabricated bot source to make an overall exit green. This limitation remains explicit for parent review.

Full producer stdout, generated CSV contents, every CLI child's exact executable/argv/stdout/stderr/status/signal, the loaded dependency hashes and final assertions are preserved in each `stdout.log`. Launcher stderr is preserved separately. A baseline directory-input child has its actual uncaught read-error stderr preserved; the harness still completed its characterization. No failed attempt was erased or reconstructed. There were no additional execution attempts.

The exact host capture invocations were:

```bash
python3 ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-phase10-contract/implementation/capture-run.py baseline baseline-01
python3 ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-phase10-contract/implementation/capture-run.py candidate candidate-01
```

The capture wrapper records the full isolation argv in each `command.json` and `receipt.json`. The launcher command is:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-phase10-contract/implementation/fixtures/native-outcomes.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-phase10-contract/implementation/fixtures/native-outcomes.cjs <baseline|candidate>
```

The wrapper only hashes source, reads git identity and captures the authorized launcher; it does not import project code on the host. The fixture checks the real isolation marker and namespace separation before importing BacktestRecorder. There was no Jest, host trading import, real state/dataset/bank/credential read, provider call or PM2 action. Generated CSVs and ordinary CLI report files existed only inside disposable isolation; complete synthetic inputs/results were emitted before teardown.

**Concurrent source qualification.** Both actual snapshots used `run-empire-v2.js` SHA-256 `072d35c049fc3282aa29fd11a330a81bbdf30de9fa84138a48de781643025ac9` as text input to the unchanged scanner. After both runs, final reconciliation found that parent-owned source had changed to `126a1cd8129f3427c90d61e1fc30e14bcd01a926f9596fa6a9fd60ec5ceec56e`. All other pinned dependencies and this candidate still matched. The parent was notified. The four static findings therefore describe the tested source, not an unverified claim about later runner bytes. No separate native repair proposal was read and no native replay verdict is claimed. Full snapshot pins and this drift are in [EVIDENCE.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-phase10-contract/implementation/EVIDENCE.json).

The remaining limits are intentional: these outcome rows cannot prove entry/fill/rejection history, final flatness, one-position-per-ticker compliance, recorder completeness, subsequent state mutation, fee/P&L correctness or native replay correctness. The current native writer uses plain comma joins; ambiguous delimiter widths are diagnosed, not repaired. No external/untracked automatic caller was audited beyond the bounded search documented in the frozen preparation packet. Unknown consumers of old transition fields may need to handle their now-explicit `null` values; no such consumer was found in that source search.

The parent retains independent source/evidence review and delivery. Trey's clean-Astra exception is not a review result: this writer ran neither Mercury nor Astra review and has not staged, committed, pushed, edited the shared index/CHANGELOG or activated runtime.
