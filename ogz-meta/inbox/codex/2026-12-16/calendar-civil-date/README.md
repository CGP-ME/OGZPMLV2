# Calendar civil-date correction

The isolated LIMIT lifecycle check reached a wrong Black Friday session close. The existing calendar explicitly intends the day after the fourth Thursday in November, but parsed its YYYY-MM-DD value as a UTC instant and then used local date arithmetic. With a New York or Los Angeles process timezone, the derived half-day record landed on Thanksgiving. A later holiday lookup therefore treated Friday as an ordinary full session.

The repair constructs the next local civil date from the existing producer's numeric year/month/day. It changes no holiday policy, configured time, exchange selection or runtime setting. This is a separate upstream producer repair needed by the pending venue lifetime contract, not a substitute calendar in the executor.

Author verification used the actual MarketCalendar class and canonical options through the isolated launcher. Before: the 2026/2027/2028 Friday close was incorrectly 16:00 for New York and Los Angeles, while UTC and Tokyo returned 13:00. After: all four process timezones return the intended Friday and 13:00 close for all three years. Thanksgiving remains a full holiday, the next Monday remains 16:00, and the existing 2026 Christmas Eve half-day control remains 13:00. Complete [before](before.json), [after](after.json), raw logs and [fixture](fixtures/calendar.cjs) are retained.

The target Friday dates and early-close time were checked against [NYSE's published 2026–2028 schedule](https://www.nyse.com/trade/hours-calendars). This correction verifies the existing Black Friday rule only; it is not a certification of all holidays, exceptional closures, extended sessions or other calendar methods.

Exact one-file review candidate is recorded in [candidate-source-identity.json](candidate-source-identity.json). The [independent aligned Astra review](../calendar-independent-review/README.md) found no actionable defect in this one behavior. Its actual SessionRouter countdown and TTP consumer checks show the corrected 13:00 close and 12:50 liquidation cutoff across eight process timezones for the three published dates. Mercury was absent under Trey's clean-Astra exception. This source and evidence are delivered as one atomic commit/push, with runtime activation still separate. No PM2 operation, broker call, real state/journal change, customer setting change or runtime activation occurred.

Commands (both exited 0; the first asserts the diagnostic failure):

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/calendar-civil-date/fixtures/calendar.cjs -- node ogz-meta/inbox/codex/2026-12-16/calendar-civil-date/fixtures/calendar.cjs before
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/calendar-civil-date/fixtures/calendar.cjs -- node ogz-meta/inbox/codex/2026-12-16/calendar-civil-date/fixtures/calendar.cjs after
```
