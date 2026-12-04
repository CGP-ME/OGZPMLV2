# Remove unused render arrays from live price publication

The prior paper activation restored 250 candles in all seven native frames and
reduced history publication from 118,600 to 6,207 ms, but its dashboard connection
still buffered up to 392,419,085 bytes and subsequently timed out. Those failures
remain recorded in `../history-replay-stall/activation/RECEIPTS.md`.

The traced price producer attached the same large render arrays twice to every
native update: `overlays` and `data.overlays`. The repository's served dashboard
consumers use the current candle and scalar indicators, and maintain chart history
through the separate `historical_candles` path. No consumer of either transmitted
overlay field was found. The two-line source change removes only those fields.
It keeps every configured native input, history depth, scalar indicator, OHLCV,
symbol/timeframe, account field, both compact envelope shapes and both existing
50-candle fields. It changes no trading decision, timeout, queue limit or config.

`candidate.json` pins the reviewed source tree against its exact base, and
`candidate.patch` records the production delta. The independent aligned Astra
review in `REVIEW.md` was frozen before author measurements were read, under
Trey's existing Mercury exception. `REVIEW-LEADS.md` preserves the reviewer's
independent producer/consumer investigation. No paid Mercury call was made.

The finite isolated fixture invokes the actual `CandleProcessor.handleMarketData`
with synthetic histories and a recording-only socket. It records ten native
revisions at each history depth. At 250 candles, the total serialized price bytes
fall from **5,985,168 to 341,028 (94.30%)**; the first message falls from 598,477 to
34,075 bytes. At 60 candles the reduction is 79.21%. After removing only the two
overlay fields from the comparison, every remaining payload hashes identically
before and after across all 20 messages. Message counts also match. This proves
the producer's byte reduction and retained payload equality, not live throughput.

`before.json`, `after.json` and `comparison.json` record those results, the exact
production hashes, fixture hash and private raw-log custody. The final fixture is
`fixtures/measure-payload.cjs`. It ran through `scripts/test-isolated.py`; its
baseline source was pinned inside the disposable namespace before module import.
No real credentials, state, broker connections, orders or Jest were used. Earlier
diagnostic outputs remain private; the compact receipts identify the final runs.

Limits: render-packet construction and the remaining 50-candle copies are retained.
Other socket publishers and relay fanout are not bounded by this change. Live
queue and heartbeat recovery require separate activation evidence, and browser
rendering has not been exercised by this fixture. Unrecorded external consumers
are outside the inspected repository. The inherited live-readouts handler also
lacks selected-symbol/timeframe filtering; that separate display ownership issue
is identified in the review and remains open. Stop 3, unavailable-input receipt
work and mature-history insertion latency are not closed by this repair. Ntfy
remains with Trey.
