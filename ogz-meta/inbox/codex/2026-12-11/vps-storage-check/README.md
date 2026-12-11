# VPS storage observation — December 11, 2026

Trey requested a disk-space check. Measurements were taken between 14:07 and
14:14 UTC (06:07–06:14 PST). This packet records inspection only; it does not
authorize removing evidence or changing logging/retention policy.

## Current capacity

`df -hT` reported the shared `/dev/vda2` ext4 filesystem at **92% used**:
328 GiB total, 288 GiB used and 27 GiB available, rounded by `df`. Root, the
repository and the operator home directory all use this filesystem. The exact
later byte counts are in [storage.json](storage.json); reserved filesystem space
explains why used plus operator-available space does not equal the total.

Inode usage was 2%. `free -h` reported 15 GiB RAM, about 12 GiB available and
3.5 GiB of the 8 GiB swap in use. Uptime was 75 days. These readings do not
establish a disk integrity check, crash history, backup coverage or restore test.

## Largest observed storage consumers

Rounded `du -xhd1` / `du -xhd2` results:

| Path | Allocated disk usage | Qualification |
| --- | ---: | --- |
| `ogz-meta/inbox/codex` | 90 GiB | Retained investigation/replay packets; not classified as disposable |
| `ogz-meta/cognition-history/mercury-runs` | 75 GiB | 315 subdirectories; reviewed sample includes source and peer-evidence copies |
| `/home/linuxuser/.pm2` | 40 GiB | Main bot stdout log alone is approximately 38.65 GiB |
| `/home/linuxuser/.vscode-server` | 8.9 GiB | Editor installation/cache ownership not audited |
| `/home/linuxuser/.hermes` | 6.1 GiB | Hermes-owned storage; not inspected or changed |
| `/home/linuxuser/.codex` | 5.9 GiB | Codex-owned storage; not classified for deletion |
| `/var/log/journal` | 3.5 GiB | System journal; no retention change made |
| `.git` | 1.8 GiB | Repository history retained |
| `data` | 365 MiB | Size only; no account/bank body inspection in this check |

The repository total was 175 GiB; `ogz-meta` accounts for 171 GiB. These totals
contain the rows above and must not be added to them again. The Codex inbox's
October 6 and October 11 directories account for approximately 25 and 16 GiB.
For example, the October 11 `indicator-candle-revisions` packet is 4.5 GiB with
several retained `runs` / `candidate-source` / `checkpoint` directories.

A sampled 440 MiB Mercury run,
`2026-11-16T23-37-24-518Z-2619331-240702614fb2`, retains a 218 MiB source tree
and a 221 MiB peer-evidence directory. The source tree contains 197 MiB of
`tuning` data. This demonstrates copied source/data in that sample; it does not
prove that every copy is redundant or reconstructible from Git.

No `pm2-logrotate` entry was present in the operator's `module_conf.json`.
That observation is not a full audit of every possible system rotation mechanism.

## Custody and next action

The branch was `codex/archive-legacy-env`, at `a9815f27` before recording this
inspection. `git ls-files --deleted` returned no missing tracked paths. Existing
dirty work remained present. This does not establish preservation of every
untracked file, every journal or all historical work.

No logs were truncated, files deleted, evidence relocated, services restarted or
retention settings changed. Storage needs cleanup before it fills further.
The concrete next scope is to retain/verify receipts and source identities,
identify reconstructible copies, and establish bounded log rotation. Deletion
or relocation of retained evidence requires Trey's approval of the exact scope.

The simultaneous startup-learning investigation is recorded separately and does
not change this capacity assessment.
