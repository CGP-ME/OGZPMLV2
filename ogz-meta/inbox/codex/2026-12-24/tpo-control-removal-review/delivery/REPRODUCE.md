# Reproduction and retained attempts

Run from `/opt/ogzprime/OGZPMLV2`. These commands execute only through the mandatory disposable isolation launcher. The fixtures read exact source bundles, so unrelated current working changes are not substituted for the reviewed code. They create only synthetic canonical files inside the disposable environment. No operator credentials, learned banks, journals, PM2 sockets or broker clients are used.

Successful independent baseline, 24 cases:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-24/tpo-control-removal-review/fixtures/review-controls.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-24/tpo-control-removal-review/fixtures/baseline-sources.json \
  -- node ogz-meta/inbox/codex/2026-12-24/tpo-control-removal-review/fixtures/review-controls.cjs \
  ogz-meta/inbox/codex/2026-12-24/tpo-control-removal-review/fixtures/baseline-sources.json
```

Candidate, 28 cases:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-24/tpo-control-removal-review/fixtures/review-candidate.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-24/tpo-control-removal-review/fixtures/candidate-sources.json \
  -- node ogz-meta/inbox/codex/2026-12-24/tpo-control-removal-review/fixtures/review-candidate.cjs \
  ogz-meta/inbox/codex/2026-12-24/tpo-control-removal-review/fixtures/candidate-sources.json
```

Actual retained stdout/stderr are `baseline-attempt-02.json` / `.stderr` and `candidate-attempt-01.json` / `.stderr`, both exit 0. The candidate fixture reuses the first 24 baseline cases (one title is made neutral), adds an optional pre-update callback for the hot-Save case, and adds four cleanup/reload cases. Every extracted consumer's source file, line span and SHA-256 are retained in the result JSON.

`baseline-attempt-01.json` / `.stderr`, exit 1, preserve the failed setup run. Its exact fixture is `fixtures/review-controls-attempt-01.cjs`; use that filename in the baseline command to reproduce it. Its VM omitted the standard `URL` global and five credential strings required by the real ConfigLoader. All cases stopped at that validation boundary before TPO execution. The corrected fixture supplies `URL` and explicitly synthetic strings without bypassing ConfigLoader validation. The canonical relay URL is unchanged and no network client executes.

The pinned bundle files contain tracked source/configuration bytes, not live state or secrets. Reproducing from the delivery archive requires extracting its `tpo-control-removal-review/` members back into the assigned inbox path without overwriting existing evidence. The archive manifest records every member and SHA-256; verify those bytes before using the commands. Reproduction on another checkout also depends on that checkout's isolation launcher, dependencies and AST parser. The original launcher/dependency-file identities are in `execution-environment.json`.
