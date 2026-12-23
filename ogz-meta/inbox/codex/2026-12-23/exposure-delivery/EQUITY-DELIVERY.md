# Percentage sizing uses account equity

2026-12-23. One production file changes three percentage-dollar calculations from available capital to account equity, and names that basis in the existing log. Available capital still measures spendable room; settings, confidence formula, selected strategy multipliers, fee/slippage, quantity rounding and numeric ceilings are unchanged.

The exact reviewed Executor is SHA-256 `ae354452a5be902bb963c634bb93d098c7cee7cb6d478ed81e4a18bef013465d`, base `bd20c4cee5c804397fdbf51b6e28fb481b744dfd` plus `equity-delivery.patch`. Staging excluded aggregate exposure, confidence-control migration and unrelated inherited changes.

[Independent executed review](../equity-sizing-review/README.md) confirms the actual executor, state, persisted journal and fresh journal reload. With a reserved/marked account, the corrected denominator changes real 14-share entries to 15 when the share boundary is crossed. Flat-account long/short entries are unchanged; missing prices still refuse unavailable equity. Percentage caps use equity consistently. This is isolated paper/backtest component execution, not a live activation, external broker fill or profitability result.

`equity-synthetic-evidence.zip` retains repo-relative author contrasts and independent source/commands/results/fixtures, excluding a redundant full-source copy. After extracting at the repo root, `python3 ogz-meta/inbox/codex/2026-12-23/equity-sizing-review/fixtures/build-source.py` reconstructs 856 hash-checked files from the historical Git base and exact patch. The review command receipt then provides mandatory-isolation execution. Failed fixture attempts remain distinguished from final successful runs. No real account data or credentials are included.

Independent Astra is clean within its named scope under Trey's Mercury exception. Aggregate-entry admission and confidence controls are separate pending deliveries. Runtime activation and natural-entry observation remain pending. No numeric setting changed; no new Jest test or paid call. Inherited dirty bytes are retained.
