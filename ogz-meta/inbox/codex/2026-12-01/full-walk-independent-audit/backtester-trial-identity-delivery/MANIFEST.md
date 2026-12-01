# Provenance and publication manifest

- Source: current native matrix result producer and three reporting consumers on `codex/archive-legacy-env`, base `4aa2876b20080720bdb2ef8a17a5f5ed6cd69a52`; the staged three-file review tree is recorded in `REVIEW-SOURCE.json`.
- Date: December 1, 2026 (UTC).
- Why kept: demonstrate the before/after configuration-label defect, identify the exact production source and synthetic verification boundary, preserve independent review and make delivery reviewable.
- Evidence: `SOURCE.patch`, `SOURCE-MANIFEST.json`, `REVIEW-SOURCE.json`, `BASELINE.json`, `COMMAND.json`, `RESULT.json`, `BEHAVIOR.json`, complete launcher stdout/stderr and three fixture scripts. The flow uses actual reporting methods and explicitly synthetic worker outcomes; it is not trading-performance or deployed-browser evidence.
- Local-only source bundle: `fixtures/source-bundle.json`, SHA-256 `593206a7401dc31e6401b60566dc3347d2f5d6ba5a27c3e22e9fd2cbf990f9fb`. It contains inherited dirty dependencies and is excluded from publication, with original bytes retained locally. Exact reproduction requires that bundle; component hashes remain published.
- Independent review: `independent-review/REVIEW.md` and its eight-file `MANIFEST.sha256`; source-first conclusion frozen before author evidence inspection. Clean narrow Astra review under Trey's Mercury exception, with the separate pre-existing Lab timeframe limitation retained. `DELIVERY-MANIFEST.json` identifies the published artifacts; an author receipt alone is not the review verdict.
- Originals: the earlier private candidate and its prior evidence remain untouched. This is a new delivery packet, not a replacement of historical receipts.
