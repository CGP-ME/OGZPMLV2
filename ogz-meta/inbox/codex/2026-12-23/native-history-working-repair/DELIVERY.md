# Native working-history repair delivery

Delivered source: only `run-empire-v2.js`, SHA-256 `876ff89af9ab297fa5389fde74ff7275a205ce90ed05416e388cd8e0c08cd6e3`. Base is published `641a8a8673309e8c33222ebb379a81b040abb2e7`; its runner hash is `469aa06d0816b185ab56ecd301ca1a6149f931bfb9d71d51515736fb8bae5429`. The intervening confidence-control delivery does not change this runner.

The original [author report](README.md) and [independent review](../native-history-working-review/README.md) are retained with their separate source/dependency identities and limits. The author exercises the inherited working configuration and final entry planning. The reviewer restores all 856 published-base sources inside mandatory isolation and stops the real next analysis after actual strategy evaluation. These are complementary bounded receipts, not proof of fills or current runtime.

The only producer change is in `loadCandleHistory` and its hydration call. The existing working-window capacity now includes available older validated native observations, while newer observations and REST overlap retain their authority. Nine author contrasts and twelve independent cases per variant cover working inputs, indicator/reference equality, next-decision reachability, overlap, provenance, repeat hydration and capacity. Full history is unchanged; genuinely insufficient history stays insufficient. No gate or fabricated feature was introduced.

`synthetic-evidence.zip` retains repository-relative paths for fixtures, compact manifests, synthetic outputs, source hashes and both reports. Extract it into the same repository root without overwriting unrelated work. Whole source payloads are excluded. The independent packet's `fixtures/rebuild-source.py` reconstructs its complete pinned source payload from published Git and the retained diff; its regeneration was executed and matched its recorded digest. Run the commands in that README through `scripts/test-isolated.py`. The author's base-runner fixture can be regenerated from the recorded Git blob with the recipe below; its dependency pins intentionally refuse a different working source. Do not weaken those pins to rerun after unrelated changes.

```python
# Run from the repository root; recreates an inbox fixture only.
import base64, gzip, hashlib, json, subprocess
from pathlib import Path
blob = subprocess.check_output(['git', 'cat-file', 'blob', 'b44fd35ec385d233f7da95e7d1d6ada7ba3cc12c'])
assert hashlib.sha256(blob).hexdigest() == '469aa06d0816b185ab56ecd301ca1a6149f931bfb9d71d51515736fb8bae5429'
Path('ogz-meta/inbox/codex/2026-12-23/native-history-working-repair/fixtures/base-runner.json').write_text(json.dumps({'gzipBase64': base64.b64encode(gzip.compress(blob, mtime=0)).decode()}) + '\n')
```

Independent review found no blocker in this frozen candidate and uses Trey's clean-Astra exception while Mercury is unavailable. Runtime activation, natural short-REST/cache recovery and customer-visible proof are not claimed here. No broker call, real-state fixture, new numeric control, new Jest test or unrelated dirty-file delivery. The source remains on `codex/archive-legacy-env`; Stop 3 remains open.
