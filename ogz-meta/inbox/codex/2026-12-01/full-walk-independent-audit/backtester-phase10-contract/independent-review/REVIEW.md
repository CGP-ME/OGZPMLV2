# Independent Phase10 source and saved-evidence review

I found no blocking defect in the scoped correction to native close-outcome row validation at candidate SHA-256 `2c47c7c5254f91c8a8b8ce2cddbb9168bafe2a5b68957e137b78f3af15625936`. The saved before/after behavior supports the frozen source conclusion: this command now reports selected facts about close rows without manufacturing an entry/fill/exit history. It does not establish that bot execution is correct. The legacy scanner, final-state uncertainty and default-input identity limits remain explicit.

For delivery, I independently verified the parent's candidate tree `20fd544086aef40c02ee44c1478c4c8de6bc6167` against base `5da3ecd139df610e742ac90569fdc143f16a1ea6`: the only changed path is this consumer, and its candidate/base bytes exactly match the two reviewed versions. `DELIVERY-SOURCE-IDENTITY.json` records that identity-only reconciliation. It does not claim new behavior evidence or review of every file in that tree.

The source-first conclusion was frozen before author evidence in `SOURCE-CONCLUSION.md` (SHA-256 `5ff0a0f1b32d01dfe7cc659eb82888c523aac2a158bb8842e5363f49a527b8b9`), under `SOURCE-FREEZE.json` (`c1f0a2724b25fed7ffd362f52d2c321a090fec0a12cbc4b93662ce70721b07cb`). The parent read it and verified all 14 frozen artifacts before releasing the implementation evidence. All 14 still match; none has been rewritten. The returning-investigator exposure and operating continuity remain as disclosed there. This is one independent review under Trey's exception, not a Mercury or full-panel result.

## What the saved attempts establish

I read the complete fixture and capture wrapper, the author report and manifests, both commands/receipts/stderr logs, and the full saved stdout through structured parsing of every input, child result, snapshot and fixture result. `assess-saved-evidence.py` is a read-only evidence reader: it launches no subprocess, imports no repository module and does not rerun a fixture. Its `BEHAVIOR-READBACK.json` retains the complete row-result objects, actual input facts, selected file/argv, raw line references and exception details. All 40 author comparison records match the independently parsed raw records. This reconciles recorded evidence; it is not a new behavior run.

All 19 artifacts listed by the author's `FREEZE.json` match their byte counts and hashes. That freeze is `9788bf0669ae21e5a93bfc32b43e674c13c0843a488c1f510410ace022cf5aa7`. The author's original and candidate consumer copies match the source-first copies byte for byte, as does the scoped diff. Both preserved fixture copies match `fixtures/native-outcomes.cjs`, SHA-256 `5494dbdf73d7e7e5b48bc85a4044d20f15869469970a56f829898744c2a3e669`.

The fixture imports the isolation check before BacktestRecorder (`implementation/fixtures/native-outcomes.cjs:9-10`), then uses the actual constructor, recording method and exporter with synthetic trades (`20-58`). It creates malformed cases by changing the resulting CSV bytes (`60-121`). It does not instantiate OrderExecutor, a broker or the strategy runner. The two host receipts show the mandatory isolation launcher, no timeout, matching before/after source pins and harness exit 0 (`implementation/runs/*/receipt.json:4-43`). Both snapshots report Node `v22.22.1`; of their 11 pinned dependencies, only the consumer differs. The actual recorder SHA is `a0aec68cd1851a98d9b886138e5691b0ef4e8381b854f1ba240fda2182cacd87` in both.

Both full stdout files contain 39 identical input records and 40 child results, including one text-output child. The generated contents match their recorded input hashes. Each stdout is 113 lines, with nested child stdout/stderr preserved inside the JSON records. Raw hashes are:

| Attempt | stdout SHA-256 | Harness exit | CLI child exits |
| --- | --- | --- | --- |
| `baseline-01` | `cf26708a7e5a83a32b1bd513d36121b75183d311b86f6b39f4ebb93b9ed2d273` | 0 | 40 × 1 |
| `candidate-01` | `7ee77f6fc2cedf14fafa517802d8c2c14642d757f23f647165d72cf3477b6590` | 0 | 40 × 1 |

All 80 child records have null signal and null spawn error. All candidate child stderr is empty. The baseline directory-input exception is discussed below. The raw launcher stderr is the same single isolation notice in both attempts, SHA-256 `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e`.

The candidate's 39 JSON cases report 13 `valid_rows`, 14 `invalid_rows`, 10 `invalid_input`, one `no_outcomes` and one `not_performed`. Those are case categories, not a compatibility or execution-success percentage. Across cases with examined rows, the reports account for 31 rows: 17 valid and 14 invalid. One malformed-row case correctly retains a later valid row.

The behavior that matters to the operator is directly visible in both `runs/*/stdout.log` files at these corresponding lines:

| Raw process-result line | Input | Baseline result | Candidate result |
| --- | --- | --- | --- |
| 37 | One long full close | Invented two transitions and `DANGLING_POSITION` | One valid full-close row |
| 39 | Two long closes on different symbols | `DOUBLE_ENTRY` and `DANGLING_POSITION` | Two valid close rows |
| 41 | One short full close | `SELL_NOTHING` | One valid `close_short` row |
| 43 | Unrelated long and short closes | Five supposedly valid transitions, zero invalid transitions | Two valid rows; transition metrics null |
| 45 | Partial and final close with the same trade ID | Fabricated double entry/dangling position | One partial and one full row |
| 47, 49 | Partial-only; tier-like reason on a full close | Dangling-position claims | Literal flag respected; no final-flatness claim |
| 51, 53 | Zero/negative P&L, equal times | Native facts not meaningfully validated | Facts accepted without an invented profit requirement |
| 59-81 | Invalid required values | Fabricated event results or ignored unknown direction | Named findings on the actual field at CSV line 2 |
| 83-95 | Empty/unsupported/header/width defects | Empty or fabricated event results | Input/row failures; later valid row retained |
| 97, 99 | Both file forms, with `=` inside filename | Intended file not consumed | Exact intended file selected |
| 101-111 | CRLF, missing/directory input, bad explicit arguments | Inconsistent fallback/read failure | Explicit native result or named input failure |
| 112 | Text-mode long case | State-machine framing | Close-row counts plus execution and heuristic limits |

All candidate JSON reports retain the four transition-related keys and pass rate as null. All include the seven named unverified properties. Optional absent identity/quantity fields remain absent and named at raw line 57. Header-only and missing-default results at lines 55 and 35 do not pretend to prove a complete empty execution history.

## Exit status and one documentation correction

Every returned baseline JSON report (38) and every candidate JSON report (39) contains the same four legacy scanner findings. The text children also display them. This supports the source conclusion that valid native rows can still exit 1 because of the unchanged heuristic. A harness exit 0 means its assertions finished; it does not turn these CLI exits into zero or prove trading execution.

There is one exception to the writer's blanket causal description in `implementation/RESULTS.md:46` and its first EVIDENCE limit: baseline `input-directory` exits 1 on an uncaught `EISDIR` read error before producing a report or scanner findings. Its complete stdout is empty and complete stderr is preserved at `implementation/runs/baseline-01/stdout.log:105`. The candidate reports `INPUT_READ_ERROR`, `invalid_input` and the four scanner findings at the same line in `candidate-01`. The writer's later paragraph already mentions the uncaught read error (`RESULTS.md:50`), but the blanket “every child ... because” sentence needs this explicit exception. The parent acknowledged that it will record the correction in current delivery documentation without changing the frozen writer originals. No candidate production repair is implied by this documentation qualification.

The two scanner checksums are consistent. The writer's `b52f60342453e36488e85fe7f099983b3fc5722c092452e99bb604b5603d40d8` covers the STATIC CODE ANALYSIS comments plus function and two trailing newlines: base lines 314-394, candidate 186-266. The source review's `ab071e0410fe0deda43afad397b20cd2d7762ae3a56690abfe344a6cba13913e` covers only the function, without a trailing newline: base 316-393, candidate 188-265. Both corresponding byte sequences are identical between versions. There is no scanner drift.

## What remains outside the evidence

The scanner's text input in both actual attempts was `run-empire-v2.js` SHA-256 `072d35c049fc3282aa29fd11a330a81bbdf30de9fa84138a48de781643025ac9`. The source-first review read later runner bytes `126a1cd8129f3427c90d61e1fc30e14bcd01a926f9596fa6a9fd60ec5ceec56e`. The writer recorded that drift; the candidate and recorder hashes still match. The actual four-finding count is behavior evidence for the tested runner bytes. My source finding about the current delegated guards is separately supported by the frozen current source, not by a claimed rerun on those later bytes.

The saved attempts do not exercise a static-clean exit-0 case or isolate invalid-CSV-only exit behavior: the actual scanner findings remain present throughout every candidate case. Source inspection supports the exit expression, but it is not a substitute for claiming an unrun branch was observed. Partial/full behavior is exercised for long closes and full-close behavior for shorts; a short partial-close combination is not in this fixture. Text output is exercised for one valid long case. These limits do not contradict the observed bounded correction.

The frozen source residuals remain unchanged: heuristic claims are not reachable-execution proof; recorder rows precede later state mutation and can omit a failed record; and a default root CSV can belong to a different run. No fee/P&L reconciliation, final position check, one-position-per-ticker proof, native replay correctness or live broker behavior is certified by this consumer. No automatic caller was found in the bounded source search, but external/untracked consumers of the old fields remain unknown.

No new fixture run, test, project-module import, provider call, real-data/state/credential read, git mutation, production/configuration edit or runtime activation was performed by this reviewer. Only review artifacts were written in this assigned lane. The parent owns scoped delivery. Per the parent's publication-custody instruction, the raw `source/current/core/OrderExecutor.js` snapshot remains local and hash-pinned because it includes inherited dirty work unrelated to Phase10; the git evidence archive will explicitly exclude that one raw copy. The immutable source freeze and originals remain intact.
