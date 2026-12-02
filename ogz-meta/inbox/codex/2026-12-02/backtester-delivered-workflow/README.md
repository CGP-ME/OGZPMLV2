# Delivered-build replay comparison and visible results

This closes the repeat/comparison source gap left after the occupancy repair. Production commit **`88721f1778770cf1972ed76efa9d507826727f7c`**, tree `5c261f1a6717c6183f851b70a347e7b2f69da9dc`, is the executed build. This packet adds execution evidence and a reproducible example; it changes no production code, trading policy, live configuration or runtime process.

## What actually ran

The existing `tools/matrix-sweep.js` CLI launched the production `run-empire-v2.js` worker three times through `scripts/test-isolated.py`. The recorded five-stock/seven-native-frame bundle contains 4,831 rows from January 2–3, 2025. All 853 source identities were checked inside isolation. Twenty files were explicitly restored to the delivered Git versions **only inside the disposable snapshot**, excluding the inherited working changes without modifying the shared checkout. Historical candles were reused, not rebuilt or downloaded again.

Each Matrix invocation selected `CandlePattern`, phase `conf`, existing tuning profile `current-eval`, and an explicit fee profile. Only the disposable snapshot's case enumeration was reduced to the existing 0.5 confidence value, with other sweep axes empty. The before/after enumeration and executed configuration hashes are recorded. There was no substituted signal, execution result, position, P&L or balance. This is the existing production replay driven by historical input and simulated fills.

The tuning profile contains 119 explicit overrides, including an absolute-cap setting of 0.15 alongside a 0.05 position maximum. These are existing profile assumptions, not new values selected by this work or a certification against the later sizing ruling. All three cases use that same profile. The fee profile is the sole comparison variable. This **86-position CandlePattern comparison is a different scenario** from the [42-position all-strategy replay](../backtester-asset-occupancy/README.md), although both use the delivered production code. The earlier 71-position working-source Matrix receipts are not treated as the same build.

| Case | Completed positions / exits | Fees | Net P&L, rounded | Outcome |
|---|---:|---:|---:|---|
| Zero commissions, first run | 86 / 86 | $0.00 | +$2.10 | Completed |
| Identical zero-commission repeat | 86 / 86 | $0.00 | +$2.10 | Same 25 economic fields for every row |
| Explicit `ttp_real` commissions | 86 / 86 | $129.00 | −$127.08 | Fees and resulting quantities reconciled |

All three cases processed all 4,831 candles and were accepted by the existing Matrix result admission. There were no reported processing, execution, end-of-window or remaining-position errors, and **no same-symbol overlaps**. The independent arithmetic pass reconciled every row's directional gross result, actual entry and exit fees, net result and balance step, plus all **258 persisted completed-position outcomes**. Both zero-commission runs match exactly across all 25 compared economic fields; IDs and wall-clock metadata are not substituted for that comparison. Full precision is retained in [comparison.json](receipts/comparison.json).

The explicit fee profile remains $0.005 per filled share with a $0.75 order minimum; zero commission remains zero. Both retain the existing 0.0005 slippage setting. The net difference is slightly greater than the $129 fees because commissions also change later equity-dependent quantities. Each run was reconciled using its own actual quantities. These two historical sessions are not a profitability study or a recommendation to trade this strategy.

The complete three-case capture took **189.26 seconds**. [Capture identities](receipts/capture.json) preserve fixture, command, output and source hashes. Losslessly compressed native/Matrix reports and their original CSVs are under `receipts/`. Full raw logs/generated state remain in local `attempt-01/`; raw historical inputs and duplicate source payloads are not added to Git.

## What the existing page showed

Real Chrome loaded the existing command-center page through isolated HTTP, imported the new zero-fee native CSV, commission native CSV and commission Matrix CSV, then saved, reloaded and reopened each. Counts, net P&L and fees matched their inputs and remained unchanged after reopening. There were no JavaScript exceptions; malformed money left the accepted result and saved data intact. Matrix CSV values retain that writer's two-decimal output precision, rather than inventing extra precision. The parent visually checked the commission-native and Matrix screenshots.

- [Zero-fee CSV](receipts/zero-1-trades.csv) and [screenshot](receipts/browser-native.png).
- [Commission CSV](receipts/commissions-trades.csv) and [screenshot](receipts/browser-commissions.png).
- [Matrix CSV](receipts/commissions-matrix.csv) and [screenshot](receipts/browser-matrix.png).
- [Browser observations, saved/reopened values and rejected import](receipts/browser.json).

This is installed-browser behavior using the real page and its functions. It is not a public-hostname or currently running dashboard acceptance claim.

## Repeat this exact example on the VPS

The pinned history fixtures named in [history-manifest.json](fixtures/history-manifest.json) are already present on this VPS. A fresh clone needs those same files; this packet does not invent or silently download replacements. The commands below reconstruct the recorded Git source payload, run the existing mandatory isolation launcher and independently analyze the generated records. Use a new output directory for each capture; existing evidence is never overwritten.

```bash
cd /opt/ogzprime/OGZPMLV2
python3 ogz-meta/inbox/codex/2026-12-02/backtester-delivered-workflow/fixtures/prepare-payload.py
python3 ogz-meta/inbox/codex/2026-12-02/backtester-delivered-workflow/fixtures/capture.py --output ogz-meta/inbox/codex/2026-12-02/backtester-delivered-workflow/repeat-02
python3 ogz-meta/inbox/codex/2026-12-02/backtester-delivered-workflow/fixtures/analyze.py --capture ogz-meta/inbox/codex/2026-12-02/backtester-delivered-workflow/repeat-02 --receipts ogz-meta/inbox/codex/2026-12-02/backtester-delivered-workflow/repeat-02-receipts
```

The exercised production command is recorded in [run-matrix.py](fixtures/run-matrix.py): `node tools/matrix-sweep.js --dataset-descriptor <recorded-dataset.json> --solo CandlePattern --phase conf --profile current-eval --fee-profile <zero-or-ttp_real> --output-dir <case-directory>`. It runs inside mandatory isolation, not as a raw host probe. This fixture captures a fixed verified example and does not introduce another trading engine, production launcher or dashboard. New parameter policies still use the existing configuration/descriptor owners and need their own recorded inputs; this frozen example does not silently pick them.

## Review, custody and acceptance limits

The underlying production changes have their individually recorded independent Astra source reviews under Trey's Mercury exception. The [occupancy review](../backtester-asset-occupancy/REVIEW.md) was clean for its scoped change and disclosed prior reviewer exposure. This evidence-only follow-up was reviewed by the parent through actual output/arithmetic/source reconciliation and browser execution; it did not receive a new independent model verdict, call Mercury or assert fresh RAG context. No Jest tests were added.

The finite committed-build stock replay/result workflow is now demonstrated: actual production entry/management/exit modules, truthful complete-position accounting, one trade per asset on the exercised path, repeatable economic outcomes, explicit commission comparison and saved/reopened results. Earlier actual-method cases supply partial-exit accounting/reporting coverage; these historical windows contain no partial closes. This does not certify all parameter combinations, every strategy, profitability, online TRAI, live fills, existing saved-result migration, or the full research bundle.

The shared source hashes and inherited changelog tail were checked again and remain preserved. The remainder of the 19 inherited source/configuration edits is not adopted by this evidence. No PM2 restart or operator account/journal/learned-bank change occurred. Current live-bot activation remains separate. NoWick's twin-entry/sizing conflict remains explicit strategy work in the [active finish plan](../../2026-12-01/full-walk-independent-audit/backtester-finish-plan/PLAN.md); this comparison does not resolve it. The GitHub push also reported 110 default-branch dependency alerts, including one critical; their applicability and exploitability were not investigated by this backtester work.
