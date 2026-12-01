# Post-freeze sizing interpretation — investigator B

Exchange: `EXCHANGE-01-SIZING.md`, read completely, lines 1–14, SHA-256 `52f4c4d94c5c8a1af4e237dd95f270df049a020c87eba546170bb58b840808f7`.

Question: **Does the current 1% sizing base, by itself, establish a violation of Trey's normal allocation rule?**

**My one equal vote: UNSUPPORTED.** This vote addresses that narrow claim only. It does not certify the whole sizing implementation, decide boosted-cap reachability or authorize a policy/code change. I did not read A's response. The only description of A's conclusion received was the identical shared exchange supplied to both seats.

## Reasoning and correction

Trey's complete line 52 says “Up to like 5% of the account” while discussing configurable normal sizing. “Up to” establishes an upper-bound statement; it does not specify a 5% minimum, fixed allocation or mandatory base. His line 34 explicitly requests dynamic entries based on confidence and previous pattern outcomes, with a 1.5-times-normal example. That example does not establish the numerical baseline. Line 94 supplies “boosted like 7.5 and 25”; it does not convert the preceding normal upper bound into a fixed 5% entry.

Current source distinguishes the configured base from final requested and permitted size. `core/OrderExecutor.js:3287-3298` reads `positionSizing.basePositionSize` and applies a confidence multiplier when dynamic sizing is enabled. Line 3321 calculates the resulting base dollars from equity. `_buildEntryPlan` then applies the orchestrator's sizing multiplier at line 2601 and independently clamps the request at lines 2602–2614. The inspected settings have base 0.01 and dynamic sizing enabled. Thus 1% is an input to a variable calculation, not proof that every final entry equals 1%, and being below an “up to 5%” bound does not by itself violate that bound.

I therefore **withdraw the base-alone requirement-mismatch rationale in frozen REPORT.md F09, particularly lines 136–140**. Its description of a “stated 5% normal allocation” omitted the material words “up to.” Its suggestion that a conservative base necessarily needs an additional policy approval is not established by the cited instruction. My accepted alignment receipt's shorthand “5% normal” was also a paraphrase; it cannot outrank Trey's actual wording.

The corrected interpretation is: **the current 1% base alone does not establish a violation of the normal-allocation ceiling.** Whether the entire dynamic calculation implements the intended confidence/pattern sizing, whether “account” is consistently represented by equity rather than available cash, and whether the boosted limit is reachable are separate questions. This vote does not silently combine those questions with the base-alone claim.

## Contrary authority and remaining gap

I re-read the complete current `TREY-RULINGS.md` and searched the current doctrine/agent instructions for directly relevant allocation wording. I found no current instruction in those examined sources requiring every normal entry, or the configuration base itself, to equal 5%. The current agent doctrine's directly relevant hit concerns USD sizing units, not a required percentage.

No evidence supplied in this exchange establishes a mandatory 5% base. A later explicit instruction imposing a fixed baseline or a specific sizing calibration would require separate assessment; it is not appropriate to infer one from “normal,” the 1.5-times example, or the boosted number. Conversely, the absence of such a minimum is not proof that the current calibration or learned-outcome integration is otherwise correct.

The separate 5%-of-available-capital versus 7.5%-of-equity interaction remains outside this vote. Its source facts are not withdrawn merely because the base-alone inference was unsupported, and its policy conclusion is not adjudicated here.

## Actual reads and source identity for this response

No new diagnostic or trading method was run. These were text/selected-configuration reads only; the frozen read ledger was not appended or modified.

| Source | Actual new read | SHA-256 |
| --- | --- | --- |
| Shared sizing exchange | Full 1–14 | `52f4c4d94c5c8a1af4e237dd95f270df049a020c87eba546170bb58b840808f7` |
| `ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md` | Complete lines 31–35, 49–55, 91–96, including the complete long user-authored line 52 | `31b446954c1c80be0ec6d7338b54383aa49625b10e517afc0f45ecec8a1a54bf` |
| `ogz-meta/Alignment/TREY-RULINGS.md` | Full 1–49 | `f460c5fbb0c8db96c9a76e87fdd78e4db613f05a139ab71a5201124e9773b4f2` |
| `core/OrderExecutor.js` | 2578–2695 and 3241–3375 | `599cc7a3badbff5c700a2be649cd1ae52b28f9119da579582326b70ff38a7e4b` |
| `config/settings.json` | Selected `positionSizing` and `features.enableDynamicSizing`; not a full new line read | `f70e40496f72489bf17d832123cb193a39dedc2977558cf9b39adb890fd25cae` |
| `config/internals.json` | Selected `confidenceSizing`; not a full new line read | `a459c02d7f5143e6b0c91c997d531636eb12ed1d666d8b9873682b6ea06f093b` |
| Own frozen `REPORT.md` | 134–147 | `b8668fcce6786a431ebe85d504687bba530e3f5a7faa3c5bfbed2d7509bf2fb3` |

Additional bounded authority search:

```text
rg -n -i 'position siz|5%|7\.5|allocation|boost|sizing|trade size' ogz-meta/Alignment/TREY-DOCTRINE-FABLE-LANE.md AGENTS.md ogz-meta/AGENTS.md
```

It returned `ogz-meta/AGENTS.md:343` about USD units and line 442 containing a historical command's `--boosters` argument. Neither supplies a mandatory 5% baseline. No linked historical narrative was opened.

At 2026-12-01 17:32:49 UTC, all 22 artifacts recorded in B's independent `FREEZE.json` still matched their hashes. The frozen source pins read for this exchange also match. This new response is intentionally outside that earlier freeze; it does not replace or mutate it.

## Parent-requested account of final pre-freeze consistency edits

The parent reported reading the report at 31,898 bytes and matrix at 23,909 bytes before the final consistency edits. Their frozen sizes are 32,575 and 23,929 bytes respectively. I did not retain separate pre-edit byte snapshots. The following is an account of the actual edit operations, not a reconstructed byte-for-byte diff presented as original evidence.

1. **Report F01, now line 26:** corrected the ORB producer field name from `orderTypeHint: LIMIT` to `orderType: LIMIT`; explicitly stated that the wrapper carries it as `orderTypeHint` together with `limitPrice`. Also expanded “particularly84” to “particularly line 84.” The observed loss of order intent and market submission conclusion did not change. This is a source-field precision correction.
2. **Report F05, now line 82:** corrected the session method name from `_isInCashSession`/generic valid-session wording to the actual `_inCashSession`/`_inValidSession` names. The inputs, observed clock results and conclusion did not change.
3. **Report policy table, line 186:** added P06, explicitly retaining the already-disclosed tension between the walk's daily-loss wording and Ruling 3, and distinguishing source recovery from confirmed crash flattening. This added an unresolved-policy/runtime limitation drawn from the accepted alignment receipt. It added no new diagnostic, finding of an active loss controller, or authorization for runtime work.
4. **Report, matrix and architecture map:** applied readability substitutions to separate quantities from prose and normalize units, including `a99.8` → `a 99.8`, `one10-share` → `one 10-share`, `with250` → `with 250`, `On2026-11-30` → `On 2026-11-30`, `at1m/5m` → `at 1m/5m`, `UTC14:30` → `UTC 14:30`, and spacing for `ATR 1.5`, `ATR 2`, `ATR 2.5`, `OR 15`, `IVB 30`, `normalization 25`, and `lag 4`. Matrix size increased by 20 bytes from these spacing changes. No strategy entry condition, configured number, scoring coefficient, source line number, evidence class, diagnostic result or per-strategy coverage was changed by those readability substitutions.
5. **Report F09 readability edit:** changed “from1%, not a5% normal” to “from 1%, rather than the stated 5% normal.” That was only a readability change before freeze; it retained the same inference. The substantive withdrawal of that inference occurs for the first time in this post-freeze response above and must not be attributed to the frozen packet.

Frozen file identities for review:

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `REPORT.md` | 32575 | `b8668fcce6786a431ebe85d504687bba530e3f5a7faa3c5bfbed2d7509bf2fb3` |
| `STRATEGY-MATRIX.md` | 23929 | `c365418eef011a59956b014936799af1992a1aa6836bf40e51191d29ec19e54a` |
| `ARCHITECTURE-MAP.md` | 17229 | `00305b21554de31723fa8afaa1a6f66989d6452a57397d2156f11fab7f784e43` |

No frozen artifact, production file or runtime state was edited for this response. No other reviewer's response, new investigation lane or external source was opened. **Final vote on the one stated claim: UNSUPPORTED.**
