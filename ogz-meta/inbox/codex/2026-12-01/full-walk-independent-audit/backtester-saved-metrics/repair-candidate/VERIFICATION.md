Saved Command Center profit-factor candidate — author verification

The private correction preserves known profit-factor meaning through production, save, saved-list display and reload. New all-winning imports remain `∞` after reload. Finite ratios and genuine finite zero remain unchanged. Unavailable inputs and legacy-null saves display `N/A` instead of a fabricated zero. This packet is author-side work based on the frozen independent export review; separate independent review and delivery remain with the parent.

Final candidate tree: `8dfb5ff70104949c5a997aea1e8483d17d1b286b`.
Base commit: `f505b4e1449d814639dd5ee04f4c91f5950db11a`.
Base tree: `23fb47b64a5cf4c17049833035de7bde7ace2601`.
Changed production path: `public/command-center.html` only.
Candidate file SHA-256: `8456ad85e095e3166079615b7858ef60492617f70fe6d42153695afb3817a2a5`.
Full scoped diff: `candidate.diff`, SHA-256 `309d9e1b5de7cd7666579c725c2ef136091f57017629c2bfda14c9efa1cc069a`.

`SOURCE.json` names the blobs and private object directory. The candidate is a real Git tree, assembled without the shared index: its changed blob, public subtree and root tree are stored only under this packet's `git-objects/`. Read it with `GIT_ALTERNATE_OBJECT_DIRECTORIES` set to that directory; unchanged entries resolve from the repository's existing base objects. There are six private objects total because the first authored version is retained. No private branch/worktree, commit or shared object-store write was created.

**Boundary and caller trace.** All candidate page line numbers below refer to `source/candidate/public/command-center.html` in this packet. The complete current base page matches the previously reviewed CSV candidate byte-for-byte; its relevant ranges were refreshed and the initially truncated display was recovered. Accepted operating hashes, including the full doctrine, Mercury guide and ignore rules, remain unchanged in `START-CUSTODY.json` and `END-CUSTODY.json`.

| Producer or consumer | Pinned evidence | Effect of this correction |
| --- | --- | --- |
| Import dispatcher and three trade-format producers | Candidate `214-218`, `343`, `386`, `404` call `buildMetrics` | Existing parsing/row mapping unchanged |
| Trade PF producer | Candidate `407-415`, `451`; base `382-386`, `422` | Finite ratio when representable; explicit unbounded only for positive gross profit with no gross loss; otherwise unavailable |
| Matrix row/best/mean PF producer | Candidate `225-278`; base `215`, `227`, `242`, `253` | Preserve numeric values, explicit unbounded and unavailable; do not insert zero for missing input or average missing data as zero |
| Existing matrix CSV producer | Base `tools/matrix-sweep.js:780-781,953-960`; base `core/BacktestRecorder.js:657-659` | Native unavailable PF can reach the page as an empty CSV field; no unbounded value is inferred from that empty field. No launcher/recorder change here |
| PF interpretation/format/color | Candidate `157-175` | Small PF-specific representation boundary; finite values use existing precision/thresholds, unbounded displays `∞`, unavailable displays `N/A` |
| Dashboard and matrix metric cards | Candidate `462-484` | Same representation rendered for best/average and regular PF |
| Matrix row and overview consumers | Candidate `489-511`, `567` | PF row and overview text retain meaning after JSON reload |
| Auto-save producer and JSON storage | Candidate `705-711`, `737-744` | Existing `saveRun` stores JSON-safe producer values into both list `pf` and the complete result; storage functions are unchanged |
| Saved-list read/render | Candidate `714-734` | Existing list reader plus PF-aware label/color at `728` |
| Saved item click/reload | Candidate `759-764` | Existing JSON restoration and render path unchanged; no hidden migration or reconstruction of old null saves |

A pinned search for `ogz-run-list` in `public`, `server`, `tools` and `core` found the writer, reader and delete path only in this page. All PF references in the page were traced before selecting the representation. `PRESERVATION.json` confirms unchanged HTML/styles outside the script and byte-identical parser, dispatcher, individual-format importers, unrelated renderers, main render, storage, list-load and file-handler functions. The patch adds no throws, generalized serialization system, configuration, layout redesign or unrelated matrix/rounding change.

**Actual verification.** The commands are retained verbatim in `run-v1/command.json` and `run-v2/command.json`; both invoked `python3 scripts/test-isolated.py --fixture <assigned fixture> -- python3 <assigned fixture>`. All fixtures are beneath this packet's `fixtures/`. The final child ran at 12:35:28 UTC on 2026-12-01 and exited zero with empty stderr. Full transport output, child output, input CSVs, produced/saved objects, saved lists and rendered HTML strings are retained.

The probe executes the exact complete inline page script in Node VM. It fires its actual DOMContentLoaded callback, dispatches a drop to the registered handler, runs the actual FileReader onload callback through a text-loading shim, then follows the real parser/producer and automatic save. A new VM instance sharing the saved storage runs the actual saved-list initialization. The registered saved-item click handler restores the saved data and calls actual `render`; the actual tab event renders the matrix leaderboard. DOM, event-node, FileReader and Map-backed localStorage substitutes are explicit browser-boundary shims, not replacements for target methods.

Final results: 24 base/candidate import flows (12 each), six legacy-save load flows, 12 before/after non-PF data comparisons and one first-version counterexample. The final receipt contains 154 successful assertions and zero unexpected errors. These assertion counts describe this bounded probe; they are not a new Jest suite or independent review tally.

| Case | Final produced/stored PF | Display before and after reload |
| --- | --- | --- |
| Eleven-close synthetic native CSV, all winning | `"unbounded"` in full result and saved-list entry | `∞` in dashboard and saved list |
| Legacy OGZPrime numeric-time mixed wins/losses | `0.5272727272727272` | `0.53` |
| Generic finite ratio, profits 12 and losses 5 | `2.4` | `2.40` |
| Generic losses only | Numeric `0` | `0.00` |
| Generic flat rows, zero profit and zero loss | `null` | `N/A` |
| Generic finite-input ratio overflow with a losing row | `null` | `N/A`, not a no-loss claim |
| TradingView all-winning rows | `"unbounded"` | `∞` |
| Matrix PFs 2 and 0.5 | Best `2`, average `1.25` | Best `2.00`, mean `1.25`, rows `2.00` / `0.50` |
| Matrix explicit Infinity and 2 | Best and average `"unbounded"` | Best/mean `∞`, rows `∞` / `2.00` |
| Matrix blank PF and 2 | Best and average `null` | Best/mean `N/A`, rows `N/A` / `2.00` |
| Matrix N/A and explicit Infinity | Best and average `null` | Best/mean `N/A`, rows `N/A` / `∞` |
| Matrix finite zero and 1.1 | Best `0`, average `0.55` | Best `0.00`, mean `0.55`, rows `0.00` / `1.10` |

The base reproduces the reported defect on the real synthetic native CSV: in-memory PF is infinity, saved PF/list PF are null, and both reloaded displays say `0.00`. That exact CSV is reused from the frozen independent export review, SHA-256 `9f9d44db2d07bb704f67aa17aa88eddfcb22fc6e6c32431d002b79d85e3973b4`. It came from the earlier isolated 240-candle native run with eleven natural full closes. This assignment performs no new native trading replay and makes no new natural-trade, strategy or provider-parity claim.

For every final input case, all produced data outside the PF/average-PF fields compares equal to base. Trade rows and all other summary fields survive save/reload unchanged. Existing saved-run deletion behavior also executes successfully in the finite control. The prior CSV's existing $44.20 rounded-row total is unchanged; no unrelated cent-rounding correction is included.

**Legacy and failed-version accounting.** The probe produces old saves with the actual base implementation, then opens those exact saved bytes in the candidate. The old all-winning trade save and matrix infinity save contain null PF values. Candidate list, main summary, matrix average and affected row display `N/A`; storage bytes remain unchanged. An old genuine numeric-zero save still displays `0.00`. The patch does not pretend to recover information already lost to JSON. It does not infer infinity from net P&L, win counts, zero average loss or incomplete old summaries. A known original CSV can be reimported for a new result, but no historical migration is performed here.

First authored tree `4680960d12dfee341c8cb161324018d7c33138ae` and its first 141-check run are retained. After that run, source inspection identified that an overflowing computed ratio with a recorded loss was normalized to `"unbounded"`. The final probe reproduces that actual first-version behavior on finite inputs `1e308` and `-1e-308`: one losing row, saved `"unbounded"`, displayed `∞`. Final source instead records unavailable for a nonrepresentable ratio when losses are present. `run-v2/artifacts/author-v1/overflow-counterexample/` preserves the contrary JSON/HTML, and `results.json` records the refinement. No command failure or contrary source result was discarded. `DECISIONS.md` records every implementation decision and this failure/correction explicitly.

**Preservation and limits.** This author wrote only the assigned packet, including private source, fixtures, outputs and six private Git objects. No host production/configuration/runtime/index edits, provider/broker calls, commits or pushes were performed. The shared HEAD advanced externally from `f505b4e1` to `71d71da31666cbb706a11bd65a3cce7791a5976a` during work; CHANGELOG and three launchers changed and the index hash consequently differs. The staged diff was empty at final check. Those external bytes were not used as review authority or execution source; the embedded page bytes and recorded input hashes remained pinned. `EXTERNAL-DRIFT.json` records metadata only; other active authors' findings and changed launcher contents were not opened. The previously frozen export packet's seal and all 129 artifacts still match.

There is no installed real browser/DOM runtime. The event/caller chain and render strings are executed, but this does not establish browser layout, genuine drag/drop/FileReader implementation, browser quota/security behavior, localStorage I/O failure handling or deployed cache activation. Existing storage wrappers still catch browser storage errors; persistence-failure policy is outside this assignment. Arbitrarily malformed CSV, huge-file performance and all numerical extremes beyond the bounded overflow check were not exhaustively tested. The native matrix source emits blank for its unavailable PF, so this change preserves that as unavailable rather than repairing upstream metric policy. Only the saved-PF representation and its page consumers are submitted for independent review.
