# Evidence custody — January 1, 2027

Source: current VPS branch `codex/archive-legacy-env`, base `9c1d08abf9271cea93e1f4c6dd83ef2a85b2cf5a`. Current delivery source hashes and scoped diff are `candidate-delivery.json` and `candidate-delivery.diff`; earlier candidate manifests remain historical pins.

Kept because this is the original Stop 3 item 8 L-08 reporting contract: it needs a reproducible owner failure, bounded same-contract consumer correction, independent evidence challenge and actual customer proof. This is inbox evidence, not a human-promoted canonical spec or a claim that Stop 3 is finished.

The consumer, statistics and independent-review directories contain their separate readable reports. `isolated-and-before-evidence.tar.gz` preserves their exact non-prose artifacts, fixtures, commands, raw isolated outputs and actual before-browser receipts, excluding every `private/` directory. `evidence-members.json` lists each original member's SHA256 and size. Failed fixture/browser attempts and superseded pins remain included rather than being relabeled successful. The archive is checked by reading every member back and matching its original hash.

To recover raw receipts and exact fixtures beneath this packet directory:

```sh
tar -xzf isolated-and-before-evidence.tar.gz
```

Runtime helpers in `fixtures/` import no trading modules. Authorized browser helpers load the actual public page with its normal authentication and natural frames; they do not inject bot data. After-activation source/process/configuration and sanitized browser receipts are separately retained under `runtime/` and linked from its README. Raw account state, journals, logs, credentials and operator bank contents are excluded from Git; only local private custody comparisons use them.

The independent review uses exact file hashes and recorded loaded dependency hashes, not a claimed all-files immutable tree. The delivered commit and confirmed remote identity bind the accepted files afterward. A source push does not establish activation; runtime and browser verification must be read separately.
