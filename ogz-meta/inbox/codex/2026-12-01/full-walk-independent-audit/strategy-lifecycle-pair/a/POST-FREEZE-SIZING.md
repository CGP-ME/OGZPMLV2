# Post-freeze sizing evidence response — investigator A

Recorded 2026-12-01T17:32:40.976920+00:00; branch `codex/archive-legacy-env`; HEAD `dde3efb048bc8dffb4db49d3826f70e38ab618f0`. This is a separate response to the identical shared evidence in `EXCHANGE-01-SIZING.md`, SHA-256 `52f4c4d94c5c8a1af4e237dd95f270df049a020c87eba546170bb58b840808f7`. The independent packet remains frozen under `FREEZE.json`, SHA-256 `941dbdff40b728cdc125d4d28f2a315f63632218cbbf11f504ba4fe50f07e6d7`. Every artifact in that freeze matched its recorded hash immediately before this response was written.

**Question:** Does the current 1% sizing base, by itself, establish a violation of Trey's normal allocation rule?

**A's one equal vote: UNSUPPORTED.** The evidence does not establish that every normal qualifying entry must allocate 5%. This vote addresses only the stated 1%-base claim. It does not certify the full sizing implementation, endorse a particular sizing formula, resolve boost eligibility, or authorize production changes.

Trey's complete answer at `ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md:52` says “Up to like 5% of the account,” in a discussion that also explicitly requires configurable sizing. “Up to” supplies an upper bound; it does not establish a mandatory 5% starting allocation or minimum. His line 34 asks for dynamic entries based on confidence and previous pattern outcomes and offers a 1.5-times-normal example. That supports variation in size. It does not define every normal trade as exactly 5%.

Current source distinguishes a base, adjustments and caps. `config/settings.json:1606-1615` sets basePositionSize=0.01, maxPositionSize=0.05, maxTotalExposure=0.25 and confluence multipliers. `core/OrderExecutor.js:3287-3299` reads the base and applies a confidence multiplier when dynamic sizing is enabled. Lines 3303-3324 enforce intermediate caps and convert the adjusted percentage into equity-based dollars. `_buildEntryPlan` then applies the orchestrator sizing multiplier at 2601 and caps the resulting request at 2602-2614. Consequently, the configured 1% value is not a declaration that every executed trade uses exactly 1%, and a 1% starting value is not itself inconsistent with a 5% maximum.

The strongest potentially contrary reading is the combination of “normal entry” in line 34, the 1.5-times example, and “boosted like 7.5 and 25” in line 94. Numerically, 5 × 1.5 = 7.5. That is consistent with a 5% normal ceiling and a 7.5% boosted ceiling, but it does not eliminate the explicit “up to” wording or create an instruction that every unboosted entry starts at 5%. I found no directly relevant current operator authority in the permitted operating documents that expressly requires a 5% base, floor or fixed allocation. The existence of an unresolved calibration preference is insufficient to label the 1% base alone a proved requirement violation.

The separate cap issue remains material and separate: `settings.json:3175-3176` supplies a 7.5% absolute cap, while `OrderExecutor.js:2602-2614` takes the minimum of requested size, 7.5% of equity, 5% of current available balance, available balance and remaining aggregate exposure. The differing denominators and cap interaction can prevent an intended boosted allocation. That is evidence about boosted reachability and the completed sizing contract, not evidence that the 1% base independently violates the normal upper-bound rule. My frozen report's additional-policy sizing row remains unchanged.

A later explicit Trey instruction that normal entries must start at 5%, or that the base itself must be 5%, would change the authority analysis. None is present in the supplied evidence or the relevant current operating material inspected here. The required confidence/pattern-to-size mapping, approved boost eligibility and whether the current resulting allocations meet the intended behavior remain unresolved; no replacement formula is selected in this response.

No claim is made about B's final vote. No tally or consensus is inferred from this single ballot. The only exposure to B's findings was the report characterization supplied equally to both seats in the shared exchange. I did not open B's packet or post-freeze response.

## Focused evidence receipt

| Source | Actual ranges read for this exchange | Total lines | SHA-256 |
|---|---|---:|---|
| `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/EXCHANGE-01-SIZING.md` | 1-14 | 14 | `52f4c4d94c5c8a1af4e237dd95f270df049a020c87eba546170bb58b840808f7` |
| `ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md` | 30-38; 48-56; 89-98 | 266 | `31b446954c1c80be0ec6d7338b54383aa49625b10e517afc0f45ecec8a1a54bf` |
| `core/OrderExecutor.js` | 2578-2695; 3241-3375 | 5839 | `599cc7a3badbff5c700a2be649cd1ae52b28f9119da579582326b70ff38a7e4b` |
| `config/settings.json` | 1598-1622; 3168-3192 | 3948 | `f70e40496f72489bf17d832123cb193a39dedc2977558cf9b39adb890fd25cae` |

The executor and configuration hashes still match A's frozen source manifest. The walk hash matches the accepted alignment receipt. All displayed ranges were complete; no output was truncated. Current branch and HEAD were read, and the index was empty. These are source and artifact-identity checks, not new behavioral diagnostics.

A focused text search for allocation, position sizing, normal, boost, 7.5, 5% and 25% covered the already-aligned current `AGENTS.md`, `ogz-meta/AGENTS.md`, `ogz-meta/Alignment/TREY-RULINGS.md`, `ogz-meta/Alignment/TREY-DOCTRINE-FABLE-LANE.md` and `ogz-meta/Alignment/README.md`. It returned only `ogz-meta/AGENTS.md:343` (USD sizing units) and `:442` (an existing boosters command). This is a search receipt, not a claim that those documents were reread in full during this exchange; their full alignment reads remain in the original receipt. No archived narrative, changelog or additional technical lane was opened.

**Actions:** read the shared evidence and directly relevant source/authority, verify existing artifact/source identity, and write this response only. No diagnostics were run; no production/configuration file or frozen artifact was edited; no provider/broker/external request, runtime action, staging, commit or push occurred.
