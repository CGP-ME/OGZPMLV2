# Independent review of natural candidate confidence receipts

Date: 2026-11-28. Reviewer: `/root/astra_native_review`, the existing fully aligned independent Astra reviewer. Before this assignment, the reviewer verified all 76 previously read guidance files remain unchanged against `a0f613297097e70095835baad299f85e4be4f3be`. The reproduced manifest hash is `1cdd365dc48b31950152a96af3d57955049ad0b9652c66cd29708a683d7c4f8c`, including the complete Mercury guide and current rules. The parent accepted this alignment refresh before releasing task work.

## Question and source

The single evidence question was what the natural post-restart records establish about original versus adjusted confidence in the production receipt serializer, including contrary evidence and limits. The reviewer reached the evidence conclusion before checking the parent's drafted prose. No source changes were under review.

Reviewed [live-candidate-receipt.json](live-candidate-receipt.json) SHA256: `9e6472d953e206e9a3cacf1c2fc6de3cd9f0e33757bb2a29e5c0eb6edf793df3`. The exact decision-file window, bytes `16627717..17428434` with exclusive end, reproduces SHA256 `251c70dc3fb5284e81d9f78adb10fe7ce123185d780a848c287009005f65cd0c`. All 260 records are paper HOLD decisions: 64 trading-loop records and 196 exit-only observations. Their configuration fingerprint matches the established activation fingerprint.

## Independently reproduced evidence

- Raw line 5343, BTC-USD EMASMACrossover 1h at 20:00:00.596 UTC: original `0.8`, adjusted public confidence and final selection score `0.8739999999999999`.
- Raw line 5344, BTC-USD EMASMACrossover 4h at 20:00:00.686 UTC: original `0.675`, adjusted public confidence and final selection score `0.64125`.
- Both complete curated candidate objects, raw line numbers, byte offsets and row hashes match the source records. Each outer original matches attribution base and initial selection score, differs from adjusted confidence, and retains an adjusted competitor value matching public confidence. Recorded multipliers reproduce both final scores. The separate MTF annotation is not an additional multiplication.
- Working `core/TradingLoop.js:318` binds the original source; its autopsy path at line 363 calls that shared serializer; competing confidence at line 337 retains the adjusted source. These records exercise the corrected normal serializer through actual paper autopsy persistence.
- The corrected observation path matches the actual schema. Neither row has root-level competingStrategies; both use orchestratorDecision.competingStrategies, as the writer at `TradingLoop.js:603` specifies. The initial observer failure did not publish a completed receipt or change production code.
- All 58 source hashes match the activation manifest. The frozen candidate-observation snapshot retains the same position identity and all position fields except the four recorded market marks. The complete 1,228-record closed-trade collection and halt records match pre-restart state. Process-continuity and transition metadata remain the parent's captured host observations; the reviewer did not issue a new PM2 query.

## Conclusion and limits

The bounded live normal-candidate serializer claim is supported. No contrary candidate evidence or material correction was identified. The drafted RECEIPTS follow-up and first CHANGELOG entry faithfully represent the evidence and limits.

Both candidates are EMA/BTC sell signals on 1h/4h; final decisions were HOLD/asset_already_open. This proves neither a fresh entry fill nor a newly created position ledger. The normalization-error path was not exercised live; the previously reviewed isolated proof remains separate. Two records do not establish every strategy's confidence formula, profitability or completion of the rest of Stop 3. This is an evidence review, not a Mercury verdict or a selected-panel vote.

The reviewer performed read-only inspection only, with no writes, module imports, probes, provider calls, orders or restarts. Private state and raw logs remain local; only this curated review and receipt are published.
