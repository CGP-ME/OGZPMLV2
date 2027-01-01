# Actual activation and observation commands

Executed from `/opt/ogzprime/OGZPMLV2` on January 1, 2027. Source and evidence commit `8a043e72d8e089e8d5be70b8e0d6288d33c0ddae` matched the remote before activation. These commands record this completed event; `activate.py` refuses a second activation receipt.

```bash
python3 ogz-meta/inbox/codex/2027-01-01/history-consumption-family/fixtures/capture-runtime.py before
python3 ogz-meta/inbox/codex/2027-01-01/history-consumption-family/fixtures/activate.py
python3 ogz-meta/inbox/codex/2027-01-01/history-consumption-family/fixtures/capture-runtime.py after
LD_LIBRARY_PATH=/home/linuxuser/.cache/ogz-browser-libs/extracted/usr/lib/x86_64-linux-gnu node ogz-meta/inbox/codex/2027-01-01/history-consumption-family/fixtures/browser-reasons.cjs after
python3 ogz-meta/inbox/codex/2027-01-01/history-consumption-family/fixtures/capture-runtime.py observed
python3 ogz-meta/inbox/codex/2027-01-01/history-consumption-family/fixtures/verify-runtime.py
python3 ogz-meta/inbox/codex/2027-01-01/history-consumption-family/fixtures/capture-log-window.py
```

The activation helper invokes only `pm2 restart ecosystem.config.js --only ogz-prime-v2 --update-env`, using the canonical launch environment and existing PM2 daemon. The isolated comparisons were completed before activation; their exact commands and source identities are in the preceding owner and integrated packets. The runtime/browser helpers import no trading modules.

The first browser invocation omitted the already required process-local library path and stopped at Chromium launch. [Setup receipt](browser-setup-attempts.json) preserves that failure. The successful invocation used the same frozen helper with existing libraries; nothing was installed and no service environment changed.

Public evidence omits credentials and raw private position/account records. Local `runtime/private/` holds the before/after state projections, completed-record hash maps, log offsets and bounded raw windows used for the comparisons. Public account identities are hashed. The screenshot contains only the strategy heatbar.
