# Native-first historical insertion — producer repair

The prior live activation supplied the required history but exposed a 118.6-second
synchronous startup block. Its failed acceptance and raw-evidence identities are
retained in `../strategy-history-readiness/activation/RECEIPTS.md`.

The isolated reproduction identified repeated IndicatorEngine replay. When a
current native candle arrived first, each older history bar inserted immediately
before it replayed the entire growing history. For one 250-bar frame this applied
31,375 candles and captured 31,873 checkpoints, taking 13.33 seconds in the retained
run. It was doing progressively more work to reconstruct the same prefix.

The existing pre-latest checkpoint already owns that prefix. IndicatorEngine now
restores it and applies the missing/latest pair when the missing timestamp is
immediately before latest and history still fits within its first chunk. Full and
multiple chunks, older interior insertions, retained revisions and later native
updates keep their established processing owners. No wrapper, module, config,
watchdog threshold, strategy policy, throw or default substitution was added.

The final-candidate reproduction applies 499 candles and captures 499 checkpoints
in 0.852 seconds, with an exactly equal complete indicator snapshot. This is a
measured result on synthetic input, not a guaranteed production duration. A prior
candidate's 0.661-second observation is retained privately and is not the timing
claimed for the final source.

`parity.json` compares the exact old and new engine blobs under the same isolated
dependencies. Across 332 input events it compares every intermediate snapshot,
state, candle and render series, both retained chunks and all three checkpoints.
Cases include native-first history, later revisions/continuation, an interior
hole, exact capacity and two-chunk retention. All compared values are equal.
The production modules ran only through the mandatory isolated launcher. No Jest
was added or run; no broker, order or real state was accessed by these fixtures.

To repeat either finite observation from the repository root, use a fresh label:

```bash
python3 ogz-meta/inbox/codex/2026-12-04/history-replay-stall/fixtures/verify.py parity --label fresh-parity
python3 ogz-meta/inbox/codex/2026-12-04/history-replay-stall/fixtures/verify.py profile --label fresh-profile
```

The helper invokes the mandatory isolated launcher. It preserves existing logs;
the profile uses the current working source, while parity uses the pinned engine
blobs recorded in `candidate.json` and the current isolated dependencies.

Source/evidence:

- `candidate.json` and `candidate.patch`: exact one-file source change.
- `before-profile.json`, `after-profile.json`: actual hydration/CandleProcessor/
  IndicatorEngine measurements and complete indicator snapshots.
- `parity.json`, `fixtures/parity.cjs`: exact supplied source blobs and declared
  synthetic comparative scenarios; `fixtures/profile.cjs` is the finite timing
  reproduction. Private logs retain original output and recorded hashes.
- `REVIEW.md`: independent aligned Astra investigation under Trey's Mercury
  exception. The source result is frozen before author evidence is read.

The first timing fixture attached instrumentation to an instance; the engine's
checkpoint correctly rejected cloning those functions. Instrumentation was moved
to its prototype within the isolated fixture. No production code was changed to
accommodate it. An initial candidate was tightened to retain original chunk
ownership; only the final candidate is delivered.

Limits: this does not replace full replay for arbitrary older insertions or mature
multi-chunk recovery. Two distinct native bars preceding older history can still
exercise that more expensive path. Universal hydration-latency removal is not
claimed. The root synchronous hydration loop remains and further observed stalls
must be handled explicitly. Fresh paper activation is a separate step; a source
review and numeric parity do not prove live loading. RSI unavailable-input receipt
work and Stop 3 policy remain open. Ntfy remains with Trey.
