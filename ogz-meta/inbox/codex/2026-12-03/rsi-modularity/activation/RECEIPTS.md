# RSI ownership change: paper activation receipts

Source repair `f6a5552f1895afb99fc338087930654ad4bb47ec` was pushed and independently confirmed at the remote branch before activation. Trey's existing approval covered the restart/reload. Only `ogz-prime-v2` was restarted through `ecosystem.config.js --update-env`, from 18:47:05 to 18:47:07 UTC on December 3. The other three processes retained their PIDs and restart counts. [Command](activation-command.json), [before](before-boundary.json), [immediate after](after-boundary.json), [fixed final boundary](final-boundary.json).

A later [process-continuity check](process-continuity.json) at 18:57:18 UTC found all four services online with the same PIDs and restart counts as the fixed capture. This extends process continuity only; behavioral observations below retain their original fixed interval.

The restart loaded the separately verified working build, including its preserved inherited changes. All 854 manifest paths matched the working replay baseline except the documented changelog addition. The two production files match the reviewed change, with only the two inherited orchestrator blank lines additional in the working copy. This is not a clean committed-tree activation claim. The [source review](../REVIEW.md) and [before/after behavior evidence](../README.md) identify both builds.

## Configuration and preservation

- All four actual process launch environments match the canonical ecosystem inputs. The new bot reports paper execution, live trading false, backtest false, Alpaca paper and the five configured stocks. TTP remains disabled.
- The bot and relay bot-owner receipts both report fingerprint `e49a044156b05b7fbc50eab02d1a00825bf4acc779bfd06dd9d43d3010ff3fb4`. Settings revision 24 and internals revision 15 hashes match the canonical files. This does not claim independent full in-memory fingerprints for the other three roles. [Comparison](canonical-config-check.json).
- Both saved MARA and RIOT paper positions retain their account/broker/asset/mode/timeframe identity, entry values, quantity and full frozen exit policy. All 1,459 prior closed rows and all 2,344 journal prefixes, including 46 JSONL files, remain unchanged through the fixed final boundary. No journal path disappeared. There are zero symbol halts, no pause and no global entry freeze.
- Dotenv bytes still match the preceding authorized activation and remain unchanged across this activation. Canonical settings and internals were not edited. No position, learned bank, journal or state file was cleared.

## Natural operation

The fixed log window ends at approximately 18:49:11 UTC; the final process/state capture is 18:49:12 UTC. All eight captured log windows have verified lengths and hashes. [Custody](log-windows.json), [passive observations](passive-window-summary.json), [verification](verification.json).

- All 35 native symbol/timeframe histories hydrated, with zero unavailable or recovery-pending pairs. The bot and StateManager reconnected to the dashboard relay.
- After the new configuration proof, 40 native receive events cover all five symbols and all seven configured frames. These include forming updates; they are not 40 completed bars or trades.
- Ten natural 1m analysis cycles, ten strategy decisions and their saved autopsies match with zero timeframe mismatches or incomplete traces. Another 14 exit-only cycles produce their own autopsies, for 24 fresh autopsies total. [Saved-decision comparison](live-timeframe-verification.json). The [ten saved-row hashes](saved-autopsy-custody.json) also match exact rows retained privately for independent verification.
- The first three actual orchestrator evaluations explicitly identify RSI among evaluated strategies returning no candidate. There are no RSI configuration errors, TypeErrors, ReferenceErrors or STRATEGY_UNAVAILABLE records in the fixed new-process observation. This establishes the loaded path being called; it does not establish a qualifying live RSI entry.
- There are no new fills in this fixed window. Qualifying RSI signals, MTF adjustments and exit contracts have the separate author and independent isolated before/after evidence. The complete historical replays each produced the same 38 positions, with no RSI position in that historical sample.

Two stderr observations remain explicit: the old process's dashboard connection closed during the requested restart, followed by new connection receipts; and MARA reported a 120-second gap. Its native broker backfill completed with coverage marked complete and zero candles inserted. No missing bar was fabricated. The gap result, including broker coverage bounds, is retained in `verification.json`.

## Limits, review and custody

The existing required RSI/MA input reporting gap remains documented in the source review: unavailable input can yield an ordinary HOLD without an unavailable-strategy reason. No strategy policy, readiness policy or global modularity overhaul is certified by this extraction. The fixed paper window does not prove every strategy, a qualifying RSI fill, online TRAI service operation or profitability.

Read-only collectors import no trading module and write only this evidence packet. Original account identifiers, source snapshots, state and raw logs remain private. Journal-prefix preservation is the collector's recorded before/after/final hash check; a second full copy of all post-activation journal bytes was not retained. An initial Python JSON hash comparison used different floating-point serialization for internals; the retained canonical comparison uses JavaScript's same JSON serialization as ConfigLoader and matches both files. That was an evidence-collector issue, not config drift or a production change.

The GitHub push reported 110 dependency alerts on the repository's default branch, including one critical. Their applicability to this working branch was not investigated in this bounded ownership repair; they are not represented as resolved.

The separate [runtime review](RUNTIME-REVIEW.md) records its own checks and limits. Only selected non-secret receipts and the bounded collection helpers are published; raw captures remain local. This document records the activation already authorized and performed.
