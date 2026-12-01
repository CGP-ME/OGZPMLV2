# Lab stop display — author results

The Lab-only correction preserves `nameMeaning`, `lockedSLMeaning` and `stopLossMeaning` through normalization. New generated-trial identifiers are labeled accordingly in the best-result section and evidence text. The known configured stop magnitude appears separately from the canonical baseline, with explicit **before final trade contract** scope. No stop is inferred from a baseline-bearing name, old scalar, override payload or receipt lacking the producer meaning.

The genuine saved new Matrix result now renders:

```text
Best generated trial: RSI_lockedsl0.8_def_c10 …
Configured stop input magnitude (before final trade contract): 10%
Canonical stop baseline magnitude: 0.8%
```

The exact signed `-10` remains in the copied worker receipt. The genuine older report retains its stored `0.8` scalar and original name, but the new renderer says the configured stop and canonical baseline are unavailable because the explicit meanings/receipt were absent. Derived missing-receipt and missing-meaning controls likewise avoid inference. Existing normalization output is byte-for-value equivalent after excluding the three added metadata keys; names, numeric values, metrics, ranking code, admission and execution were not changed.

Only `tools/strategy-lab.js` was edited. Before SHA-256: `57f7dac582243a0225b3310c345c5c71eb52dab77a01fcd14e2a1942973c7582`. Candidate SHA-256: `752ee957474375f4060e43348abab18f6352a755c79400da1ed0851f920e330d`. `CANDIDATE.patch` is the complete incremental diff; `before/` and `candidate/` retain exact bytes. The existing Matrix stop packet's 252-artifact freeze remains separate and unchanged.

One verification attempt ran through `scripts/test-isolated.py`: launcher exit 0, actual Node child exit 0, 17 named checks, no timeout, no source drift and no artifact-export errors. The fixture compiles the exact before/current Lab source into separate isolated module instances, appending only an export of the existing private normalizer and empty-dossier scaffold. It does not modify their function bodies or production exports. It calls the real normalizer, real `summarizeTrades` and exported `renderMarkdown` against byte-exact saved Matrix/native reports. The resulting containers and Markdown are explicitly labeled `RENDERING_ONLY_NOT_ADMITTED`; the evidence-row metadata is a rendering scaffold, not proof that the admission-gated collector accepted this report.

The real `buildStrategyLab` entry point was also called before and after. Both refuse the unstamped saved nonzero report with the same missing-full-green-integrity error. No integrity PASS was fabricated and no trading worker ran. This proves presentation and preserved refusal, not positive nonzero admission or execution behavior. Earlier execution/admitted-dataset evidence retains its original separate scope.

Exact invocation, fixture hashes, full launcher/child stdout and stderr, source identities, before/after normalized values, Markdown and admission refusals are under `runs/rendering-01/`, linked by `EVIDENCE-INDEX.json`. Fifteen inherited dirty dependencies were restored only inside the disposable snapshot to pinned committed bytes at `5da3ecd139df610e742ac90569fdc143f16a1ea6`; no host configuration or trading module was edited/imported. The ten operating identities remained unchanged and parent-accepted complete reads were reused. No helper/page/policy/other-source edit, provider/runtime/git action or shared CHANGELOG/index write occurred. Independent review and delivery remain parent-owned.
