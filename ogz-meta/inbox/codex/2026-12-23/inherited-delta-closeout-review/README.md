# Independent inherited-delta custody review

Date: 2026-12-23. Reviewer: `/root/astra_stop3_delivery_review`.

**No actionable preservation gap found in the eight frozen paths.** This is approval of the bounded preservation/restore plan against the captured bytes, conditional on the parent's already specified pre-mutation hash checks and use of the latest delivered CHANGELOG. No restoration was performed by this reviewer, and this report does not establish a later restore's result.

The reviewed plan captures HEAD `52f3f6cada28e481c0fa26e3be073e877a4082d4`. The archive SHA-256 is `80759d522294cb9b12a557af9fe524ecb12c1dfc65565ec540906abb61aaf9b0`; the retained patch SHA-256 is `e33c2a1b420fdbb428ed1ef131461c2bcb25243af7cac4784ecc68ff199475e0`. The plan, source identities and independent receipts remain separate from any subsequent parent commits or current index contents.

## Verified custody and scope

- All 17 ZIP members pass CRC and match the recorded length and SHA-256. Both whole versions of each of the eight files are retained, together with the exact patch. The captured HEAD files independently match `git show` at the named commit.
- Applying the patch to disposable copies of those HEAD files reconstructs every captured working hash. Reversing the patch reconstructs every captured HEAD hash. This includes the complete 2,876,436-byte working CHANGELOG and the full working observability catalog, rather than selected excerpts. The 48 initial custody checks are retained in `archive-verification.json`; `verify-custody.py` independently repeats the recovery.
- The patch names exactly the eight planned paths. `config/settings.json`, `foundation/ConfigLoader.js`, the separately delivered configuration changes and the index's paper-launch candidate are outside it. No archive restore is authorized by this report for those excluded paths.
- All eight current working hashes matched their captured working versions at this review's observation (`source-preservation.json`). This is a dated observation, not permission to overwrite later work. New CHANGELOG entries must remain when the parent rebases that one restoration onto the latest HEAD. A changed working hash on any other restored path requires reconciliation before mutation.

The archived CHANGELOG/catalog text remains historical evidence with its original wording. This review proves byte recovery, not that old claims or pending/closed statuses describe current runtime. The closeout entry must continue linking the retained archive as the parent plan states.

## Exact production delta and consumer check

The complete three production-file deltas were read. An independent AST comparison inside mandatory isolation confirms:

- `ogzprime-ssl-server.js`: the remaining difference is comment relocation; executable syntax is identical.
- `core/OrderExecutor.js`: comments/whitespace, placement of the same `configuredBasePercent` property with the identical expression, and three dollar-unit markers in the existing `[POSITION_MAXIMUM]` log. After explicitly accounting for those two named syntax differences, the executable ASTs are identical. This does not label the log bytes themselves identical.
- `core/StateManager.js`: the only additional executable property is `strategyStopLossPercent: trade.exitContract?.stopLossPercent ?? null` in the dashboard position projection. Removing that property makes the AST identical to delivered HEAD. Authoritative trade/exit-policy storage is unchanged.

The projection dependency was also executed, not decided from a search alone. Two `python3 scripts/test-isolated.py` runs pin 183 source files at captured HEAD plus exactly the archived production overlays. Here `base` means delivered HEAD and `candidate` means archived working bytes; cleanup returns from the latter to the former. All 22 imported project modules in each run match those source pins.

For long and short synthetic positions, with and without an operator stop, the fixture executes actual StateManager `openPosition` and `broadcastToDashboard`, then the actual open-positions handler/normalizer. It also executes the unchanged chart `positionLineLevels` helper from exact parsed source. All 26 retained comparison checks pass:

- The raw position packet differs only by the named `strategyStopLossPercent` field.
- The open-positions consumer produces identical normalized rows; existing operator-stop prices remain 99 for the long case and 101 for the short case. Cases without an operator stop remain unchanged.
- Chart line inputs remain identical. Authoritative trade records, including `exitContract.stopLossPercent=-0.8`, are unchanged by projection in both variants. Empty position projections remain empty.

A current repository code-name search locates the property only at its producer (`core/StateManager.js:5084` in the captured working source). The actual open-positions consumer reads `operatorStop.price`, `stopLoss` or `sl` at `public/js/panels/open-positions.js:806`; the chart helper reads `stopLoss` or `stop` at `public/js/panels/chart-panel.js:283`. No current explicit consumer dependency on the removed field was found. This does not prove anything about an unknown external client or dynamically constructed property name.

## Three retained test additions

The archive preserves the complete additions in all three existing test files. No Jest was added or run. The separate `inherited-tooling-disposition` packet remains outside the restore set: all 55 artifacts match its artifact manifest, including the native subscription/router/replay command, fixture-source and log receipts.

The three final native commands explicitly use mandatory isolation and exited zero. Their compressed wire outputs decode exactly to their retained result JSON; their recorded imports are pinned (3 subscription, 162 router, 10 replay). This is evidence-custody verification of those existing native runs, not a claim that the old Jest additions pass. The retained results explicitly preserve the stale registry assertion, old router fixture failure and obsolete replay API assertions alongside the actual native observations. Nothing in this cleanup removes or rewrites those outcomes.

## Reproduction and limits

From the repository root:

```bash
python3 ogz-meta/inbox/codex/2026-12-23/inherited-delta-closeout-review/verify-custody.py
python3 ogz-meta/inbox/codex/2026-12-23/inherited-delta-closeout-review/rebuild-source.py
python3 ogz-meta/inbox/codex/2026-12-23/inherited-delta-closeout-review/run-projection.py
```

Custody recovery and source reconstruction were executed successfully. An initial auxiliary header check assumed Git `diff --git` headers; the retained patch is ordinary unified diff. The check was corrected to inspect its actual `+++ b/` headers and verifies the exact eight-file set. This was a reviewer-check format error, not an archive or production failure.

The source payload and archive-production fixture are reproducible from the published commit and the verified parent ZIP; both duplicate source payloads are excluded from compact delivery. The fixture's browser consumers use a VM with lexical access to the original functions; no browser render, external WebSocket, broker or runtime service is claimed. The chart helper is evaluated from its exact AST-selected function text. The production StateManager module and its actual open/broadcast paths execute without a copied implementation.

WHAT I DID: verify complete archive recovery, inspect the exact deltas, execute the relevant projection/consumer contrast, and verify custody of the retained native evidence.

WHAT I DID NOT DO: restore/edit/delete production or documents, mutate Git/index/runtime, inspect unrelated changes, activate settings, rerun Jest or paid models, or assert whole-bot acceptance.

WHAT I ASSUMED: the parent's explicitly stated current-HEAD CHANGELOG rebasing and unchanged-working-byte guards will be enforced at the later mutation. The archived native outcomes are retained historical evidence; this independent cleanup review does not relabel them as fresh runtime acceptance.
