# Independent heatbar layout review — December 25, 2026

**Verdict: no candidate-specific blocker found for this label/scroll correction.** The actual public page showed readable score/status text within the visible scroll window at 1440, 768 and 390 pixels. A separate existing floating TRAI control obscured part of the bar at 320 × 700; that limitation remains open and prevents an all-screen usability claim.

Reviewed tree `266e7e06c605244a2f49f90aeca9324fce983bb9` against baseline `7f203581d52f62b9eba7806c6c83a489eee5c01c`. Only `public/js/panels/confidence-heatbar.js` changes. Candidate, working file and actual HTTP 200 response were byte-identical: SHA256 `0f75c56ca9753be1ec59976a41aea720599868e0c1bf335eb59b340291d68750` (16,679 bytes). Source identities, derived measurements and limits are in [CASE-SUMMARY.json](CASE-SUMMARY.json); raw files are members of [evidence.tar.gz](evidence.tar.gz), listed in [manifest.json](manifest.json).

The independent authenticated observation ran at `https://ogzprime.com/unified-dashboard-v2.html` from 04:04:22 to 04:05:12 UTC. Natural frames reached the production consumer. Twelve DOM snapshots and screenshots captured `83% · REJECTED`, `58% · REJECTED` and `NO CANDIDATE`; no winner or `UNAVAILABLE` state appeared. Both incoming strategy frame types were observed, but the captures do not assign each screenshot uniquely to one frame.

| Viewport | Track width | Roster width | Left → right scroll position | Observed result |
| --- | ---: | ---: | ---: | --- |
| 1440 × 900 | 1328 | 2117 | 0 → 789 | Labels readable; both ends reachable |
| 768 × 1024 | 664 | 2117 | 0 → 1453 | Labels readable; both ends reachable |
| 390 × 844 | 290 | 2117 | 0 → 1827 | Labels readable; both ends reachable |
| 320 × 700 | 220 | 2117 | 0 → 1897 | Scroll reaches both ends; floating control obscures part of status area |

Every captured score/status label occupied one line and fit inside its own segment. Horizontal wheel input reached both ends at each width. Partial cells at viewport edges require scrolling; the entire roster is not visible simultaneously, including at desktop width. Screenshots were visually inspected, not inferred solely from containment measurements.

The candidate changes only CSS: track overflow/height, nonshrinking content-width segments and nonwrapping score text (`confidence-heatbar.js:99–126,151–157`). Removing the style string makes baseline and candidate byte-identical. Score normalization, order, displayed values/status/reasons, winner handling, fill scaling and event handlers therefore retain the same source. Segment widths now accommodate text and can overflow; width is not a substitute for the displayed score. No strategy decision code changes. Baseline comparison here is source-only, not an independently replayed baseline browser.

At 320 × 700, the measured heatbar rectangle is x6–314/y642–676; `width-320-left.png` and `width-320-right.png` show purple-control occlusion. The page loads `public/trai-widget.js` at `public/unified-dashboard-v2.html:1184`; its existing fixed, bottom/right 20px, z-index 10000, 60px button owner is at `public/trai-widget.js:30–55`. Both files are byte-identical across baseline, candidate and working tree. This owner identification combines screenshot appearance and loaded source; no separate live hit-test or vertical-scroll mitigation was executed. See archive member `overlay-boundary.json`. No overlay repair was attempted.

The two failed fresh-context attempts are retained with their exact fixture versions: 45s and 75s timeouts without authentication; the second had zero WebSockets. They are observation setup failures, not producer failures. The successful run used the authorized control-panel login, awaited Settings owner options, then navigated normally. Credential values, cookies and auth payloads are absent from receipts.

This is authorized actual-page execution, not a synthetic helper run or a claim of `test-isolated.py` isolation. No Save, trading request, configuration/source modification, restart, provider call or index mutation occurred. Natural frames could change between measurement and screenshot. Touch, keyboard-only use, other browsers, winning/unavailable states and other viewport sizes remain unproved. Missing `thoughtDisplay` on the observed V2 page remains a separate legacy-consumer limit. The accepted full alignment and named historical gaps remain applicable; no author packet was read for this verdict.
