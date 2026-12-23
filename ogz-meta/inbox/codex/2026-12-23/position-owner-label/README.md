# Display the actual position strategy owner — December 23, 2026

The active-position packet and panel model already carry the strategy owner after repair `1b142440`; the row template did not display it. Add one full-width row label, assigning the existing strategy value through textContent. Missing, blank or non-string ownership is explicitly Unavailable. No trading logic, amount, setting or backend producer changes.

Source: candidate tree `1add82d999d776ac898532aae9e102eaa56d9fd4`, base `bd20c4cee5c804397fdbf51b6e28fb481b744dfd`, only `public/js/panels/open-positions.js`. Source hashes and exact patch accompany this report.

The actual module and registered handlers execute in mandatory isolation with explicit DOM/socket doubles. Base omits the label; candidate renders long/short owners, clears closed positions, keeps unknown explicit and assigns markup-like names as text. The independent [Astra review](../position-owner-label-review/README.md) additionally executes price/watchlist/time updates, authoritative owner changes, missing/non-string data and stop-edit rerenders. Both source hashes are asserted; no candidate-introduced defect reproduced. Full synthetic evidence, fixture and independent source receipts are in synthetic-evidence.zip. No paid Mercury call or new Jest test.

A read-only local HTTP request returned 200 and the exact candidate SHA256, recorded in served-source.json. This proves static-source delivery. The preceding [backend activation](../../2026-12-22/dashboard-position-owner/RUNTIME.md) separately proves natural paper owner packets match the saved position. No browser engine is available here: CSS/layout/accessibility/pixel rendering and browser freshness remain unobserved. The legacy scalar packet lacks owner provenance and is displayed as Unavailable. The panel does not invent a strategy or establish backend truth on its own.

Production process restart is unnecessary for this static module; a fresh client load must receive it. No PM2, state, bank or configuration operation occurred for this change. Stop 3 remains open; this is a bounded customer-surface repair.
