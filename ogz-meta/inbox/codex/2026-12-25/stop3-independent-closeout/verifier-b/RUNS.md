**Verifier B executable receipt index.** Source `3b751e40ca8ecd6a5bea2c12bbc562268f12067f`. Exact argument arrays and shell-rendered commands are in [RUN-INDEX.json](RUN-INDEX.json).

All runs use `python3 scripts/test-isolated.py`; `identity.cjs` records compiled JavaScript without changing its bytes or exports. Synthetic state/configuration lives only in that disposable snapshot. The evidence archive contains complete streams and expanded JSON payloads, indexed by the same `runs/<label>/...` member path. Raw originals remain local and unchanged.

| Run | Exit | Evidence classification | Receipt |
| --- | ---: | --- | --- |
| `capability` | 0 | isolation_capability | [receipt](runs/capability/receipt.json) |
| `item1-startup` | 1 | fixture_failure | [receipt](runs/item1-startup/receipt.json) |
| `item1-startup-clock` | 0 | bounded_mechanism_execution | [receipt](runs/item1-startup-clock/receipt.json) |
| `item1-startup-current` | 1 | fixture_failure | [receipt](runs/item1-startup-current/receipt.json) |
| `item2-chronology` | 0 | bounded_mechanism_execution | [receipt](runs/item2-chronology/receipt.json) |
| `item3-4-8-contracts` | 1 | fixture_failure | [receipt](runs/item3-4-8-contracts/receipt.json) |
| `item3-4-8-contracts-current` | 0 | diagnostic_execution | [receipt](runs/item3-4-8-contracts-current/receipt.json) |
| `item3-native-long-delayed` | 0 | bounded_mechanism_execution | [receipt](runs/item3-native-long-delayed/receipt.json) |
| `item3-native-long-end` | 0 | bounded_mechanism_execution | [receipt](runs/item3-native-long-end/receipt.json) |
| `item3-native-long-ordinary` | 0 | bounded_mechanism_execution | [receipt](runs/item3-native-long-ordinary/receipt.json) |
| `item3-native-short-cold-ordinary` | 0 | bounded_mechanism_execution | [receipt](runs/item3-native-short-cold-ordinary/receipt.json) |
| `item3-native-short-ordinary` | 0 | bounded_mechanism_execution | [receipt](runs/item3-native-short-ordinary/receipt.json) |
| `item3-native-short-saved-gap` | 0 | bounded_mechanism_execution | [receipt](runs/item3-native-short-saved-gap/receipt.json) |
| `item3-orb-limit` | 0 | bounded_mechanism_execution | [receipt](runs/item3-orb-limit/receipt.json) |
| `item3-replay-long-end-hammer` | 0 | bounded_mechanism_execution | [receipt](runs/item3-replay-long-end-hammer/receipt.json) |
| `item3-replay-long-next-engulfing` | 0 | bounded_mechanism_execution | [receipt](runs/item3-replay-long-next-engulfing/receipt.json) |
| `item3-replay-long-next-hammer` | 0 | bounded_mechanism_execution | [receipt](runs/item3-replay-long-next-hammer/receipt.json) |
| `item3-replay-short-next-engulfing` | 0 | bounded_mechanism_execution | [receipt](runs/item3-replay-short-next-engulfing/receipt.json) |
| `item3-replay-short-next-hammer` | 0 | bounded_mechanism_execution | [receipt](runs/item3-replay-short-next-hammer/receipt.json) |
| `item3-replay-short-no-next-hammer` | 0 | bounded_mechanism_execution | [receipt](runs/item3-replay-short-no-next-hammer/receipt.json) |
| `item4-liquidity-history` | 0 | bounded_mechanism_execution | [receipt](runs/item4-liquidity-history/receipt.json) |
| `item4-orb-window` | 0 | bounded_mechanism_execution | [receipt](runs/item4-orb-window/receipt.json) |
| `item4-sms-window` | 0 | bounded_mechanism_execution | [receipt](runs/item4-sms-window/receipt.json) |
| `item4-working-history` | 0 | bounded_mechanism_execution | [receipt](runs/item4-working-history/receipt.json) |
| `item5-candle-direction` | 0 | bounded_mechanism_execution | [receipt](runs/item5-candle-direction/receipt.json) |
| `item5-ema-long` | 0 | bounded_mechanism_execution | [receipt](runs/item5-ema-long/receipt.json) |
| `item5-ema-short` | 0 | bounded_mechanism_execution | [receipt](runs/item5-ema-short/receipt.json) |
| `item5-market-regime` | 0 | bounded_mechanism_execution | [receipt](runs/item5-market-regime/receipt.json) |
| `item5-regime-exit` | 0 | bounded_mechanism_execution | [receipt](runs/item5-regime-exit/receipt.json) |
| `item6-atr` | 0 | bounded_mechanism_execution | [receipt](runs/item6-atr/receipt.json) |
| `item6-volume` | 0 | diagnostic_execution | [receipt](runs/item6-volume/receipt.json) |
| `item6-volume-admission` | 0 | diagnostic_execution | [receipt](runs/item6-volume-admission/receipt.json) |
| `item7-all-baseline` | 0 | bounded_consumer_execution | [receipt](runs/item7-all-baseline/receipt.json) |
| `item7-candlepattern-baseline` | 0 | bounded_consumer_execution | [receipt](runs/item7-candlepattern-baseline/receipt.json) |
| `item7-candlepattern-threshold-high` | 0 | bounded_consumer_execution | [receipt](runs/item7-candlepattern-threshold-high/receipt.json) |
| `item7-display` | 0 | bounded_consumer_execution | [receipt](runs/item7-display/receipt.json) |
| `item7-emasmacrossover-baseline` | 0 | bounded_consumer_execution | [receipt](runs/item7-emasmacrossover-baseline/receipt.json) |
| `item7-emasmacrossover-threshold-high` | 0 | bounded_consumer_execution | [receipt](runs/item7-emasmacrossover-threshold-high/receipt.json) |
| `item7-header` | 0 | bounded_execution_incomplete_seam | [receipt](runs/item7-header/receipt.json) |
| `item7-header-disconnect-current` | 0 | bounded_consumer_execution | [receipt](runs/item7-header-disconnect-current/receipt.json) |
| `item7-madynamicsr-baseline` | 0 | bounded_consumer_execution | [receipt](runs/item7-madynamicsr-baseline/receipt.json) |
| `item7-madynamicsr-threshold-high` | 0 | bounded_consumer_execution | [receipt](runs/item7-madynamicsr-threshold-high/receipt.json) |
| `item7-masr-controls` | 0 | bounded_consumer_execution | [receipt](runs/item7-masr-controls/receipt.json) |
| `item7-ogztpo-baseline` | 0 | bounded_consumer_execution | [receipt](runs/item7-ogztpo-baseline/receipt.json) |
| `item7-ogztpo-threshold-high` | 0 | bounded_consumer_execution | [receipt](runs/item7-ogztpo-threshold-high/receipt.json) |
| `item7-openingrangebreakout-baseline` | 0 | bounded_consumer_execution | [receipt](runs/item7-openingrangebreakout-baseline/receipt.json) |
| `item7-openingrangebreakout-threshold-high` | 0 | bounded_consumer_execution | [receipt](runs/item7-openingrangebreakout-threshold-high/receipt.json) |
| `item7-smartmoneysweep-baseline` | 0 | bounded_consumer_execution | [receipt](runs/item7-smartmoneysweep-baseline/receipt.json) |
| `item7-smartmoneysweep-threshold-high` | 0 | bounded_consumer_execution | [receipt](runs/item7-smartmoneysweep-threshold-high/receipt.json) |
| `item7-tpo-controls` | 0 | bounded_consumer_execution | [receipt](runs/item7-tpo-controls/receipt.json) |
| `item8-backtest-policy` | 0 | bounded_mechanism_execution | [receipt](runs/item8-backtest-policy/receipt.json) |
| `item8-boundaries` | 0 | diagnostic_execution | [receipt](runs/item8-boundaries/receipt.json) |
| `item8-completed-eligibility` | 0 | bounded_mechanism_execution | [receipt](runs/item8-completed-eligibility/receipt.json) |
| `item8-custody` | 0 | diagnostic_execution | [receipt](runs/item8-custody/receipt.json) |
| `item8-custody-health-consumer` | 0 | diagnostic_execution | [receipt](runs/item8-custody-health-consumer/receipt.json) |
| `item8-l02-consumers-author` | 0 | author_verification | [receipt](runs/item8-l02-consumers-author/receipt.json) |
| `item8-l02-rank-author` | 0 | author_verification | [receipt](runs/item8-l02-rank-author/receipt.json) |
| `item8-learned-domain` | 0 | bounded_mechanism_execution | [receipt](runs/item8-learned-domain/receipt.json) |
| `item8-learned-execution` | 0 | bounded_mechanism_execution | [receipt](runs/item8-learned-execution/receipt.json) |
| `item8-learned-mechanism` | 0 | bounded_mechanism_execution | [receipt](runs/item8-learned-mechanism/receipt.json) |
| `item8-learned-persistence` | 0 | bounded_mechanism_execution | [receipt](runs/item8-learned-persistence/receipt.json) |
| `item8-matching-producer` | 0 | diagnostic_execution | [receipt](runs/item8-matching-producer/receipt.json) |

The three fixture failures and the first incomplete header-disconnect seam are explained in REPORT.md. `item8-l02-*` is author verification, not B's independent vote. Read each diagnostic result and its consumer limit; 59 exit-zero processes do not mean 59 repaired defects or whole-stop acceptance.
