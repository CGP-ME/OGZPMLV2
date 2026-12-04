# Independent Astra review — entry capacity ownership

Reviewer: `/root/astra_backtest_commands`, gpt-6-astra/max, with accepted complete alignment and fresh identity reconciliation. Completed 2026-12-04 under Trey's clean-Astra Mercury exception. No paid provider call.

Reviewed base `c2c687267ce8420988417770ffe4be310da1e4af`; final source candidate `891e0d462b63129d2511d2915f7868763f8d00c8`. The reviewer investigated the single behavior of entry-capacity ownership across request, broker order and position. The final source conclusion was frozen before reading the final author results.

**Source outcome:** no introduced capacity blocker established in the scoped candidate. Request acquisition happens before the first await at candidate `core/OrderExecutor.js:3028–3038`. Duplicate refusal precedes acquisition and cannot release another request's reservation. Subsequent returns and exceptions cross the `finally` at `:3915–3916`. Submission is awaited at `:3828`; completion uses `return await` at `:3832`, so cleanup follows accounting. Exits neither acquire nor delete entry reservations. The source derives occupied assets from existing active positions, unsettled entry orders and current requests; the loop and config descriptor share that meaning. No `_executeTrade` references remain in the pinned core, scripts, tests or runner source.

The inherited forwarding-method proposal was replaced with direct ownership in the existing `executeTrade` method. The reviewer compared the final candidate with the preceding reviewed version using a whitespace-ignored diff and found the inlining preserves reservation lifetime. Most lines in the ordinary diff are indentation around that lifetime; they are not additional behavioral changes.

**Evidence reconciliation:** independently checked both before observations and all 23 observation records in each repaired run, including complete receipt arrays, source identities, completion markers and log hashes. Both before cases admit four unresolved assets with maximum three. The repaired working source and exact candidate with committed dependencies agree on all capacity observations. The reviewer independently recomputed the occupied assets from all 21 state-bearing records per repaired run; every reported set matches. The candidate's three production sources match the pinned tree, and all 16 restored dependency sources match the base.

The observations cover refusal of an extra unresolved asset, reconstruction by a fresh executor, incremental entry fills, cancellation acknowledgment, terminal cancellations with and without fills, partial/full exits, settled records retained for undelivered receipts, rejection, unavailable evidence, overlapping requests and reservation release after declined gates. Actual TradingLoop `_entryRiskGates` evidence is included; full strategy/autopsy/dashboard delivery is not.

**Qualification retained:** both repaired logs contain four `TradeLogger error: this.ctx.logTrade is not a function` messages at lines 157, 195, 344 and 374. The fixture omits that runner callback. The messages follow the observed local fill accounting and do not contradict the capacity transitions; successful trade-log delivery remains unproved. `REPORT.md` records this alongside absent journal transport. No production logger change is part of this repair.

**Other limits:** synthetic broker transport and explicit pre-order gate collaborators; fresh executor rather than process restart; no arbitrary event ordering, malformed historical state, multiprocess coordination, live-broker or runtime acceptance. The before run uses the recorded inherited variant, not a claimed clean-base comparison. The reviewer performed no writes, probe executions, provider calls or runtime operations.

Verified SHA-256 identities:

| Artifact | SHA-256 |
| --- | --- |
| Candidate `core/OrderExecutor.js` | `0e53077a404db6d0d28675b526ce0c9a362678463e87e731a7f8e8e28bce32dd` |
| Candidate `core/TradingLoop.js` | `889793f7c446e201ba0fab66ae879d28871f71b047ce56905573d03466852105` |
| Candidate `foundation/ConfigLoader.js` | `455e9b32e0e7d9f047887e3da23c7fa5602c330505a6d66fee52f24ccf481a8f` |
| `fixtures/verify.cjs` | `3ed328899e6c977640fdbda905e82f0d435408c436810c32cdac74f8a87a47d9` |
| `fixtures/sources.json` | `d3d11553677fe8c7bf648b13ab8bd9efc29175d430aad3147a925540288fecec` |
| `RESULTS.json` | `3b56f1de1613824f45d4a7790b5335ad5fbee4e6bfa88ef93339305cf40c3c17` |
| Before final log | `2ca7a031549c35230d838927a822bf8aaae60187dab98be20416117bcf461e5c` |
| Working final log | `007b87f9211662b5d53ac2a4ad40fb693cb9935998129898dfa0b7fb4320d392` |
| Candidate final log | `a6e14a91e46080b68cad62313141f2f0adbba21b44e7aa4153f314164bdc1837` |
