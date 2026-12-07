# SmartMoneySweep consumed setup identity

December 7, 2026 UTC. Second dependency of the authorized native-history repair.
Base `7311b12ce8f3a7d1fa464377307588ea5cf85064`; reviewed source tree
`9f6f78a6d5ca82020fcc5d4c424bbcef57db7a4f`.

The strategy used rolling array positions to identify consumed sweeps. The same
native candle moved to a different index while later candles reused its former
index. The repair uses native candle timestamps, separately for each direction,
and retains consumed identities while they remain in the eligible lookback.
It preserves the existing qualification, scoring and exit calculations.

The isolated fixture executes actual old/new updates, with real profile, sweep,
score and exit calculations. Twenty update calls across three 250-row sequences
prove that new sweeps survive index reuse and an already consumed direction is
not emitted again when its candle moves through offsets. The unchanged repeated
candle control remains buy, sell, none, none: this is per-direction consumption,
not one signal total per candle. Initial old/new results match exactly.

This is module emission evidence, not selector victory, order admission or fills.
The fixture uses synthetic candles and an explicit 50-bar all-hours profile.
Consumption before downstream selection is inherited. Restart persistence,
historical rewind and shrinking then expanding the hot sweep lookback are not
covered. Observation-only and invalid-geometry branches were source-reviewed,
not independently executed in this receipt. The broader history repair and
runtime activation remain pending.

`RESULTS.json` retains all outcomes and artifact hashes. The raw log and exact
old source remain local. Recreate the latter using `git show 7311b12c:modules/SmartMoneySweep.js`
and save it to `fixtures/SmartMoneySweep.before.cjs` here. Run the fixture only
through `python3 scripts/test-isolated.py`, passing all three fixtures with
`--fixture` before `-- node <fixture path>`. The manifest pins 854 tested source
files; ten inherited bodies differ from the staged candidate and were preserved.
Later changes to those sources require a fresh identity rather than reusing this
receipt. No host state, broker account, paid model or PM2 action was exercised.
