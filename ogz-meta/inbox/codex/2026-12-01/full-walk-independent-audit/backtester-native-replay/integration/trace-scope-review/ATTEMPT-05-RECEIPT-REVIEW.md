# Attempt 05 receipt assessment

This second phase began only after `SOURCE-FREEZE.json` was written and sent to the parent. It assesses existing evidence for tree `8947b1cf1c716a6304471b78ea53f339d6e58023`; it does not execute the fixtures or trading modules. The original source conclusion remains unchanged.

The saved receipts support the narrow conclusion that the captured scope agrees across the observed main executor events and actual trade outcomes. Across the six candidate cases, the independent saved-data comparison matched 196 executor events to 78 execution-return groups, with no empty groups or scope mismatches. All 47 successful state mutations matched a reported trade's six scope fields; none lacked a matching trade. Actions included BUY, SELL, SELL_SHORT and COVER. The base-single control used committed baseline source and is excluded from those candidate totals.

| Candidate case | Compared executor events | Execution-return groups | Successful mutations | Outcomes |
| --- | ---: | ---: | ---: | ---: |
| single-partial | 10 | 4 | 3 | 2 |
| bundle-partial | 28 | 12 | 6 | 4 |
| bundle-forward | 28 | 12 | 6 | 4 |
| seven-frames | 0 | 0 | 0 | 0 |
| cross-frame | 28 | 12 | 6 | 4 |
| short-terminal | 102 | 38 | 26 | 13 |

The zero-execution seven-frames case establishes no coverage of money-changing trace attribution. Forty source sites were inventoried; these receipts do not show all forty sites executing. The comparison checks event fields, not every behavior of the financial engine.

The observer delegates each wrapped method to its original implementation and captures results (`fixtures/observe-v2.cjs:8–40`). Its subscriber admits main executor event types and `REPLAY_*`; it excludes `EXECUTE_HANDOFF`, `EXECUTE_RETURN`, and `BROKER_EXECUTION_RECONCILED`. The author's comparison likewise names only six executor event types (`assess-native.py:88–102`). Thus the evidence does not contradict or close source findings A1 and A2. An all-checked-assertions result is scoped to those checks, not complete trace correctness.

Identity and execution evidence:

- `SOURCE-PIN-v2.json` names the reviewed tree. All six candidate source payloads in frozen `fixtures/source-pack-v2.json` match its hashes, and `attempt-05/output/source-restoration.json` records those same applied candidate hashes. Each case's `applied-source.json` matches its intended source set, including the baseline control.
- The active `source-pack.json` and `verify-native.py` have changed during subsequent parent work. The retained `source-pack-v2.json` and `verify-native-v2.py` match the attempt-05 manifest exactly. `observe-v2.cjs` matches the observer pin. No newer fixture is substituted for attempt 05.
- The complete fixture driver was read: it restores exact committed files in the disposable source snapshot before applying the six candidate files, writes synthetic settings/candles, and records every child's exit and output. It imposes no child timeout (`verify-native-v2.py:22–61,81–179`). Its synthetic sizing and strategy overrides are diagnostic configuration, not adoption or approval of operator trading policy.
- All child stdout/stderr were read, and their byte counts agree with `processes.json`. All syntax children, seven successful replay children and their descriptors exit 0. The bad-provider replay exits 1; the missing-stream descriptor and replay exit 1. These nonzero statuses remain explicit. The launcher exits 0 and its saved stdout/stderr hashes match its receipt; launcher success alone is not a claim that every child succeeded.
- Successful-case saved financial summaries agree on outcome net versus saved realized PnL and on outcome fee totals versus the report aggregate where that aggregate is present. Each saved final state is flat. This is consistency evidence for these synthetic receipts, not an independent accounting implementation audit or profitability claim.
- The logs retain pattern/feature-input unavailability and entry-concurrency refusals. The multi-asset cases also log `Already in position, adding to it`; the record is not described as warning-free.

The author report contains 5,196 checked assertions with no failures. This investigator read the full 205-line assessment source and parsed all recorded assertion rows, but independently recomputed only the identity, child-output, scope, matching-trade, final-position and selected financial consistency comparisons described above. The complete observed JSONL files and report JSON were parsed as saved data; they were not all printed as prose. The detailed input hashes, counts, examples and limitations are in `ATTEMPT-05-RECEIPT-ASSESSMENT.json`.

Receipt-reader disclosure: the first local file-only reader assumed every summary contained `totalFeesPaid`; the zero-trade report omits that field, causing a `KeyError` before an assessment was written. The original reader is retained. `read-attempt-05-v2.py` explicitly records the field's absence and a null comparison result, with no fabricated fee total. `RECEIPT-READER-ATTEMPTS.json` preserves the failure and revision reason. This was a saved-data parsing error, not a production test or import. The first combined fixture/log display was truncated at the outer tool output; every child stdout was reread fully in a bounded separate call, and the stderr portion and complete fixture reads were recovered/preserved.

The broker/helper residuals remain open. The parent's later TradingLoop-only correction receives its own source-first review and is not covered by attempt 05.
