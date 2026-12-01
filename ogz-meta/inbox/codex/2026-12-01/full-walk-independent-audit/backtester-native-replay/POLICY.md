# Native replay decisions and visible evidence

Recorded 2026-12-01 UTC from Trey's direct conversation, after the pinned source preparation. This is a policy record, not a production implementation or runtime acceptance receipt.

The question asked whether all native candles closing at the same timestamp should be available before production entry evaluation, recommending that choice so higher-timeframe confirmation does not depend on input-file order. Trey replied: **"WHATEVER YOU RECOMMEND"**. The accepted recommendation is therefore: ingest every supplied native candle sharing that close timestamp before taking entry snapshots; exclude future-ended candles. Reuse the production decision path. Do not construct or aggregate candles locally.

This settles historical data availability only. It does not settle which competing timeframe gets the first entry opportunity, how shared capital is ordered across assets, price/exit clock ownership, missing-stream/warm-up behavior, or terminal horizons. Those distinctions and their current code evidence are in `preparation/PREPARATION.md`. One trade per asset and existing strategy ownership remain governing requirements; this decision does not introduce a new strategy ranking policy.

Trey then required **"make sure everything is accounted for and visible somewhere"** and **"thats the whole bot theme"**. The parent will retain coverage, findings, open decisions, owner/status, receipts and delivery identity in the central walk index and detailed CHANGELOG entries. The replay's eventual own output must expose its supplied input identity and coverage, timing assumptions, effective configuration and fee provenance, decisions and failure/completion truth, with actual trades/fees/position outcomes linked to those facts. A silent choice, absent report or success badge without that evidence does not satisfy acceptance.

The shared folder is `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/`. Source delivery and runtime proof remain separate. No bot restart, source/configuration mutation or live/broker operation is authorized or performed by this record.
