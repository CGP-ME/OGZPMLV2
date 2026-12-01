# Lab stop-display evidence assessment

**The saved behavior supports the reviewed normalization/rendering correction and preserves the observed admission refusal. No material contradiction with the frozen source conclusion was found.** It does not prove positive nonzero Lab admission, a complete campaign, new worker execution, or an actual stop exit.

Source first remains immutable: `SOURCE-DELTA-FREEZE.json` SHA `db0f3b034d69330ec5b5c9cdcb88cf9a7e0951821a784bc7efe22bea1faac3ba`. Author evidence was opened only after the parent accepted that freeze and released `lab-stop-display/FREEZE.json`, SHA `b2349bb7bdcd2d32551732f791d30f2ee9446f908d0ede13666e58c73bbe3f98`. All 56 original artifacts, totaling 8,485,615 bytes, match their recorded hashes/sizes. All 26 base64 ARTIFACT exports in the full stdout match their saved decoded artifacts. The additive parent archive/manifest was not opened or relied on.

The exact Lab candidate is SHA `752ee957474375f4060e43348abab18f6352a755c79400da1ed0851f920e330d`, before SHA `57f7dac582243a0225b3310c345c5c71eb52dab77a01fcd14e2a1942973c7582`. All five declared source pins match final tree `94d0c8a43b9ebc608b0e6455b18811974408c052`. All fifteen restored dependencies decode to their declared committed bytes and also match that final tree. This is identity verification of the declared sources, not a claim that every path in the whole tree was executed.

## Actual attempt and instrumentation

`runs/rendering-01/receipt.json` records one isolation-launcher attempt, exit 0, no timeout, no source drift and no export error. The actual Node child also exits 0 with empty stderr. Launcher stderr contains only the isolation notice. The complete child stdout reports 17 named checks; their meaning is determined by the fixture and outputs, not the green count alone.

The complete `display-controls.cjs` fixture was read. It compiles the exact before/current Lab source into separate isolated module instances, appending only an export of the real private `normalizeMatrixResult` and `emptyDossier` functions (`19-38`). It calls those functions and the exported `summarizeTrades`/`renderMarkdown`; it does not replace their bodies. `verify-display.py` restores pinned dependency bytes only inside isolation, verifies source/input hashes, supplies synthetic unusable dotenv values and runs the child without a timeout. No trading worker is launched.

The rendering containers are deliberately constructed (`display-controls.cjs:46-70`). Best, median and worst are assigned the same normalized row; the sample count, verdict and evidence row are scaffolded. They say `RENDERING_ONLY_NOT_ADMITTED`. The same saved new native report supplies the trade-summary rendering for all six containers, including the legacy examples. This is not separate legacy execution evidence or a test of ranking/sample selection.

## Observed output

| Saved case | Material result |
| --- | --- |
| Before source, genuine new report | The normalized row already has scalar 10 and the worker receipt, but drops all three meaning fields. Markdown shows `Best config: RSI_lockedsl0.8_def_c10` and no configured-stop/baseline lines. |
| After source, same genuine new report | All three meanings survive. Markdown shows `Best generated trial`, configured magnitude **10%**, canonical baseline **0.8%**, and `generatedTrial=` evidence text. Signed **-10** remains in the receipt. |
| Before/after genuine legacy report | Stored scalar 0.8 and original name remain. The new metadata values are null; after Markdown displays both new numeric meanings as `unavailable`. It does not retroactively call the old scalar a resolved input. |
| Derived missing-stop-receipt control | Scalar 10 and known meanings remain, but configured input displays `unavailable`; the separately known baseline still displays 0.8%. |
| Derived missing-meanings control | Receipt still contains -10, but configured input/baseline display `unavailable` and the name retains the old `Best config` label. |
| Real builder, before and after | Both `buildStrategyLab` calls refuse the genuine unstamped new report with the identical `missing full-green integrityStamp` error. |

I compared complete saved before/after normalized JSON objects after excluding exactly the three new metadata keys: all remaining values match for both genuine reports. The derived outputs differ only by the explicitly removed receipt or nulled meanings. Every best/median/worst object in the saved containers equals its saved normalized object. All six Markdown files were read completely.

The new Matrix input is byte-identical to the previously assessed R2 report, SHA `3fc73079619eb7a5b208c7d6c9b24fb032e42df7ab2fb0f614ffa85879657d89`; native input is `d65785e8f5142577c49125d94b6ba47d224469666afe22dd1586d11d7c903427`. The genuine legacy Matrix input is byte-identical to the earlier nonzero packet, SHA `643ab8659fda49b43ffd377dbe8dbfb52beabd7389183aef9d21019624f1e69e`. Both Matrix inputs have no top-level integrity stamp. No synthetic PASS was inserted.

## Evidence boundary

The real builder calls fail at admission before collecting a result (`display-controls.cjs:122-130`). Therefore the newly retained `nameMeaning` on an admitted collector evidence row (`tools/strategy-lab.js:292`) is supported by source tracing, while the fixture's `generatedTrial=` behavior uses its explicitly scaffolded evidence row (`display-controls.cjs:59-62`). Positive collector execution is not claimed. Direct normalization/rendering exercises the changed functions; unchanged ranking and admission bodies remain the source basis for those boundaries.

Actual native execution and financial ownership remain the earlier packets' evidence. Rendering their saved numbers again does not rerun trades or establish market parity, final per-trade stop semantics, a stop trigger, or strategy suitability. Missing/unknown receipt behavior is exercised only for the named controls; arbitrary edited-report inconsistencies, numeric-string/NaN display branches and every possible legacy schema were not newly exercised. The saved-report trust boundary in the source conclusion remains explicit and is not a request for a broader redesign.

No new helper, target import, probe, provider call, runtime action, source edit or git mutation was performed by this reviewer. `EVIDENCE-VALIDATION.json`, `EVIDENCE-OUTCOMES.json` and `EVIDENCE-READ-MANIFEST.json` retain identities, actual raw-log assessment, structured comparisons and read limits. The seven prior source/evidence freezes and all 69 listed artifacts still match. `FINAL-DELIVERY-VERDICT.md` joins this bounded result with the earlier independent assessments.
