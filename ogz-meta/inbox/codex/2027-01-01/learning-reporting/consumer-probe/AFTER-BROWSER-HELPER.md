# Final prepared after-browser helper

Use [fixtures/browser-reporting-after.cjs](fixtures/browser-reporting-after.cjs) after the coordinator has delivered, activated and captured the paper runtime. SHA256: `1a7ca48ead4b0b9b299c51b77cb56c3bf148a18ec6d423367bd724cd00521b0f`. This lane has only parsed this helper through isolation; it has not executed the after observation.

Preparation pins [candidate-delivery.json](../candidate-delivery.json), SHA256 `f922c4af1da0caa8964f03d05368a600ea70b1a202b5c7962657c07a1a941851`, with PatternCard `e2102238a37ea2fe558211b180a4195dcaec40cb5c348677d0b59962342a07b7` and v2 HTML `1982df21c7399e4141cc319b9661bb4fee9a856f2d033b11659991000168d912`. All seven listed bytes matched during preparation. This is source-identity verification, not this lane independently reviewing or executing the corrected production candidate.

```sh
env LD_LIBRARY_PATH=/home/linuxuser/.cache/ogz-browser-libs/extracted/usr/lib/x86_64-linux-gnu \
  node ogz-meta/inbox/codex/2027-01-01/learning-reporting/consumer-probe/fixtures/browser-reporting-after.cjs after \
  --source ogz-meta/inbox/codex/2027-01-01/learning-reporting/candidate-delivery.json \
  --runtime ogz-meta/inbox/codex/2027-01-01/learning-reporting/runtime/runtime-after.json \
  --activation ogz-meta/inbox/codex/2027-01-01/learning-reporting/runtime/activation.json \
  --watchlist-symbol BTC --symbol BTC-USD
```

The process-local library path is the existing browser dependency path supplied by the coordinator; no installation is needed or performed. The ordinary visible watchlist click uses BTC. The helper waits for canonical PatternCard selection BTC-USD and records/asserts actual watchlist/card/chart/Empire symbol identity in both initial and reloaded page windows. Each selected natural frame also records chart and Empire symbols. It reads Empire.getScope without invoking setScope or setSymbol. The served Empire script is included in source-response capture and local preservation checks.

The inherited observed helper checks remain: actual v2 HTML body equals the supplied source manifest; served core/card/live-readouts/socket/Empire source hashes match; natural count/meaning joins are exact; historical and detector joins are distinct from selected empty joins; two natural windows are separated by actual page reload/new socket; owner/configuration replies and frame account scope are correlated. After timestamps follow successful activation. If required natural evidence does not occur, the receipt stays incomplete rather than fabricating it.

Output remains **consumer-probe/browser-after.json**, with private screenshots. Existing output is never overwritten. Earlier before failures, the actual [BTC symbol diagnostic](BROWSER-SYMBOL-DIAGNOSTIC.md), all earlier helpers and frozen manifests remain unchanged. The exact preparation changes are in [browser-helper-after.diff](browser-helper-after.diff), and [browser-helper-after-syntax.json](browser-helper-after-syntax.json) records isolated parsing only.

Actual delivery, activation and after-browser execution remain with the coordinator. No extra before run, production edit, model call, Git operation, restart or state change was performed in this preparation.
