import json
from pathlib import Path
from collections import defaultdict
from urllib.parse import urlsplit
ROOT=Path('/opt/ogzprime/OGZPMLV2')
OUT=ROOT/'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/frontend'
reads=[json.loads(x) for x in (OUT/'READS.jsonl').read_text().splitlines()]
surfaces=json.loads((OUT/'SURFACE-INVENTORY.json').read_text())
contracts=json.loads((OUT/'BROWSER-CONTRACTS.json').read_text())
html_by_name={x['path']:x for x in surfaces}
def ranges(path):
 spans=sorted(set((x['first'],x['last']) for x in reads if x['path']==path))
 merged=[]
 for a,b in spans:
  if merged and a<=merged[-1][1]+1: merged[-1][1]=max(b,merged[-1][1])
  else: merged.append([a,b])
 return ', '.join(f'{a}-{b}' for a,b in merged) or 'No numbered raw read; interface/visible-copy census as stated'
info={
'404.html':('Retained utility; direct static path','Visible copy and navigation census','No automatic 404 handler established; links root/learn.'),
'command-center.html':('Linked/current CSV intake','Full raw source + synthetic parser/render check','Browser CSV analysis/localStorage; no backend backtest submission found. F16.'),
'communityMilestone.html':('Retained standalone community page','Full raw source','Static community/milestone presentation; no established shared customer ledger.'),
'control-panel.html':('Explicit server route/current control owner','Full raw source; downstream transport and persistence traced','Shared operator sign-in and current ConfigurationSettings. F01/F02; correct-path section.'),
'customer-control-panel.html':('Retained static operational-looking screen','Visible copy + operational script','Canned start/stop/emergency status, no executed control. F05.'),
'customer-gui-mockup.html':('Retained static customer mockup','Visible copy + inline controls','Alert-only emergency action; no backend control contract. F05.'),
'dashboard-mockup-v1.html':('Retained explicitly labeled design mockup','Visible copy + ending script','Visible static-placeholder label; no live correctness claim.'),
'demo.html':('Retained alternate dashboard','Visible copy + complete application script 790-1596','Hardcoded alternate api host:3010 WS; initial balance and older status contract; current deployment unknown.'),
'distribution-portal.html':('Retained subscription/download screen','Visible copy + complete action script','Placeholder client/customer state, absent API routes and simulated download. F09.'),
'features.html':('Current marketing navigation','Full extracted visible body text + links/scripts census','Copy-to-source reconciliation only; not every broker/strategy/product claim verified. F19.'),
'index.html':('Explicit root/current marketing','Full extracted visible body text + lead script','Make lead submission/localStorage then dashboard redirect; no session entitlement. F08.'),
'launch.html':('Retained launcher links','Full raw source','Links dashboard/monitor/memory surfaces; missing/alternate destinations preserved in graph.'),
'launcher.html':('Retained simulated local launcher','Visible copy + action script','Canned start/status/backup/live operations and missing dashboard link. F05.'),
'legal-final.html':('Retained alternate legal policy','Full extracted visible body text + tab script','Different completed policy copy; legal substance not adjudicated. F19.'),
'legal.html':('Current linked policy surface','Full extracted visible body text + broken script; compile probe','Truncated script and placeholder sections/dates. F18/F19.'),
'payment-portal.html':('Retained payment screen','Visible copy + complete payment/action script','Fixed BTC quote/confirmation, absent PHP route and dashboard redirect; no payment proof. F09.'),
'practicingGUItrading.html':('Explicit fake-money practice UI','Visible copy + full simulation script','Clearly labeled tutorial; simulation not confused with real trading.'),
'pricing.html':('Current linked pricing','Full raw source','Real checkout request to separate service contract, tier/trial mismatch. F07.'),
'proof.html':('Current static proof marketing','Visible copy + raw body 50-178','Unconditional Verified badges and claims. F14/F19.'),
'proof/index.html':('Dynamic public proof page','Relevant body + full fetch/render script; synthetic renderer check','Health/gate schema and freshness mismatch. Public data not read. F14.'),
'proof/track-record/index.html':('Public track-record shell','Full extracted visible body text + assets census; app.js full','Public account datasets deliberately unopened. F15.'),
'restore-reference/dashboard-upgrade-ADDITIONS.html':('Retained installation fragment','Opening instructions, ending source and interface census','Regex syntax scan false positive inside HTML comment, not a confirmed executable parse failure.'),
'restore-reference/index-BLENDED-DRAFT.html':('Retained marketing reference','Navigation/script/interface census only','Not fully manually read; no current root selection or end-to-end workflow established.'),
'restore-reference/index-CURRENT.html':('Retained marketing reference','Checkout/lead inline ranges + navigation census','Placeholder tier setup and external lead flow; not current root.'),
'restore-reference/index-ORIGINAL.html':('Retained marketing reference','Navigation/script/interface census only','Not fully manually read; current root does not select it.'),
'restore-reference/unified-dashboard-CURRENT-FOR-GROK.html':('Retained old dashboard reference','Auth/socket/ending initialization ranges + interface census','Independent old client contract; redacted credential slot; no current primary import.'),
'restore-reference/why-ogzp-BLENDED-DRAFT.html':('Retained reference marketing copy','Navigation/script/interface census only','Not fully manually read; no claims adopted from this narrative.'),
'restore-reference/why-ogzp-CURRENT.html':('Retained reference marketing copy','Navigation/script/interface census only','Not fully manually read; not canonical public why page.'),
'restore-reference/why-ogzp-ORIGINAL.html':('Retained reference marketing copy','Navigation/script/interface census only','Not fully manually read; not canonical public why page.'),
'snapshot.html':('Explicit server alias/current supplementary page','Visible copy + complete operational script','TradingView external chart plus TRAI HTTP context; provider/browser behavior unverified.'),
'success.html':('Checkout configured return page','Full raw source','Static active/access promise without session verification. F07.'),
'tailscale.html':('Retained monitor linked from launch','Visible copy and selected source; complete ending script; compile probe','Incomplete function at EOF. Middle CSS/body read was truncated; not a full-file claim. F18.'),
'trade-journal.html':('Explicit server alias/current persisted-report UI','Visible copy + connection/request/result/export ranges','Bridge report scope traced; report rendering middle not full-reviewed. Export path only. F17.'),
'trade-replay.html':('Explicit server alias/current replay UI','Visible copy + full application script','Saved-record scope/candle validity and real Blob download; no actual records.'),
'unified-dashboard-legacy.html':('Retained file; exact URL overridden to v2','Interface census + server alias verified','5,693-line legacy implementation not fully inspected or claimed as active response.'),
'unified-dashboard-v2.html':('Explicit server route/current dashboard','DOM/import inventory + full boot script; current module boundaries traced','Actual browser mounting/layout/network unverified. Each imported module separately classified below.'),
'unified-dashboard.html':('Explicit server route/older retained dashboard','DOM/import/event census + shared module consumers traced','Older controls visible; full 3,467-line HTML/CSS not manually read. F04 relevance differs from v2.'),
'why-ogzp.html':('Current linked marketing','Full extracted visible body text + links/scripts census','Product/evidence claims reconciled selectively; not financial or legal validation.'),
'settings.html':('Untracked retained layout preview','Bootstrap and decoded settings logic 611-909; embedded asset census','Calls absent /api/settings; explicit no-backend preview. 3MB encoded assets not full-reviewed. F05.'),
}
for s in surfaces:
 rel=s['path'][7:]
 if rel.startswith('learn/'):
  info[rel]=('Current linked education/SEO page','Full extracted visible body text + links/scripts census','Content/interface review only; external financial/fee/broker claims not independently verified.')
full_js={
'public/ds-base.js','public/final-dashboard.js','public/js/core.js','public/js/drawing-tools.js','public/js/indicators.js',
'public/js/operator/trade-manager.js','public/js/panels/asset-tf-card.js','public/js/panels/bot-intelligence.js',
'public/js/panels/configuration-settings.js','public/js/panels/edge-analytics.js','public/js/panels/pattern-sparkline.js',
'public/js/panels/session-phase.js','public/js/panels/spoofing-detector.js','public/js/panels/supervisor-recovery.js',
'public/js/panels/system-snapshot.js','public/js/panels/trade-log.js','public/js/posthog-init.js',
'public/js/run-frontend-empire-v2.js','public/js/theme-customizer.js','public/js/websocket.js',
'public/module-integrator.js','public/convert-modules.js','public/modules/leaderboardUploader.js','public/ogz-core-config.js',
'public/ogz-fx-engine.js','public/ogzp-core-mind.js','public/proof/track-record/app.js','public/restore-reference/service-worker.js',
'public/stripe-checkout.js','public/TimeframeManager.js'}
primary={'public/index.html','public/features.html','public/pricing.html','public/proof.html','public/control-panel.html','public/unified-dashboard-v2.html','public/trade-journal.html','public/trade-replay.html','public/proof/track-record/index.html'}
parents=defaultdict(set)
for s in surfaces:
 for i in s['items']:
  if i['tag']!='script' or not i['attrs'].get('src'):continue
  ref=urlsplit(i['attrs']['src'])
  if ref.scheme or ref.netloc:continue
  if ref.path.startswith('/'):p=Path('public')/ref.path.lstrip('/')
  else:p=Path(s['path']).parent/ref.path
  p=str(Path(__import__('os').path.normpath(p)))
  parents[p].add(s['path'])
notes={
'public/js/websocket.js':'Session/ticket bootstrap, same-origin socket, normalization, retry/dispatch; old optional token migration inspected.',
'public/js/core.js':'Boot owner, module registry, legacy display updates; price-driven legacy bot light.',
'public/js/panels/configuration-settings.js':'Complete request/revision/draft/error contract; downstream ConfigLoader inspected.',
'public/js/panels/chart-panel.js':'Selected scope/history/native candles, positions, selectors and quote owner inspected; rendering/drawing/oscillator internals not all read.',
'public/js/panels/live-readouts.js':'Selected event and frame consumers inspected/probed; style/layout not fully read.',
'public/js/panels/header-strip.js':'Account selector, snapshots, equity, position/health/risk consumers inspected; zero/null behavior probed.',
'public/js/panels/open-positions.js':'Owner/scope/state/partial-close and stop-edit lifecycle inspected; pending timeout gap.',
'public/js/panels/live-report.js':'Request/response, scope, refresh and unavailable boundaries; full rendering/statistics implementation not audited.',
'public/js/panels/equity-curve.js':'Frame validity, timestamps/equity, stream and render update boundaries; every chart detail unexamined.',
'public/js/panels/trade-replay.js':'Request/identity/result/loading/render boundary; no actual saved records.',
'public/js/panels/system-health.js':'Frame collection, freshness and risk-state derivation inspected/probed; UI styles not all read.',
'public/js/panels/trai-brain.js':'Live subscriptions and source-message integration; complete presentation/template logic not reviewed.',
'public/trai-widget.js':'HTTP/WS reply consumption and send/error path inspected; entire widget rendering not reviewed.',
'public/support.js':'Design-component fetch/evaluate/React/bootstrap boundaries inspected; not whole runtime/library audit.',
'public/complete-integration.js':'Dynamic-loader dependency/interface census; full 374-line orchestration not manually read.',
'public/prime-bootstorm.js':'Loader roots and completion dependency census; full animation/orchestration not manually read.',
'public/js/ChartManager.js':'Orphan class/export/dependency census only; full state/math behavior unexamined.',
'public/js/IndicatorAdapter.js':'Orphan class/export/dependency census only; full integration/math behavior unexamined.',
'public/js/panels/pattern-sparkline.js':'Legacy DOM observers; v2 lacks those legacy mount IDs, so loaded script does not imply visible widget.',
'public/js/panels/spoofing-detector.js':'Parked module; v2 explicitly omits pending producer. No active spoof detector claim.',
'public/js/panels/goal-tracker.js':'No current script root; local profile/storage/close-event contract inspected, not actual money allocation.',
'public/modules/leaderboardUploader.js':'Placeholder external upload URL and browser anonymous ID; orphan dynamic family.',
'public/proof/track-record/app.js':'Full aggregation/loading/render source; synthetic interleaved/zero checks; data unopened.',
'public/stripe-checkout.js':'Node server, not browser script; PM2-declared checkout service, no external calls.',
'public/restore-reference/service-worker.js':'Full cached-reference behavior read; no current registration established; actual installed browser workers unknown.',
}
lines=['# Frontend/customer coverage matrix','',
'“Source wired” means a current source entry/import/route exists; it is not a runtime or browser result. Static serving of retained files is conditional on the deployed ingress, which was not contacted. “Targeted” means the relevant producer/consumer boundary was read, not every line. “Census” is mechanical inventory/search only and never counted as manual implementation review. Visible text means an HTML parser extraction excluding scripts/styles, not rendered browser output. No row below claims actual customer operations worked.','',
'All 45 HTML paths and 76 tracked public JavaScript paths are listed. The 28 stylesheets and media were inventoried, not visually evaluated. Raw range requests are merged below for navigation; READS.jsonl also includes failed/truncated output requests. The inspection label, recovery notes and explicit exclusions control the completeness claim, not the apparent size of a requested interval.','',
'## HTML entry surfaces','', '| Path | Classification | Actual inspection | Source range requests | Meaning / remaining boundary |','| --- | --- | --- | --- | --- |']
for s in surfaces:
 rel=s['path'][7:]
 cl,depth,note=info[rel]
 lines.append(f"| {s['path']} ({s['lines']} lines) | {cl} | {depth} | {ranges(s['path'])} | {note} |")
lines += ['','## Public JavaScript modules','', '| Path | Source wiring | Actual inspection | Raw range requests | Boundary / limitation |','| --- | --- | --- | --- | --- |']
js=sorted((x for x in contracts if x['path'].endswith('.js')),key=lambda x:x['path'])
for x in js:
 p=x['path']; importers=parents[p]
 if p=='public/stripe-checkout.js':wire='Separate declared server process'
 elif p.startswith('public/_ds/'):wire='Dynamic design-system dependency via ds-base'
 elif importers & primary:wire='Current source entry imports it'
 elif importers:wire='Retained/alternate HTML imports it'
 else:wire='No direct HTML import found; dynamic/orphan classification in note'
 if p in full_js:depth='Full raw source read (recovered gaps where noted)'
 elif any(r['path']==p for r in reads):depth='Targeted implementation/contract reads + full-file interface census'
 else:depth='Interface/dependency census only; no full manual read'
 note=notes.get(p,'Selected event, persistence, send/receive or initialization boundary inspected; remaining rendering/math details unexamined.' if any(r['path']==p for r in reads) else 'Retained dynamic/orphan family; exported/dependency interfaces inventoried, algorithm and browser behavior unexamined.')
 if p.startswith('public/_ds/'):note='27,256-line generated bundle hashed/inventoried only; no independent framework or dependency-vulnerability audit.'
 lines.append(f"| {p} ({x['lines']} lines) | {wire} | {depth} | {ranges(p)} | {note} |")
lines += ['','## Server and adjacent producers/consumers','', '| File | Inspection | Actual source ranges requested | Limit |','| --- | --- | --- | --- |']
full_server={'TierFeatureFlags.js','TradingProfileManager.js','ogzprime-ssl-server.js','core/BotStateFrame.js','core/DashboardBroadcaster.js','core/WebSocketManager.js','ecosystem.config.js','package.json','scripts/generate-live-proof.js','scripts/publish-gates-proof.sh','scripts/test-isolated.py'}
for p in sorted({x['path'] for x in reads if not x['path'].startswith('public/') and '/frontend/' not in x['path']}):
 full=p in full_server or p.startswith('server/')
 limit='Source only; no service/provider/runtime behavior exercised.'
 if p=='backtest/backtest-api.js':limit='UI/job/route contracts only; 221-389 engine execution deliberately excluded; no repair or run.'
 if p=='foundation/ConfigLoader.js':limit='Settings schema owner/revision/atomic save path; only selected schema ranges, not every field and downstream consumer.'
 if p in {'config/settings.json','config/internals.json'}:limit='Checkout public tier/trial/port contract only; no credential values or actual operator state read.'
 if p in {'core/StateManager.js','core/OrderExecutor.js','core/TradingLoop.js','core/CandleProcessor.js','run-empire-v2.js'}:limit='Frontend-facing producer/command/wiring boundary only; full trading lifecycle/strategy proof belongs outside this report.'
 if p=='core/TradeJournalBridge.js':limit='Report/replay/export ownership and scope; real saved data and complete journal math not examined.'
 lines.append(f'| {p} | {"Full raw source read" if full else "Targeted boundary read"} | {ranges(p)} | {limit} |')
lines += ['','## Read corrections and explicit exclusions','',
'- Initial combined outputs for main server/core/control panel were truncated; missing portions were reread in bounded ranges. Full claims above rely on those recovered reads. PostHog, proof body, TimeframeManager opening, SessionPhase middle, ConfigLoader schema-end and the news/custom-alert/trade-log/system-snapshot ranges were likewise recovered. Complete main server route/callback coverage was achieved.',
'- The settings.html raw request encountered a multi-megabyte encoded line. Its encoded assets were inventoried, and the template was decoded into this folder without execution; decoded logic 611-909 was read. The whole encoded asset set and decoded layout 1-610 are not full-read claims. The original file is untracked.',
'- tailscale.html was requested whole but its middle CSS/body output truncated. Its complete operational script 676-907 was visible/read, and the physical EOF/parse failure independently checked. The table correctly labels this targeted.',
'- A final broad producer grep overflowed the available context and was not treated as read; smaller follow-up searches and source ranges supplied the ownership facts used in the report.',
'- Remaining reference marketing copies, huge legacy HTML bodies, orphan overlay algorithms, generated bundle internals and many cosmetic panel sections have census or selected-boundary coverage only. Their existence, imports and route ownership are recorded without claiming they work.',
'- Public proof/account JSON, private journals/state/banks, credentials, provider responses and current runtime/PM2/environment were deliberately unopened. No screenshots, actual rendered browser, accessibility/mobile audit, network requests, checkout, email/license verification or real account mutation occurred.',
'- HTML/link census found unresolved local targets, but server aliases and external proxy rewrites can satisfy some. The navigation graph is a filesystem-resolution observation, not a blanket 404 result. `/journal` is an explicit server alias, and Cloudflare/proxy assets are deployment-owned unknowns.',
'- No historical topic report or peer finding was read before this independent freeze. No claim is adopted from another researcher. Parent handles any later comparison and delivery.','']
(OUT/'COVERAGE.md').write_text('\n'.join(lines))
print(json.dumps({'html_rows':len(surfaces),'js_rows':len(js),'server_rows':len({x['path'] for x in reads if not x['path'].startswith('public/') and '/frontend/' not in x['path']}),'coverage':str(OUT/'COVERAGE.md')}))
