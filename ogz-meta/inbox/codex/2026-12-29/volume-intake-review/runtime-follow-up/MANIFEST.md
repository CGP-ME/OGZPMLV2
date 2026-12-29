# Retained runtime evidence review — December 29, 2026

Source: parent-owned volume-intake-repair/runtime captures for commit 96dd90012d85e8cf98b0fa7afda23fb69e9c26b1, compared with the independently accepted source tree 88295bd5bb43d03de50576c99db420b71c643390. Kept to record the bounded stored-evidence verdict, exact input identities and documentation corrections. No private artifact is copied here. Original source-review packets are unchanged.

REPORT.md is the readable conclusion. CHECKS.json and ADDITIONAL-CHECKS.json contain comparison results; DOCUMENT-CHECK.json pins the corrected final prose. command-output.json preserves the final static-helper output. The first failed helper version and its error classification are retained; it never ran application or runtime methods.

The reproducible command reads retained files and writes only this review packet:

```sh
python3 ogz-meta/inbox/codex/2026-12-29/volume-intake-review/runtime-follow-up/verify-retained.py
```

That command is not an isolation/trading probe. It does not invoke any author capture, activation, browser or verification script. Raw private inputs stay in the author packet and are required to repeat the private comparisons. Final-prose hashes in DOCUMENT-CHECK.json supersede the earlier rolling-doc identities in CHECKS.json.

| File | Bytes | SHA256 |
| --- | ---: | --- |
| [ADDITIONAL-CHECKS.json](ADDITIONAL-CHECKS.json) | 1156 | `db67dbc354aeeffe902503fe85bbb43ed170bf916d90e60305300a5f93b6b2be` |
| [CHECKS.json](CHECKS.json) | 22744 | `7aad1eaa1d96a8ca98adb67a0adef08547f356faa7a225018c2e99001cd37bea` |
| [DOCUMENT-CHECK.json](DOCUMENT-CHECK.json) | 1855 | `21d6b35ff714e7674bc7b20ca1141cfe4cb49c576aee13b3ea5993b05330c48c` |
| [REPORT.md](REPORT.md) | 5241 | `af58e0f76c9045f54239973d89eb2489f92b693a22baa6ed12418faba81b8a8e` |
| [attempt-1.json](attempt-1.json) | 596 | `9b1ab2e8963f6cded2727ec4db58571c42fdd6c5f368af11aabd05b7f87c8a89` |
| [command-output.json](command-output.json) | 10855 | `3204935fa3958a2caf7b4d53f34f231baf1f3c274a1dff4df711c670817cae44` |
| [verify-retained-attempt-1.py](verify-retained-attempt-1.py) | 12964 | `1d68ba73fe141f7dffae6d7d9516046331ed7e0a5ebd7c95a86e9e92574d993b` |
| [verify-retained.py](verify-retained.py) | 13167 | `113c036a709c6720adefe0af89c124d03b71d0e85110509225a218967d83f752` |
