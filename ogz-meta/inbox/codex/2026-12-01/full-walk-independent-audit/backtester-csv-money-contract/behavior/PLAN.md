# Authorized behavior diagnostic after source freeze

The parent authorized one bounded diagnostic after the immutable source-only freeze `689176be1456e12feb56d859b5b684931aafa14e2a3fcd6303e250b547c1139e`. No production edit or contract decision is authorized.

Run the complete inline script from the pinned current `public/command-center.html` in Node's VM inside `python3 scripts/test-isolated.py`. Supply a small DOM/FileReader interface and in-memory localStorage, then invoke the actual page initialization, `handleFile`, tab handlers, save/list and saved-run click/reopen handler. Reopen in a fresh script context from the exact strings saved by the first context. The shim provides only browser I/O surfaces; no parser, metrics, formatter or storage method from the page is replaced. This proves actual script calculations and string rendering under the shim, not real browser layout, FileReader encoding/timing, storage quotas or persistence across browser sessions. No external analytics or font script is loaded. `jsdom` is not installed; no dependency is installed.

Cases are the source report's finite-money control, percent-labelled input, malformed currency, quoted amount, entry/exit event rows, separate gross/net fee-and-balance variants, non-finite round trip, a synthetic legacy-null save and a genuine native-format control. Assertions describe current source predictions; matching them is not monetary-contract approval. No chosen new schema or preferred fee treatment is applied.

The native control reuses the exact four-row Recorder CSV from this agent's frozen synthetic nonzero Matrix run:

`backtester-bundle-launcher/stop-receipt/runs/nonzero-01/artifacts/results/runs/1796162663036-17-matrix-1796162660667-segv-56d3cd09-f52a-4f55-a78d-a1343d6d88ea/trades.csv`

Its bytes and source identity are wrapped in an explicitly supplied JSON fixture because the isolation launcher admits source/JSON fixture suffixes, not `.csv`. No native worker reruns and no real trade data are involved. The fixture verifies the CSV and current page hashes inside isolation.

The full launcher was read (114 lines) after the source freeze. No previous page fixture implementation or previous diagnostic conclusion was used. A tracked-name search using `*viewer*` accidentally matched many `reviewer` filenames; its clipped filename output did not expose file contents or untracked inventory. The search was not repeated. Only the explicitly named synthetic native CSV was opened from previous evidence.

Preserve exact invocation, fixture/source hashes, stdout, stderr, child and launcher exits. No timeout is configured. Output and all additional receipts stay under this `behavior/` directory and `fixtures/`; the original source report, examples, pin and freeze remain immutable.
