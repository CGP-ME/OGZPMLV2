# Read-only inspection error

A host Python **data inspection**, with no production import, exited 1 before the controls completed. This is a transcription of tool chunk `d6d2dd`, not a newly executed command or an original redirected log. The actual isolated fixture failure and full logs are separately preserved under `runs/controls-01/`.

Exact command:

```sh
python3 - <<'PY'
from pathlib import Path
import json
p=Path('ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-bundle-launcher/stop-receipt/fixtures/TSLA-1m.json');d=json.loads(p.read_text());print(d.keys());print(d['candles'][0]);print(d['candles'][-1])
PY
```

Stdout was empty. Complete returned stderr:

```text
Traceback (most recent call last):
  File "<stdin>", line 3, in <module>
AttributeError: 'list' object has no attribute 'keys'
Error in sys.excepthook:
Traceback (most recent call last):
  File "/usr/lib/python3/dist-packages/apport_python_hook.py", line 238, in partial_apport_excepthook
    return apport_excepthook(binary, exc_type, exc_obj, exc_tb)
  File "/usr/lib/python3/dist-packages/apport_python_hook.py", line 122, in apport_excepthook
    report["ExecutableTimestamp"] = str(int(os.stat(binary).st_mtime))
                                            ~~~~~~~^^^^^^^^
FileNotFoundError: [Errno 2] No such file or directory: '/opt/ogzprime/OGZPMLV2/-'

Original exception was:
Traceback (most recent call last):
  File "<stdin>", line 3, in <module>
AttributeError: 'list' object has no attribute 'keys'
```

The follow-up bounded read confirmed a 29-element array with `t`, `etime`, `o`, `h`, `l`, `c`, `v`, symbol/timeframe/provider and complete fields. The continuation corrected only the fixture's assumed shape, retained the failed attempt, and reused successful actual worker artifacts.
