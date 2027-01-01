# Actual BTC watchlist → PatternCard symbol mismatch

One successful actual read-only browser diagnostic reproduces a customer-visible symbol-join failure. A normal visible BTC watchlist click selects raw BTC in PatternCard, while the chart selector and actual Empire.getScope('symbol') both resolve BTC-USD. Two natural BTC-USD pattern frames populate BTC-USD history but do not become the current selected pattern.

[Actual browser receipt](browser-symbol-diagnostic-observed.json): 2027-01-01 16:02:11–16:04:20 UTC. [Command receipt](browser-symbol-diagnostic-observed.command.json): exact arguments, helper hash, exit 0 and preservation of the earlier failed before receipt. No direct setSymbol, synthetic event, fabricated frame, source override or production edit occurred.

| Observed surface | Actual value |
| --- | --- |
| Visible watchlist | TSLA, NVDA, SPY, QQQ, COIN, MARA, BTC, ETH; no BTC-USD card. |
| Before click | PatternCard selected TSLA, currentPattern null. |
| After BTC click | PatternCard selected BTC; chart selector and Empire symbol BTC-USD; Empire broker KRA. |
| First natural frame | 16:03:01.764 UTC, BTC-USD/15m, non-null ml_detected, confidence 0. |
| Second natural frame | 16:04:04.534 UTC, BTC-USD/15m, non-null ml_detected, confidence 0. |
| Current card beside both frames | Selected BTC, currentPattern null, pc-scanning, no current confidence/meaning label. Last-detection attribution names BTC-USD. |
| Card history | BTC-USD contains one then two detections; selected BTC history stays empty. |

This stage combines the updated static frontend and pre-activation runner. The old runner still naturally supplies unavailable counts and no meaning/authority metadata. This observation does not prove repaired statistics or historical meaning. It establishes why a non-null incoming pattern is absent from the selected current card. Confidence zero did not prevent the actual card from recording the frame in history.

Source chain, using captured hashes in BROWSER-SYMBOL-SUMMARY.json: watchlist-strip.js defines bare BTC at line 82, uses it as DOM dataset at line 391 and emits it at line 742. Captured pattern-card.js (f540acad…) stores raw uppercased selection at line 1099, normalizes incoming symbol only by uppercasing at line 638, keys state/history at lines 652/658 and requires exact symbol equality for current display at line 668. The actual BTC-USD history versus selected BTC matches those predicates.

Existing canonical frontend owner: run-frontend-empire-v2.js normalizeSelectedSymbol at 267–279 resolves against actual chart options; bindExplicitScopeInputs at 290–310 handles both chart changes and watchlist events. Registered Empire exposes getScope at 639–642 and onScopeChange at 655–661; setScopeField notifies subscribers and emits empire:scope-change at 235–242. The diagnostic actually read BTC-USD from that getter. No copied mapping or manual mutation was used. Empire timeframe was null, so this proves the symbol owner, not completeness of every scope field.

All seven captured dashboard JavaScript bodies matched pinned bytes; actual v2 HTML matched its captured source hash and HTTP 200/no-store. Two correlated settings reads and natural state frames identified one observed paper owner and joined frame account scope. Config/credential hashes were unchanged. Frames have no PID/ownerId; separate coordinator receipts own process attribution, activation, position and closed-record preservation. Source edits after observation are not retroactively included in these captured identities.

The original browser-before.json selector failure is preserved. This lane's first browser-symbol-diagnostic launch failed before browser/page creation because its existing library directory was not in the process lookup path. The successful attempt used the coordinator-supplied process-local LD_LIBRARY_PATH, without installation. Read-only Empire getter capture was added before the one successful actual observation began; no second successful diagnostic run occurred.
