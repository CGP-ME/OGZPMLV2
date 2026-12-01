# Independent frontend/customer research scope

Source-discovery inventory began after parent alignment acceptance. This is research only. Sources are pinned in SOURCE-MANIFEST.json; actual range requests and hashes are recorded in READS.jsonl. Range requests that truncated are not automatically complete reads; recovered ranges and final coverage determine the claim.

The inventory covers 45 retained public HTML paths (44 tracked and untracked public/settings.html), 76 tracked public JavaScript files, 28 stylesheets, eight server helpers, dashboard service, checkout service, and discovered adjacent producers/consumers. Public proof/performance datasets are inventoried by path only; real records are not opened.

Coverage lanes: marketing/navigation/learn/legal; dashboard authentication/WebSocket/live-data/trace/history; control panel settings and per-trade controls; Command Center CSV/run/results UI and its HTTP ownership; purchase/payment/fulfillment/customer access; proof/journal/replay/snapshot presentation; alternative/demo/reference/orphan surfaces; configuration ownership, data provenance, customer isolation and interruption behavior throughout. Backend backtest execution repairs are excluded; only UI/API contracts are traced.

No runtime activation, current public-host HTTP request, provider/broker/paid request, secret/operator-state/journal/bank inspection or production edit is authorized. Existing technical reports, changelog narratives and peer findings remain unread until independent freeze.
