# Paper activation: skipped-decision timeframe

Source repair `c44336c5a07faeb38d59ade7f618e11bc3de4d81` was pushed and the remote
SHA confirmed before activation. Under Trey's existing restart/reload approval,
only `ogz-prime-v2` was restarted through `ecosystem.config.js --update-env` at
08:30:31–32 UTC on December 7 (00:30:31–32 PST). The launch environment comes
from the canonical internals configuration. All four services are online with
matching canonical launch environments; only the bot's restart count increased.

## Natural receipt

Trace `candle_1796632260267_5w1pfk` now reports:

| Stage | Timeframe |
| --- | --- |
| ANALYSIS_START | 1m |
| STRATEGY_DECISION | 1m |
| DECISION_SKIP | 1m |
| DECISION_AUTOPSY | 1m |
| Saved autopsy row | 1m |

It is a natural paper HOLD, with no forced signal or order. The trace skip reason
lists `hold_direction|below_min_confidence`; the saved autopsy's existing primary
reason is `hold_direction`. This repair preserves that distinction and does not
claim the two reason schemas are identical. The fixed log window ends at
08:31:25 UTC. Two separate exit-monitor autopsies are recorded apart from the one
candle-analysis chain. The retained pre-boot portion also contains old 1m and 5m
analyses whose skip records say 15m; those are not counted as repaired-process
observations.

## Source, configuration and preservation

The preflight checks 854 source identities against the prior activation: only
TradingLoop and documented changelog additions differ. The ten inherited tracked
edits remain identified and unchanged. The same source manifest remains stable
through the capture. Paper mode is explicit; live/backtest are false. Saved and
emitted autopsy configuration fingerprints match the two canonical JSON owners.
The dotenv file is unchanged.

The same BTC paper long retains its identity, immutable entry/exit-policy fields
and remaining quantity. All 1,783 earlier closed-position rows compare equal.
The collector reports all 2,991 captured journal paths and prefixes preserved.
Complete post-window journal bodies are not retained for independent byte-level
rechecking. Final process/state capture at 08:33:37 UTC shows the same position,
no new completed position, no saved pause, symbol halt or session entry freeze.

## Observed diagnostics and limits

Two untimestamped bot-stderr lines exist in the complete restart window: an SMS
volume-profile regular-session filter warning (`64/130` bars, then “falling back”)
and a dashboard socket closure. Post-boot logs record dashboard connection and
successful authentication. Other service stderr windows are empty. The captured
post-boot stdout contains no native-data watchdog failure, heartbeat timeout or
trace-backpressure warning; this is a bounded observation.

The SMS behavior is real and pre-existing: `modules/SmartMoneySweep.js:339-355`
substitutes recent unfiltered history when too few requested regular-session
candles are available, and warns once per instance. Its bytes match the pre-repair
base. It remains a separate Stop 3 issue; this receipt correction does not repair
or approve that substitution. The stderr lines lack timestamps, so their exact
side of restart is not asserted. `DIAGNOSTICS.json` also preserves GitHub's
default-branch dependency-alert summary emitted on push; it was not triaged here.

All-frame and early-skip behavior is established by the isolated packet, while
this activation proves one natural 1m skip through persisted receipt. No browser
rendering, new fills, completed learning, profitability or whole-bot acceptance
is claimed. Stop 3 and configurable learning sizing remain open.

Raw process, account, state and log artifacts stay under private/. Public
receipts retain source/hash boundaries, observations and the read-only collectors.
Independent activation-artifact review confirmed these bounded claims before
this receipt-only delivery; see `REVIEW.md`.
