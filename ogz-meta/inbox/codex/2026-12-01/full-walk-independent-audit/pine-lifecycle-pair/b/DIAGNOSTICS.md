# Immutable diagnostic attempts

Every execution below used `scripts/test-isolated.py`. No trading module was imported on the host. Fixture revisions have distinct filenames; logs and original exit codes are not replaced. All raw stdout/stderr for these eight attempts were read. Every receipt contains the full command, fixture SHA-256, relevant current source identities, HEAD, timestamps and output hashes.

Version annotations in follow-up fixtures identify the semantic rule being checked. No synthetic fixture was compiled or executed on TradingView; the annotations do not prove that every diagnostic envelope meets all TradingView whole-script admission requirements. The observations concern the accepted local interpreter and the cited individual language operations.

Synthetic OHLCV, source snippets and host-context objects are explicit inputs, not mocked trading implementations. No broker/provider/network/PM2/state/journal/bank/credential call occurred. `stubs: []` means no interpreter/TA/bridge method was substituted. The v2 retained-suite bootstrap is a source-mount restoration and is disclosed separately.

## runtime-v1

46 exploratory observations against real interpreter/library/comparator methods. Several snippets omit a version/header and are mechanism probes, not valid complete-Pine oracle scripts. Important language/order differences were repeated with explicit v5/v6 headers in versioned-v2. The same-array history alias observation is retained as a non-finding.

Started `2026-12-01T17:58:29.927596+00:00`; finished `2026-12-01T17:58:30.967507+00:00`; original exit status **0**. Source HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/runtime-probes-v1.js -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/runtime-probes-v1.js
```

| Preserved artifact | Bytes | Lines | SHA-256 |
|---|---:|---:|---|
| `runtime-v1.stdout.log` | 28791 | 46 | `bf97de15cb44cadd4aeaacae8e77f70053902da3b6806660f9ba3e625762c9eb` |
| `runtime-v1.stderr.log` | 650 | 5 | `28465e410eb515acebb6ef5daec4b640d52717996ec0b7665f39a72a5bdb149b` |

Exact fixture identities:

- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/runtime-probes-v1.js` — `fb9703898248d1310f2f0b29adefacd3a149ca87b706f7f62ed863924c4363f8`

Receipt: `diagnostics/runtime-v1.receipt.json`. It records 18 source identities available to that attempt.

## corpus-v1

26 exact public Pine sources (24 corpus, raw SMS, TV probe), plus a require attempt of generated SMS. Accepted sources run until first failure or 550 synthetic bars; defaults only. No external outputs, real market data or execution fills. Twenty corpus files finish 550 bars, two fail on bar zero, two refuse at construction.

Started `2026-12-01T18:04:05.008278+00:00`; finished `2026-12-01T18:04:12.651203+00:00`; original exit status **0**. Source HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/corpus-probe-v1.js --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/corpus-source-v1.json -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/corpus-probe-v1.js
```

| Preserved artifact | Bytes | Lines | SHA-256 |
|---|---:|---:|---|
| `corpus-v1.stdout.log` | 36020 | 28 | `b94dcf2ec825534e3c16a24e8e0ecb27b303e7f404e089a8413edc8761d79a4b` |
| `corpus-v1.stderr.log` | 94 | 1 | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |

Exact fixture identities:

- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/corpus-probe-v1.js` — `6145ddaa7c2198b26f488724de051e6616877f31ca9662d9ee4596cf22234fdf`
- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/corpus-source-v1.json` — `68f4bcb94b4deeb95a7cc18c861ab4911aecf712058e6dbdce7461438511c410`

Receipt: `diagnostics/corpus-v1.receipt.json`. It records 61 source identities available to that attempt.

## import-v1

Eight import observations. The real CLI writes generated modules only inside the disposable snapshot. Synthetic temporary names/source exercise invalid syntax, unsupported request, scanner refusal, a quote in a basename, repeated basename replacement, warm-up, missing context and shared module state. Host production files were not written.

Started `2026-12-01T18:06:39.105313+00:00`; finished `2026-12-01T18:06:42.071079+00:00`; original exit status **0**. Source HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/import-probe-v1.js -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/import-probe-v1.js
```

| Preserved artifact | Bytes | Lines | SHA-256 |
|---|---:|---:|---|
| `import-v1.stdout.log` | 10229 | 8 | `d7a3c679c0773ecbbd979bbd6453ecd7aff73fbaa7bcb75f977e24f2f1677237` |
| `import-v1.stderr.log` | 215 | 2 | `d82509f9f3954cb71af671dde7e4105538b3d178b04aeaf8822dcdbfe69e3234` |

Exact fixture identities:

- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/import-probe-v1.js` — `2e06d263205808e05528257e1f68c3db8d6ec33fb52c624ab4dd4e6de8660000`

Receipt: `diagnostics/import-v1.receipt.json`. It records 62 source identities available to that attempt.

## existing-pine-tests-v1

Original retained-suite attempt. Exit 1: 12 suites pass, one catalog suite skips, one parity suite fails because the source snapshot excludes public .pine and root pinescript files. This is a diagnostic fixture-availability failure, not an interpreter defect. 111 tests pass, one skips, one fails. The complete original output is retained.

Started `2026-12-01T18:06:55.484354+00:00`; finished `2026-12-01T18:07:03.136218+00:00`; original exit status **1**. Source HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/runtime-probes-v1.js -- node node_modules/jest/bin/jest.js pine-transpiler/__tests__ --runInBand
```

| Preserved artifact | Bytes | Lines | SHA-256 |
|---|---:|---:|---|
| `existing-pine-tests-v1.stdout.log` | 0 | 0 | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `existing-pine-tests-v1.stderr.log` | 2149 | 44 | `edb7513691067bf5bc7012f5ccc377399669fb6448743a59a44456ba6890ae8d` |

Exact fixture identities:

- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/runtime-probes-v1.js` — `fb9703898248d1310f2f0b29adefacd3a149ca87b706f7f62ed863924c4363f8`

Receipt: `diagnostics/existing-pine-tests-v1.receipt.json`. It records 62 source identities available to that attempt.

## existing-pine-tests-v2

Revision uses a separately saved bootstrap to materialize exactly the 26 SHA-pinned public source texts from corpus-source-v1.json inside the disposable snapshot, then runs the original test files. No JavaScript implementation or test expectations are replaced. All 14 suites and 136 tests pass. The catalog is construction-only and does not certify script execution.

Started `2026-12-01T18:07:56.270343+00:00`; finished `2026-12-01T18:08:03.381533+00:00`; original exit status **0**. Source HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/existing-tests-bootstrap-v2.js --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/corpus-source-v1.json -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/existing-tests-bootstrap-v2.js
```

| Preserved artifact | Bytes | Lines | SHA-256 |
|---|---:|---:|---|
| `existing-pine-tests-v2.stdout.log` | 3718 | 26 | `ee3a8f9bc573404f445df6f67e8ea27f8f8d1045d435db9b28ff1a841c169391` |
| `existing-pine-tests-v2.stderr.log` | 5297 | 155 | `6b69842b04ec129a560b4dd296663f30e9283fc5dae1a1215c9006776431f7db` |

Exact fixture identities:

- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/existing-tests-bootstrap-v2.js` — `f3ccd361e5ae5a2ed33552230f7eab3ea7289948b0834f365839e38ddcf3bc03`
- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/corpus-source-v1.json` — `68f4bcb94b4deeb95a7cc18c861ab4911aecf712058e6dbdce7461438511c410`

Receipt: `diagnostics/existing-pine-tests-v2.receipt.json`. It records 64 source identities available to that attempt.

## versioned-v2

22 explicit strategy-header probes with v5/v6 annotations, source text and per-source hashes in output. Confirms history, scopes, function persistence, version-sensitive logical/division behavior, named/optional TA arguments, string predicate leakage, order lowering, precision, computed-series crossover and array defaults. Local observation plus official reference comparison, not TradingView execution.

Started `2026-12-01T18:09:04.724462+00:00`; finished `2026-12-01T18:09:05.825315+00:00`; original exit status **0**. Source HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/versioned-probes-v2.js -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/versioned-probes-v2.js
```

| Preserved artifact | Bytes | Lines | SHA-256 |
|---|---:|---:|---|
| `versioned-v2.stdout.log` | 12753 | 22 | `6c4af64654667c48a4ac45390463465d41e21b45bf808904822d6754f610b896` |
| `versioned-v2.stderr.log` | 406 | 3 | `db363edca5b17f68850773efc12f8b6f46ec5be077f15282a936aed7f9df78f0` |

Exact fixture identities:

- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/versioned-probes-v2.js` — `ee378c0e8845e4ee5f848f94e7edccf50f23148b262c63c58916c9eb9cde1e5d`

Receipt: `diagnostics/versioned-v2.receipt.json`. It records 65 source identities available to that attempt.

## Limits and interpretation

The observations are deliberately not aggregated into a pass percentage. A constructor succeeding, an entry direction appearing, a retained assertion passing and a broker fill preserving Pine intent are four different outcomes. No full native-vs-Pine historical comparison, external TradingView export, genuine live execution or profitability check was attempted. The snapshot omits real state and credentials and cannot establish how the running bot is configured.

The first retained-suite attempt and its correction remain visible. The original exploratory fixtures remain unchanged even where a later versioned case or primary reference narrowed interpretation. Diagnostic output uses strings such as `__undefined__` to make JavaScript missing values observable; those strings are serialization markers, not Pine values.

## supplement-v3

Failed fixture assumption, preserved unchanged: the fixture called nonexistent evaluateBar. Every observation is a fixture TypeError, and runtime history remains empty. Exit 0 is only the observation runner completing its error capture; this attempt proves no interpreter behavior. Re-reading the source confirmed evaluate(candle), with context from constructor options or candle fields. The draft architecture API spelling was corrected before freeze.

Started `2026-12-01T18:22:34.078228+00:00`; finished `2026-12-01T18:22:34.771561+00:00`; original exit status **0**. Source HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/supplement-v3.js -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/supplement-v3.js
```

| Preserved artifact | Bytes | Lines | SHA-256 |
|---|---:|---:|---|
| `supplement-v3.stdout.log` | 7032 | 8 | `67a6f3dd16722e0d716c52e8924a4acb6eac60e6c6137e5b210ee86fcf2fc136` |
| `supplement-v3.stderr.log` | 94 | 1 | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |

Exact fixture identities:

- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/supplement-v3.js` — `a4232939f1a7d8ffaed2b3152a21d2d670c98dc5a09cbde7f8145b7f9f336304`

Receipt: `diagnostics/supplement-v3.receipt.json`; 69 source hashes.

## supplement-v4

Separate corrected fixture: the sole call-site correction invokes evaluate with the candle and synthetic context fields merged into that candle. All eight explicit-v5 observations now execute. Confirms the 503-bar history boundary, stale pending entry after unavailable evaluation, double execution of a nested TA argument, session omission, monthly-context misclassification, forming flags, cross-symbol history and duplicate/out-of-order admission. No other fixture logic or implementation was changed.

Started `2026-12-01T18:23:15.843809+00:00`; finished `2026-12-01T18:23:16.737543+00:00`; original exit status **0**. Source HEAD `3344e397aed8ff7b08c4a98388261698fff2815f`.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/supplement-v4.js -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/supplement-v4.js
```

| Preserved artifact | Bytes | Lines | SHA-256 |
|---|---:|---:|---|
| `supplement-v4.stdout.log` | 8517 | 8 | `5549373ccc1a701fb5b3c8eb244d69d593a2baec47d4aaf3f346a8cd610076e3` |
| `supplement-v4.stderr.log` | 216 | 2 | `87dc8fadfcac1a2fd571802b573f04e9c0091edd8701e76dbcebe5ace41eb580` |

Exact fixture identities:

- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/pine-lifecycle-pair/b/fixtures/supplement-v4.js` — `d29ee43a67e4a61a86511783ae0c2ecf1535a73cd322e8186cdb54aae58a0bbd`

Receipt: `diagnostics/supplement-v4.receipt.json`; 69 source hashes.

