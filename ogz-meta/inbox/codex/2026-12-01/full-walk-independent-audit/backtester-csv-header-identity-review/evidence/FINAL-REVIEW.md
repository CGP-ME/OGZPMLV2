# Independent final review: CSV header identity

**Verdict: the supplied behavior evidence supports the bounded header-binding correction; no material contradiction or introduced defect was identified.** The source conclusion remains unchanged. This completes the assigned independent source/evidence review, with the coverage limits below. It is not real-browser acceptance, a general importer certification, a Mercury/panel result, or runtime activation.

Candidate: `da3c2e007f9aed209c37a0c9f07848b9f15bad94`, base `92582b9784b6e3b0902b780f71cfbeb02eabc04a`. The sole production path is `public/command-center.html`, SHA-256 `815acf62368a00c7008d74d4103afa6b8e1bd56f30c0d112d243c265124cdbcb`. My independent source freeze `779df3d9daaf631dfca21f0ae998837f8c83ae9a6114cc5b4f9012cd2ec97f7d` preceded author-evidence access and remains intact.

## Identity and attempt reconciliation

The released `AUTHOR-FREEZE.json` matches `9e107f6986f0d947bac0a333372e7e5e9d85ce7954bd716fa18d595985506afe`. All 30 explicit members match their hashes and lengths: 952,594 bytes. The two page fixtures match the already reviewed source identities. The CSV strings decoded from `fixtures/csv-inputs.json` exactly equal the separately retained `.csv` fixtures. Inline script hashes independently extracted from those page bytes match the observation receipt. The entire captured stdout consists of the expected markers and the exact `OBSERVATIONS.json` payload; no unexamined extra stdout remains.

Attempt 01 exited at the isolation launcher's fixture-admission step: launcher exit 2, empty stdout, no child result. Its invocation supplied `.csv` files, and stderr reports an inadmissible fixture. The retained revision changes only packaging to an allowed JSON carrier and the corresponding reader/capture filenames. It does not change the page or weaken assertions. Attempt 02 records launcher exit 0, child exit 0, failure null, and unchanged source identity before/after. Its stderr contains only the isolation notice. These are two attempts and one executed diagnostic child, not two successful runs.

## What the observations establish

`fixtures/header-identity-02.cjs:17–60` extracts the complete inline script and invokes the registered drop handler; `fixtures/browser-harness.cjs:26–90` supplies synthetic DOM, FileReader and storage, runs initialization, and reopens through the registered saved-run click handler. The page's parser, processors, save and render functions are not replaced. The harness uses synchronous FileReader delivery and in-memory storage; those are material limits.

I reconciled all 48 observation records, including their parsed values, complete projected objects, saved JSON, storage/reopen observations and render fingerprints. Record numbers below are zero-based indexes in `OBSERVATIONS.json`. The 40 family/version/spelling references map to 38 actual imports because native original/lowercase bytes are identical. Eight collision records and two TSV records complete the 48; a separate old-save reopen is also present. Fourteen fixture checks completed. These counts include deliberately broken baseline cases and are not a count of successful imports.

| Evidence | Supported result |
| --- | --- |
| Native records 0–5 | Upper/mixed baseline headers save zeroed/missing fields. All candidate spellings equal the ordinary baseline's entire projected and saved record: four closes, net `3.7121000000005893`, fees `4.5`, final balance `10003.712100000002`. |
| Matrix records 6–13 | Baseline uppercase/mixed lose configuration and values; lowercase also loses camelCase inputs. Candidate spellings retain the ordinary projection, including name, stop setting `10`, canonical baseline `0.8`, net `3.71`, four trades and configuration fees `4.5`. |
| Generic/MT4 records 14–29 | Existing valid outputs remain identical across spellings; parsed quoted/mixed-case cell content remains unchanged. |
| Signal records 30–37 | Baseline nonordinary spellings produce no saved result. Candidate spellings reproduce the ordinary two outcomes/net `10`, including populated long/short SL and TP fields. This is viewer behavior, not trading-performance validation. |
| Collision records 38–45 | All four candidate collisions return visible import errors, perform zero additional writes, and retain the seeded record/data. The exact-duplicate baseline already refuses; the new case/trim refusal is the disclosed admission restriction. |
| TSV records 46–47 and oldSavedRecord | BOM/trimmed header, whitespace-only record, quoted content, apostrophe cleanup and quoted empty cells preserve the baseline result. The single valid old native processed record reopens unchanged with read operations only. |

For all candidate family references, saved JSON and the four captured rendered-region fingerprints equal the ordinary baseline; reopened data matches the saved JSON and produces no storage writes. The same raw-cell arrays remain associated with the normalized headers. This corroborates the source path at `public/command-center.html:220–230,304–331,435–475,792–798,824–835,850–854`. The source-owned projected property names remain compatible with direct reopen. Matrix `configs[0].fees=4.5` is distinct from its unchanged summary placeholder `totalFees=0`; no new fee-display conclusion is inferred.

## Exact limits and residual observation

The sole Matrix input has blank timeframe, tier targets and profit factor, zero average loss/drawdown, and no legacy `stopLoss`/`takeProfit` columns. Their nonempty/nonzero binding and legacy inputs have source support but no distinct positive example in this run. Matrix multirow ordering, arbitrary header/schema combinations, all invalid inputs, and every historical saved record are not certified. The signal fixture exercises two take-profit outcomes; its populated stop fields are retained, but it is not a stop-execution rehearsal.

The retained native/Matrix inputs are declared historical production-module outputs with matching fixture identities. Their originating worker packet was outside this release and was not reopened; this review does not re-prove that trading execution, provenance chain or fee calculation. No new trading/provider execution occurred. Rendering fingerprints establish generated-string equality in the harness, not DOM layout, graphical rendering, external-script behavior, asynchronous file timing, real storage/quota behavior or public-route acceptance.

One baseline control, observation 38, has two saved-list entries sharing `run:1796170215798` after its synchronous seeded/import sequence. The existing `Date.now()` key at page `:793` is unchanged. This discloses an observed storage limitation under the harness timing, not a new header finding or an additional repair gate; no storage investigation was performed. The candidate rejection correctly leaves its seed untouched.

Monetary/timestamp policy, existing numeric/default behavior, omitted metadata and already misread saved records remain outside this change. No hidden migration or broader correctness claim follows from equal baseline results. I performed only artifact reading, hashing and static reconciliation, with no rerun, imports of production code, provider/paid-model calls, git changes, source edits or runtime operations. Parent owns delivery.
