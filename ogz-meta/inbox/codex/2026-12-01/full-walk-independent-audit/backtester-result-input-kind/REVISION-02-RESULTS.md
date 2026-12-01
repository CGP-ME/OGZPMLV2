# Complete-OHLC admission correction

The independent source review found a remaining route in the first candidate: adding a `return` column to raw OHLC candles, or `pnl` to shorthand candles, still sent those rows to the generic trade-result parser. The revised candidate rejects a complete `open/high/low/close` or `o/h/l/c` header set before generic admission. Earlier recognized-format predicates retain their order. No calculation, saved-record migration or replay path changes.

The exact final source is `public/command-center.html`, blob `98831be8ed9e9a7d6be0bcca5e35da162d25a75a`, SHA-256 `f04a5c2a895fc07b4861bc0d179782443c7dfcea477958eecf8d90bc8a8f5021`. The earlier candidate and its original receipts remain unchanged. `fixtures/baseline-bars.html` preserves that first candidate byte-for-byte; it is the before version for this second correction, not the original repository baseline.

`capture-bars.py` ran the complete actual inline page script and registered drop callback through `scripts/test-isolated.py`, with explicit DOM, FileReader and localStorage shims. `observe-bars.cjs` calls the isolation guard before loading the page. Both runs exited 0. The before run demonstrates the defect; its exit is not an approval of that code.

| Same supplied CSV | First candidate | Final candidate |
| --- | --- | --- |
| OHLC candles with numeric return | Two presumed trades, $0.03 net and one saved run | Explicit unsupported-import message; no metrics or saved run |
| Shorthand candles with pnl | One presumed trade, $1 net and one saved run | Explicit unsupported-import message; no metrics or saved run |
| Generic profit results | Imported and saved | Identical metrics and stored data |
| MT4 profit results | Imported and saved | Identical metrics and stored data |
| Native results | Imported and saved | Identical metrics and stored data |

The original six-case evidence and its guarded rerun remain in their separate folders. This addendum does not represent them as rerun on the final two-line revision. The final candidate's five-case runs directly verify that revision, including the three retained-format controls. Each command, fixture, complete stdout/stderr and receipt is preserved.

The source-only revised review was frozen before author evidence was released. Its compatibility limit is accepted and recorded: an unrecognized generic trade-results export that also carries a complete OHLC quartet is visibly refused unless an earlier recognized-format predicate matches. A P&L-like column alone cannot distinguish such a file from market history. No existing OGZ producer was established to emit that ambiguous shape; supporting every arbitrary CSV is not claimed.

The generic parser still has broad outcome-column heuristics and existing balance/fee assumptions. A return table without complete OHLC fields, malformed values, CSV quoting and the financial meaning of every recognized format are not certified. Existing saved runs bypass new-import admission and remain untouched; this correction does not repair or delete earlier fabricated runs. Existing browser persistence failure behavior is unchanged. TradingView remains the existing signal simulation, not a certified native replay.

This is actual script/callback behavior with browser interfaces simulated, not a graphical-browser or public-route observation. No browser executable was found in PATH. No PM2 or service operation occurred; static HTML can be served from the shared checkout without a restart. Do not infer public activation status from the lack of a PM2 operation. No credentials, real journals, learned banks, provider calls or trading runtime were used.

Parent verification initially treated packet-relative author-manifest paths as repository-relative, causing a read-only `FileNotFoundError` after successfully checking the review freezes. The corrected packet-relative check verified all 17 original author artifacts and all 12 guard-addendum artifacts with zero hash mismatches. This was a manifest-reader path mistake, not a failed page execution; no file was changed by that check.
