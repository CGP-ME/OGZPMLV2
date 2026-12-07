# SmartMoneySweep native timeframe correction

This is the first dependency of the approved shared-history repair. It removes
spacing-based interval guessing from the actual SmartMoneySweep update path.
The module consumes the declared native candle timeframe. The existing parity
diagnostic now requires that declaration in its input rows or an explicit
`--timeframe` argument and refuses conflicting declarations.

Base: `73ca4f24032f993893344a6f02987ec13d515a2b`.
Reviewed production candidate: `366604338c78c292e1a0d66d48b04dbddb88ad26`.

`RESULTS.json` records actual old/new strategy method calls in the required
isolation launcher. All 15 comparisons reach the real interval consumer.
Seven native frames retain their identity despite doubled spacing; the stock
weekend remains 1m. The old module misidentifies nine of those cases, including
both daily cases. All 854 working-source hashes match before and after.

The diagnostic declaration checks reject missing, mixed and conflicting frames.
Both accepted declarations reach an **existing Pine load refusal**, reproduced
using the exact committed pre-change diagnostic too. Unsupported Pine features
include `strategy.commission`, a visual/string operation and three identifiers.
The diagnostic is not claimed usable end to end; repairing its Pine implementation
is separate from this native-input correction.

This evidence uses synthetic native candles and an explicit 30-bar all-hours
profile to isolate interval consumption. It does not prove natural trading,
profile retention, session-clock correctness, sweep freshness, provider coverage
or runtime activation. The current default day-to-bar formula produces zero
profile bars on 1d; this change does not redefine that setting. The separate
history/readiness repair must expose unsupported or insufficient profile input.
Stop 3 remains open.

The complete raw diagnostic log and exact old source bodies remain local. Their
hashes are in `RESULTS.json`. Recreate the old source fixture bodies from the
identified base commit before rerunning:

```sh
git show 73ca4f24:modules/SmartMoneySweep.js > ogz-meta/inbox/codex/2026-12-07/smart-money-history/native-timeframe/fixtures/SmartMoneySweep.before.cjs
git show 73ca4f24:tools/strategy-parity.js > ogz-meta/inbox/codex/2026-12-07/smart-money-history/native-timeframe/fixtures/strategy-parity.before.cjs
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-07/smart-money-history/native-timeframe/fixtures/source.json \
  --fixture ogz-meta/inbox/codex/2026-12-07/smart-money-history/native-timeframe/fixtures/SmartMoneySweep.before.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-07/smart-money-history/native-timeframe/fixtures/strategy-parity.before.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-07/smart-money-history/native-timeframe/fixtures/native-timeframe.cjs \
  -- node ogz-meta/inbox/codex/2026-12-07/smart-money-history/native-timeframe/fixtures/native-timeframe.cjs
```

The source manifest pins the tested working source, including inherited bodies.
It intentionally rejects later source drift; do not change the host to imitate
the receipt. Subsequent authorized work needs its own source identity.
