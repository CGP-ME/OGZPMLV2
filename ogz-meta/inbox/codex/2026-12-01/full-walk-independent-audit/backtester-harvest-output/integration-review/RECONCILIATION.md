# Harvest output ownership: final integration reconciliation

Disposition: **unchanged; no introduced blocker found for the saved harvest-output ownership behavior.** The final integration tree preserves the reviewed destination under the selected sweep output directory. The separate delivered result-reader correction does not redirect either harvested file to the configured live pattern-pack path.

This is a bounded source reconciliation of candidate tree `455b4747bb7c9721fd322245de2b6d9c87ce1ba5` against committed base `71d71da31666cbb706a11bd65a3cce7791a5976a`. It does not repeat or broaden the earlier independent review. The earlier `independent-review/` packet remains immutable; its `FREEZE.json` SHA-256 is `f4aa4f59c2d85d4d935fae3046c420adde39892225b91494d4659818e0ac3b02`.

## Exact source and call contract

The complete base-to-candidate diff is one line, `tools/matrix-sweep.js:939`:

```diff
-      var packOutputPath = path.join(PROJECT_ROOT, 'data', 'pattern-pack.json');
+      var packOutputPath = path.join(resultsDir, 'harvest', path.basename(reportPath, '.json'), 'pattern-pack.json');
```

`git diff --check` succeeds. Candidate matrix source SHA-256 is `7b282ded9859dfe5f974f622b80b0ef2ea6de6f972a5974b08e9d420638b0c08`; base is `ac2f9e2c5adf18dbc55df5c7f1f918060dd9e52edfdd58580d5757ab3e1b896d`. Source line references below are to the candidate unless stated otherwise.

1. The worker descriptor still receives its generated report tag and the selected `resultsDir` at `tools/matrix-sweep.js:534-556`. `tools/backtest-worker-env.js:112-127` stores the tag/output directory in the descriptor; `:161-190` retains them in `summarizeWorkerEnv`. On child close the matrix result receives that summary at `tools/matrix-sweep.js:577-599`, before `finish` removes the temporary descriptor at `:569-575`.
2. The delivered reader now admits financial values from an execution-complete structured report, with child exit zero required before the read (`tools/matrix-sweep.js:581-585,663-690`). It still returns its pattern dimension aggregation at `:693-744`. These delivered reader changes are already in the base and are not part of this one-line candidate. The retained worker summary means the harvest caller still has the same tag contract; its destination does not depend on parsed financial values or console verbosity.
3. `runMatrix` retains all worker results at `tools/matrix-sweep.js:784-788`. It writes its JSON/CSV report under `resultsDir`, using the existing data/strategy/phase/date/millisecond report name (`:878-904,907-923`). That report basename supplies the harvested subdirectory. The optional harvest block still collects tags from all worker results and passes `resultsDir`, the new destination, thresholds, start timestamp and report tags to `harvest` (`:932-947`). It displays the returned destination at `:948-952`.
4. The harvester implementation is byte-identical to the earlier independently reviewed candidate `9608bb737fc510848de26e67a806b26fdee792f1`. `tools/harvest-pattern-pack.js:257-274` aggregates first, creates the supplied destination directory, writes the requested `pattern-pack.json`, then writes `pattern-harvest-report.json` in that same directory. `:276-285` returns both paths. No writer contract or companion-file placement changed during integration.
5. The CLI still resolves `--output-dir` and enables `--trai-auto-harvest` (`tools/matrix-sweep.js:998-1003`), then passes the same directory/options to `runMatrix` (`:1120-1125`). No new promotion or live reader reconfiguration is performed. The configured reader path remains `./data/pattern-pack.json` (`config/settings.json:3864`); non-backtest TRAI constructs its pattern reader from that configuration, while backtests skip it (`core/TRAIDecisionModule.js:66-68`). Those configuration and reader bytes also match the earlier reviewed candidate.

The unchanged identities are recorded for the harvester, worker environment builder, output-path owner, pattern integration/decision readers, TradingLoop, OrderExecutor and both configuration files. Identity comparison is not a claim that every line in those owners was reread in this reconciliation; exact current read ranges are in `SOURCE-MANIFEST.json`.

## Evidence boundary and consequences

The prior independently executed isolated evidence showed that the old destination overwrote the synthetic configured pack and companion, while the corrected destination preserved both and kept successive sweep artifacts separately. It also showed that a fresh actual pattern-reader instance could see a changed canonical pack while an already-loaded instance retained its cached patterns. That evidence remains attached to the earlier source pins and its original freeze; it is not relabeled as execution of this final integration tree.

This reconciliation adds source evidence only. No module import, native test, fixture, provider, broker, runtime operation or new replay ran here. Parent is separately executing current-source matrix CLI composition checks; those results were not opened or incorporated into this conclusion. There is no new source concern in this narrowly changed contract that justifies repeating the prior native campaign.

The direct benefit remains preservation of the configured pack and ownership of generated research artifacts by the sweep that requested them. No direct order change, realized loss amount, improved profitability or live activation is established. The path change does not establish validity of harvested input, generated pattern schema or a promotion policy. In particular, harvest still receives tags from all results; the separate completed-report reader gate does not itself impose a completed-report requirement on `aggregateReports`. Existing dimension-consumer compatibility limits, nonfatal harvest error handling, and the existing report-name collision assumptions remain outside this one-line repair. Distinct timestamped report basenames give distinct harvest directories; universal collision freedom is not claimed.

## Independence and workspace

I authored the separate result-reader correction and had already reviewed the earlier harvest ownership candidate. This is a disclosed integration reconciliation, not a claim of fresh blinding to either source history. I did not read root's harvest author narrative, fixture, native results, or peer conclusions for this reconciliation. The governing identities rechecked in `START.json` all match the accepted full-read receipts. Historical alignment exposure remains as disclosed in the previous independent packet; no historical finding was used as a new lead here.

The source pins above remain authority despite inherited tracked work. Start HEAD was `71d71da31666cbb706a11bd65a3cce7791a5976a` on `codex/archive-legacy-env`, with an empty staged-path list. The preceding CSV/docs/result-reader deliveries are separate from the one-line candidate. `END.json` records final HEAD/index-path state, governing identities, preservation of initial dirty-file bytes, and any parent-owned drift. I wrote only this assigned integration-review directory and performed no host source, config, index or runtime edits, commits, pushes, or paid calls.
