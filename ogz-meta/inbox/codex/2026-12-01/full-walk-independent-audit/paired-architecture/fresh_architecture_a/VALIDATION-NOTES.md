# Final submission validation notes

`VALIDATION-INITIAL.json` preserves the first structural-validation result. Its sole reported issue was caused by the validation script constructing `Counter(edges)` from a dictionary of edge records. Python treated each record as the count value; the intended check was `Counter(edges.keys())`. The check was corrected and rerun. This was a document-checking bug, not evidence of an application or map defect.

A separate final semantic review corrected graph edge E37's producer from CandleProcessor to TradingLoop, the actual caller of `analyzePatterns` at `core/TradingLoop.js:1994`. Candle data still arrives through the preceding processing interfaces. The graph generator, learning map and embedded architecture map were kept consistent. This correction occurred before the original submission was frozen.

The final `VALIDATION.json` records the resulting structural checks and read-only Git/source identity. JSON syntax, 50 graph nodes, 75 edges, their source/read-span anchors, five constrained Mermaid flowcharts, source links, receipt hashes and unchanged examined bytes were checked. No application execution occurred during validation. The two production component experiments were not rerun.

Mermaid validation used the constrained standard flowchart text grammar and checked graph endpoints, labels and exact embedded text. No installed Mermaid parser or browser renderer was invoked. This is a rendering-proof limit, not a runtime claim.

The 37 initial inventory scope entries are separately preserved in `INVENTORY-SCOPE.json`: 18 public performance outputs, 10 public restore-reference files and 9 design-system/vendor files. This list and its retained metadata were derived from the existing inventory only; the affected files were not reopened.
