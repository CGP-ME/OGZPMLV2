# Executed activation and observation commands

Run from the repository root. These record the completed January 1 activation; they are not an instruction to repeat the restart. The activation helper requires committed/pushed reviewed bytes, a fresh canonical paper capture, the same process identities, and no previous dispatch receipt.

```bash
python3 ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/fixtures/capture-runtime.py before
python3 ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/fixtures/activate.py
python3 ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/fixtures/capture-runtime.py after
LD_LIBRARY_PATH=/home/linuxuser/.cache/ogz-browser-libs/extracted/usr/lib/x86_64-linux-gnu node ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/fixtures/browser-reasons.cjs after
python3 ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/fixtures/capture-runtime.py observed
python3 ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/fixtures/verify-runtime.py
python3 ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/fixtures/capture-log-window.py
```

All completed with exit code 0. Browser and PM2 operations used the existing runtime authorization and do not import trading modules as offline probes. Log collection is bounded and read-only. The process-local library path lets the existing Chromium installation load its already-installed libraries; no host library, package or persistent environment setting was changed. The prior missing-library attempt is retained in the local evidence index.

The first four helpers are byte-indexed in the source commit's `author-execution-evidence.tar.gz`, under `fixtures/`. The log helper is delivered separately beside those files. Public source/observation projections are committed; private underlying captures remain local. Source review and executable synthetic reproduction commands remain in the parent packet and `review/COMMANDS.md`.
