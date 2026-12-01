# Pre-freeze method correction and historical exposure

Trey's method correction arrived from the parent after the source/fixture pass and draft report, before any freeze or peer comparison. It requires mandatory operating rules to be separated from unverified architecture descriptions. No additional architecture diagram, old technical narrative, prior finding, peer report or historical operating guide was opened after that correction. There was no repeated full audit, production change or new policy.

The four supplemental documents below were read in full during alignment, before topic release and before application investigation. Their original read receipt remains in ALIGNMENT.md. This exposure is not being retroactively removed or described as source-only research from an unexposed starting point.

| Historical document | Lines | Inclusive reads | SHA-256 |
|---|---:|---|---|
| `ogz-meta/ledger/ogzprime-architecture.mermaid` | 175 | 1–175 | `14f2eba5e629a9b3087953ca11bc4d6b2054787dbd0c11ebd4113c90425e4bcf` |
| `ogz-meta/ledger/ogzprime-broker-chain.mermaid` | 87 | 1–87 | `f938c8f583e66dc2f4544e4831d937545b022e464d785d3af5a5fdb8b64a0c05` |
| `ogz-meta/ledger/ogzprime-data-structures.mermaid` | 89 | 1–89 | `02d34580b8d52a50bd2070f0d9b66161fbd69853d771b6eb897923d6d962e838` |
| `ogz-meta/BACKTEST-OPS.md` | 434 | 1–220, 221–434 | `0368cc89e522c01bea0d8d9bc616ca9426899bc481ccd4cd1529861b0bfc9d4a` |

Other mandatory alignment reads contained technical architecture or historical implementation narratives: both OGZ-MASTER-ALIGNMENT documents, OGZ-DIGEST-2026-05-19-VERIFIED, root CLAUDE/claude files, 04_guardrails-and-rules, 05_landmines-and-gotchas, claudito_context, GRAND-SCHEME, MASTER-ROLLOUT, recent-changes, the three specifically required historical sessions, and the non-user-authored Part B of the walk transcript. Exported archive reads included architecture-asset-bank-isolation, architecture-invariants, architecture-notes, grand-scheme-vision and project-single-symbol-guardrails. The archive memory index and feedback documents also contain historical anecdotes. Exact ranges/hashes and all archive members are preserved in the complete alignment receipt; no member is silently omitted here.

These documents exposed names and expected topology: broker/runner/state boundaries, singleton ownership, pattern-bank separation, historical dashboard paths, old module chains and backtest behavior. That can have framed the search-coverage checklist, so this report does not claim freedom from historical framing. The assigned current topic and directly attributable Trey instructions independently required those same broad areas. Module paths and call chains used in findings were located/read in the current tree, not accepted because a diagram drew them. Old Kraken-specific/one-minute/single-book/legacy-runner diagrams did not establish current behavior. Their claims are unverified historical descriptions.

The implementation conclusions in REPORT.md do not depend on those historical descriptions:

- R01 follows current runner shutdown/fatal handlers, SingletonLock, daemon and launch sources plus current user crash/intentional-stop intent.
- R02 follows current startup ordering, SessionRouter/TransitionStore and synthetic C2/C3/C4 receipts.
- R03 follows current saved-order account/mode routing, entry/exit consumers and C10's explicitly bounded completion-dispatch receipt.
- R04–R06 follow current TTP/OrderRouter/adapters and C5–C8.
- R07 compares current source/C1 with Trey's attributable 30/15/5-minute requirement in Part A, not a diagram or Part B note.
- R08 follows current protective price producers and simulation/fill consumers; it is source-only.
- R09 compares complete current reporter/tracker owners and bounded entry paths with Trey's attributable later 50%-daily-loss correction in Part A. No historical operations guide supplies that policy.
- R10 follows current loaded templates, Socket, complete relay message handler, bot handlers and legacy control callers.
- R11 follows current status/UI owners and C9.
- R12 follows current broker-failure event producers, callers, notification routes and reporter contract.
- Positive/uncertain durability, pattern handoff, webhook, recording and identity assessments cite current source and explicitly limit execution proof.

No report conclusion is supported solely by the three diagrams, BACKTEST-OPS, an archived architecture note or an old finding. The five bank categories, paper-on-boot, singleton requirement, loss exception and session timing are attributed to current/direct Trey instructions. Mandatory operating rules govern agent conduct; they are not implementation evidence. The parent received this disclosure before freeze. Peer/prior finding comparison remained prohibited and was not performed.
