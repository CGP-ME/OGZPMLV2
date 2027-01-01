# Prepared actual-browser reporting observation

`fixtures/browser-reporting.cjs` is prepared only; this lane has not run it. [browser-helper-syntax.json](browser-helper-syntax.json) records isolated parsing, without executing imports/authentication/browser/network. The coordinator may execute it under the existing runtime authorization.

Before capture, supply the exact current source manifest (the earlier candidate-v2 bytes have already changed):

```sh
node ogz-meta/inbox/codex/2027-01-01/learning-reporting/consumer-probe/fixtures/browser-reporting.cjs before \
  --source ogz-meta/inbox/codex/2027-01-01/learning-reporting/candidate-final.json \
  --runtime ogz-meta/inbox/codex/2027-01-01/learning-reporting/runtime/runtime-preflight.json \
  --symbol BTC-USD
```

The source manifest must have a files map of repo-relative filenames to SHA256 strings. Every listed current byte is checked before authentication and after capture. Before is explicitly updated static frontend plus pre-activation runner, not pristine old UI. If source changes, use its newly reviewed manifest rather than bypassing this check.

After delivery/authorized activation, use `after`, the final source manifest, the post-activation runtime capture and `--activation` with the activation receipt. That receipt must contain exitCode=0 and completedAt. Runtime capture and natural frame times must follow activation. The helper reads these references and records hashes; it performs no activation and does not verify process/state preservation itself.

It signs in through the ordinary control panel, opens the actual public v2 page and clicks the visible BTC-USD watchlist card. It records natural pattern_analysis frames after production handlers render, with canonical counts/aliases/population/meaning, actual DOM labels and frame scope/time. Two read-only settings requests per window and natural state_update frames correlate one observed paper owner/account/configuration. Tokens/raw account IDs are excluded from public receipts; accounts are hashed and screenshots use a private directory.

The initial page window is followed by an actual page reload and a second window of fresh natural frames. Recorded browser socket closure/new creation proves page refresh and a new authenticated connection, not forced bot failure or automatic network-loss recovery. Served core/card/socket hashes must equal pinned local bytes in both windows. HTML hashes and no-store headers are recorded.

Outputs are browser-before.json or browser-after.json here plus private screenshots. Existing receipts are never overwritten. Incomplete windows retain sanitized observations and an explicit failure. After mode requires count/meaning joins and a naturally occurring historical primary; absence remains incomplete historical-label proof. No frame is fabricated to finish it. Detector, no-pattern and disconnect contrasts remain isolated evidence unless naturally observed.

No trading imports, settings writes, source overrides, injected frames, service actions or private learned-bank reads occur. Separate coordinator runtime receipts own process/PID/source activation, environment, saved-position and closed-record preservation. The before runtime reference is the current short BTC/2493-closed preflight, not the previous task's long/2492 state.
