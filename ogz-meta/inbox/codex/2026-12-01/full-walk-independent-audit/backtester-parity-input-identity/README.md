# Parity receipt input identity

The data parity command could compare candle bytes A, yield while obtaining its reference, then hash replacement bytes B at the same path. Its PASS described A while its recorded fingerprint named B. The root cause is a second file read at stamp construction, after the actual parsed candles had already been retained.

The one-file correction in `tools/data-parity-check.js` reads each candle file into one buffer, derives both the parsed candles and SHA-256 from that buffer, and carries that identity through the summary into the existing stamp. The obsolete private JSON/hash reread helpers are removed. Validation thresholds, provenance rules, normalization, comparison windows and journal checks are unchanged. There is no new guard, throw, fallback, configuration setting or controller.

Actual before/after evidence is in `run-baseline/` and `run-candidate/`, using the same `fixtures/observe-parity.cjs` through `scripts/test-isolated.py`. These use the production parity functions, actual temporary files and one synthetic journal fill. The fixture calls the real asynchronous reference-file path, replaces the campaign file immediately after that call yields, then awaits the real result. No production-function mock, provider request or host trading import is used.

| Scenario | Before | After |
| --- | --- | --- |
| Unchanged campaign/reference | PASS names the checked bytes | Same result and identity |
| Campaign replaced after it was loaded | PASS names replacement B, although comparisons use A | PASS names checked A; it does not certify replacement B |
| Mismatched reference plus replacement | FAILED-DATA-PARITY names B | Same failure details name checked A |

All provenance, candle comparison and journal-result fields are identical before/after, apart from stamp time and the corrected identity. Both runs finish normally. The same fixture, canonical dependency copies and synthetic input bytes are retained and hashed. The exported file summary also retains its own parsed-byte hash.

This corrects the meaning of the existing receipt; it does not make the input path immutable or prove which bytes a later worker consumes. The downstream Matrix/worker binding is a separate change. Existing parity coverage is provider-specific, and this does not certify daily/session behavior, all OHLCV validity, trading results, a full campaign or a browser. No PM2 action, real credentials/state or paid review call occurred.

Independent review and delivery status are recorded separately in the review folder and delivery manifest. Source identity is in `SOURCE-PIN.json`; `candidate.patch` is the exact one-file diff.
