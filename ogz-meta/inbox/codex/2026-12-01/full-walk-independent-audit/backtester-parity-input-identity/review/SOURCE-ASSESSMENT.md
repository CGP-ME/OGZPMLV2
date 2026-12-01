Independent source assessment — parity input identity

Source outcome: I found no reachable defect introduced by this correction in the reviewed behavior. The candidate removes the previously identified producer race: `dataFileSha256` now identifies the same bytes from which the compared campaign candles were parsed. This is a source conclusion only. Author evidence has not been opened, no diagnostic was executed, and this is not delivery approval.

The neutral question was: how can the parity stamp's dataset identity fail to describe the candle contents actually compared, and mislead a trading decision? The candidate is tree `5cca6b3c28a27b70ed20d7b33c221ccecd823a3c` against base commit `0e4b45ce3beb69b8b4e67839462e654cdc72bc48`. Exactly one path differs: `tools/data-parity-check.js`, five additions and ten deletions. Its complete 568-line candidate contents were read; SHA-256 is `3175a4de03c084fa435af94f94a3013714bb6029a62b6e301bf021913117c069`. All citations below refer to this pinned tree, not the inherited dirty checkout.

All ten operating identities and required ranges match the prior parent-verified full reading basis, including Mercury instructions. `ALIGNMENT-CONTINUITY.json` records the current check and constraints. I previously identified the producer reread boundary in my frozen Matrix/Lab source review; that exposure is explicit. The earlier freeze remains unchanged. This review uses Trey's independent Astra exception and is neither a Mercury run nor a panel verdict.

The source evidence is direct:

- [The loader reads one Buffer](/opt/ogzprime/OGZPMLV2/tools/data-parity-check.js:80), lines 80–98. JSON parsing uses `bytes.toString('utf8')`, and SHA-256 uses that same `bytes` object. Normalization creates candle objects from that parse; it does not mutate the Buffer or obtain a second file version.
- [The summary carries the captured hash](/opt/ogzprime/OGZPMLV2/tools/data-parity-check.js:150), lines 150–182. File path, metadata, counts, window endpoints, normalized candles and `sha256` come from that one loader result. The Buffer is local to the loader; the returned hash is a string.
- [The comparison and stamp use the same summary](/opt/ogzprime/OGZPMLV2/tools/data-parity-check.js:465), lines 465–499. The awaited reference lookup still occurs after campaign loading, but both `compareCandles` and `compareJournalFills` receive `campaign.candles`, while the stamp takes `campaign.sha256`. There is no later campaign-file read in this stamp construction.
- [The caller preserves the field](/opt/ogzprime/OGZPMLV2/tools/weekend-campaign-gauntlet.js:934), lines 934–962. The campaign copies the returned hash into `run.dataParity`, and later supplies that object to integrity validation at lines 1076–1080. The consumer-facing field remains `dataFileSha256`; its type and schema position are unchanged.
- [The current-file integrity check remains intact](/opt/ogzprime/OGZPMLV2/tools/campaign-integrity.js:305), lines 305–344. It compares the supplied hash with the current file when present. The resulting details are stamped into Matrix/worker reports at lines 437–500, and Lab's stamp gate consumes them at lines 508–532. Lab calls that gate for Matrix and linked worker reports ([Lab ingestion](/opt/ogzprime/OGZPMLV2/tools/strategy-lab.js:249), lines 249–300).

**Why the prior failure is removed**

In the base, file version A could supply the candles and metadata, then a replacement during the awaited reference request could make the late `sha256File(campaign.filePath)` return B's hash. A's comparisons could therefore give B a green identity. The candidate captures A's hash at the same read that supplies A's parse. If the path changes to B afterward, the returned stamp still identifies A. If B remains at final campaign validation, the existing current-file comparison rejects its mismatch with A's hash. These statements follow from the pinned source; I have not yet examined an executed replacement-during-await receipt.

The trading relevance is that parity evidence can influence whether a historical experiment is accepted for Strategy Lab. This correction prevents the producer from attaching a green comparison of A to B's file digest. It does not establish the profitability of either history or quantify a monetary loss.

**Alternatives and compatibility examined**

| Case | Source conclusion | Evidence |
| --- | --- | --- |
| Array input versus object containing `candles` | Both select their candle rows after the same Buffer read and share its hash. | Candidate lines 80–98. |
| Local reference file versus awaited live reference | Both compare against the already loaded campaign array. The local reference helper now also computes a hash, but its existing caller still selects only `.candles`; no reference hash is substituted for the campaign hash. | Lines 423–448, 465–499. |
| Unchanged campaign file | SHA-256 receives the same raw bytes that the old late read would have received. Whitespace and encoding bytes remain part of file identity; this is not a new normalized-candle hash. | Base diff; candidate lines 82–94, 499. |
| Path replaced, renamed or removed after loading | The stamp can still describe the loaded historical bytes. It no longer needs that path to be readable again to identify the completed comparison. This does not promise that the path still resolves to those bytes. | Lines 80–98, 465–524; downstream current-file check at campaign-integrity.js:314–329. |
| Failed file read, malformed JSON or missing candle array | Existing read/parse/shape failures still prevent a campaign summary and stamp. No success default, new throw or swallowed failure was added. | Lines 82–86; unchanged CLI rejection path at 555–559. |
| Failed/missing reference or failed comparison | Existing failed status construction remains; the captured file hash does not turn failed checks into PASS. | Lines 444–448, 467–491. |
| Deleted internal helpers | `readJson` and `sha256File` were not exports. The complete candidate and caller search found no remaining call to them in this module; public exports are unchanged. `summarizeDataFile` gains an additive `sha256` field. | Complete candidate; exports at 562–568; saved pinned diff. |

No candidate-caused reachable trigger/consequence remained after tracing these cases. This is not a claim that every surrounding parity or campaign behavior is correct.

**Residual scope and verification limits**

The separate Matrix question remains open at this pin: final integrity still compares a current file to the parity hash instead of binding every worker's consumed-stream hash to that identity. The prior conditional worker-mutation/restoration scenario is not fixed by this producer change. The relevant unchanged checks are campaign-integrity.js:241–265, 353–375 and 437–500. That is separately recorded work, not a reason to expand this patch or to claim end-to-end dataset binding here.

The SHA-256 describes the raw input file. The existing loader normalizes, filters finite timestamps and sorts rows (data-parity-check.js:88–91); the comparison uses configured windows and selected measurements (lines 227–287 and 325–383). A matching file digest does not imply every raw row or all OHLCV semantics were validated, a complete provider history was supplied, or an independent sample was obtained. Missing journal fills retain the existing `not_applicable` result with a warning (lines 337–340 and 368–381). These unchanged interpretation boundaries were examined to avoid overstating what this small correction proves; no new policy was inferred.

Only pinned source and operating metadata were read. The tools/scripts grep automatically examined matching committed source paths, including no-hit files; full manual reads are claimed only for ranges in `READ-IDENTITIES.json`. No author plan, diagnostic fixture, result log or prior candidate review was opened. No real candles, journals, learned banks, credentials or runtime state were accessed. Source references to credential field names are code, not credential values. There were no tests, module imports, provider calls, git mutations or production/config writes. No tool response in this candidate source pass was truncated.

Verification completeness remains pending the parent's release of author evidence. That assessment should distinguish an ordinary unchanged-input result, the actual replacement timing, identity of the bytes compared versus bytes later present, and compatibility with the downstream hash gate. This source freeze makes no claim about results that have not yet been read.
