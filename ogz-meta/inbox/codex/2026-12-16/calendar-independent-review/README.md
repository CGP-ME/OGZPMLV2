# Independent day-after-Thanksgiving calendar review

Date: 2026-12-16. Reviewer: `/root/strategy_input_repair`. Parent-verified alignment remains applicable. Source and real callers were examined before any author receipt or proposed result; author receipts were not read.

Question: **How can the day-after-Thanksgiving session date and close time produced here fail or cost money in production across the supported execution timezones?**

**Result: no actionable defect found in the changed date calculation and examined regular-session consumers.** The pinned baseline's timezone-dependent wrong date and consequent late close were reproduced; the candidate corrected them in the tested environments. This is a one-behavior review, not a whole-calendar, whole-bot, profitability or runtime-activation verdict.

Candidate tree: `a3ad6c7a7db3241ae200217753c3134948a56642`. Base: `80fc0e1d7f1f7998872efe4a1148ac8143f0586c`. Only `foundation/MarketCalendar.js` differs. Its candidate SHA256 is `748fed7bb62ca5bd6d324b1eaedfd80e90e90da9b2851e8f598310fe406d706c`; base SHA256 is `72c1c9541982256e902568dc79faf016e387ade4f77c708025133f370567c386`. [Source manifest](source-manifest.json) pins the calendar, baseline, callers and configuration used by the independent probe.

## Source and consequence

The Thanksgiving producer computes the fourth Thursday as a civil `YYYY-MM-DD` string (`foundation/MarketCalendar.js:161–167`, `:476–483`). The baseline reparsed that string as a Date, then used local `getDate`/`setDate` and `_formatDate`. Under a process timezone west of UTC, the date-only parse represents the previous local calendar day. Adding one local day therefore labels Thanksgiving itself as Black Friday. On the actual Friday, `checkHoliday` finds no half-day record and `getMarketPhase` returns the ordinary close minute 960 instead of 780.

The candidate splits the civil date and constructs the following civil day directly at `foundation/MarketCalendar.js:170–171`. Its producer and `_formatDate` now use consistent local calendar fields. The configured market timezone remains `America/New_York`; the half-day close remains the existing value 780 (13:00), from `config/internals.json:108–115`. No trading-time policy value changed.

This can materially affect execution timing before the repair. At 12:55 ET on November 27, 2026, the baseline under New York, Chicago and Los Angeles process timezones produced `rthCloseMinute: 960`; the real `SessionRouter._windDownCountdown` reported 185 minutes remaining, and the real TTP market-time consumer did not enter its liquidation window. The candidate produced close minute 780, five minutes remaining and an active liquidation window. The actual source consumers are `core/SessionRouter.js:488–514` and `core/EvalRuleEngine.js:109–159`. The latter derives its cutoff from the calendar close and its configured ten-minute offset, so the candidate uses 12:50 ET instead of 15:50 ET. Its paper-profile entry buffer begins at 12:20 ET.

The official NYSE calendar lists November 27, 2026, November 26, 2027 and November 24, 2028 as day-after-Thanksgiving early closes at 1 p.m. ET. Those three published dates were used as independent expected values. [NYSE holidays and trading hours](https://www.nyse.com/trade/hours-calendars), checked 2026-12-16.

## Independent behavior verification

One authorized helper execution exited 0. Eight fresh child processes ran inside that single isolated launcher, with process timezones `UTC`, `America/New_York`, `America/Chicago`, `America/Los_Angeles`, `Europe/London`, `Asia/Tokyo`, `Australia/Sydney` and `Pacific/Kiritimati`. The market-calendar timezone stayed at the pinned canonical New York value. These are concrete tested environments, not a claim that every timezone-database entry or historical timezone transition was exhaustively tested.

For all 24 published-date/process-timezone combinations, the probe verified:

- The Black Friday record names the published Friday and remains a half day; other holiday records are identical to the baseline for that year, and repeated holiday reads use the same cached list.
- 09:29 ET is premarket, 09:30 ET is regular, 12:59:59 ET remains regular, and 13:00/13:01 ET are outside regular hours.
- `checkHoliday`, `getNYTimeParts` and `getMarketPhase` agree on the Friday and close minute 780.
- The actual TTP consumer switches into its liquidation window at 12:50 ET and blocks entries. The window ends at close, while entries remain blocked.
- The actual SessionRouter countdown reports five minutes to the 13:00 ET boundary at 12:55 ET.

The baseline comparison reproduced the wrong Friday date and 16:00 ET close under the three western process timezones above. UTC, London and the positive-offset sample already produced the correct baseline date; the candidate preserved that result. This review establishes a baseline failure, not whether an older claimed fix was reversed or loaded in a running process.

The exact command was:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/calendar-independent-review/fixtures/pinned-source.json --fixture ogz-meta/inbox/codex/2026-12-16/calendar-independent-review/fixtures/calendar-timezones.cjs -- node ogz-meta/inbox/codex/2026-12-16/calendar-independent-review/fixtures/calendar-timezones.cjs > ogz-meta/inbox/codex/2026-12-16/calendar-independent-review/calendar-timezones.log 2>&1
```

[Complete receipt](calendar-timezones.log): 440 lines, 11,642 bytes, SHA256 `5d60e170a3ab5261ccec10a8dbfe0f87f44ac164b4efebd3f8efcbcb91dcce23`. All 440 lines were read. [Fixture](fixtures/calendar-timezones.cjs) checks every pinned source hash, loads the complete real base/candidate Calendar classes, and extracts the unchanged countdown and market-time-state methods through Acorn. Configuration comes from pinned JSON, without loading the host's ConfigLoader environment. Child-process `TZ` values exist only inside the isolated helper; no live process environment or clock changed. The parent granted the serialized helper slot and received explicit release after completion.

## Caller coverage and limits

The complete candidate calendar was read, lines 1–539, 16,494 bytes, plus the complete one-file diff against the baseline. Focused real caller reads covered SessionRouter 440–535; EvalRuleEngine 1–215; CandleProcessor 700–790; SchwabAdapter 480–525; and runner 2920–2950. Source search traced the calendar's consumers and the canonical timezone/configuration values. The actual calendar close is used by stock wind-down, TTP entry/liquidation gating, expected-market-close gap checks and stock-feed quiet detection. Only the countdown and TTP market-time-state methods were executed in this helper; routing, orders and feed recovery were not.

One inherited scope limit should remain explicit: `MarketCalendar.getSession` returns `closed` for all time after the half-day regular close (`foundation/MarketCalendar.js:240–248`). Some NYSE venues have late sessions until 17:00 ET on these dates. The same official [NYSE calendar](https://www.nyse.com/trade/hours-calendars) documents that distinction. Thus this review verifies the regular-session date and boundary; it does not certify exchange-specific extended-hours availability. The half-day branch is unchanged by this candidate. A caller requesting extended-session eligibility through `SchwabAdapter.isTradeableNow` (`brokers/SchwabAdapter.js:497–500`) still inherits that existing calendar policy; this is not an added defect in the date repair.

No full runner startup, venue API, broker submission, DAY-order expiration, actual liquidation, transition-store persistence, dashboard display or production runtime was executed. No implementation source, settings, state, PM2 process, index or commit was changed. Only this scoped inbox was written. Parent owns delivery and any broader calendar follow-up; the pending LIMIT-lifetime review is separate.
