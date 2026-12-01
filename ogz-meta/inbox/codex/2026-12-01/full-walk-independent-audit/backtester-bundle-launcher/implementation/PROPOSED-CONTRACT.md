# Proposed existing Matrix bundle contract

Status: proposal for parent review before source editing. No implementation, import, test, provider call, git mutation or runtime action has occurred in this continuation. The approved native same-close ordering is unchanged and outside this proposal.

The change belongs to the existing JavaScript Matrix controller and its report/integrity consumers. It carries an explicit dataset declaration into the existing typed worker helper; it does not create a new engine, UI, server route, broker or frame-selection policy. Ordinary single-file callers retain their current input and behavior.

**1. Exact CLI and dataset input**

Add both spellings:

```text
--dataset-descriptor PATH
--dataset-descriptor=PATH
```

The new mode requires explicit `--profile NAME` and `--fee-profile NAME`. Existing strategy/phase/output selection continues to work. Existing single-file invocations using `--data`, a data shortcut, or the current single-file default retain their existing profile behavior; no existing caller acquires a new mandatory argument.

An explicit dataset descriptor and an explicit `--data`/positional data shortcut are mutually exclusive, regardless of order. The controller must track whether a data selector was supplied; its existing default file must never silently win over the new option. Duplicate/conflicting dataset selectors, missing option values, unreadable/invalid JSON and invalid descriptor shape produce an input failure before worker launch. No fallback to the default dataset. `--stocks` retains its existing role as an assertion against resolved asset identity, not a way to rewrite the descriptor.

The dataset file is a projection of existing native descriptor fields, not a full worker run descriptor. Its exact top-level keys are:

```typescript
type MatrixDatasetDescriptor = {
  schemaVersion: 1;
  identity: {
    broker: string;
    assetClass: string;
    tradingPair: string;
    symbols: string[];
    candleTimeframe: string;
  };
  data:
    | { candleFile: string }
    | { streams: Array<{
        candleFile: string;
        symbol: string;
        timeframe: string;
        provider: string;
        feed?: string;
        adjustment?: string;
        sessionProfile?: string;
      }> };
  overrides: Record<string, unknown>;
};
```

All four top-level fields are required; `overrides: {}` explicitly means no additional declared baseline overrides. The `identity`, `data` and override leaf/value rules are the existing ConfigLoader contract, including its one-file-or-streams distinction, broker/asset pairing, configured stream coverage and override allowlist. Unknown fields are not silently ignored. This file intentionally cannot set worker state locations, report tags, service activation or fees by bypassing the existing profile selection.

All relative descriptor and candle paths resolve against `PROJECT_ROOT`, matching current Matrix/worker-helper path handling. There is no new descriptor-directory-relative exception. Preserve the raw descriptor file SHA-256 and its absolute source path, then normalize candle paths once. Do not rewrite input files or the supplied descriptor.

No timeframe lists are added to this input schema. Observation frames and entry frames continue to come from the explicitly selected existing configuration/profile. Current descriptor overrides do **not** allow `orchestrator.mtfTimeframes` or `orchestrator.entryTimeframes`; this change must not expand that allowlist. ConfigLoader's existing requirement for every configured symbol × observation frame remains authoritative. A missing stream is a failed input, not permission to resample or select another frame set.

Source: [Matrix CLI](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:966); [native descriptor fields](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:786); [override allowlist](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:666); [stream admission](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:1839).

**2. API boundary and ownership**

The public shared API remains `buildBacktestWorkerEnv(options)` / `buildBacktestRunDescriptor(options)`. For a bundle, Matrix supplies `streams` and `instrumentIdentity`; for the existing one-file path, it supplies `dataFile` as before. `dataFile` and `streams` are never sent together. The helper already has this interface; no alternate worker builder is needed.

Inside `tools/matrix-sweep.js`, the existing `runMatrix(configs, dataInput, ...)` and `runWorker(config, dataInput, ...)` plumbing accepts either the existing filename string or a validated dataset object. Normalize once at the controller boundary so every trial receives the same dataset. These functions are currently private, so this proposal does not create a new exported runner API. The exported `tryReadReport` may gain an optional final expected-dataset/worker-receipt argument; its existing three-argument single-file callers remain valid.

Matrix continues to own its generated worker tag, isolated state/report paths, `freshStart: true` and disabled external services. The dataset file cannot override those fields. The user-selected existing tuning profile owns the launch profile through the existing helper. Explicit identity is preserved for the bundle; it is not derived from the first filename. For descriptor `data.candleFile`, the existing filename/identity consistency rule still applies.

New controller input/receipt errors must be explicit failed results with named stage and reasons, producing a nonzero command outcome where admission fails. This does not authorize adding trading-path throws, guards, error suppression or new policy. Existing external-input validation remains the owner of schema errors; fix any new producer inconsistency in the controller before launching a worker.

Source: [existing helper interface](/opt/ogzprime/OGZPMLV2/tools/backtest-worker-env.js:82); [current Matrix producer](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:534); [current exports](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:1136).

**3. Exact precedence: declared baseline, then generated trial**

For each trial, produce the final flat override object as:

```javascript
effectiveOverrides = { ...declaredOverrides, ...generatedTrialOverrides };
```

The generated trial wins only for keys it actually produces. This is the existing Matrix grid's purpose: test that trial's strategy selection, confidence, stop/target or configured parameter leaves. It is not permission to add new sweep dimensions or alter identity/data. Declared leaves absent from the generated trial remain intact. A confidence-only phase does not silently override a declared stop just because another phase can generate that stop leaf.

The resulting ConfigLoader order stays: existing selected configuration/launch profile → tuning-profile overlay → fee-profile overlay → final descriptor override object. No precedence within ConfigLoader changes. The fee profile remains required and cannot be replaced by arbitrary fee leaves, which are not on the descriptor override allowlist.

Each trial report records:

```typescript
overrideReceipt: {
  declared: Record<string, unknown>;
  generated: Record<string, unknown>;
  effective: Record<string, unknown>;
  replacedDeclared: Array<{
    path: string;
    declaredValue: unknown;
    generatedValue: unknown;
  }>;
  resolved: Record<string, unknown>; // existing workerEnv.overrides
}
```

`replacedDeclared` includes every overlapping declared/generated key, even when values are equal. The corresponding profile names, actual worker descriptor hash and resolved configuration fingerprint remain in `workerEnv`. Thus a declared `strategies.soloFilter` is visibly replaced by the current trial's generated strategy filter; it is never silently presented as the unchanged baseline. Do not change strategy eligibility, per-strategy execution, current grid values or frame policy in this repair.

Source: [generated override ownership](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:332); [generated strategy filter](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:502); [ConfigLoader overlay order](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:996); [resolved worker receipt](/opt/ogzprime/OGZPMLV2/tools/backtest-worker-env.js:165).

**4. Dataset and trial report contract**

Reserve the Matrix aggregate filename before launching workers. Persist an immutable input receipt beside it with the same basename and `.dataset.json` suffix. The receipt contains the dataset descriptor source path/hash (or the ordinary single-file source), exact declared identity, normalized native `data`, declared baseline overrides, and one file receipt per supplied stream. Each file receipt contains `candleFile`, raw-byte `sha256`, declared `symbol`, `timeframe`, `provider` and any supplied `feed`/`adjustment`/`sessionProfile`. The ordinary single-file receipt uses its existing resolved identity; absent optional provenance remains absent.

Hash the exact bytes of this persisted receipt; do not put its own hash inside itself. Every aggregate and trial result carries:

```typescript
dataset: {
  manifestPath: string;
  manifestSha256: string;
  receipt: object; // exact persisted input receipt
};
```

Hashing input files identifies the supplied bytes; it does not certify candle validity. Native admission remains the candle-content owner. A missing/unreadable file stops input admission; no guessed hash or reduced stream list is permitted. Once the receipt is made, every worker report must account for those same files and hashes. A worker that reads changed bytes produces an explicit evidence mismatch and cannot be ranked as a clean comparable trial.

Keep existing `workerEnv`, `reportPath`, financial metrics and error fields. Add the native report's complete `inputAdmission`, `dataCoverage` and `configuration` receipt to the Matrix result, without projecting away stream entries. Retain these fields on failed results when an actual report exists. A nonzero child outcome may be read for diagnostics but must never be converted into success by finding a report file.

For every bundle trial, report matching must establish a one-to-one correspondence between declared stream keys `(symbol, timeframe)` and native coverage's `(declaredSymbol, timeframe)`, with equal resolved file path, file SHA-256 and supplied provenance. Keep the native canonical `symbol` alongside `declaredSymbol`; do not silently replace one with the other. Native report order may follow configured scheduling order, so compare by stream identity, not array position. Preserve all native per-stream admission, row counts and time-boundary fields.

Existing worker-tag lookup remains. For the expected worker, its native `configuration.fingerprint` must match the existing worker receipt fingerprint; the native configuration receipt exposes that fingerprint, not a guessed descriptor-hash field. The worker receipt separately retains its actual descriptor hash. A missing/wrong report, incomplete execution, dataset mismatch or missing required evidence is a failed result, not a zero-trade success. A completed native report with zero trades remains a legitimate completed replay.

For bundle results:

- `dataFile: null`; retain `dataset.receipt.data.streams` instead of selecting a first file.
- Legacy scalar `timeframe: null`; retain `identity.candleTimeframe` as the declared identity field and copy actual `dataCoverage.scheduling.observationOrder` / `entryOrder` into `frameScope.observationTimeframes` / `entryTimeframes`. These fields report existing resolved behavior; they do not choose it.
- Preserve `dataCoverage.coverageMode` and `coverageBasis: "provided_rows"`. Completion means all supplied rows were processed under native completion semantics, not full exchange-calendar availability.
- Bundle output labels can use `native-streams-` plus the input receipt hash prefix; a filename must not claim the first symbol represents the entire run.

Ordinary single-file labels/fields remain unchanged, with additive evidence fields. Matrix CSV remains a summary: add `coverageMode` and `datasetManifestSha256`, leave the bundle's scalar timeframe blank, and keep full per-stream evidence in its paired Matrix JSON and linked native report. CSV alone is not an integrity receipt; no Command Center/UI changes are included.

Source: [native admission/completion](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:582); [native coverage fields](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:681); [configuration receipt shape](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:2602); [current Matrix projection](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:664); [single-frame labeling](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:476); [aggregate/CSV writer](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:882).

**5. Integrity and StrategyLab consumers**

Retain the existing single-file `validateMatrixRun({ matrixReportPath, outputDir, dataParityStamp })` call. Extend that API for bundle evidence with one separate optional input:

```typescript
dataParityStamps: Array<{
  symbol: string;
  timeframe: string;
  provider: string;
  stampPath: string;
}>;
```

Do not accept both legacy `dataParityStamp` and bundle `dataParityStamps` for the same bundle. The new array maps every declared stream exactly once to an existing, actually supplied parity artifact. Resolve paths under the documented project-root convention, read/hash each supplied artifact, and preserve its full content/path/hash in the integrity detail. Do not invoke the parity producer, a provider or a broker from Matrix or this validation path.

For a bundle, coverage validation operates on all stream records, not `matrix.dataFile` or one top-level expected count. Match the input receipt and native hashes/identities, require native admission/completion facts, and reconcile reported accepted/processed counts with the native expected row counts. Aggregate counts must equal the sums of their corresponding per-stream fields. Preserve native failures and the provided-row coverage basis. No synthetic expected calendar, fill events, positions or event history are introduced.

The bundle parity detail is a new variant:

```typescript
details.dataParity = {
  kind: "native_streams",
  ok: boolean,
  status: "PASS" | "FAILED-DATA-PARITY",
  checks: { provenance: boolean, sameWindow: boolean, groundTruth: boolean },
  streams: Array<{
    symbol: string, timeframe: string, provider: string,
    candleFile: string, dataFileSha256: string,
    stampPath: string | null, stampSha256: string | null,
    stamp: object | null,
    ok: boolean, errors: string[]
  }>,
  errors: string[]
};
```

Each supplied stamp must match its stream's file/hash, symbol/timeframe and declared provider through the existing stamp's `campaignProvenance.provider`; supplied feed/session information must not conflict with the stamp's recorded provenance. Its existing status/check/timestamp requirements still apply. Preserve unavailable provenance as unavailable; do not manufacture optional fields or relax existing parity criteria. Every aggregate parity check is the conjunction of the actual corresponding checks across all declared streams. Missing, duplicate, extra or mismatched evidence makes `ok: false`; missing records remain represented with reasons. One valid file stamp cannot cover the bundle.

Keep the existing top-level integrity statuses and booleans. Use bundle integrity version 2 to identify the per-stream detail; legacy single-file version 1 remains accepted. Overall `PASS` still requires all existing checks, including parity. Do not rename the existing accounting-backed `identity` flag or redesign unrelated ledger/lifecycle checks in this change. Bundle file/stream correspondence is explicit within coverage/parity detail.

`assertLabIntegrity` must branch on the bundle detail, require complete matching stream evidence, and preserve the existing refusal when parity is missing or failing. It must not require a fictional aggregate `dataFileSha256` or infer completeness from a nonempty array. Keep the current financial/sample/verdict logic. Extend normalized Matrix results and dossier evidence to retain the dataset receipt/reference, override receipt, full native coverage and integrity detail; keep worker-report pointers. Render bundle symbol/frame scope as bundle scope, not a single-frame strategy result. The JSON evidence must retain every supplied stream even when Markdown uses references to avoid repeating full records.

Matrix itself does not start manufacturing integrity stamps. It writes execution results; the existing integrity API consumes explicit evidence afterward. Without complete parity evidence, a replay can be mechanically complete while remaining ineligible for StrategyLab's verified dossier path. This separation is intentional and must be visible.

The existing parity producer is Alpaca-oriented and emits one stamp per symbol/timeframe with provider provenance. This proposal does not claim that it already supplies valid Kraken parity, expand that producer or create a new broker/reference source. Such missing evidence stays explicit.

Source: [current integrity API and single-file expectation](/opt/ogzprime/OGZPMLV2/tools/campaign-integrity.js:353); [current parity consumer](/opt/ogzprime/OGZPMLV2/tools/campaign-integrity.js:305); [stamp writer](/opt/ogzprime/OGZPMLV2/tools/campaign-integrity.js:437); [Lab admission](/opt/ogzprime/OGZPMLV2/tools/campaign-integrity.js:508); [Lab result/evidence retention](/opt/ogzprime/OGZPMLV2/tools/strategy-lab.js:223); [actual parity producer fields](/opt/ogzprime/OGZPMLV2/tools/data-parity-check.js:456).

**6. Scope and evidence required before delivery**

Expected production edits are `tools/matrix-sweep.js`, `tools/campaign-integrity.js` and `tools/strategy-lab.js`. The shared worker helper already accepts streams; only an additive receipt field should be needed there if the controller cannot preserve a required resolved fact directly. No ConfigLoader allowlist change, native runner/scheduler change, trading module change, Python Matrix change, Parallel campaign expansion, data-parity producer change or frontend/server edit is included.

Later authorized verification must use `scripts/test-isolated.py`, explicit synthetic fixtures, complete logs/child exits and no timeout. It should establish preserved single-file behavior; actual bundle forwarding and native report correspondence; generated-versus-declared override precedence; unchanged observation/entry policy; retained zero-trade completion; missing/changed/duplicate input evidence failures; per-stream coverage retention through Matrix and StrategyLab; and refusal of absent or mismatched parity. Synthetic receipt tests can test admission/refusal mechanics; they cannot be represented as actual market-data parity or real profitability. No new Jest suite or runtime/provider operation is proposed.

This proposal is deliberately submitted before source edits. The input option name, strict projection schema, required explicit profiles for the new mode, trial-wins override rule, additive report fields and bundle integrity variant are concrete proposed design choices for parent review, not claims that the repository already implements them.

**Continuity and source receipt**

At the start of this continuation all ten parent-accepted operating identities and their required line counts matched again. The previous full/ranged reads remain valid; no changed guidance required rereading. All 20 prior intake source pins also matched current files. Branch: `codex/archive-legacy-env`; HEAD: `1416c23f1fb74029d883c9232748bbc3e13ab4a8`; staged index empty; 21 inherited tracked dirty paths preserved. The giant untracked tree was not enumerated.

This continuation refreshed only bounded source needed for the input, precedence and report contracts. Newly read parity source was `tools/data-parity-check.js:456–528`; no parity operation or real artifact was accessed. Additional reads were ConfigLoader 666–691, 901–1018, 2247–2265, 2378–2395 and 2602–2625; Matrix 332–386, 534–566, 882–925, 966–1106 and 1131–1155; worker helper 165–218; campaign integrity 268–304 and 437–500; StrategyLab 315–372 and 421–493; native runner 1–25, 374–395, 574–590 and 681–722. The ConfigLoader 2602–2625 read incidentally exposed the beginning of its adjacent ORB configuration helper; no ORB work or conclusion followed. Other cited ranges reuse the unchanged, parent-verified intake source reads. No prior frozen artifact was altered.

Current source identities for the proposed change and its immediate consumers:

| Source | SHA-256 |
| --- | --- |
| `tools/matrix-sweep.js` | `66fd5987c21e7c3dda5f3fd20b5888b193f3b1be30e5f7e871a0d77db27e043b` |
| `tools/backtest-worker-env.js` | `38e2b6c5c9665f83816ec5fbb9573db218d20e061536678b26aee0d93a9db293` |
| `foundation/ConfigLoader.js` | `9b6c17b32d32b958b1832704fb96788e471d9f8e1aa9ddb60493fc51048f50eb` |
| `core/BacktestRunner.js` | `7c9916c8b1110184f28b6784a0b25794b02dc6e5e53eecd5ff4214174d3b4f5b` |
| `tools/campaign-integrity.js` | `43480f6a456ec9bcd4d2f0ebeef7fc6f22fd9c403743518ba8e3a48fe76f9bbf` |
| `tools/strategy-lab.js` | `d3a9d6dd1de8003d92bc1e775634062386fa87b97847bfff645ba4cf6b146e31` |
| `tools/data-parity-check.js` | `e4b8dbe9295c8402297b359a54c59bf0b4b2f380ad62f70e03988e173f084f31` |
