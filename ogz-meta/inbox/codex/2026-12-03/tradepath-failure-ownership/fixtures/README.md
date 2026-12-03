The cutoff request-ownership correction passed actual isolated HTTP and runner-cycle verification on 2026-12-03. This receipt is retained to identify the tested candidate, reproduce the transport failure, and distinguish that proof from runtime activation or order-fill proof.

The base is `00e49464dd7cf5e5c4dcf0a930b7a2bc2accdf79`. The parent pinned the three production files as review tree `89f2b722e24ab74b09e2a05082da6e8f7bef39cb`. The existing TTP test updates are identified separately in [candidate-manifest.json](candidate-manifest.json). These production bytes remained frozen throughout verification. Independent review and delivery remain parent-owned and were pending when this receipt was written.

An accepted but unanswered Alpaca positions request previously occurred before the cutoff enforcer acquired `inFlight`. The runner awaits that enforcer before dispatching interval exit checks. The earlier workspace-byte reproduction observed two pending requests, no completed exit cycle and no exit dispatch after the existing 15-second deadline had elapsed. That reproduction is historical workspace evidence; final acceptance used the committed base plus only this correction, with unrelated dirty files restored solely inside the disposable snapshot.

The runner now injects the existing `internals.executionPolicy.orderExecutor.brokerRequestDeadlineMs` policy. The cutoff enforcer acquires its existing owner before its first broker await and keeps it through asynchronous disposition using `return await` inside the existing `try/finally`. Every cutoff positions read receives a new `AbortSignal.timeout` using that policy. `OrderRouter` forwards the signal to the adapter, whose existing Alpaca implementation already supports it. The existing 37 TTP test constructors now supply the canonical deadline; two exact router-call expectations verify the real signal. No configuration, default, throw, watchdog, broker-order-management policy or new Jest test case was added.

| Verification | Observed result |
| --- | --- |
| Production profile, current paper execution | TTP enabled at 15:51 ET; canonical request deadline 15,000 ms. |
| Concurrent cycle while HTTP remained pending | One request, owner held, concurrent runner cycle dispatched TSLA and BTC-USD exits. |
| Actual transport cancellation | `TimeoutError`; server socket closed without a response 14,980 ms after server acceptance. The signal starts before the server accepts the request. |
| Pending asynchronous quarantine write | Owner remained held, incomplete broker truth was retained, and another runner cycle continued. |
| Completed disposition | Owner released; TSLA alone received the existing quarantine/halt receipt; all three runner cycles completed. The key remained unverified and no flatness claim was made. |
| Subsequent healthy request | Four actual HTTP 200 responses with fresh signals completed a later `enforce()` call. The existing local TSLA/broker-empty mismatch retained its reconciliation hold. |
| Paper profile, paper execution | TTP disabled; zero cutoff HTTP requests, no quarantine, TSLA and BTC-USD exit dispatch continued. |
| Existing tests | Four suites, 72 tests passed; syntax checks on the four changed files and scoped whitespace check passed. |

The real methods exercised include runner exit-cycle scheduling and per-symbol dispatch, `TtpCutoffEnforcer.enforce`, its position-read and quarantine routes, `OrderRouter.getAllPositions`, `AlpacaAdapter.getPositions`, and Axios HTTP transport. The fixture supplies synthetic positions, a loopback HTTP server, a downstream exit-dispatch observer, and quarantine persistence/halt recorders. It does not start the bot, connect to a provider, verify fills, or prove real persisted-state updates. Bot module import initializes disposable sandbox state and a sandbox singleton lock; no host state or lock is mounted.

All 163 application, policy and verification file identities recorded by each final HTTP run matched the stated base plus the four changed files. The full local logs contain hashes for the complete import cache plus explicitly listed policy, test and launcher files; inclusion in that manifest does not mean every listed file executed. The child Jest process's full import cache is not captured. Exact candidate, policy, adapter, fixture, launcher and output hashes are in [candidate-manifest.json](candidate-manifest.json).

The first candidate HTTP runs also passed. Their setup log accidentally read `config.executionMode`, omitting that field from JSON. The final fixture reads `config.mode.execution` and asserts the current paper execution setting; production and test bytes did not change. The corrected production/paper runs passed. The already-completed Jest run used the preserved first fixture version; its Jest branch is unchanged. Existing unit tests intentionally emit unavailable-persistence and unavailable-broker messages in their negative cases; these are preserved in full output.

Remaining limits are explicit. `_cancelOpenOrders` still awaits broker open-order listing/cancellation without a cutoff-owned deadline. The cutoff also awaits `executeTrade`, orphan `sendOrder`, and persistence/halt operations without a new outer deadline. This change does not bound those waits or prove cancellation compliance of every registered adapter; actual HTTP proof covers Alpaca positions. It proves interval dispatch progress, not every possible exit route. No PM2/runtime inspection, restart, activation, provider call, staging, commit or push was performed by this lane.

The publishable support set is exactly this README, `candidate-manifest.json`, and `cutoff-request-ownership.cjs`. The private source pin, historical fixture copies, full source manifests and raw logs remain local. This is inbox evidence; no canonical evidence promotion is performed here.

To reproduce, start in `/opt/ogzprime/OGZPMLV2` with the four candidate source files matching the manifest. The following read-only Git extraction writes a new private source pin. It never restores or edits host source files. The fixture applies that pin only after the isolation guard succeeds, before any application imports.

```bash
python3 - <<'PY'
from pathlib import Path
import hashlib, json, subprocess
folder = Path('ogz-meta/inbox/codex/2026-12-03/tradepath-failure-ownership/fixtures')
manifest = json.loads((folder / 'candidate-manifest.json').read_text())
base = manifest['baseCommit']
owned = {entry['path']: entry['candidateSha256'] for entry in manifest['candidateFiles']}
sha = lambda value: hashlib.sha256(value).hexdigest()
for filename, expected in owned.items():
    assert sha(Path(filename).read_bytes()) == expected, filename
changed = subprocess.check_output(['git', 'diff', '--name-only', base, '--'], text=True).splitlines()
restore = []
for filename in changed:
    if filename in owned or filename.startswith('ogz-meta/inbox/'):
        continue
    source = subprocess.check_output(['git', 'show', f'{base}:{filename}'])
    restore.append({'path': filename, 'sha256': sha(source), 'source': source.decode()})
pin = {'baseCommit': base,
       'candidateFiles': [{'path': filename, 'sha256': expected} for filename, expected in owned.items()],
       'restoreFromBase': restore}
with (folder / 'replay-head-pin.private.json').open('x') as output:
    output.write(json.dumps(pin, separators=(',', ':')) + '\n')
PY
```

Run the actual HTTP proof through the mandatory launcher. Replace `production` with `paper` for the disabled-profile control or `jest` for the four existing suites and syntax checks. Preserve the entire command output. Each invocation starts from a fresh disposable snapshot.

```bash
proof_dir=ogz-meta/inbox/codex/2026-12-03/tradepath-failure-ownership/fixtures
python3 scripts/test-isolated.py \
  --fixture "$proof_dir/cutoff-request-ownership.cjs" \
  --fixture "$proof_dir/replay-head-pin.private.json" \
  -- node "$proof_dir/cutoff-request-ownership.cjs" production \
  "$proof_dir/replay-head-pin.private.json"
```
