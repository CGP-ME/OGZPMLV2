# CSV/TSV cell framing repair

The Command Center result importer now reads quoted cells and logical records before handing their values to the existing result converters. Previously, a comma inside a TSV value could change the delimiter for the entire file, and a quoted newline could create an additional apparent outcome. The repair is confined to `public/command-center.html`; it does not change trading, monetary interpretation or the native result writers.

Parent assessment, 2026-12-01. Source base: `c62d1cd556c5dec054f458ee6eb7bc3f8ef59fd3`. Independently reviewed candidate tree: `1d6d220d404d4f59159f739335d80b1615c09651`. Page SHA-256: `ebe1634ed6905d02d23a383df017b0bf3cbeb01c4fdcd37e45e281d266a5ef58`. The containing delivery commit also records the supporting evidence and changelog; source identity is independent of those added documents.

## Implemented boundary

- Header-selected comma/tab delimiters, double-quoted separators and newlines, doubled quotes, BOM and LF/CRLF/CR record endings are handled at the parser. Data cells can no longer switch the delimiter after the header.
- Empty/duplicate header names, unequal row widths, misplaced/unclosed quotes and an ambiguous mixed-separator header return a visible import error. The caller handles that result before conversion, state replacement or saving. No partial set of rows is admitted after a framing error.
- Unquoted trimming and edge-apostrophe cleanup remain compatible with the previous parser. Quoted contents retain their own whitespace and apostrophes. Whitespace-only unquoted records, including tab-only blank TSV records, remain skipped. Explicit quoted empty cells remain cells.
- Parsed rows use null-prototype objects so special header names remain ordinary data. No new throw, catch, dependency, runtime configuration or silent repair path was introduced.

The parent rejected changing unquoted apostrophe semantics because the unchanged financial consumer would turn previously accepted `'25'` into zero. The parent also found an initial tab-only blank-record compatibility problem during source inspection, before execution. That first candidate and the accepted refinement remain preserved; only the corrected candidate was run and reviewed.

## Actual verification and review

[Author results](RESULTS.md) explain the one isolated before/after execution. The harness ran the complete original and candidate page scripts and their actual import, render, save, Back and reopen handlers against synthetic DOM/FileReader/localStorage implementations. It did not replace the production parser or financial converters. [Invocation](runs/before-after-01/INVOCATION.json), [status](runs/before-after-01/STATUS.json), full logs and [observations](runs/before-after-01/OBSERVATIONS.json) retain exact inputs, outputs and source identities.

The 37 observations establish specific behavior:

- A TSV value containing `alpha,beta` remains one value, and its supplied profit of 25 reaches the existing converter. The old parser produced zero by choosing the wrong delimiter.
- A quoted multiline record stays one logical row instead of two. Twelve malformed inputs display a framing error with no new saved result. A separate prior-save/Back/error case preserves the exact existing stored strings.
- The genuine native Recorder control retains four partial/final outcome rows from two trade IDs, net `3.7121000000005893`, fees `4.5` and final balance `10003.712100000002`, including save/reopen. These are saved synthetic production-replay results; this task did not rerun the trading worker.
- The genuine Matrix control retains its one configuration, net `3.71`, reported outcome count `4`, fees `4.5`, tested stop magnitude `10` and canonical baseline `0.8`. The existing unused `summary.totalFees=0` placeholder is not evidence that the Matrix row lost fees or that its UI displays zero fees.

The parent inspected the complete source diff, fixture/capture implementation and results, verified retained artifact hashes, matched the raw stdout payload to the saved observations and compared full normalized native/Matrix objects through reopen. Both launcher and actual child exited zero, but the concrete observations above are the proof; the exit status alone is not acceptance.

The aligned independent Astra reviewer first froze its [baseline discovery](review/independent-b/baseline/SOURCE-CONCLUSION.md), then its [candidate source conclusion](review/independent-b/candidate/SOURCE-CONCLUSION.md), before receiving author evidence. Its final [evidence assessment](review/independent-b/evidence/EVIDENCE-ASSESSMENT.md) and [delivery verdict](review/independent-b/evidence/FINAL-DELIVERY-VERDICT.md) support this bounded change while recording remaining failures. This uses Trey's clean-Astra-review exception. There was no Mercury call, paid retry or panel vote, and no claim of fresh RAG context.

## Limits that remain open

Framing is not a monetary or outcome schema. A quoted `"1,234.50"` now remains one correct cell, but the existing numeric converter still turns that string into zero. Generic percentage/dollar selection, fee/balance loss, non-finite persistence and entry-versus-exit row meaning remain in the [separate diagnosis](../backtester-csv-money-contract/PARENT-ASSESSMENT.md). Trey has one pending format-versus-column-mapping question; no answer or financial default is inferred.

Well-framed invalid dates can still throw in unchanged native/TradingView converters. Case-insensitive format detection still meets case-sensitive field lookup downstream. Native/Matrix raw-join writers are not general CSV quoting encoders; no normal canonical malformed export was demonstrated by this repair. These source boundaries remain recorded for follow-up rather than being called solved. Header-only no-save behavior was exercised for the generic format, not every named format.

Browser APIs in the diagnostic are synthetic and synchronous. No real browser layout, FileReader timing, storage quota, third-party export compatibility, HTTP delivery or public deployment acceptance is claimed. This is a static HTML file and can be served from a checkout without a PM2 restart; no inference that it is inactive until restart is made. No PM2 operation occurred, and no state, journal, learned bank or credential was accessed.

## Evidence custody

Use [AUTHOR-FREEZE.json](AUTHOR-FREEZE.json) for the author boundary. The earlier recursive `FREEZE.json` accidentally included parent/reviewer paths during hashing; it remains preserved as superseded metadata. The [scope correction](FREEZE-SCOPE-CORRECTION.md) qualifies the earlier no-peer-reading statement: filenames and bytes were traversed after source, execution and conclusions were complete; no reviewer narrative was displayed or used, and no reviewer file was modified. The corrected freeze uses explicit author paths. Reviewer phase freezes are separate and immutable.

[Parent validation](PARENT-VALIDATION.json) checks the corrected freezes, candidate identity and inherited-file preservation. [Delivery manifest](DELIVERY-MANIFEST.json) names the exact included artifacts. The working changelog contains inherited changes, so only this repair's entry plus the committed changelog is staged. Unrelated tracked changes and loose inbox work remain outside this commit.
