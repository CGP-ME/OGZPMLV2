# Competition gauntlet — verified source and actual replay

Trey requested the enabled strategy lineup to compete through the production MTF path, with evidence of what was selected and how its actual trades performed by market regime. The change extends the existing Python experiment planner; it introduces no trading engine, strategy wrapper, live policy change or automatic boost tuning.

Base: `479c9fe6718785e15fc28069b51c1d3d601263ee`. Reviewed/tested source candidate: `0675e4020856f1b6b4f4c550f3ee9234199bddee`. Tool SHA-256: `099f6b61e7894acba4a9c8c552d8310046e000f7d57f0a78f79de6b6c8cb155d`. The candidate contains only the tool change over the base; delivery also includes the operator guide, example, changelog and supporting evidence. [Source manifest](source-manifest.json) identifies all 854 files checked inside isolation before trading imports. The 20 inherited working-tree edits were replaced with candidate bytes only inside that disposable snapshot; host files were preserved.

## Actual execution

Two separate source boundaries completed the six cases: first the shared working snapshot, then the exact staged candidate. The candidate ran the actual `run-empire-v2.js` trading path over seven native frames for MARA/RIOT and three short January 2025 windows. All 15 strategies enabled by `paper` were active; MarketRegime remained disabled. Five entry frames stayed unchanged. Each case began with isolated fresh state and ended with the execution account flat, including the runner's existing final window-close behavior where needed.

| Candidate case | Native candles | Completed positions | Entry evaluations | Net P&L, USD |
| --- | ---: | ---: | ---: | ---: |
| baseline-baseline-MARA | 535 | 20 | 505 | -8.84241750 |
| before-before-MARA | 972 | 38 | 930 | 9.72467500 |
| after-after-MARA | 975 | 31 | 932 | 2.64052500 |
| cross_ticker-baseline-RIOT | 525 | 27 | 497 | -13.72983000 |
| cross_ticker-before-RIOT | 1015 | 54 | 973 | -19.55574000 |
| cross_ticker-after-RIOT | 985 | 47 | 943 | -4.58923500 |
| legacy_single_strategy | 1000 | 124 | not competition | -38.65863750 |

The six competition cases processed **5,007 candles**, completed **217 positions**, and retained **4,975 decision records**, including **4,780 entry evaluations** and **195 exit-only records**. Every entry evaluation had one matching production decision receipt. All recorded gross/fee/net economics reconciled to the execution account. The net result was **−$34.35202250** across independent accounts; this deliberately remains a losing completed result, not a profitability pass. Stock commission was explicitly `zero`; existing simulation slippage remained active. The legacy single-strategy case separately processed 1,000 candles and completed 124 positions with reconciled accounting.

[VERIFICATION.json](VERIFICATION.json) retains per-case source/configuration identity, active/disabled strategies, counts, accounting, regime groups and private artifact hashes. Complete candidate reports, decision rows and the 36 MB uncropped verification log remain under `private/`; no live state or real credentials were imported. The working-snapshot outer CLI also exported all six JSONL timelines; their stored SHA-256 and row counts were independently checked against the files.

The independent receipt review found an initial reporting defect: a failed partial-only run could still receive a completed-position regime table. The final producer now runs only after the existing completion/accounting checks. A controlled incomplete-report injection through the actual runner consumer reproduced one falsely completed position in the initial source, then no completed-performance field in the repaired source; both correctly remained failed runs. This is explicit fault injection, not a claim of a naturally observed crash. The final source reran all six cases plus the legacy case; their accounting is identical to the earlier candidate.

Additional behavior checks established:

- The competition settings copy preserved all individual strategy, exit, risk and regime policy; only the documented offline transport/profile fields and solo-filter selection changed.
- A common parameter axis supplied to a competition plan was rejected instead of silently applied.
- Missing or duplicated decision records and mismatched configuration fingerprints produced incomplete-receipt failures.
- An explicitly disabled existing decision recorder prevented the competition experiment; it was not silently enabled.
- Multiple partial exits accumulated into one completed position and one win/loss outcome, with all gross amounts and fees retained.

The isolated [verification fixture](fixtures/verify.py) records the actual runner calls and negative checks. `fixtures/candidate-source.json` and `fixtures/initial-tool.py` are local source-transport/fault-comparison inputs and are not published as duplicate source trees. Repeating this diagnostic fixture requires those retained local inputs; normal operator commands use neither. [native-competition.json](fixtures/native-competition.json) names the retained input files used by the outer CLI. For the candidate run, the retained native-input fixture from the original gauntlet supplies the same bounded bars inside isolation. Historical rows are broker-native; none were synthesized, filled or aggregated.

## Meaning and remaining limits

The existing production decision writer supplies candidate signals, scores, selection reasons, regime and gates. Selection or an `execute` decision is intent before the executor, not a confirmed fill. Actual outcomes come from the reconciled trade rows. Unselected strategies have no counterfactual P&L in this run; separate strategy runs are needed to compare them. Existing regime boosts influence these observations and were not tuned.

This proves bounded competition execution and receipt mechanics. It does not establish correctness of every strategy or every exit branch, unseen-data status, profitable policy, live-model equivalence, shared-capital multi-asset behavior or whole-walk acceptance. Each ticker/window has an independent account. The evidence uses only two preceding warm-up bars per frame; it does not prove adequate history/readiness for every strategy. Use a deliberate warm-up for research.

**The full two-year / earlier-two-year / later-two-year gauntlet has not run.** The available common native bundle covers 2025, not all required years. All JSON inputs and timelines still require memory/storage capacity; the short run is not a six-year capacity measurement. See [the coverage inventory](../backtest-gauntlet/DATA-COVERAGE.md). The operator template requests 250 warm-up bars and real replacement history paths, rather than presenting the short receipt as full acceptance.

No PM2 operation, live configuration edit, trading rule change or branch switch was performed for this feature. The 20 inherited files remain separately under reconciliation. The requested `astra-lastwalk` branch remains a closeout step.

## Review and operator entry point

[Policy-preservation review](review-policy.md) independently inspected the pinned producer/consumer path before seeing author outcomes. [Receipt-attribution review](review-receipts.md) addresses the separate result-meaning behavior. Both focused reviews are clear within their recorded source boundaries after that correction; the earlier policy review is explicitly carried forward by the final receipt review. Trey authorized clean Astra review while Mercury is unavailable; no Mercury/provider calls or RAG rebuild were performed or claimed.

The maintained [backtester guide](../../../../../backtester/README.md) contains all command flags, both gauntlet modes, result-file meanings and limitations. [competition-example.json](../../../../../backtester/competition-example.json) supplies the all-enabled-strategy template. The current selector's unfinished Stop 3 policy questions remain separate.
