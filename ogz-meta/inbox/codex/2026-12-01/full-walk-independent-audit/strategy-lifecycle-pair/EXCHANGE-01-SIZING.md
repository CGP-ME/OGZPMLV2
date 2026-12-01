# Shared evidence exchange 1 — normal allocation meaning

Both independent results were frozen before this exchange. A freeze SHA-256: `941dbdff40b728cdc125d4d28f2a315f63632218cbbf11f504ba4fe50f07e6d7`; B freeze SHA-256: `b30476341b2b5b7f14344a678958164e3d318a54e534ace09ee9400cca819e7d`. Selected reviewers are A and B, with one equal vote each and no final judge. This is a research-evidence interpretation, not a production review or policy authorization.

**One question:** Does the current 1% sizing base, by itself, establish a violation of Trey's normal allocation rule?

The same evidence is supplied to both reviewers:

- B's frozen report F09, lines 134–144, says an ordinary qualifying entry starts from 1% rather than a 5% normal allocation and calls this a source-supported requirement mismatch. It separately identifies the 5%-of-available-capital and 7.5%-of-equity cap interaction.
- A's frozen report's additional-policy row at line 141 identifies the cap interaction and unresolved boost eligibility without asserting that a 1% base alone violates the rule.
- In Trey's own Part A words, `ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md:52` says “Up to like 5% of the account.” His later line 94 says “idk make boosted like 7.5 and 25.” Line 34 requests dynamic entries based on confidence and previous pattern outcomes and gives a 1.5-times-normal example. Read those complete source lines and any directly relevant current authority rather than treating this excerpt as the whole rule.
- The current executor calculation and distinct denominators are in `core/OrderExecutor.js:2578-2695,3241-3375`; the configuration and hashes are in both frozen packets. Investigated source did not change between freezes. The separate boosted-cap reachability issue must not be silently merged into the narrower 1%-base claim.

Each reviewer should independently inspect this shared evidence, give their reasoning and one vote on the stated claim: **supported**, **unsupported**, or **unresolved**. Name any contrary authority or remaining gap. Preserve the frozen packet; write the response to a separate `POST-FREEZE-SIZING.md` in the reviewer's own directory. No production edits, additional diagnostic runs, external calls or new investigation lane. Do not read the other reviewer's response before submitting yours.
