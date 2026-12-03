# Backtester command contract — 2026-12-03

The parallel and Matrix CLI loops previously ignored unmatched arguments. For example,
adding `--confidence=0.9` to an otherwise accepted command still produced the existing
configured request: the observed parallel baseline resolved confidence 0.5, and the
observed first Matrix `conf` trial resolved 0.25. Those numbers are observations of
the pinned configuration, not proposed settings. An empty `--solo=` also broadened
Matrix from RSI to the existing validated-strategy set; an empty parallel `--match=`
broadened the selected baseline to the real sweep.

The change rejects unmatched arguments and missing, empty, whitespace-only or
next-option values at the existing CLI owners. Inline values retain everything after
the first `=` so the existing consumer receives the actual supplied value. No tuning
flag, configuration key, environment transport, fee policy or numerical default was
added. Existing typed configuration still owns tuning.

The initial syntax correction touched `tools/parallel-backtest.js` and
`tools/matrix-sweep.js`. Its verification source base was
`00e49464dd7cf5e5c4dcf0a930b7a2bc2accdf79`.
The separator-only follow-up tool hashes and observed dependency identities are in
`selection-candidate-source-identity.json`; `candidate-source-identity.json` preserves
the earlier candidate identity. Inherited dirty dependencies were restored from Git
only inside the disposable snapshot. No shared file was reset or replaced by the
verification fixture. These receipts do not silently adopt subsequent branch commits.

`RECEIPT.json` records 47 declared cases against the earlier candidate. All 12 valid cases retained the normalized
first worker request and generated configuration count. All 35 malformed/unsupported
candidate cases exited 1 with no worker request, no observed synchronous file writes
and no files in the declared output roots. On the baseline, 27 of those malformed
cases reached worker creation. The complete stdout/stderr was retained and read.

Independent review then found that explicit comma-only parallel strategy selections
normalized to an empty list, which means unrestricted strategy selection downstream.
That five-line correction reuses `parseSoloStrategies` at the existing CLI owner
to reject an explicitly supplied selection with no names. `SELECTION-RECEIPT.json`
records 10 declared before/after cases for this delta: four comma-only parallel cases
previously reached worker creation with an empty filter and now exit 1 with no worker
request, observed write or artifact file; two Matrix comma-only cases remain rejected;
four valid cases preserve request identity and configuration count. Those valid cases
include both parallel comma-list forms, intentional omission of the selector, and
Matrix RSI. The original 47-case receipt is not a claim that all 47 ran again against
the separator-only candidate.

The subsequent membership correction changes only `tools/parallel-backtest.js` on
delivered base `d72f1d19f7c0170bdff33f6659913dd7962bfb9c`.
`MEMBERSHIP-RECEIPT.json` and `membership-candidate-source-identity.json` identify
this candidate. It rejects a whole explicitly supplied list when any strategy name
is unknown. Fourteen declared actual-CLI cases ran before and after: seven formerly
accepted unknown/mixed/partial/feature/default-name inputs now exit 1 without a
worker request, observed write or artifact; the delimiter-only rejection remains;
six valid cases retain their normalized requests, generated counts and actual
registration results. All 96 observed source/configuration identity pairs matched
the pinned base plus the single-file delta. Full stdout/stderr was retained and read.

The membership owner was traced before editing. Parallel's 15-name gauntlet list is
not the complete selector vocabulary: actual registration also supports MarketRegime.
At the pinned base, the canonical `exitContracts` keys excluding the generic
`default` contract match all 16 actual built-in registrations. The existing static
accessor is `foundation/ConfigLoader.js:4472`; the selector compares complete names
case-insensitively at `core/StrategyOrchestrator.js:843` and `:1507`. Parallel's
explicit selector producer is `applySoloStrategyToConfigs` at line 187; configured
preset/gauntlet selectors and launch-profile selectors use the same typed leaf, with
no unknown canonical names found. The descriptor carries it through
`tools/backtest-worker-env.js:82` and ConfigLoader's shape check at line 738.
The custom registration API at `core/StrategyOrchestrator.js:2984` has no production
caller; the fixed runner constructs the built-ins at `run-empire-v2.js:686`.
ExitContractManager's partial contract lookup does not create selector aliases.
These are pinned correspondence findings, not a new universal strategy registry.

The membership fixture additionally loads the exact produced descriptor and invokes
the real StrategyOrchestrator constructor. All-names and no-selector cases each
register the same 16 names before and after. MarketRegime is a recognized registered
name but the current-eval profile disables its existing pipeline toggle; that
behavior remains unchanged. The fixture performs no strategy evaluation or trading.
The parent's native replay on `d72f1d19` does not include this later CLI-only delta.

The fixture executes the actual CLI, dataset/descriptor producers and ConfigLoader,
then stops at the first worker spawn with the explicit fixture exit code 73. It does
not spawn the trading worker, fabricate a report, or claim completed trades. Valid
parity covers the first descriptor plus generated configuration count for each declared
command, not every later worker. The existing per-share fee warning remains visible.
OutputPaths still creates empty directories during module loading; output-directory
architecture is outside this correction. The baseline empty output-dir case wrote
under root `worker-state`, outside the two inventory roots; its captured descriptor
and `beforeWrites` retain that evidence in local `VERIFICATION.json`.

## Current command forms

These are accepted current CLI examples, verified through descriptor creation using
the pinned source and the existing market bytes. They are not arbitrary tuning flags
or a claim that this receipt completed their trading runs:

```sh
node tools/parallel-backtest.js --real --match='^baseline$' --data=tsla --profile=current-eval --fee-profile=ttp_real
node tools/matrix-sweep.js --conf --solo=RSI --data=tsla --profile=current-eval --fee-profile=ttp_real
```

Use the isolated reproduction command below for helper verification; do not run raw
trading imports on the host. The fixture copies the recorded market bytes to the
existing `tsla` shortcut path inside the sandbox only.

Parallel accepts the existing named sweep switches or `--sweep NAME`; data,
profile, fee-profile and match/config-match retain their existing space/equals forms.
Strategy selection retains `--strategy NAME` and `--solo=NAME`, including existing
comma lists such as `--solo=RSI,MADynamicSR`. Matrix retains its
existing phase switches and `--phase NAME`/`--phase=NAME`, space/equals forms for
dataset-descriptor, data, profile, fee-profile, output-dir and solo, plus the existing
equals-only harvest value options. Existing bare data shortcuts remain accepted.
This change does not add `--sweep=NAME` to parallel or generic `--confidence`,
`--stop-loss`, take-profit or trailing-stop options. `--stocks` remains a switch,
not `--stocks=false`.

## Reproduction and retained inputs

The exact local input files are retained under `fixtures/`. `source-pin.json` contains
Git versions of the snapshot's dirty paths and both original tools. It is deliberately
local-only, as is the duplicate `alpaca-tsla-15m-2y.json` market input. Their byte hashes
are in `RECEIPT.json`; the original market path and hash are in `data-identity.json`.
The source pin can be reconstructed from `git show <sourceBase>:<path>` for the paths
listed in `before-source-identity.json`, storing each path's UTF-8 text and SHA-256
in `restore`, together with `base` and the two `owned` tool paths. The market fixture
must match the recorded hash; an unrelated dataset is not an equivalent reproduction.

The original 47-case reproduction below requires the two candidate tool hashes in
`candidate-source-identity.json`. The `before` phase replaces both tools with
their pinned Git bytes in isolation. The `candidate` phase retains the two candidate
tools while restoring the other pinned dirty dependencies there.

```sh
for verification_phase in before candidate; do
  python3 scripts/test-isolated.py \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/source-pin.json \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/cases.json \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/alpaca-tsla-15m-2y.json \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/dataset.json \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/observe-worker.cjs \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/run-cases.py \
    -- python3 ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/run-cases.py "$verification_phase"
done
```

For the historical 10-case separator-only follow-up, check the tool hashes against
`selection-candidate-source-identity.json` and run the following from the repository
root. Its local `selection-source-pin.json` has the same schema: restore dependencies
from `00e49464`, but obtain both owned tool bytes from earlier candidate
tree `bc7ad5322674e3aa4d4b97945129f2ff79404906`. Its complete restore path list is in
`selection-before-source-identity.json`. The `before` phase therefore measures the
earlier CLI repair, and `candidate` measures the five-line delta on the same
base dependencies. Pin and market hashes are recorded in `SELECTION-RECEIPT.json`.

```sh
for verification_phase in before candidate; do
  python3 scripts/test-isolated.py \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/selection-source-pin.json \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/selection-cases.json \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/alpaca-tsla-15m-2y.json \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/observe-worker.cjs \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/run-selection-cases.py \
    -- python3 ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/run-selection-cases.py "$verification_phase"
done
```

For the current 14-case membership correction, check the Parallel hash in
`membership-candidate-source-identity.json`. The local `membership-source-pin.json`
uses the same schema, with all restore bytes from `d72f1d19` and only
`tools/parallel-backtest.js` in `owned`. Its complete path list is in
`membership-before-source-identity.json`; hashes are in `MEMBERSHIP-RECEIPT.json`.

```sh
for verification_phase in before candidate; do
  python3 scripts/test-isolated.py \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/membership-source-pin.json \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/membership-cases.json \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/alpaca-tsla-15m-2y.json \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/observe-membership-worker.cjs \
    --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/run-membership-cases.py \
    -- python3 ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/run-membership-cases.py "$verification_phase"
done
```

The runner emits complete child stdout/stderr, observed worker requests, writes and
artifact inventories, plus source hashes. It uses no time cap. Compare each valid
request after replacing only the generated report-tag suffix and corresponding
state-path segment; retain every other field. Invalid candidate cases must exit 1
with no worker request or write. Verify every observed production dependency/config
hash against the base, and each owned tool against its phase's expected hash.

## Publication boundary

The reviewable publication set is this README, `RECEIPT.json`,
`SELECTION-RECEIPT.json`, `before-source-identity.json`,
`candidate-source-identity.json`, `selection-before-source-identity.json`,
`selection-candidate-source-identity.json`, `data-identity.json`, and these fixture
helpers: `cases.json`, `selection-cases.json`, `dataset.json`, `observe-worker.cjs`,
`run-cases.py`, `run-selection-cases.py`. Production changes are the two source files
above.

Membership follow-up additions are `MEMBERSHIP-RECEIPT.json`,
`membership-before-source-identity.json`, `membership-candidate-source-identity.json`,
`fixtures/membership-cases.json`, `fixtures/observe-membership-worker.cjs` and
`fixtures/run-membership-cases.py`, together with this README and the Parallel-only
source delta.

Keep `fixtures/source-pin.json`, `fixtures/selection-source-pin.json`,
`fixtures/alpaca-tsla-15m-2y.json`, `before-cli.log`, `candidate-cli.log`,
`selection-before.log`, `selection-candidate.log`, the expanded `VERIFICATION.json` and duplicate
`command-contract.patch` local. Their retained identities support review without
publishing duplicated historical source/data or raw output. Parent owns the
independent review, changelog entry, atomic commit and push. This lane performed no
staging, commit, push, paid review, broker call or runtime activation.
The membership follow-up also keeps `fixtures/membership-source-pin.json`,
`membership-before.log` and `membership-candidate.log` local.
