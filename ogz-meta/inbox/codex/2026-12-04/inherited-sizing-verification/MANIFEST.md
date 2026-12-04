# Verification evidence manifest

Source: current checkout and `git show` at `fabe7f5a02605e00ddfa467430f28b5c29854316` on `codex/archive-legacy-env`.
Date: 2026-12-04. Kept to answer Trey's request to verify the inherited sizing changes against the committed behavior before their disposition.
This remains an inbox evidence packet, not a canonical trading-policy specification.

| File | SHA-256 | Why kept |
| --- | --- | --- |
| REPORT.md | `9dcbfbff815d9c4b8ba3ad24e66ea26a938bf93f906aeb07abed28a5e734c35d` | Verified findings, source references, proposed repair directions and limits. |
| RESULTS.json | `167c0265d33caa0d21e0ba70167034c1991957bf3df20112909e66eb24faa155` | Structured observations extracted from completed isolated helper runs. |
| REVIEW.md | `fd489da3cb9b3bc3a2cc12d292eecbddb2cfda961431ca6e2488d134a56a58f5` | Independent source findings and challenge of the actual receipt evidence. |
| fixtures/verify.cjs | `32969c8a59ebe41d8d4b1233272f233ce245817bcaa8448a984be0c3c721e016` | Reproducible diagnostic using actual production methods only inside the mandatory helper isolation. |
| fixtures/source-variants.json | `d614d3eba6a0d9f5e20844e500d9c616aace72041d5b0ae4e4b55e2628ea59eb` | Exact compared OrderExecutor and TradingLoop source text plus common-source identities; offline fixture transport only. |

The source transport contains no operator environment or state. The helper refuses to run on the host and checks identities before replacing files within its disposable source snapshot.
The tested sources intentionally include known defects. Their inclusion as fixture data is not production delivery or acceptance.

Local-only preservation: the initial 20-file hash baseline, all full helper logs and the selected changelog prefix are under `private/`. Final log hashes are in RESULTS.json and REVIEW.md. No private logs, credentials, real position data or model transcripts are staged.
