# Independent Astra review

Fully aligned reviewer `/root/astra_backtest_commands`; read-only. Trey's standing
Mercury exception applies. Source assessment was frozen before author evidence
was read. Question: consumed setup identity as a candle window rolls — how does
this fail or cost money in production? Tree `9f6f78a6d5ca82020fcc5d4c424bbcef57db7a4f`,
base `7311b12ce8f3a7d1fa464377307588ea5cf85064`.

Outcome: no introduced blocker established for normal chronological rolling.
The reviewer independently traced timestamp ordering/deduplication in CandleStore,
per-symbol/frame strategy instances, and consumption after valid exit geometry
and an emitting update. The review then reconciled all 20 update calls, exact
old source, candidate source, raw log and 854-file manifest.

Different sweeps at reused indices: before buy/sell/none; after buy/buy/buy.
The same sweep moving through offsets: before buy/buy/buy; after buy/sell/none.
Repeated identical candle control: both buy/sell/none/none. Each direction is
consumed separately; no broader exactly-once order/fill guarantee is claimed.

Limits retained: consumed means emitted, not selected or filled; memory is
process-local; pruning covers the current eligible suffix, not rewind or later
lookback expansion. Synthetic 50-bar all-hours inputs do not establish natural
trading or full history readiness. No new paid call or runtime action occurred.
Reviewed module SHA-256: `3e06640e6e05540b8c81aea244d7eee532729a2aa9ed084ba122def02a21c74f`.
