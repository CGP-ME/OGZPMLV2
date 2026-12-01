# Native datasets through Matrix and Strategy Lab

This packet records the existing JavaScript Matrix launcher's handoff to the production-module native replay, and the evidence retained through campaign integrity and Strategy Lab. It does not add another trading engine. The four final source identities are pinned in [candidate 02](review/FINAL-CANDIDATE-PIN-02.json); the delivery manifest records the completed review and delivery scope.

The original independent review and subsequent evidence assessment found two issues: the campaign caller discarded the symbol/timeframe needed by the new integrity consumer, and the Matrix summary copied a generated stop baseline instead of the worker's resolved stop input. Both corrections have actual behavior receipts. The follow-on Lab text consumer now also preserves and displays those separate meanings. The original findings remain frozen in [the review packet](review/independent-b/EVIDENCE-ASSESSMENT.md); the [final independent verdict](review/independent-b/lab-delta/FINAL-DELIVERY-VERDICT.md) finds these bounded corrections resolved, with the execution and admission limits retained.

## Input and result ownership

The existing `--data` single-file route remains. The additional `--dataset-descriptor PATH` input carries only a schema version, native instrument identity, either a candle file or declared native streams, and explicit overrides. It requires explicit existing tuning and fee profiles. Descriptor and candle paths resolve from the repository root. No local candle aggregation is introduced.

Each run retains the input descriptor identity, consumed file hashes, native admission and supplied-row coverage, actual worker configuration identity, original trial configuration, override precedence and native report pointer. Bundle results keep separate observation and entry frames instead of inventing one aggregate timeframe. Declared overrides precede generated trial overrides, and replacements are recorded.

An execution failure or missing/mismatched native receipt remains a failed result and is excluded from rankings. Single-file integrity binds the parity evidence to the consumed input identity. Bundle integrity requires a matching parity artifact for every declared stream. Strategy Lab retains and checks those receipts; it does not infer complete exchange history or profitability from a successful run. The existing campaign orchestrator remains single-file; no automatic bundle campaign or provider downloader is added.

## Evidence

| Packet | What it establishes |
| --- | --- |
| [Implementation results](implementation/RESULTS.md) | Actual Matrix/native single-file and bundle execution, input refusals, final consumer checks and preserved failed attempts. Exact source-version differences are documented by the independent review. |
| [Natural nonzero replay](nonzero-acceptance/RESULTS.md) | Actual RSI entries on two assets, partial and terminal closes, input/configuration ownership and flat final state. Synthetic quantities and prices reconcile to $4.50 fees and approximately $3.7121 net. |
| [Parent arithmetic](nonzero-acceptance/PARENT-RECONCILIATION.json) | Recalculation from the actual close CSV, including per-position quantities, allocated entry fees, exit fees and final-state equity. |
| [Campaign projection](campaign-projection/README.md) | The real parity producer's retained symbol/timeframe allows direct integrity validation; incorrect identities remain refused. This is not a completed campaign orchestration. |
| [Stop receipt](stop-receipt/RESULTS.md) | A fresh natural nonzero run reports configured magnitude 10, signed input -10 and canonical baseline 0.8 separately, with unchanged quantities, fees and net outcomes. Default, override-precedence and failure controls remain explicit. |
| [Lab display](lab-stop-display/RESULTS.md) | Actual normalization and Markdown rendering distinguish generated trial, configured input and baseline. Older missing meanings remain unavailable. The actual admission entry point still refuses the unstamped nonzero record; the rendering scaffold is not an admitted dossier. |
| [Independent review](review/independent-b/) | Source-first conclusion, later evidence assessment, exposure chronology and separate correction reviews. Earlier unsuccessful findings are not overwritten. |

The [actual final Matrix CSV](stop-receipt/runs/nonzero-01/artifacts/results/matrix-native-streams-ec4e92dfacfa-RSI-conf-2026-12-01-1796162663263.csv), [native close rows](stop-receipt/runs/nonzero-01/artifacts/results/runs/1796162663036-17-matrix-1796162660667-segv-56d3cd09-f52a-4f55-a78d-a1343d6d88ea/trades.csv), [stop-input receipt](stop-receipt/runs/nonzero-01/artifacts/stop-input-receipt.json) and [parent reconciliation](stop-receipt/PARENT-RECONCILIATION.json) are also published as ordinary inspectable files. Two positions produced four partial/final close rows; this is not four independently opened trades.

Large repeated synthetic artifacts and pinned source copies are preserved in the packet's `EVIDENCE.tar.gz` archives. Their `ARCHIVE-MANIFEST.json` files identify the original freezes and checked bytes; readable results and manifests remain alongside them. No real account state, operator credentials or learned banks are needed to reproduce these fixtures. Helper execution belongs inside the repository's required isolation launcher.

## Limits

These are isolated native execution and consumer receipts, not live-paper, provider or graphical-browser acceptance. The nonzero case exercises natural long RSI signals, minimum-order fees, partial profits and horizon closure; it does not prove every strategy, an actual stop hit or full market-calendar coverage. Feature warnings and unsuccessful fixture attempts remain visible in the raw evidence. Configured stop input precedes each strategy's final trade contract and must not be described as the stop executed by every trade. The natural fixture's raw candle arrays lack the provenance needed for green parity and full Lab admission; the real consumers refuse them. The separate rendering proof does not bypass that boundary.

Mature seven-frame/all-strategy acceptance, generic CSV assumptions and old saved results, actual browser behavior, harvest admission/promotion and broader historical/live timing remain in the [central work register](../README.md). No walk stop is closed by this packet. No PM2 restart, live configuration change, provider request or paid Mercury review belongs to this delivery; independent Astra review uses Trey's existing exception.
