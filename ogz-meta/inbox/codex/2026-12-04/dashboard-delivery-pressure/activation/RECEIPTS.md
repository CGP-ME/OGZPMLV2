# Paper observation of reduced dashboard price publication

The two-field producer repair was pushed as
`eb6d44515c782b99e08666e921d12375215c4b8f`, confirmed against the remote, then
loaded by restarting only `ogz-prime-v2` through the canonical ecosystem with
`--update-env`. The command completed at **07:28:23 UTC on December 4, 2026**
under Trey's existing restart/reload approval. The other three services retained
their PIDs and restart counts.

The fixed observation window ends at **07:32:46 UTC**, more than four minutes
after activation and beyond the failure point retained in the previous run.
It records **zero dashboard trace-backpressure warnings, zero dashboard heartbeat
timeouts and zero Kraken data-watchdog reconnects**. Heartbeat startup is logged
once. These observations establish no recurrence in this window; the logger does
not record every queue length or successful pong, and permanent immunity is not
claimed. The prior run's 392 MB queue and subsequent timeout remain in the linked
history-repair evidence rather than being overwritten.

The relay recorded 3,262 price messages after the bot identified itself, matching
the summed native-ingress count in the fixed window. This is positive relay
receipt evidence, not proof of every field reaching a browser. A contiguous
follow-up through **07:36:17 UTC** also has no heartbeat/data-watchdog timeout or
trace-backpressure warning, with five more analysis starts and fourteen more
exit-only starts. Its bot stderr is empty. The first window's six matched analysis
chains remain the individually verified persisted-decision sample.

## Natural behavior and configuration

- All seven configured BTC native frames supplied the requested 250 history
  candles, with no unavailable or recovery-pending history. The 1,750-event
  history-publication span was **5,724 ms** in this activation, compared with
  118,600 ms before the preceding indicator repair and 6,207 ms in its first
  activation. These are observed spans, not total startup time guarantees.
- The window records 466 native ingress events for each of 1m, 5m, 15m, 30m,
  1h, 4h and 1d. Six natural analyses—four 1m, one 5m and one 15m—each consumed
  250 history bars and match their strategy decisions, autopsy receipts and
  independently read persisted autopsy rows. Sixteen exit-only starts also occur.
  No trade was forced for verification.
- Bot mode reports paper execution, live trading false and backtest false. The
  bot, relay and saved decisions agree on configuration fingerprint
  `06a0802f47ec58af72e0c75018823d6a682925cefc9a46a08fec872b440f485c`.
  Canonical settings and internals hashes were recomputed from the two files;
  revisions remain 24 and 15. Every process has the expected launch environment
  and no alternative dotenv/replay override keys were present.
- All 854 working-source identities match before, immediately after, at the
  observed boundary and at the final 07:36:37 boundary. The manifest includes explicitly identified inherited work;
  it is not a pristine-checkout claim. The exercised CandleProcessor hash matches
  the independently reviewed two-line change.

## Preserved state and recording

The saved paper position remains open with unchanged identity, entry terms and
frozen exit policy at the observed boundary. All 1,498 prior closed-state rows
are equal as parsed values. There are no symbol halts or pause reason, and
SessionRouter remains in its activated crypto session with entries unfrozen.
The two configuration files and dotenv identity remained unchanged.
These preservation checks also hold at the final boundary; all four services
remain online, the same paper position remains open and closed-row count remains
1,498.

All 2,421 captured journal prefixes matched immediately after reload. At the
observed boundary 2,415 still match and none is missing. Six existing replay JSON
files have been rewritten, with current `postExitCandles` and save times at
07:30:00 UTC. `core/TradeReplayCapture.js:331–389` owns those post-exit candle
updates and persistence. Current copies and custody metadata remain private.
The initial capture retained prefix hashes, not the earlier JSON bodies, so
exact field-by-field preservation across those six rewrites is not established.
All-byte preservation throughout normal recording is not claimed; prior closed
state rows were independently compared. The only bot stderr line in the fixed
window is the old dashboard connection closing during reload.
The final boundary still has the same six changed replay prefixes and no missing
journal file.

## Evidence and remaining limits

`delivery.json`, `activation-command.json`, the boundary files,
`preservation-verification.json`, `log-windows.json` and
`runtime-verification.json` identify the source, observations and retained raw
records. `followup-log-windows.json` and `extended-observation.json` retain the
contiguous later window without overwriting the first. The independent activation
review is recorded separately in `REVIEW.md`.
Raw logs, state, account-scoped paths and autopsy bodies stay private. The helpers
only read files and process metadata; they import no trading modules and make no
runtime changes. No paid Mercury or Jest was used.

The isolated source fixture proves the 94.30% payload-byte reduction and equality
of every retained field for its finite cases. The live window separately proves
the observations above. It does not measure live payload byte distribution,
browser rendering, delivery of every trace event, every strategy's readiness,
fills or profitability. Bar counts alone do not prove contiguous unique history.
RSI unavailable-input reporting, confidence/selection policy, mature/interior
history replay cost and the inherited live-readouts selected-frame ownership
issue remain open. Stop 3 is not closed. Ntfy remains with Trey.
