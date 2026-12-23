Independent disposition: **clean within the bounded question; no introduced defect found**. Replacing synchronous Git enumeration with asynchronous `spawn` preserves the tested scan-source and failure behavior and removes the reproduced failure on file lists larger than 1 MiB.

Source identity: base `HEAD=84603505d43b18b23347c979fb75d085f095cd6f`, `scripts/scan-secrets.js` SHA256 `e053d02e8989339f3f3398a6a4999a572b3f399b6773d8d60c55567c089ca12b`; candidate SHA256 `856d407c6dcf5136bb957bfff473f4a3b30408eed911ff248dd221e1a91429a2`. Exact source copies and the independent probe are under `fixtures/`; [source-receipt.json](source-receipt.json) records the pin. No author fixtures, results or conclusions were read.

The production change is limited to the Git command helper (`scripts/scan-secrets.js:65-79`), awaiting the unchanged tracked/staged enumeration commands (`:86-92`), and awaiting the selected list before scanning (`:499-507`). The content scanner and its tracked-worktree/staged-index stream producers are unchanged.

The actual scanner was launched 22 times inside mandatory isolation, using disposable synthetic Git repositories. No host repository index or commits were changed. Findings used synthetic token-shaped text assembled inside that disposable storage; no real credential was supplied.

| Boundary | Executed result |
| --- | --- |
| Ordinary text, a filename containing spaces, and binary content | Both versions and both modes report one scanned text file and one skipped binary file. |
| Index and worktree deliberately contain different findings | Tracked mode finds only the current worktree finding; staged mode finds only the staged index finding. Base and candidate agree. |
| Git enumeration outside a repository or with Git unavailable | Both return exit 1 with `ERROR`, never `PASS`. Candidate retains the spawn error for unavailable Git. |
| Git returns partial filename output followed by stderr and exit 23 | Both refuse the enumeration and report the error; neither treats partial output as a complete scan list. This one Git failure is an explicit synthetic process shim. |
| Tracked file disappears before its content read | Both return exit 1 with `ENOENT`; neither emits a clean scan receipt. |
| Real Git tracked and staged lists of 1,152,014 bytes, 4,501 files | Both base runs fail during enumeration before reaching the tail finding. Both candidate runs find the one synthetic token in `zzzz-tail.txt`, whose filename begins at byte 1,152,000. |
| Same large repository after removing and staging the synthetic token | Candidate tracked and staged scans both return exit 0 and report exactly `scanned=4501 binarySkipped=0 submodulesSkipped=0`. |

Exact command:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-23/secret-scan-file-list-review/fixtures/review.py --fixture ogz-meta/inbox/codex/2026-12-23/secret-scan-file-list-review/fixtures/base.js --fixture ogz-meta/inbox/codex/2026-12-23/secret-scan-file-list-review/fixtures/candidate.js -- python3 ogz-meta/inbox/codex/2026-12-23/secret-scan-file-list-review/fixtures/review.py
```

The enclosing isolated command exited 0. [results.json](results.json) contains all 22 scanner commands, individual expected exit codes, elapsed times, source hashes, output sizes/hashes, and compact output. [execution.log](execution.log) retains the direct helper/probe output. Large base error output is intentionally represented by a prefix, byte count and hash rather than thousands of synthetic filenames. The probe verifies removal of its disposable repositories by completing its temporary-directory context.

Limits: the test repositories use real Git indexes with staged additions and no commits. This does not separately verify historical rename/delete selection, existing filename quoting rules, burned-token denylist content, every secret rule, arbitrary list sizes, or memory bounds. The largest tested enumeration is the stated 1,152,014 bytes. The scanner source lives outside each synthetic repository, so the test does not scan the real workspace or prove its cleanliness. The two large staged scans took approximately 53 seconds because the unchanged staged-content path invokes Git per file; this review is not a performance certification. No trading/runtime source, real state, PM2, network credential, shared document, paid service or Jest operation was used.

This packet is frozen for root's integration. The initial EMA review remains separately frozen with its blocking finding and awaits a corrected source pin.
