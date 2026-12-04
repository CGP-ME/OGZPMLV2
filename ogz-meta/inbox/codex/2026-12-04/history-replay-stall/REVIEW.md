# Independent historical insertion review

No introduced correctness blocker was established for candidate tree `cc046c3facb358cbb9165eb107d51bc231b0eb1e` against base `24eb48af58904dc94873a555846348887c095e31`. The narrower insertion path preserves the existing chronological calculation and checkpoint owners for its eligible case. This is a bounded source and saved-evidence conclusion; production liveness after activation remains unproved here.

The independent source conclusion was sent to the parent before reading the author's profile/parity results or fixtures. Review used the pinned Git versions, not the unrelated working changes. The only production delta is `core/indicators/IndicatorEngine.js`. The superseded `d95497d...` candidate and `private/after-profile.log` are not the reviewed final result. At the final check, HEAD remained the base on `codex/archive-legacy-env`; the authorized engine delta was staged by the parent and 20 inherited tracked modifications remained. This reviewer changed no production, config, state, index or runtime files and ran no test, replay or provider request.

The relevant production path and ownership are:

- [run-empire-v2.js](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1864) normalizes and sorts native REST history, then synchronously publishes its candles through CandleProcessor (1864–1913). [CandleProcessor](/opt/ogzprime/OGZPMLV2/core/CandleProcessor.js:435) supplies fresh OHLCV objects to root/frame engines on both revision and insertion paths (435–580). Native ingress can already have supplied the latest candle before this history.
- [IndicatorEngine](/opt/ogzprime/OGZPMLV2/core/indicators/IndicatorEngine.js:239) admits the new path only for a missing timestamp between the immediately preceding retained candle and the latest candle, with no previous chunk and current length below `maxCandles` (239–252). Restoring the pre-latest checkpoint restores the prefix's accumulators, candles and series; removing the current chunk's latest member and appending the missing/latest pair applies that suffix in chronological order.
- `_appendForwardCandle` (264–279) captures the pre-application checkpoint for each append. If original chunk length is N, the pop and two appends produce N+1, which is at most the existing limit. Neither append rotates chunks in this guarded case. The second append therefore regenerates the correct checkpoint for a later latest-candle revision. The current chunk's prefix checkpoint remains owned by the existing path. Checkpoint copy/restore (1574–1620) preserves mutable accumulator state and excludes the separately owned chunk/checkpoint containers.
- Existing owners still handle latest revisions (216–221), changed retained candles (225–236), other missing insertions (254–257), retained chunk rebuilding (290–325), and settings changes (194–206). The new path neither changes indicator formulas nor adds a configuration value, throw or production wrapper.
- [TradingLoop](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1018) takes the frame history and indicator snapshot (1018–1043), then passes them into strategy evaluation (1361–1381). Incorrect checkpoint state could therefore change entry decisions; the inspected eligible transition did not establish such a regression.

Line references above identify the final candidate, including unchanged consumer blobs, rather than asserting that all shared working files are pristine.

**Remaining reachable exposure, inherited rather than introduced:** if two distinct later native bars already exist when an older ascending REST prefix arrives, that prefix does not satisfy the immediately-before-latest condition. It continues through synchronous full replay. Full current chunks and multi-chunk histories also use the existing replay owner. Repeated work in those cases can still delay data handling and other event-loop callbacks; this change does not establish universal removal of hydration stalls. The final guard deliberately keeps retained-history ownership with that existing path.

**Saved author evidence checked after the source conclusion:** both profile payloads exactly match their retained raw-log markers, and their recorded raw hashes match the files. Their runner and CandleProcessor hashes match both pinned trees; their engine hashes match the respective base/final blobs. The final after receipt names `private/after-profile-final.log`.

| Measured hydration interval | Base | Final candidate |
| --- | ---: | ---: |
| Candle applications | 31,375 | 499 |
| Full retained-history replays | 249 | 0 |
| Checkpoint captures | 31,873 | 499 |
| Elapsed milliseconds | 13,330.09223 | 851.716402 |

This fixture feeds one latest native candle first, then invokes the actual hydration methods and CandleProcessor for one synthetic TSLA 15m frame with 250 bars. The final snapshots are exactly equal, with SHA-256 `ae5a2b0234476cd2ab9827435bdfea27629b881fee5fb5ac5e7d998ac5193e68`. Counts and timings cover the instrumented hydration interval after initial seeding. The fixture stubs the broker and bot surroundings and instruments method counts/timing; these measurements are not an all-frame production latency guarantee.

The parity raw payload exactly matches `parity.json` apart from its added custody fields. Its fixture verifies the supplied engine hashes before compiling them, then compares `state`, `candles`, `series`, both chunks, all three retained checkpoints, and `getSnapshot()` after each event (fixture lines 34–47). The four finite cases total 332 events:

| Case | Events | Chunk capacity |
| --- | ---: | ---: |
| Latest first, complete history, later/latest/historical revisions | 256 | 2,000 |
| Middle gaps with multiple later bars | 27 | 2,000 |
| Chunk boundary and two-chunk retention | 30 | 8 |
| Insertion before latest at exact capacity | 19 | 8 |

All named per-event comparisons completed according to the retained output. This does not assert equality of every unlisted private field for every possible input. Both fixtures fix the clock and use synthetic data. Settings hot reload, an all-frame live hydration, watchdog/heartbeat behavior, order execution and profitability are not established by these results. No new runtime acceptance is given by this review.

The parity comparison uses exact supplied engine blobs with the same isolated working dependencies, not two complete pristine Git trees. Its recorded ConfigLoader/settings/internals hashes match the current inherited working files. The profile records three source hashes, not a complete dependency manifest. These boundaries remain part of the evidence.

**SHA-256 custody checked:**

| Artifact | SHA-256 |
| --- | --- |
| Base engine blob | `1d144ca06465809b222295d2fa7239f85442fbbdced854f9b2e4c57106392bf9` |
| Final candidate engine blob | `8bb8bd856fb96ea87bf3f0b350d2803c4d9db815d13870c1823b9c47418ed340` |
| `candidate.json` | `4c5e3b470f98815bea57c13257185b4fd0f82e968ac0db029943ee52c8517a14` |
| `candidate.patch` | `c244134d047ce81d3a68dc17e9471e0b7e295e2caaf1ded50a125aad5331f5aa` |
| `before-profile.json` | `174dda735b5062e1967e1326680a630445793812202a28bcf3954f6ef16fae88` |
| `after-profile.json` | `4d560d4321e78941d2892941629c0e7e7ad05d3d5af5c592cdb3d874dddef684` |
| `parity.json` | `9678ed20e52da81f804b2f5c4b91605f12bf3b06ca8cd718921bbd3520a49deb` |
| `fixtures/profile.cjs` | `05034dcbd92a007bfd425ac9af231d626a9f3634f6bd623bd6f87bd06fcb4f64` |
| `fixtures/parity.cjs` | `b680fae83a2ee5b839010e7a3ae24d5faee8b026f688703aae4805eccb0ff604` |
| `private/before-profile-02.log` | `a6c8644d93f2e5337e2b4379232ba13747db170242cfd57e062f06aab6860c12` |
| `private/after-profile-final.log` | `4b23ea239380222fae77b60cca61f34b7ab40b3228d3e55751504456ffe6641b` |
| `private/parity.log` | `e6169bd088aae2933557843cb4a3bdce2fe03529604e54e6cac95600fc4f1307` |

Raw logs remain private. The only publication file produced by this reviewer is this `REVIEW.md`; source delivery and separate runtime activation remain with the parent.
