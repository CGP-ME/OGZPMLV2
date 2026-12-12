# Coverage and source identity — 2026-12-12

Numbered behavioral/source reads cover 75 files and 18,927 unique lines; 26 files were read completely. All remaining files are bounded ranges, not full-read claims. Page metadata covers 37 retained HTML pages; loaded-client metadata covers 51 distinct local scripts. These inventories overlap the source reads and are not additive unique-source counts.

Full SHA-256 values, byte counts and exact merged line ranges are in SOURCE-MANIFEST.json; PAGE-INVENTORY.json and CLIENT-SURFACE-INVENTORY.json separately carry hashes for metadata-only entries. Reading a file to extract metadata or compute a hash does not mean its entire implementation was reviewed.

Alignment was completed and parent-verified before technical release; unchanged governing hashes were checked by the parent for this second assignment. Full current Mercury guide/rules and register maintenance instructions were included. Missing old standalone legacy paths and unavailable live Claude memory were explicitly recorded at the original checkpoint. Governing/history material may expose old claims; it was not treated as current technical proof. The original cold-start current CHANGELOG interval was lines 1–121 of 14,635, not the full enormous file; later parent-owned documentation prefixes are not silently included in that original bound. No separate alignment packet was created.

Reading integrity: one large chart read had a tool-output clipping boundary near line 1964; the complete 1964–2057 range was retrieved in chunk 3675c7. Broad filename/search outputs were narrowed after clipping; those searches are discovery, not claimed complete source reads. A later edge-analytics function inventory clipped a few tokens and its source 196–425 was subsequently printed completely. An overly broad configuration tier search was replaced by targeted complete matches and numbered ranges. No truncated range is used as an unqualified full-source claim. Public webhook/key literals encountered in public page source were not called or copied into the report. No environment credentials/private datasets were opened.

No peer/prior technical reports were opened before freeze. A filename search exposed report titles; that discovery did not supply or verify findings. My own prior strategy assignment informed terminology only; current customer interfaces were inspected independently.

| Current source | Lines read / total | SHA-256 prefix (full in manifest) |
|---|---|---|
| `TierFeatureFlags.js` | 1–258 / 258 | `273c3be752a94d47` |
| `TradingProfileManager.js` | 1–23 / 23 | `5a1299332b02700d` |
| `config/internals.json` | 1090–1170, 2630–2655, 2870–2880 / 2943 | `6a98f4cfdeca4a26` |
| `config/settings.json` | 4128–4143, 4169–4171 / 4185 | `8c3500dfd3b6eb19` |
| `core/DashboardBroadcaster.js` | 1–197 / 197 | `bb3c6543e1de4a15` |
| `core/FeatureFlagManager.js` | 58–139, 207–283 / 323 | `38d64b660fe2a4e9` |
| `core/OrderExecutor.js` | 1970–2057, 4300–4355, 5010–5075, 5600–5650, 5670–5716 / 5890 | `20a6206ae7a9cd1d` |
| `core/StateManager.js` | 3100–3190 / 5198 | `f401ef19dc7637fc` |
| `core/TRAIDecisionModule.js` | 363–449 / 1159 | `0a288f0ee0273cac` |
| `core/TradeJournal.js` | 150–197, 332–400, 465–500, 926–1005 / 1512 | `b44734bdbc0db3f4` |
| `core/TradeJournalBridge.js` | 1091–1127, 1490–1767 / 1767 | `d0018f5a26d42fc3` |
| `core/TradeNarrator.js` | 309–347, 720–750 / 960 | `a8302c605083328d` |
| `core/TradingLoop.js` | 810–865, 2224–2317 / 2317 | `b4c0a12592dba501` |
| `core/WebSocketManager.js` | 1–527 / 527 | `318df3b733589c19` |
| `core/exit/StopLossChecker.js` | 1–86 / 86 | `417f319632b7935a` |
| `ecosystem.config.js` | 1–103 / 103 | `26a2a68118ea16c2` |
| `foundation/ConfigLoader.js` | 4120–4145, 4303–4505 / 4758 | `adfce7759c6ad0b7` |
| `ogz-meta/claudito-logger.js` | 162–235, 244–747 / 935 | `94f42d5a5968baac` |
| `ogzprime-ssl-server.js` | 1–1510, 1850–2393 / 2393 | `0589e47ab9239a90` |
| `public/command-center.html` | 180–1049 / 1049 | `f6de9758a79740ba` |
| `public/control-panel.html` | 1–118 / 118 | `74488f13ea39e659` |
| `public/customer-control-panel.html` | 545–674 / 674 | `2864d9863f41c229` |
| `public/demo.html` | 1270–1400 / 1596 | `b1be99c13f0008a9` |
| `public/distribution-portal.html` | 680–878 / 878 | `0c001f0f072205de` |
| `public/index.html` | 231–263, 265–286 / 286 | `9e8938d7f4c92577` |
| `public/js/chart.js` | 894–950, 1031–1102 / 1102 | `b68f05a6242f73f4` |
| `public/js/command-palette.js` | 415–500 / 1067 | `a7bfebc57c0a9c17` |
| `public/js/core.js` | 1–361 / 361 | `0470d22842d84762` |
| `public/js/operator/trade-manager.js` | 1–167 / 167 | `8a0cf7ddd86ecde4` |
| `public/js/panels/asset-tf-card.js` | 1–120 / 120 | `4c9c8171184eaeb4` |
| `public/js/panels/bot-intelligence.js` | 1–65 / 65 | `3d44341559e046d4` |
| `public/js/panels/chain-of-thought.js` | 382–505, 634–725 / 732 | `28dd8a467348f2a4` |
| `public/js/panels/chart-panel.js` | 140–295, 1458–1662, 1964–2057, 2108–2196 / 2685 | `9fdef0b1418f0713` |
| `public/js/panels/confidence-heatbar.js` | 18–67, 239–383 / 383 | `9cf6137f810bebab` |
| `public/js/panels/configuration-settings.js` | 1–657 / 657 | `cc187751605195ea` |
| `public/js/panels/edge-analytics-panel.js` | 196–425 / 495 | `5a72ee8a817539fb` |
| `public/js/panels/equity-curve.js` | 1–214, 766–898 / 987 | `345fe83a9874fad4` |
| `public/js/panels/gate-meter.js` | 1–108, 187–278, 285–422 / 422 | `95e05ad9e5ef6e6d` |
| `public/js/panels/header-strip.js` | 640–744, 850–957 / 1094 | `020013fca272b2a0` |
| `public/js/panels/live-readouts.js` | 584–663 / 825 | `e88bdcf1ffbe6b05` |
| `public/js/panels/live-report.js` | 286–398, 691–1018 / 1226 | `d70e3d139dfa9e30` |
| `public/js/panels/open-positions.js` | 1–115, 465–1172 / 1172 | `028e61b2d6ef3024` |
| `public/js/panels/pattern-card.js` | 526–671, 925–1090 / 1195 | `46c17424f943e691` |
| `public/js/panels/pattern-sparkline.js` | 1–118 / 210 | `e226df50234636ae` |
| `public/js/panels/risk-gauge.js` | 1–167, 349–521 / 521 | `7d60e17480c6460d` |
| `public/js/panels/size-preview.js` | 1–52, 157–311 / 311 | `69c43583facebfe0` |
| `public/js/panels/spoofing-detector.js` | 1–53 / 53 | `522256dc9557e08c` |
| `public/js/panels/strategy-leaderboard.js` | 1–72, 208–366 / 366 | `444c9d7cc6840c64` |
| `public/js/panels/supervisor-recovery.js` | 1–109 / 109 | `2ccf9a2ead86f5eb` |
| `public/js/panels/system-health.js` | 650–810 / 827 | `ea0d5412c442c685` |
| `public/js/panels/system-snapshot.js` | 1–34 / 34 | `fe429dd7f3c59db6` |
| `public/js/panels/trade-log.js` | 1–152 / 152 | `174ca880fad7d57b` |
| `public/js/panels/trai-brain.js` | 602–1028 / 1079 | `4514158fa830b5b3` |
| `public/js/position-results.js` | 1–74 / 74 | `a9dcadbb92a68521` |
| `public/js/posthog-init.js` | 1–37 / 37 | `83cc4a555be7aa94` |
| `public/js/run-frontend-empire-v2.js` | 1–157, 216–318, 442–508, 573–700 / 709 | `ea7891f80af511f6` |
| `public/js/websocket.js` | 1–541 / 541 | `349c9be860e77dd5` |
| `public/launcher.html` | 120–253 / 253 | `e37a268980944559` |
| `public/payment-portal.html` | 560–635, 637–732 / 732 | `87a8b24a1a264408` |
| `public/pricing.html` | 1–181 / 181 | `4cae45f5dec39868` |
| `public/proof.html` | 80–178 / 178 | `4bd16809e6284830` |
| `public/proof/index.html` | 165–299 / 299 | `4777d0f7586a6eb1` |
| `public/proof/track-record/app.js` | 1–554 / 554 | `a0cfa41b06e16dc4` |
| `public/snapshot.html` | 350–565 / 565 | `cf2198f626547917` |
| `public/stripe-checkout.js` | 1–131 / 131 | `262a7b9a515f5153` |
| `public/success.html` | 1–30 / 30 | `cf5279e475c72ed3` |
| `public/trade-journal.html` | 700–838, 1040–1148 / 1148 | `621e5ec59afdca45` |
| `public/trade-replay.html` | 350–480, 750–821 / 821 | `ab27aee4eac04e57` |
| `public/trai-widget.js` | 325–640 / 641 | `654e172fd5839eef` |
| `public/unified-dashboard-v2.html` | 1060–1221 / 1221 | `44ca3bb384237163` |
| `public/unified-dashboard.html` | 2930–3060, 3170–3230, 3350–3467 / 3467 | `9e81c19183d0d0b0` |
| `run-empire-v2.js` | 1085–1145, 3430–3532 / 4019 | `ed07be9a56a21823` |
| `scripts/generate-live-proof.js` | 1–344 / 344 | `56fad11f0553539b` |
| `scripts/publish-gates-proof.sh` | 1–22 / 22 | `7667f8c28e32e567` |
| `server/dashboard-session-auth.js` | 1–135 / 135 | `75db263f518c07ae` |

Finding-to-source identity map (every SHA below resolves to the full manifest entry; source line evidence is in REPORT.md):

| Finding | Current source SHA-256 prefixes |
|---|---|
| CS01 | `ogzprime-ssl-server.js` `0589e47ab9239a90` |
| CS02 | `ogzprime-ssl-server.js` `0589e47ab9239a90`; `public/js/panels/trai-brain.js` `4514158fa830b5b3` |
| CS03 | `public/command-center.html` `f6de9758a79740ba` |
| CS04 | `public/js/command-palette.js` `a7bfebc57c0a9c17`; `ogzprime-ssl-server.js` `0589e47ab9239a90`; `core/WebSocketManager.js` `318df3b733589c19` |
| CS05 | `public/js/core.js` `0470d22842d84762`; `ogzprime-ssl-server.js` `0589e47ab9239a90`; `public/unified-dashboard.html` `9e81c19183d0d0b0`; `public/js/panels/system-health.js` `ea0d5412c442c685`; `public/js/panels/header-strip.js` `020013fca272b2a0` |
| CS06 | `core/OrderExecutor.js` `20a6206ae7a9cd1d`; `public/js/panels/open-positions.js` `028e61b2d6ef3024` |
| CS07 | `core/OrderExecutor.js` `20a6206ae7a9cd1d`; `public/js/panels/trade-log.js` `174ca880fad7d57b`; `public/js/panels/header-strip.js` `020013fca272b2a0`; `public/js/panels/strategy-leaderboard.js` `444c9d7cc6840c64`; `core/TradeJournal.js` `b44734bdbc0db3f4`; `public/js/position-results.js` `a9dcadbb92a68521` |
| CS08 | `public/js/panels/open-positions.js` `028e61b2d6ef3024` |
| CS09 | `public/js/panels/open-positions.js` `028e61b2d6ef3024`; `public/js/panels/configuration-settings.js` `cc187751605195ea`; `core/StateManager.js` `f401ef19dc7637fc` |
| CS10 | `public/command-center.html` `f6de9758a79740ba`; `public/js/position-results.js` `a9dcadbb92a68521` |
| CS11 | `ogzprime-ssl-server.js` `0589e47ab9239a90`; `config/internals.json` `6a98f4cfdeca4a26` |
| CS12 | `public/pricing.html` `4cae45f5dec39868`; `public/stripe-checkout.js` `262a7b9a515f5153`; `config/settings.json` `8c3500dfd3b6eb19` |
| CS13 | `public/pricing.html` `4cae45f5dec39868`; `public/stripe-checkout.js` `262a7b9a515f5153`; `config/settings.json` `8c3500dfd3b6eb19`; `public/success.html` `cf5279e475c72ed3` |
| CS14 | `public/success.html` `cf5279e475c72ed3`; `public/stripe-checkout.js` `262a7b9a515f5153` |
| CS15 | `public/proof/index.html` `4777d0f7586a6eb1`; `scripts/generate-live-proof.js` `56fad11f0553539b` |
| CS16 | `ogz-meta/claudito-logger.js` `94f42d5a5968baac`; `config/settings.json` `8c3500dfd3b6eb19` |
| CS17 | `public/customer-control-panel.html` `2864d9863f41c229`; `ogzprime-ssl-server.js` `0589e47ab9239a90` |

Coverage exclusions are intentional: no actual customer/browser/deployment/proxy inspection; no public proof JSON/private ledger/state/learned bank; no payment/provider calls; no rendering/accessibility/mobile/cross-browser or secret scanner run; no full vendor/minified/CSS/decorative module audit; no full 3 MB bundled settings artifact; no complete legacy-HTML internals review; no refreshed native feed acceptance or trading lifecycle replay. The source model does not establish production connectivity, account isolation, entitlements, fulfillment, profitability or calibrated values.

Only the synthetic session-helper diagnostic was executed, once, through scripts/test-isolated.py with the explicit fixture. There were no failed fixture attempts and no rerun. Metadata/hash/diff checks do not execute application code. Commands were read-only except creation/update of files in this assigned directory. Parent owns Git and shared files.
