# CSV header identity repair

The results page recognized case-varied native and Matrix CSVs but read their fields using different key spellings. A native file with uppercase headers could therefore be saved with zero profit and fees. The parser now owns trimmed, lowercase header identity, and its direct Matrix/signal readers use those same keys. Existing projected result fields, calculations and cell contents remain unchanged.

The isolated complete-page-script verification retained four native close outcomes from two positions: net `3.7121000000005893`, fees `4.5`, final balance `10003.712100000002`. Header variants retained the same processed and saved data. Duplicate names after normalization produced visible errors without overwriting the previously loaded result. Reopening a valid old save required no migration.

- [Actual before/after results and both attempts](RESULTS.md)
- [Full captured observations](runs/header-02/OBSERVATIONS.json)
- [Independent source review](../backtester-csv-header-identity-review/source/SOURCE-CONCLUSION.md)
- [Independent evidence verdict](../backtester-csv-header-identity-review/evidence/FINAL-REVIEW.md)
- [Original field-ownership trace and remaining timestamp/provenance issues](../backtester-csv-field-identity-preparation/SOURCE-CONCLUSION.md)
- [Parent verification](PARENT-VALIDATION.json)
- [Exact delivery scope](DELIVERY-MANIFEST.json)

There were two launcher attempts and one executed diagnostic child. The first attempt was refused because `.csv` is not an admitted fixture suffix; the unchanged CSV bytes were then supplied inside JSON. Both attempts and the reviewed fixture-only correction are retained. No isolation bypass or production change was needed for that correction.

Independent Astra source/evidence review supports this bounded delivery under Trey's exception. No Mercury or panel result is claimed. Browser interfaces were synthetic; actual browser behavior, full historical replay, generic monetary/timestamp policy and previously misread saves remain open. The Matrix fixture did not positively exercise every optional value. An unchanged timestamp-based save-key collision observed in one synchronous baseline control is disclosed in the review, without expanding this repair into storage work. No PM2, provider, live account/state or learned-bank action occurred.
