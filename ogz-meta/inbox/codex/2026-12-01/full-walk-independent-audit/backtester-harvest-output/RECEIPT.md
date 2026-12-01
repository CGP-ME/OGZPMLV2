# Optional automatic-harvest output ownership

The automatic matrix-harvest writer used the shared `data/pattern-pack.json` path. The configured TRAI pack loader reads that path in paper/live operation. A backtest harvest therefore could replace operator-owned input even though the worker state and learned banks were isolated. This receipt demonstrates the writer collision with a synthetic sentinel inside mandatory helper isolation; it does not claim that a real operator pack was overwritten.

The candidate changes one writer destination to `<matrix-results>/harvest/<matrix-report-identity>/pattern-pack.json`. The existing harvester also places its companion `pattern-harvest-report.json` in that directory. It changes neither the shared TRAI loader nor automatic promotion, financial calculations, pattern criteria or feature schema.

## Source and behavior

- Base: `60a3467de07f4b4110dd7595ba37a0ac0adb78f6`.
- Candidate: `9608bb737fc510848de26e67a806b26fdee792f1`; only `tools/matrix-sweep.js` differs.
- Base writer: `tools/matrix-sweep.js:977–1000`; pack construction at line 984. Shared consumer: `core/TRAIDecisionModule.js:67–68`, configured through `config/settings.json:3848`. The source manifest and exact patch accompany this receipt.
- Ran actual matrix CLI, worker, production runner, recorder and harvester once on each source using 24 synthetic TSLA 15m bars, one RSI configuration and a synthetic credentials file inside `scripts/test-isolated.py`.
- Both workers completed all 24 supplied rows with zero closed trades and zero P&L. Baseline overwrote the synthetic shared pack; candidate preserved it and wrote exactly one pack and its companion report beneath its own matrix report identity. No result metrics changed.
- `VERIFICATION.json` records the assertions; `RESULT.json` holds the complete local native output and saved synthetic files. The captured payload is hash-checked against the sandbox-emitted size and SHA-256.

## Limits and delivery

This is output ownership proof only. Harvest feature/schema validity, failed/duplicate-input rejection, trade-bearing pattern quality and intentional promotion to live/paper remain separate. The existing zero-trade presentation issue is in the independently reviewed result-reader repair, not changed here. No graphical browser, live bot, PM2, broker, paid provider or real pack was used. No host production edit or runtime activation was performed for this receipt; independent review and delivery remain pending.
