# Customer-control register reconciliation — December 16, 2026

Trey reaffirmed that the current walk establishes configurable, observable plumbing.
Profitable parameters come later. This task reconciles the two existing running
sheets and their startup instructions; it changes no trading number, production
module, saved state or running process.

## Current evidence

Source HEAD: `1a84246b6330a404a19ef881708d2e0fcff36a96`, branch
`codex/archive-legacy-env`. The working tree retains inherited production/config
changes. The exact observed ConfigLoader and canonical-file hashes are in
[settings-view.json](settings-view.json); HEAD/working differences and census
identity are in [inventory-summary.json](inventory-summary.json). Observations use
Pacific timestamps. A source/configuration snapshot is not the running bot's value.

- [Running values sheet](../../2026-12-10/provisional-values-register/README.md)
  retains the original provisional policies and prior evidence, and now links
  [every numeric path](../../2026-12-10/provisional-values-register/current-numeric-inventory.csv)
  in the two canonical files' committed/working union: 3,266 paths, including
  96 explicitly provisional entry-confirmation numbers. It records six inherited
  numeric differences without accepting or replacing them.
- The isolated actual `ConfigLoader.getSettingsView()` returned 1,540 descriptors:
  1,261 numbers, 192 booleans, 66 strings and 21 arrays. The census matches 1,260
  numeric paths directly, one through its exact profile-owner source receipt, and
  13 through an array descriptor. The different counts
  are not a missing-row assertion: the view exposes resolved paths, whereas the
  census includes inactive profiles, internal settings and numeric array members.
  No match is inferred by coincidentally equal values.
- [The truth/observability catalog](../../2026-12-08/bot-observability-catalog/README.md)
  keeps the question, producer/consumer, inspection surface, evidence level and
  limits. Existing OBS identifiers and historical runtime proof remain unchanged.
- Both sheets were already required reading in root `AGENTS.md` and the Alignment
  entry point. This delivery adds Trey's explicit distinction between working
  customer controls, provisional numbers, later calibration and runtime acceptance.

## Verification performed

The only module import ran through the mandatory disposable helper:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-16/control-register-reconciliation/fixtures/settings-view.cjs \
  -- node ogz-meta/inbox/codex/2026-12-16/control-register-reconciliation/fixtures/settings-view.cjs
```

It completed with exit 0. Complete stdout is [settings-view.json](settings-view.json)
and stderr is [settings-view.log](settings-view.log). Credentials were synthetic,
network and host state excluded, `loadDotenv:false`, paper role explicitly selected.
The helper reads descriptors; it does not send a Save, construct trading strategies,
submit an order or touch the customer's real environment. It observes the inherited
working ConfigLoader, not a clean candidate or actual activated bot.

[build-inventory.py](build-inventory.py) reads JSON and Git blobs without importing
bot modules. It verifies the descriptor source hashes, recursively enumerates all
numeric leaves, keeps arrays and absent values explicit, and writes the dated CSV
and summary. Booleans are excluded from numeric counts. The original sheet still
records nonnumeric confirmation methods, frames and calibration statuses.

## Remaining plumbing and proof

The current source-owned EMA 9/20 pair, internal confidence-sizing curve, inherited
aggregate-exposure control and customer Save/browser acceptance gaps are recorded
in the same values sheet. Source and descriptor evidence do not prove a complete
customer round trip. A configured value with no effective consumer or no intended
customer surface remains a plumbing issue. Existing settings and operator risk rules
are not overwritten with arbitrary numbers.

This census does not enumerate every numeric literal throughout the repo, classify
every number as an adjustable trading choice, prove precedence between all profiles,
or certify all strategy behavior. Known source-owned gaps remain explicit rather
than being disguised as calibrated defaults. The old research links retain their
source/date limits and are not promoted to current consumer proof by this census.

The previous repair batch still needs running paper acceptance. Restarting a shared
checkout would load inherited executable changes as well as the pushed repairs;
the retained startup recovery state also needs its correct reconciliation path.
No recovery flag was cleared, position deleted or restart performed by this task.

## Keeping the same inventory current

During a later authorized reconciliation, rerun the descriptor helper into these
receipt paths, then run `python3 ogz-meta/inbox/codex/2026-12-16/control-register-reconciliation/build-inventory.py`.
Inspect the diff and source identity before accepting the refreshed snapshot. The
tracked sheet is an evidence index, not an automatic production configuration writer.
Historical versions remain in Git. Refreshing counts never substitutes for proving
the specific setting's writer, actual consumer and visible receipt.
