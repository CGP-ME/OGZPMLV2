# Bounded diagnostic execution ledger

All seven attempts executed the real retained implementation through `python3 scripts/test-isolated.py`, with each explicitly supplied fixture preserved below `fixtures/`. Each attempt directory contains the exact command, source identities, fixture identities, complete unfiltered `stdout.log` and `stderr.log`, original exit status and start/end timestamps. No attempt was overwritten or paired with revised fixture bytes. The `command.json` record precedes execution; `result.json` adds its completion and output hashes.

Every launcher process exited 0. This records that the diagnostic program completed; it is **not** a semantic pass. Individual construction/evaluation exceptions and unavailable results are captured within stdout by the fixture. No timeout, broker/provider call, real trading state, credential or learned bank was used in these isolated executions. The separate host search-scope error is disclosed in `BOUNDARY-EXPOSURES.json`; that limitation is not hidden by this diagnostic isolation statement. Fixtures contain synthetic source/data/context only, except for the exact retained script bytes in `corpus-sources-v1.json`.

No implementation method was replaced with a mock/stub. The metadata's `stubs: []` has that narrow meaning. The native reference fixture deliberately bypasses construction and invokes real prototype leaf methods with an empty ATR receiver and a synthetic session configuration. Runtime probes supply synthetic host metadata, candles, source and temporary fixture paths. Parity comparison probes supply synthetic expected/actual events; they do not invent broker fills. Importer probes create files only inside the disposable isolation snapshot and exercise actual child CLI commands there. These are injected inputs/interfaces and are not evidence of full host configuration, registration or runtime lifecycle.

## Attempt interpretation and corrections

| Attempt | Purpose and evidence | Exact qualification |
|---|---|---|
| `diagnostic-semantics-v1` | Initial bounded parser/runtime/TA/bridge/session/import/cache/parity cases, including a stream crossing 500 bars. | Per-case errors are observations. Three expected runtime-unavailable lines appear in stderr after the isolation notice. Version-dependent assumptions were subsequently checked against primary documentation; no EMA seed verdict is inferred. |
| `diagnostic-corpus-v1` | First 520-bar attempt over all 24 retained corpus programs plus the flagship and semantics probe. | Fixture mistake: called `Scanner.assertImportable` statically, producing `TypeError: Scanner.assertImportable is not a function`. Scanner results from this attempt are invalid. Runtime construction/evaluation remains separately recorded. The unavailable counter also used the wrong field; see V3. Preserved unchanged. |
| `diagnostic-corpus-v2` | Corrected scanner instantiation to `new Scanner().assertImportable`. | Availability counter used `result?.unavailable`, while the actual result uses `status: 'unavailable'` / `code: 'strategy_unavailable'`. A zero counter cannot establish zero unavailable evaluations. Its stderr contains only the isolation notice, which is separate evidence. Preserved unchanged. |
| `diagnostic-corpus-v3` | Corrected availability recording with explicit status/code checks, return-status counts and `runtime.unavailableRecords.length`. | Authoritative bounded corpus run for the coverage table. Two corpus constructions refuse; two first-bar evaluations fail; 20 finish 520 bars with no recorded unavailable returns/records. Null internal numeric fields remain a separate semantic concern. No TradingView execution oracle or optional-input-branch sweep. |
| `diagnostic-semantics-v2` | Additional scoped/function/version/argument/time/failure cases and generated-module history/cache checks. | Does not replace V1. Explicit current-value undefined is distinguished from JSON-null serialization; actual full signal objects preserve `overrideLevels`. A source-comment URL scanner case is a counterexample, not a finding of refusal. |
| `diagnostic-capability-v1` | Accepted script obtains a host Function constructor through a string and evaluates only `6 * 7`. | Harmless constant arithmetic only. No environment, process, filesystem, network, secret, credential or trading-state access. Establishes capability leakage in the optional interpreter; no public intake route was found. |
| `diagnostic-native-reference-v1` | Real native ATR method compared with actual Pine TA; real native session method checked against Node's New York timezone on two boundary dates. | Synthetic receiver, no constructor/config/provider setup. Supports only the named leaf-method behavior; not a full native strategy backtest or a claim about currently active runtime settings. |

All three corpus revisions record a direction row field named `exitContractOverrides`, but the actual signal uses `overrideLevels`. That recorded field therefore cannot establish the presence or absence of exit levels. No exit-level finding uses it; targeted semantics receipts contain the actual full return object. Corpus event counts are emitted directions, not filled trades, profitable trades or a compatibility percentage.

The copied source fixture has SHA-256 `68f4bcb94b4deeb95a7cc18c861ab4911aecf712058e6dbdce7461438511c410`. It exists because the isolated source snapshot does not include `.pine` extensions by default. Each retained source's individual identity is in the fixture and read manifest. All corpus revisions use the identical source fixture. The synthetic stream has deterministic long-form numeric OHLCV and an explicit symbol/timeframe/tick; no market dataset was opened.

## Immutable attempt identities

### diagnostic-semantics-v1

Started `2026-12-01T17:56:32.489395+00:00`; ended `2026-12-01T17:56:34.553648+00:00`; original exit `0`; HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`. Exact invocation: `diagnostic-semantics-v1/command.json`. Raw outputs and complete source pins: `diagnostic-semantics-v1/result.json`.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `semantics-v1.cjs` | 7454 | `a5406b497ac50746886ca4d5522c68841ca3daf8229fe9c2945be2b1f3bc138a` |
| `diagnostic-semantics-v1/stdout.log` | 63231 | `cde4a36ea459450b5438f83b7feee386f404a90c2eb3ed453a7c5ba71462081f` |
| `diagnostic-semantics-v1/stderr.log` | 494 | `5cb3a191242b7257f1357284476e025d5021304e70c98e4cc2f2c281b9332e0e` |

### diagnostic-corpus-v1

Started `2026-12-01T18:02:58.100178+00:00`; ended `2026-12-01T18:03:04.911630+00:00`; original exit `0`; HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`. Exact invocation: `diagnostic-corpus-v1/command.json`. Raw outputs and complete source pins: `diagnostic-corpus-v1/result.json`.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `corpus-v1.cjs` | 2616 | `fdf789e388383b737142c31ab7ebb0db0a4d6b688ff52b940a669ea3d5c54a16` |
| `corpus-sources-v1.json` | 135836 | `68f4bcb94b4deeb95a7cc18c861ab4911aecf712058e6dbdce7461438511c410` |
| `diagnostic-corpus-v1/stdout.log` | 79693 | `6e77fa33b3e02f722f73c4ad167ec01adaee72a9b65858066283ab9129a5009f` |
| `diagnostic-corpus-v1/stderr.log` | 94 | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |

### diagnostic-corpus-v2

Started `2026-12-01T18:03:49.334717+00:00`; ended `2026-12-01T18:03:56.382666+00:00`; original exit `0`; HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`. Exact invocation: `diagnostic-corpus-v2/command.json`. Raw outputs and complete source pins: `diagnostic-corpus-v2/result.json`.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `corpus-v2.cjs` | 2622 | `38bb57e824941f9cab779c034c022f2ce7f16aa78de710e039fedb22d7be9007` |
| `corpus-sources-v1.json` | 135836 | `68f4bcb94b4deeb95a7cc18c861ab4911aecf712058e6dbdce7461438511c410` |
| `diagnostic-corpus-v2/stdout.log` | 93106 | `7a355ff469f13ce8108a65c0adc65f28fa7bba4fa1ea40f85242098d6e3030ae` |
| `diagnostic-corpus-v2/stderr.log` | 94 | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |

### diagnostic-corpus-v3

Started `2026-12-01T18:06:42.650263+00:00`; ended `2026-12-01T18:06:49.194707+00:00`; original exit `0`; HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`. Exact invocation: `diagnostic-corpus-v3/command.json`. Raw outputs and complete source pins: `diagnostic-corpus-v3/result.json`.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `corpus-v3.cjs` | 2942 | `0e1299de353382475a7952d9fcc733f12250752e3ce22cc8e85b854832d91d48` |
| `corpus-sources-v1.json` | 135836 | `68f4bcb94b4deeb95a7cc18c861ab4911aecf712058e6dbdce7461438511c410` |
| `diagnostic-corpus-v3/stdout.log` | 94646 | `65e53c04b691366ec88f352410572a2112eef4a4cf5428e77df32d1d03d3e852` |
| `diagnostic-corpus-v3/stderr.log` | 94 | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |

### diagnostic-semantics-v2

Started `2026-12-01T18:06:43.890398+00:00`; ended `2026-12-01T18:06:45.608550+00:00`; original exit `0`; HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`. Exact invocation: `diagnostic-semantics-v2/command.json`. Raw outputs and complete source pins: `diagnostic-semantics-v2/result.json`.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `semantics-v2.cjs` | 6067 | `b562038c68437f8847f5186302b57edfa207f13e7f56935980839cd962110a97` |
| `diagnostic-semantics-v2/stdout.log` | 14363 | `a93ae40df68ee89f51a978b8ac901f568ea09622c47c41dc8d2ebe74cba6fc7a` |
| `diagnostic-semantics-v2/stderr.log` | 94 | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |

### diagnostic-capability-v1

Started `2026-12-01T18:08:35.629918+00:00`; ended `2026-12-01T18:08:36.533449+00:00`; original exit `0`; HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`. Exact invocation: `diagnostic-capability-v1/command.json`. Raw outputs and complete source pins: `diagnostic-capability-v1/result.json`.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `capability-v1.cjs` | 962 | `248113b61237b494246a307bbe21b7d745c14050f9546edd4813d910c434a710` |
| `diagnostic-capability-v1/stdout.log` | 982 | `1f36365af4adde4f51f9344128fde8e350f9e4df6a052fd069cce546079dc38c` |
| `diagnostic-capability-v1/stderr.log` | 94 | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |

### diagnostic-native-reference-v1

Started `2026-12-01T18:10:47.792855+00:00`; ended `2026-12-01T18:10:48.605657+00:00`; original exit `0`; HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`. Exact invocation: `diagnostic-native-reference-v1/command.json`. Raw outputs and complete source pins: `diagnostic-native-reference-v1/result.json`.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `native-reference-v1.cjs` | 1242 | `99672cbe50d18c422e55248f993bfcd67b724bbe081ac15664da5ebe919ea9e0` |
| `diagnostic-native-reference-v1/stdout.log` | 1160 | `f965358b25231ea1d1e0da02a4ab464de1283a073285ce97e54300482044e165` |
| `diagnostic-native-reference-v1/stderr.log` | 94 | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |

## Source identity and preservation

The per-attempt source map includes every Pine JavaScript source/test, the generated module, shared IndicatorCalculator/CandleHelper/TraceSpine/ConfigLoader and isolation launcher. The native leaf fixture additionally prints its own native module SHA-256. Final integrity verification rehashes every fixture and raw output against its original receipt, and checks all actual-read/probe source identities plus eligible current source paths from the saved search for drift. Accidentally included historical result/proof/restore paths are explicitly excluded from further reads, as recorded in `BOUNDARY-EXPOSURES.json`. See `INTEGRITY-CHECK.json` and `CUSTODY-COMPARISON.json`. No later correction edits any fixture, command receipt, result receipt or raw diagnostic output.
