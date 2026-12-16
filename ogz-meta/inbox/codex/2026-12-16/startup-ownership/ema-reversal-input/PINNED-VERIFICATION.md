# Exact candidate verification — EMA reversal ownership

The parent isolated tree `5d95efb7be47179ef6f9e0a5ec4e2d849d785024` against `0ecb0459b3522d1e2a6bc832bc014eb2969047f2`, applying only the four-file EMA delta. Unrelated working changes, including pending LIMIT/ORB work and inherited StateManager/ConfigLoader edits, were replaced with this candidate's committed dependency bytes inside the disposable helper before imports. The working checkout and operator state were not changed by this verification.

The existing actual-owner fixture completed with exit 0 and 19 cases. Its original before/after author evidence remains separately qualified in README.md. The pinned result retains the actual selected EMA signal, frozen policy, persisted long/short position, state reload and coordinated exit decision. The entry signal, MA values and confidence are unchanged. Generic EMA9 remains absent, while each new frozen strategy contract carries its own measured 9/20 pair and formula identity. The same history changing against the saved direction now triggers the existing invalidation for both long and short. An unchanged or flat pair does not reverse. Missing legacy data, wrong timeframe, invalid history or another formula remain explicitly unevaluated with an alarm; the existing stop-loss decision remains active. Changing the generic EMA periods does not rewrite the saved strategy formula.

The fixture explicitly fixes quantity at two shares, so this is not sizing verification. It invokes actual exit decision owners but does not submit a final close order, exercise a live broker or boot the full runner. Source/isolated truth is separate from PM2 activation and customer-visible output. Independent review remains a separate delivery requirement.

Complete output: [pinned-verification.log.gz](pinned-verification.log.gz). Parsed complete result: [pinned-result.json](pinned-result.json.gz). Exact source: [candidate-source-identity.json](candidate-source-identity.json). [Compression manifest](compression-manifest.json) verifies lossless receipt compression; expanded originals remain local.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/ema-reversal-input/fixtures/candidate-source.cjs --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/ema-reversal-input/fixtures/pinned-run.cjs --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/ema-reversal-input/fixtures/ema-reversal-input.cjs -- node ogz-meta/inbox/codex/2026-12-16/startup-ownership/ema-reversal-input/fixtures/pinned-run.cjs
```

The compressed CJS fixture holds only pinned repository source and source identity. It reconstructs those bytes only inside mandatory isolation; it is not an alternate running checkout, host helper bypass or operator-data snapshot.

Delivery packaging: complete expanded logs/results and JSON source pins are retained locally and delivered as lossless gzip files. [Archive identities](delivery-archives.json) preserve original and compressed SHA256. Historical source manifests refer to the original bytes. Decompress a JSON source pin to its original `.json` filename before passing the recorded `--fixture` argument; the launcher does not accept `.gz` fixtures. Source overlays operate only inside its disposable namespace.
