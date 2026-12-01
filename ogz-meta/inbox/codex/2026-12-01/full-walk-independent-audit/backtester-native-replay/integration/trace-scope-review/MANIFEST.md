# Trace attribution review manifest

Date: 2026-12-01. Author: independent returning investigator B (`/root/pine_complete_b`). Purpose: preserve the bounded source-first assessment and subsequent receipt review for OrderExecutor/caller execution trace attribution.

- `ALIGNMENT-CHECKPOINT.json`: unchanged full operating-read continuity verified by the parent before release.
- `SOURCE-CONCLUSION.md`, `SOURCE-FREEZE.json`, `SOURCE-DIFF.patch`, `SOURCE-IDENTITIES.json`, `SOURCE-READS.jsonl`, and `source/8947b1cf/`, `source/3f5b7a6f/`: original independent executor source review, comparison, exact byte copies and read ranges. Preserved to distinguish initial findings from later evidence.
- `CALLER-SOURCE-CONCLUSION.md`, `CALLER-SOURCE-FREEZE.json`, `CALLER-SOURCE-DIFF.patch`, `CALLER-SOURCE-READS.json`, and `source/1d831238/`, `source/3b596c63/`: separate source-first review of the caller correction. Preserved before new caller receipts were consulted.
- `ATTEMPT-05-RECEIPT-REVIEW.md` and `ATTEMPT-05-RECEIPT-ASSESSMENT.json`: independent comparison of the supplied original candidate observations, with complete raw-input identities. Author raw files remain in the parent's `attempt-05/` packet; frozen fixtures and assessment use the retained v2 identities.
- `ATTEMPT-08-RECEIPT-ASSESSMENT.json`: independent caller/result and mutation/trade scope comparisons, source/fixture/child-output identities, exact observation line references and coverage limits. Author raw files remain in `attempt-08/` with full saved fixtures.
- `read-pinned.py`, `read-attempt-05.py`, `read-attempt-05-v2.py`, `read-attempt-08.py`, `RECEIPT-READER-ATTEMPTS.json`: the bounded source reader and saved-data analysis code, including the original failed parsing assumption and correction. These are evidence-reading utilities, not trading fixtures or new runtime tests. Historical input hashes govern reproduction; mutable parent aliases must not be substituted for their pinned versions.
- `AUTHOR-EVIDENCE-PRESERVATION.json`, `AUTHOR-EVIDENCE-PRESERVATION-RESOLVED.json`, `AUTHOR-READ-LEDGER.json`: preserve the observed alias change, verified retained version locations, full-text versus structured-read distinctions, and hashes.
- `REVIEW.md`: final qualified result. A2 is resolved for the reviewed native caller path; A1 and named broker/helper observations remain explicit.
- `FINAL-FREEZE.json`: final file identities; earlier source freezes remain independently verifiable and unchanged.

No source material is promoted to canonical specifications. No production code or operator data is copied except the explicitly pinned public source and supplied synthetic review receipts. Source copies preserve exact tree versions even if the shared checkout advances.
