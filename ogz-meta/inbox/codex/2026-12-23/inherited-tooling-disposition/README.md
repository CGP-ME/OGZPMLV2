# Inherited tooling disposition — 2026-12-23

Scope: the four inherited dirty files below, pinned at Git HEAD `d1d5b201c28d93bdfb1525721e325fba33c5a4e2` on `codex/archive-legacy-env`. No production/test edits, staging, commits, runtime operations, paid model calls, or Jest execution were performed. The original four-file patch and exact base/current bytes remain retained. This is tooling disposition, **not bot acceptance**.

| Inherited delta | Disposition | Executed evidence |
| --- | --- | --- |
| `test/mercury-astra-challenger.test.js:187-194`, 10 added lines | **DELIVER the added environment assertion** through root's normal scoped delivery. It still describes current behavior. This is not a clean verdict on the entire pre-existing test file. | Actual `subscriptionEnv`, `CodexChallengerClient.generateResponseWithMetadata` with synthetic transport, and an actual isolated Node child using the client's execution options preserve HOME/CODEX_HOME/proxy/certificate context, exclude all nine tested credential/routing/injection keys, and leave the input object unchanged. |
| `test/session-router-fail-safe.test.js:418-448`, 31 added lines | **PRESERVE; update the fixture before delivery.** The intended ordering is valid, but the inherited fixture cannot reach it against current production. | The old context shape fails safely at `ctx._runtimeOperations.entries()` before promotion or hydration. With the real current Bot, StateManager, SessionRouter and REST-hydration methods, both transitions promote the destination identity before history ingress. Each native 15m working history contains 220 rows under the destination account/broker scope. Missing account identity is refused before hydration. |
| `test/trade-replay-capture-contract.test.js:158-231`, 75 added lines | **PRESERVE the scenarios; the old API assertions are OBSOLETE. Do not deliver unchanged.** | The old `captureExit` call throws; the old numeric capture return no longer matches `{ captured, failures }`; `loadReplay` now returns `{ status, data }`; `isNewCandle` does not select a closed bar; the bridge's numeric stub throws because `result.failures` is not iterable. Current native calls preserve separate post-exit candles, scope, duplicate rejection, explicit incomplete/complete counts, reload retention, and exact bundle routing. |
| `trai_brain/mercury-bridge/react-loop.js`, 14 additions/3 deletions | **PRESERVE; HOLD delivery for the two bounded parser corrections below.** | Eighteen identical synthetic response cases were run against both HEAD and the inherited candidate, using the actual source tool and current answer/panel consumers. Ordinary verdicts and transport/finalization failures retain their behavior. Two receipt-format gaps remain in the new check. |

## Two reproduced React receipt defects

Both cases use an actual successful `open_file` request on iteration 1 and a synthetic final model response on iteration 2, with `attack: true`, `maxIterations: 2`, and `maxTokens: 7750`. No provider is contacted. See `react-current-final.results.json` and the matching base receipt.

1. **Case normalization is inconsistent** (`react-loop.js:1129-1141`). The verdict regex accepts uppercase because it uses `i`, but subsequent comparisons use the captured spelling. Exact response:

   ```text
   VERDICT: CANNOT_VERIFY
   WHY THIS VERDICT: The external provider is not contacted in this fixture.
   MISSING EVIDENCE: none
   CONSENSUS_BLOCKING: yes
   ```

   Candidate result: `termination=answer_given`, `lifecycle.status=reviewer_answer_received`, `finalizationReached=true`. The same response with lowercase `cannot_verify` yields `review_receipt_incomplete`, `status=incomplete`, `finalizationReached=false`. The actual downstream parser normalizes both to `cannot_verify`; neither becomes a clean code vote. The defect is the new lifecycle/receipt classification, not a demonstrated automatic approval or trade.

2. **An empty rationale consumes the next field** (`react-loop.js:1130`). Exact response:

   ```text
   VERDICT: no_break_found
   WHY THIS VERDICT:
   MISSING EVIDENCE: none
   CONSENSUS_BLOCKING: no
   ```

   Candidate result: `termination=answer_given`, `lifecycle.status=reviewer_answer_received`, `finalizationReached=true`. The real downstream parser reports an empty `citedReasoning`. The `\s*` in the new rationale regex crosses the newline and treats the `M` in `MISSING EVIDENCE` as rationale content. Removing the empty `WHY THIS VERDICT:` line entirely correctly produces `review_receipt_incomplete`; the blank heading therefore bypasses the new requirement.

**Smallest existing-parser correction:** use the existing exported `parseAdversarialReviewAnswer(content)` for its normalized `verdict` and existing `extractField(content, 'WHY THIS VERDICT')` / `extractField(content, 'MISSING EVIDENCE')` for field contents. The parser already treats the next recognized heading as a new field and supports actual multiline field content (`adversarial-review.js:171-215,223-287`). Require nonempty extracted rationale/missing evidence and apply the existing cannot-verify/non-`none` rule to the normalized verdict. Keep the current bounded-review scope, raw answer retention, budgets, panel voting policy, and failure paths unchanged. This is a recommendation, **not an authored or verified correction**.

## Completed, incomplete and received are separate

- Proper `found_break` and `no_break_found` retain `answer_given` and `reviewer_answer_received` in both versions.
- A proper lowercase `cannot_verify` with named gaps remains an actual delivered answer, while the candidate changes its lifecycle to `incomplete`. Its panel code outcome stays `cannot_verify`.
- Missing verdict/rationale and lowercase cannot-verify-with-`none` receive the candidate's `review_receipt_incomplete` status; their original final message is retained.
- A provider failure or a tool request in the finalization slot remains incomplete and has no delivered reviewer answer. The panel remains `review_incomplete`. No extra call is made beyond the specified two-call cap.
- An early complete answer, planning/architecture synthesis, no-tools mode, non-attack mode, and unlimited attack mode were contrasted. The new check runs only for bounded tool-enabled attack/explicit-review cases (`react-loop.js:958`). Unlimited review does not acquire this lifecycle validation merely because the prompt requests those fields.
- Existing `hasReviewerAnswer` deliberately accepts a real content-only `review_receipt_incomplete` final response (`reviewer-panel.js:263-274`). `finalizeMercuryEvidenceResult` parses its explicit verdict; `panelSeatMetadata` retains its lifecycle; panel completeness counts available explicit ballots (`ask.js:780-831`, `reviewer-panel.js:86-120`). Consequently the missing-rationale/no-break response still produces a `no_break_found` ballot and `reviewComplete=true`. This behavior already exists downstream; this delta is not an end-to-end approval gate. A complete set of ballots is not complete evidence or code approval.
- The actual explicit-continuation contract was exercised too: lowercase cannot-verify has `lifecycle.status=incomplete`, while the pre-existing continuation `resolution` remains `reviewer_answer_received` because it records `answer_given` (`explicit-continuation.js:365-390`). Preserve those distinct meanings; do not silently redefine them in this repair.

## Native test reconciliation details

Subscription: production `codex-challenger.js:12-27,248-271` matches the added test. Separately, the unchanged old assertion at test line 19 expects `['mercury','astra','kimi']`; current `REVIEWER_REGISTRY` is `['mercury','astra','fable']`. That pre-existing mismatch is outside the ten-line delta. No whole-suite passing claim is made.

Router: the added assertion's production order remains at `SessionRouter.js:1780-1790` and `1908-1919`. Its old factory omits current runner-owned `_runtimeOperations`, `observationTimeframes`, broker `subscribeToTicker`, and StateManager `getBrokerOrders`. The first omission is executed as the immediate blocker; the others are source-confirmed current dependencies. The native contrast constructs the real runner, wires flat synthetic adapters, executes actual transitions and hydration through the CandleProcessor/CandleStore, and validates stock and crypto scopes. Dashboard/notification services and TRAI are disabled only in disposable fixture settings; `.start()` is never called. Existing history-completeness receipts remain honest when the synthetic broker returns fewer than the requested history rows; this was not strategy-readiness acceptance.

Replay: current entry/exit ownership is `captureEntry` → `captureExitResult` → `loadReplay(...).data`; post-exit ownership is the closed-bar producer → `TradeJournalBridge.recordClosedCandle` → `capturePostExitCandle`. Current boundary inputs are `candleClosed`, `candleRevision` and optional `lastDecisionCandle` (`ReplayClosedCandleBoundary.js:12-29`). The native contrast covers completed and forming bars, wrong scope, revisions and duplicate decision bars. Post-exit capture rejects a candle spanning the exit, rejects a different account, stores one candle as incomplete, survives actual constructor reload, rejects its duplicate, then stores the second and marks complete. The real bridge returns 1 only for the matching scope, 0 for the different account. No UI/browser or live feed assertion is made.

## Reproduction and source retention

Five final native commands (each wrapper invokes `python3 scripts/test-isolated.py` with explicitly supplied fixtures; exact expanded commands and fixture hashes are in the matching `*.command.json` files):

```sh
python3 ogz-meta/inbox/codex/2026-12-23/inherited-tooling-disposition/run.py subscription current subscription-final
python3 ogz-meta/inbox/codex/2026-12-23/inherited-tooling-disposition/run.py replay current replay-final
python3 ogz-meta/inbox/codex/2026-12-23/inherited-tooling-disposition/run.py router current router-current-final
python3 ogz-meta/inbox/codex/2026-12-23/inherited-tooling-disposition/run.py react base react-base-final
python3 ogz-meta/inbox/codex/2026-12-23/inherited-tooling-disposition/run.py react current react-current-final
```

All five exit 0 with decoded receipts, and every imported local source in the final runs matches its immutable pin. This does not mean the inherited assertions passed: several intentional contrasts reproduce obsolete calls and invalid receipt acceptance. `verification-summary.json` classifies those observations.

`source-before.json` records HEAD, branch and all four base/current hashes. `inherited.patch` SHA-256 is `db1d8b7d9dbadd73303bdf9073f92950ce19f65a7ea1637c89c019b0107ff652`. `fixtures/inherited-source.json` retains all four base/current source texts. The immutable dependency bundle has 143 files; the supplemental bundle retains 48 actual runner/autoloader imports after checking their observed hashes. Neither bundle contains operator state, learned banks or credentials. Shared concurrent root changes are qualified as pinned dependencies, not reviewed as part of this task.

The failed preliminary React runs used the wrong fixture argument name (`file` instead of the actual tool's `path`); they are retained but excluded from final evidence. The preliminary router's missing-identity contrast accidentally retained a valid configuration identity, and correctly proceeded; the final contrast removes both configuration identity and the broker identity before invoking the real path. No production failure is inferred from either fixture mistake.

No source fixes are authored here. Root owns any bounded corrections, independent recheck, atomic delivery and activation. No Jest acceptance, live model quality, paid-provider availability, broker connectivity, PM2 state, natural runtime event or customer-visible behavior was verified.
