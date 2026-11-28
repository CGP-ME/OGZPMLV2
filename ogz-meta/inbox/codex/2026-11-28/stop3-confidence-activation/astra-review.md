# Independent Astra review of the approved paper activation

Date: 2026-11-28. Reviewer: `/root/astra_native_review`, the existing fully aligned independent Astra reviewer. This is an activation-evidence review, not a new code review or a Mercury verdict.

## Scope and source identity

The single question was what the activation receipts establish about loading the repaired receipt writer without losing the saved position. The reviewer inspected source, the curated observations, the exact decision-file window and private before/after state. It performed read-only inspection only: no imports, probes, provider calls, edits, orders or runtime operations.

The completed alignment record is retained in [the earlier review](../native-account-recovery/astra-review.md), SHA256 `d901a5f4c8df11d39b2bff565663e666595ae89c6b973a1b277825163e706faa`. The 76-file guidance manifest remained unchanged at `1cdd365dc48b31950152a96af3d57955049ad0b9652c66cd29708a683d7c4f8c` before this assignment. Inherited context alone was not used as alignment proof.

The final [runtime receipt](runtime-receipt.json) has SHA256 `fbde5011f2c3af69c1569aacffed1d4a121beaab73dc49036a63460b85ced179`. It records the fixed observation ending `2026-11-28T19:37:45.336011+00:00`. Its decision-file byte window is independently reproducible: bytes `16540146..16627717` (exclusive end), SHA256 `47f6fe11346eb923d8a434cc41369d990335beae4a7bd560a4bc105e8c888865`.

## Findings

- Only the authorized bot restarted. The successful command completed at 19:31:48.655 UTC. Bot PID changed from 3364704 to 3509128 with one restart; the other three PIDs and restart counts remained unchanged.
- All 58 working-source hashes match preflight. Working TradingLoop SHA256 `50945ec1281fbb9a436c11c99056d5d3095e3e788caa8983123759ee0829b577` matches the already-verified isolated working-source run. Committed TradingLoop separately matches reviewed candidate SHA256 `b8830ef91dfe83374f2bb721b816925dcea1b00c4c20248e276e6c9019b9818a`. The ecosystem starts this checkout's runner, which imports TradingLoop. This supports loading the repaired working file with the preserved inherited edits; it is not an in-memory module-hash measurement.
- The reviewer compared the complete saved position beyond the observer's selected-field list. Its identity and all fields are unchanged except four normal market marks: lowest price, maximum adverse/favorable excursion and maximum profit. Direction, quantity, entry data, account scope, exit policy and existing decision ledger match. The full closed-trade collection and symbol-halt records also match exactly.
- The saved traces reproduce 1,708 received native candle events, 244 per each of seven frames, plus the canonical configuration fingerprint, dashboard reconnection and watchdog startup. Event counts do not mean newly completed candles.
- The exact decision window contains 29 paper HOLD records: seven trading-loop records and 22 exit-only observations, spanning 19:32:10.336 through 19:37:40.315 UTC. It contains zero candidates. Zero mismatches in an empty comparison does not verify the changed candidate fields.
- The pre-activation context's prefix hash, 25 candidate-bearing records and latest listed evaluation times independently match the source. Their timing is context for natural observation, not a guarantee of another signal.

## Review corrections and outcome

Two wording corrections were resolved: startup matches are described as standalone words, because substring searches also find harmless module names; the one WebSocket-close stderr message has no PID and is therefore not assigned to the old process. The new process's dashboard connection is separately evidenced. The reviewer verified that restoring only the previous wording reproduces the prior receipt hash, establishing that no numeric evidence or byte window changed during these corrections.

Final conclusion: **the authorized restart, source loading and saved-position preservation are supported; fresh live candidate-confidence verification remains pending.** No material activation defect or further documentation correction was identified. No new mechanism or forced trade is called for by this evidence. A natural post-restart candidate must still show original base, adjusted confidence and selection score separately; unequal original and adjusted values would distinguish the repaired behavior directly. Entry fills, profitability, the remaining Stop 3 rules and Mercury completeness are separate.

Raw state, logs and process environment were not published. This record summarizes the complete review and its final hash-qualified addendum.
