# Per-evaluation native-history receipt delivery

December 7, 2026 UTC. Follow-up to c7edec8a, discovered through its actual paper
activation. Base c7edec8ab603b2967ca4ba0b3060185b2f896853; production review tree
94d52da4c393360fc5ef03517845bd7623d84609.

The new STRATEGY_HISTORY emission incorrectly used an empty trace context.
Hydration receipts and natural SMS candidates existed, but that event could not
reach the normal console/dashboard path. Offline trace subscribers alone would
not prove that delivery. The live-report vocabulary also lacked its name.

The existing orchestrator result now carries the actual per-evaluation readiness
records for both HOLD and winner returns. TradingLoop publishes them once through
its runtime trace owner with the analysis ID and evaluated symbol/timeframe.
The live-report consumer recognizes the event and formats its supplied counts.
This changes receipt delivery, not candle selection, signals or order rules.

Mandatory isolated before/after execution runs the actual SMS, orchestrator,
TradingLoop, TraceSpine and complete live-report module/registered handler.
It exercises a shortage HOLD, a real SMS candidate from synthetic candles, and
a controlled competing candidate. Before: zero console/dashboard history events.
After: one of each per case, correct analysis scope, and truthful displayed counts
including selected=0. The saved decision action, readiness, captured execution
handoffs and zero-fill boundary match before/after. This is not byte-equivalence
of full autopsy files; isolated configuration fingerprints differ while canonical
settings/internals hashes match. All 854 manifest hashes are
checked before and after. No Jest or paid provider call.

Probe construction initially omitted MTF input and then incorrectly expected
synthetic ready candles to yield HOLD; real SMS produced BUY. The completed runs
use the real MTF snapshot producer and record that real SMS candidate rather than
changing it. The supplied indicator fixture also records feature-input-unavailable
warnings; this is a receipt test, not complete feature-generation acceptance.
Execution is captured without placing orders. DOM elements are controlled stubs;
the production formatter/handler runs, but this is not a real-browser screenshot.

The fully aligned independent Astra reviewer froze its source conclusion before
opening the evidence: no introduced blocker in these three producer/consumer
files. No global trace gate, new emitter wrapper or service was introduced.

Limits: ready means sufficient qualifying profile history, not strategy success,
feed health or profitability. Early warmup/refusal paths do not invent a receipt.
Existing trace flags, socket availability and backpressure still apply. The panel
shows its latest event; a subsequent decision may replace the readiness text.
It is not a persistent per-strategy status table or guaranteed delivery channel.
The historical isolated direct-callback fixture requires an evaluation-owned
historyReadiness array if rerun against this later interface.

Actual activation and natural delivery receipts are recorded under activation/.
Stop 3 and the existing daily/history/session questions remain open.

To reproduce either phase through isolation, supply fixtures/source.json,
fixtures/before-files.json and fixtures/receipt.cjs with --fixture, then run
`node <this packet>/fixtures/receipt.cjs before` or `after`. The before source is
restored only inside the disposable snapshot, never in the operator checkout.

Published evidence: RESULTS.json, synthetic fixture/baseline, source identities
and review. Complete raw logs and operator runtime records remain private/local.
