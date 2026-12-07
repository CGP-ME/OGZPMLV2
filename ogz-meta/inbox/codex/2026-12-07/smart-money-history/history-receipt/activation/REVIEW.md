# Independent activation evidence review

Reviewer: fully aligned `astra_backtest_commands`, December 7, 2026 UTC.
Read-only artifact/source reconciliation; no files, runtime state or Git state
changed by the reviewer. Production source had its separate clean independent
Astra review under Trey's Mercury exception before commit and activation.

Conclusion: the fixed artifacts support loading reviewed repair
`9d64bed54f95ab82dad0419c4c83f6c98e59c17b` and delivering natural SMS readiness
receipts in the recorded paper window. No material artifact discrepancy remains
after the accepted wording correction. This is bounded acceptance of the repair;
COIN's existing feed halt leaves transport status degraded.

Independently reconciled:

- All four 854-file source manifests are identical. The three repaired files
  match the delivered commit; only those files and CHANGELOG differ from the
  preceding activation. Only the bot PID/restart count changed. Ten inherited
  working differences remain explicitly qualified.
- Both canonical configuration hashes recompute to the runtime and all 33
  retained decision records. The fingerprint, paper mode and live-trading false
  agree.
- Thirty-three unique analyses match 33 autopsy rows. Twenty-three have exactly
  one scoped readiness event (18 one-minute, five five-minute). Their symbol,
  broker, timeframe and cutoff match; the other ten are explicit warmup HOLD.
- All three raw dashboard messages match the complete corresponding bot trace
  fields. The served panel hash matches reviewed source. Observer identification
  was corrected openly; local relay delivery is distinct from browser rendering.
- Thirty-five startup cache loads restore 9,392 older rows. Fourteen later COIN
  recovery loads are separate. All 18,112 retained rows validate across 35 slots,
  including exact native interval durations, provenance, OHLC/volume, ordered
  timestamps and unchanged legacy body. All nine save events report success.
- Both original positions retain immutable fields/quantities after restart;
  their IDs later match recorded take-profit closures. Final state contains new
  RIOT short 8 and MARA long 51 positions. All 1,820 older completed rows match.
- Transition state, active session, entry-freeze setting and account scope stay
  equal. Epoch advances 499 to 500, event sequence 1601 to 1604, and transition
  identity/timestamps change. This is not byte-identical transition-state retention.
- All eight raw log hashes and byte ranges match. COIN refusal, TSLA/NVDA share
  refusals and connection warnings are disclosed. Bot stderr is untimestamped;
  relay disconnect/re-identification supplies context, not its exact line time.

Limits: journal retention is observed by the collector (3,066 paths, 11 changed
replay prefixes, no changed non-replay prefix). Retained evidence cannot
independently reconstruct every post-window journal body. This packet also does
not establish content-level preservation of changed learned banks, profitability,
future uninterrupted operation, external-browser rendering or whole-bot acceptance.
State capture ends at 15:56:17 UTC; fixed logs at 15:56:27 UTC.

Verified SHA-256 identities:

- README body before changing its pending-review footer:
  `8a93b3b1efd02a0f34862ba165225d745a3052211ae24474bc6b3be9f50bade1`.
- `runtime-verification.json`:
  `2bfca464401f531a5c9f4278266c99a8fbc832584f5ca6f10c06684438437feb`.
- `log-windows.json`:
  `730cbfa02884bb46c78b9ff266474889cf13fc7acc55d6746c1a45d772118367`.
- `dashboard-observation.json`:
  `dc05028f7bf32082cbddba73900dc0d7b4265b8d0613b442314e5f47330df530`.
- All four retained source manifests:
  `b3d3622bd834c6600b3ade7269e7a298da8ff46f2e662c7331f0e6da4e725dee`.
