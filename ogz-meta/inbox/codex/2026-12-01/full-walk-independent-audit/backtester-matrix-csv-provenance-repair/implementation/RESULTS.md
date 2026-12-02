# Matrix CSV provenance correction — author result

The candidate preserves the five supplied Matrix provenance strings per configuration through import, save and reopen. Its display uses the three exact known meaning tokens, identifies coverage and the dataset SHA as supplied references, and retains unknown meaning strings explicitly. One isolated complete-inline-page diagnostic completed with launcher exit **0**, child exit **0**, **16 observations** and **15 completed checks**. There was one execution attempt, no failed attempt and no rerun. This is author behavior evidence; independent review and delivery remain parent-owned.

Only `public/command-center.html` changed. Candidate SHA-256 is `59f558de51f91c7b8e7e831bb248809f0a71da9f03b5ccc2224076fc77081e24`; baseline is `815acf62368a00c7008d74d4103afa6b8e1bd56f30c0d112d243c265124cdbcb`, committed at base `c50372c6ff4630a566deca00a6bddb5c3268cdba`. The parent-pinned tree is `9533c806ddc35339fcbb9ee645221f7c28b094e5`. `CANDIDATE.patch` is the complete 53-line diff. The source remained byte-identical throughout execution.

The source changes are the conditional five-field projection at page lines **346–350**, the meaning-aware raw parameter text at **290–312**, and the selected generated-trial heading at **669**. The existing escape boundary at **315–316** remains unchanged. `summary.bestParams` still uses raw text at **385**; actual HTML consumers at **610,663,671** escape at output. Save/reopen mechanics at **812–818,870–874**, numeric conversions, formulas, ranks, strategy names, scalar timeframe and generic import are unchanged. No upstream writer or engine changed.

## Actual observations

| Supplied case | Observed before/after result |
| --- | --- |
| Genuine native Matrix CSV | Before: all five parsed fields were discarded. After: their exact strings survive configuration projection, saved JSON and reopen. Name stays `RSI_lockedsl0.8_def_c10`; display says `Generated trial`, configured stop magnitude before the final trade contract `10%`, and canonical stop baseline magnitude `0.8%`. The best panel says `Best measured generated trial`. |
| Mixed-case header variant | Candidate data equals the genuine case exactly; the delivered canonical header representation supplies the new fields correctly. |
| Five columns absent | All five properties remain absent; prior raw parameter text and legacy heading remain equal. |
| Five explicit empty cells | All five properties remain present as empty strings through persistence; no known meaning label is inferred. |
| Unknown and near-match meaning strings | Trailing whitespace, case differences, separators, tabs/newlines and metacharacters remain exact. Near-match tokens retain legacy labels and appear explicitly as supplied meaning text. |
| Known meanings with quoted configuration name | Raw name and saved `bestParams` retain `<`, `>`, `&`, quotes, tab and newline. Actual overview/top rows and leaderboard contain exactly one HTML encoding; no double escaping occurs. |
| Two synthetic row identities | Net-P&L sorting puts `synthetic-high` before `synthetic-low`; each retains its own supplied dataset reference and coverage mode. No first-row substitution occurs. |
| Legacy stop-loss/take-profit Matrix CSV | Previous processed data, raw parameter text, metric HTML and labels remain equal. No provenance fields are invented. |

For every before/after pair, all previous data fields compare equal after removing only the five newly retained strings and the intentionally changed `summary.bestParams` presentation string. This includes numbers, names, ranks and order. Actual metrics HTML is identical. Every callback saved the existing two storage entries; every reopened data object exactly matched its saved JSON, with zero writes during reopen. Reopening a baseline-processed genuine record in the candidate also preserved its data and legacy rendering without migration or inferred provenance.

The genuine row retains `timeframe: null`, net `3.71`, four trades, configuration fees `4.5`, configured magnitude `10` and baseline `0.8`. The pre-existing unused Matrix `summary.totalFees: 0` placeholder remains unchanged; Matrix does not display that placeholder as a Fees field. This correction does not establish a general financial-schema interpretation or change fee accounting.

## Invocation, evidence and limits

Executed once on 2026-12-02 UTC:

```text
python3 ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-matrix-csv-provenance-repair/implementation/capture-run.py provenance-01
```

The wrapper's complete `scripts/test-isolated.py --fixture … -- node …` argv, all fixture/launcher/source hashes and actual timestamps are in `runs/provenance-01/INVOCATION.json`. Full stdout is 157,991 bytes, SHA-256 `c65ff593180c68fd7c607b46176b2f35c22ae2968efe71bb05b9f06408a92b84`; full stderr is 94 bytes, SHA-256 `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e`, containing only the isolation notice. `OBSERVATIONS.json` is byte-identical to the stdout evidence payload plus its final newline, SHA-256 `2fa1ba28d19d52ddb73d0b5c5c230f5f5783e7ef97ccb2941f086dce6cefeea6`. `STATUS.json` records both exits and unchanged source. The complete observation payload was parsed and all case outcomes inspected; the clipped unknown/quoted-name output was recovered separately.

The fixture executed each complete page inline script and actual file callback, processing, saving, render and saved-list reopening. DOM, FileReader and localStorage were synthetic; no installed browser, layout/accessibility engine, external analytics or network was exercised. Raw parameter text and exact emitted HTML fragments/hashes are preserved, not screenshots. The old-save control was produced by the baseline page inside the same isolated run; no real stored record was read.

The genuine CSV bytes equal the previously owned native Matrix output (SHA-256 `9133721b673a4a5f542d20ad84eae32aaa64a51029d8582597647fe409326c37`). Those prior trade outcomes are reused provenance, not a newly executed trade/fee/parity test. Other inputs are explicitly synthetic. A displayed dataset SHA remains a supplied receipt reference; the viewer has not verified its receipt or execution identity. No stream timeframe, missing timestamp, signed stop or final strategy-owned frozen stop is reconstructed. Metadata already discarded from old saves cannot be recovered by this change.

All ten operating identities were rechecked unchanged before editing, reusing accepted complete/ranged reads recorded in the frozen preparation. Fourth Shape, no-Jest isolation, preserved inherited work and parent-owned delivery apply. The direct clean-Astra exception does not imply Mercury or a panel ran. Exposure is limited to current source and this author's own prior scaffold, Matrix CSV and preparation; no peer/reviewer evidence was read. No source imports ran on the host, trading campaign, provider request, real state/credentials/storage access, runtime operation, shared-document edit or git mutation was performed by this author. Prior frozen packets remain unchanged. The explicit author-only freeze excludes parent pins and reviewer packets.
