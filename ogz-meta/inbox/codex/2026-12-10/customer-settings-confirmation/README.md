# Customer controls for the entry-confirmation scaffold

Trey asked whether the newly added controls are adjustable on the customer settings
page. The connected page is `/control-panel.html`, titled OGZPrime Control Panel.
This December 10 check is read-only against HEAD `cfb63dce` and the preserved working
tree. It changes no production code, settings, state, positions or runtime processes.

## Operator path and source trace

1. Sign in to Control Panel and select the authenticated bot owner.
2. Open Strategy and choose the strategy, or search `entryConfirmation` to find the
   new controls across all strategies.
3. Edit the controls, review the changes, then use Save edited settings.

The page loads `public/js/panels/configuration-settings.js`. That module renders the
returned fields dynamically, groups `strategies.<name>` by owner, and supports the
number, string-enumeration and string-array types used by these controls. Arrays
are entered as comma-separated frame names. Source: `public/control-panel.html:51`,
`public/js/panels/configuration-settings.js:38,181,368,494`.

The same module sends only edited paths, selected owner ID, expected revision and
settings hash. The relay targets that authenticated bot; its WebSocketManager invokes
ConfigLoader's existing writer. The page requires a matching saved/applied response
and returned values before displaying confirmation. Source:
`public/js/panels/configuration-settings.js:436,542`, `ogzprime-ssl-server.js:2101`,
`core/WebSocketManager.js:140`, `foundation/ConfigLoader.js:4316`.

All nine new controls per strategy are in the editable schema: calibration status,
frames, check method, minimum confirmations, score bonus, base size multiplier,
per-confirmation size increment and both RSI thresholds. All 144 carry the effect
`next_strategy_entry_proposal`. The retained authenticated December 9 response marks
every one editable, and every value still matches current canonical settings.
They require no source edit or restart to update through this writer. Their tuning
is still provisional; a score change can also affect existing confidence-dependent
sizing and frozen exit calculations, as documented in the backtester guide.

## Evidence and limits

On December 10 at 01:38 UTC, GETs of the actual local Control Panel route and its
configuration-settings script both returned HTTP 200 with hashes identical to disk.
The HTML is served no-store. [RESULTS.json](RESULTS.json) retains those hashes, field
counts, source locations and verification boundaries.

The [prior isolated scaffold observations](../../2026-12-09/strategy-entry-scaffolding/README.md)
exercised the real writer, subsequent strategy-specific consumers and rejection of
an invalid frame list. Those are separate from browser interaction evidence.

A read-only Chromium attempt failed at browser launch because `libatk-1.0.so.0`
is unavailable, before page navigation or an authentication request. The attempted
observer is retained privately. No dependencies were installed. This check therefore
does not claim completed browser rendering or a live edit/Save/confirmation cycle.
No Save message was sent, and no production configuration was changed.

This verifies the newly added controls and their existing page/transport/writer path,
not universal adjustability of unrelated settings. The separate untracked
`public/settings.html` preview is not the connected page established here.
