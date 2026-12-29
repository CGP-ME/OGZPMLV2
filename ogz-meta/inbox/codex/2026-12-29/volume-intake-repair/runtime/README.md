# Volume repair: actual paper activation and customer observation

Source repair `96dd90012d85e8cf98b0fa7afda23fb69e9c26b1` was confirmed on the remote branch and activated on December 29, 2026. This completes the authorized activation and normal customer-volume observation for the existing item-6 repair. Stop 3 as a whole remains open under the [original eight-item disposition](../../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md).

## What actually ran

The [activation receipt](activation.json) records `pm2 restart ecosystem.config.js --only ogz-prime-v2 --update-env` at 23:12:02–23:12:04 UTC. The bot PID changed from 2007358 to 3201819 and its restart count from 12 to 13; the supervisor, WebSocket and Stripe PIDs/restart counts stayed unchanged. All four were online in the final capture at 23:15:22 UTC. The existing emitted [runtime configuration proof](config-proof-projection.json) identifies paper mode from `config:settings.json:launchProfiles.paper.mode`.

[Before](runtime-before.json), [after](runtime-after.json), [observed](runtime-observed.json) and [final](runtime-final.json) captures retain exact source and configuration identities. All 679 inventoried source files match across activation; the actual process environments match the configured launch keys and lack the named alternative override keys. This is not a comparison of every possible environment variable. The two canonical configuration files and credential file are unchanged.

The BTC-USD short paper position retains all sixteen compared entry/owner/exit fields, entry sizing and remaining quantity. All 2,394 prior completed records retain their identities and hashes through the final capture. Full state/transition hashes and four price/excursion tracking fields change; these comparisons do not validate each mutation or establish whole-file identity. Two symbol halts are recorded before and after; the captures do not retain their keys/causes for an identity comparison. Active scope is crypto, `freezeNewEntries` is false and `pauseReason` is null. This work performed no position/journal/bank reset, credential edit or log deletion. Journal and learned-bank content custody was not separately measured here.

## Actual customer surface

The existing authenticated public dashboard at `https://ogzprime.com/unified-dashboard-v2.html` was opened in Chromium, using its normal BTC-USD/1m selectors. The served chart-panel and heatbar bytes match the pinned sources; HTML returns HTTP 200 and `no-store`. No frames or source were replaced, no settings were saved and no strategy was forced.

- [Before](browser-before.json) retains three natural candle updates joined from incoming candle volume through the chart store to the actual histogram series.
- [After activation](browser-after.json) retains three matching updates with no browser page errors. For example, measured, stored and rendered volume all equal `0.07521447` for timestamp `1798585920000`.
- [The bounded natural-decision observation](browser-decision.json), 23:13:31–23:14:05 UTC, retains thirty further matching updates and two natural decision frames. These counts are updates, not counts of distinct candles or trades.
- [The decision projection](natural-decision-projection.json) records a real BTC 1m HOLD: TimeSeriesMomentum was below its existing exit-contract confidence minimum, EMA was below its existing ATR minimum, and MADynamicSR reported `trend_slope_flat`. Those values and selection rules were not changed. No `volume_profile_boost` occurred in this market window.

The actual chart series values are the numerical display proof. Retained chart screenshots are cropped to public market content; they are not whole-dashboard acceptance or a new volume-profile panel. The missing/invalid/zero cases and exact score/bin/recovery consequences are proved separately by the [isolated production-owner executions](../README.md), not by injecting a fault into the operating bot. No natural volume-profile boost, live-money fill or profitable calibration is claimed.

## Review and retained evidence

[Initial reconciliation](runtime-verification.json) verifies activation, configuration, custody and the first customer joins. [Final reconciliation](runtime-final-verification.json) extends source/custody checks to 23:15:22 and checks the completed natural-decision observation. Their exact read-only commands are:

```sh
python3 ogz-meta/inbox/codex/2026-12-29/volume-intake-repair/runtime/fixtures/verify-runtime.py
python3 ogz-meta/inbox/codex/2026-12-29/volume-intake-repair/runtime/fixtures/verify-followup.py
```

These scripts read retained artifacts and import no trading modules. `fixtures/activate.py` performs an activation, not an observational check, and is not part of either verification command. Its existing receipt prevents repeat execution in this packet. Its execution here was the one already authorized activation.

The complete source has a [clean independent executable Astra review](../../volume-intake-review/follow-up/REPORT.md) under Trey's Mercury exception. The [independent runtime follow-up](../../volume-intake-review/runtime-follow-up/REPORT.md) checks the retained captures and their underlying private artifacts; it is a stored-evidence review, not a second live browser session. Its result is recorded separately from the source review. No paid Mercury review was called.

The early missing-browser-library attempts and the first default-selection timeout are retained in `browser-setup-attempts.json` and `browser-before-attempt-1.json`. That failed receipt does not record its selected asset/timeframe. Correcting the helper's library path and using the ordinary BTC/1m controls produced the completed observations. No product defect is inferred from those setup attempts.

[Private evidence identity](private-evidence-manifest.json) lists hashes and sizes only. Account/state objects, raw browser decisions, screenshots, process-log excerpts and full runtime proof remain private on the VPS, excluded from Git. Public projections and the 679-file [source manifest](source-manifest.json) are delivered here. [The bounded log window](log-window.json) records captured byte counts and continuity limits; no PM2 log was truncated or rotated by this work.

## Separate issue exposed by startup

**TRAI's configured Mercury 3 provider rejected initialization with HTTP 401 `invalid_api_key`.** The relay's TRAI source refresh also received HTTP 401. [The sanitized observation](startup-observations.json) ties this to the retained startup logs and unchanged credential-file identity. Repeated messages are not counted as independent requests. This is unresolved authentication outside the volume repair; no credential, provider, trading setting or TRAI code was changed to suppress it. The ordinary paper process and customer candle/decision observations above occurred despite this separate failure; they do not establish working TRAI or error-free startup.

The captured interval also contains a StateManager WebSocket closed notice. Later actual-browser candle/decision reception is observed, but the undated notice does not establish its exact trigger or prove recovery of that particular StateManager connection. All original requirements and named observation limits remain in the existing disposition; none is silently dropped by this completed repair chunk.
