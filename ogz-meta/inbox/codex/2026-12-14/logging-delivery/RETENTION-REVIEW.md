# Independent review history

---

**Verdict: `found_break` — one P1 interaction between retention and the supported archive helper.** In tree `810f481984ac8b43c472f32c5952747c46e0c693`, retention can delete recently appended diagnostic bytes as seven-day-old data after an archive release on the same inode. This can happen below the 256 MiB target, and the retirement receipt then attributes the removed bytes to the wrong historical prefix.

::code-comment{title="[P1] Invalidate prefix-age history after an archive release" body="The archive helper releases a prefix in place under the same inode lock, but does not update this retention cursor. After that supported operation, size plus releasedBytes no longer refers to the prefix described by the saved observations. This check detects shrink only while the file remains shorter, and merely skips that run without latching the invalid generation. Once ordinary O_APPEND writes restore the previous size, retention resumes using the old timestamps and can expire fresh, unarchived bytes below maxBytes. For example, on a 4 KiB-block filesystem, a 16 KiB file observed just under seven days ago can be archived and collapsed to 4 KiB, then receive 12 KiB of fresh output. At the next age-eligible check, the unchanged inode and restored 16 KiB size pass this check; the 12 KiB age collapse deletes the old 4 KiB tail plus 8 KiB of fresh output and records the removal as the old logical prefix. Coordinate prefix generations between the helpers or durably invalidate these age observations after a release; an ephemeral shrink warning does not make later automatic resumption safe." file="/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py" start=139 end=145 priority=1}

The complete source path is:

1. Retention identifies a stream by device/inode and maintains its own `releasedBytes` plus timestamped logical endpoints. It resets those observations only for a different inode. [diagnostic-retention.py:135](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:135).
2. The supported archive release acquires the same inode lock, verifies the captured generation and bytes, then collapses its prefix in place. It preserves the inode and writes its own release receipt; it does not invalidate or advance retention’s observations. [archive-diagnostic.py:129](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:129), [archive-diagnostic.py:149](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:149).
3. The shared lock prevents simultaneous collapses. It does not reconcile those two independent logical offsets across successive operations. Retention’s shrink check stops only while `size + releasedBytes` is below the prior observed endpoint. It does not persist an inspection-required state. A later check automatically resumes once ordinary append output reaches that endpoint. [diagnostic-retention.py:139](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:139).
4. Retention then treats the old endpoint as age-eligible and collapses the corresponding bytes from the new physical prefix. It records the removal using its unchanged historical offset and the `age` reason. The byte count removed is accurate; the age eligibility and historical byte-range attribution are not. [diagnostic-retention.py:153](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:153), [diagnostic-retention.py:166](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:166), [diagnostic-retention.py:182](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:182), [diagnostic-retention.py:197](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:197).

The example in the comment uses a valid archive capture/release while the source remains unchanged, followed by ordinary append output. It requires neither an outside positional writer nor tampering with receipts. Even if one maintenance pass observes the shrink and reports `inspectionRequired`, later growth can reactivate the stale observations without inspection.

The other reviewed behavior is supported by the source:

- **Cleanup scope is narrow.** The script opens only `out` and `error` logs for `ogz-prime-v2`, `ogz-supervisor`, `ogz-websocket`, and `ogz-stripe`. It rejects final-component symlinks and files that are not regular files with one link. It contains no enumeration/deletion of journals, banks, application JSONL, archives, or review evidence. [diagnostic-retention.py:21](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:21), [diagnostic-retention.py:113](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:113).

- **The append-writer mechanism is appropriate within its stated boundary.** The script collapses the existing inode rather than replacing the file, retains its final filesystem block, and refuses an observed same-user writable descriptor lacking `O_APPEND`. Installed PM2’s fork-mode logger passes its configured stdout/stderr paths to `Utility.startLogging`, which opens them with `flags: 'a'`. [diagnostic-retention.py:24](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:24), [diagnostic-retention.py:171](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:171), [ForkMode.js:75](/usr/local/lib/node_modules/pm2/lib/God/ForkMode.js:75), [Utility.js:176](/usr/local/lib/node_modules/pm2/lib/Utility.js:176).

- **Canonical policy and its save consumer are connected.** The pinned settings contain `268435456` bytes, seven days, and `expire_old_diagnostics`. ConfigLoader exposes those exact fields through its existing settings view, validates requested values, checks the expected revision/hash, and atomically saves the canonical file. The maintenance process reads that file on each invocation. The configuration panel renders the supplied definitions and sends changes to the selected bot owner; its effect text identifies the next storage check rather than an immediate quota guarantee. [config/settings.json:5](/opt/ogzprime/OGZPMLV2/config/settings.json:5), [ConfigLoader.js:2673](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:2673), [ConfigLoader.js:4346](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:4346), [ConfigLoader.js:4512](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:4512), [diagnostic-retention.py:65](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:65).

- **The normal retention arithmetic matches the authorized policy when this script exclusively owns prefix removal.** It first observes existing bytes without inventing creation dates, rounds age expiry down to eligible whole blocks, and treats size pressure as a separate authorized reason to retire newer bytes. It combines measured stream sizes against one target. [diagnostic-retention.py:146](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:146), [diagnostic-retention.py:159](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:159).

- **Measurement gaps are generally reported honestly.** Files unavailable because of another storage owner, unexpected shrink, or unsupported file identity are listed as unmeasured. Combined before/after/over-target values become null when measurement is incomplete. A durable pending intent precedes each collapse, and an unresolved operation stops later maintenance for inspection. The successful status explicitly says routine diagnostic expiry does not require an archive. [diagnostic-retention.py:101](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:101), [diagnostic-retention.py:123](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:123), [diagnostic-retention.py:185](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:185), [diagnostic-retention.py:215](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:215).

The timer is periodic: first activation after 30 seconds, subsequent activation ten seconds after the service becomes inactive, with one-second accuracy. The service has a 45-second timeout and no trading-control commands. Growth between checks, delayed/failed checks, and retained final blocks can exceed the target; the script discloses that. [ogz-diagnostic-retention.timer:5](/opt/ogzprime/OGZPMLV2/scripts/systemd/ogz-diagnostic-retention.timer:5), [ogz-diagnostic-retention.service:5](/opt/ogzprime/OGZPMLV2/scripts/systemd/ogz-diagnostic-retention.service:5).

This is source-only evidence. I read the complete 265-line retention script, complete service/timer, complete archive helper, and relevant configuration producer/save/UI consumers. I did not execute tests or maintenance, inspect live descriptors or service state, read parent fixtures/results, make paid calls, or mutate files. Filesystem collapse support, actual service installation and directory preparation, live PM2 descriptors, and runtime results remain unverified. The writer inspection also intentionally covers same-user processes; it does not guarantee safety against a different user or a positional writer opened after inspection.

Reviewed tree: `810f481984ac8b43c472f32c5952747c46e0c693`; base: `f7d29264d562e147e9feae5a4158c507611b392d`. All source line numbers above refer to that pin. Retention-script SHA256: `043316e6ced18bfce3343082e8577114c0eb2d9687cbc016bf53dde8f2ee7bf6`. Both governing AGENTS hashes remain unchanged.

Session transcript: [rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl).

<oai-mem-citation>
<citation_entries>
MEMORY.md:90-104|note=[alignment scope and current evidence discipline]
</citation_entries>
<rollout_ids>
01a18f90-beda-7523-acf4-6d12e1beb6d7
</rollout_ids>
</oai-mem-citation>

---

**Assessment: `found_break` — three actionable P2 issues in the pinned retention implementation.** These are source-based findings; I did not execute maintenance or reproduce them with a probe.

Reviewed tree: `2731e95f2018bc13725b4002e3df99acc237f23a`
Base commit: `aefa1bb46b22484e93dcc13af4845a0456e55278`
Resolved base tree: `dec82108e8971ef03638c4876747b9493e36151c`

1. **Age expiry can delete recently observed bytes below the cleanup target.**

   The script identifies the age-eligible prefix from persisted observations at [diagnostic-retention.py:147](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:147), then rounds the requested deletion **up** to a filesystem block at line 161.

   A reachable example on a filesystem with 4,096-byte blocks is a log with a 5,000-byte prefix first observed seven days ago, followed by 10,000 recently observed bytes. With total storage below 256 MiB, the size-pressure request is zero and the age request is 5,000 bytes. The calculation nevertheless selects an 8,192-byte deletion. It removes **3,192 recently observed bytes** and records the operation as age expiry.

   This is separate from permitted retirement under size pressure. For age-only retirement, the block boundary must remain within the eligible prefix.

::code-comment{title="[P2] Keep age-only deletion inside the eligible prefix" body="When storage is below maxBytes, requested is the age-eligible prefix, but this ceiling rounds that boundary into newer data. For example, a 5,000-byte aged prefix followed by 10,000 recent bytes on a 4,096-byte block filesystem produces cut=8,192 and deletes 3,192 recent bytes even though there is no size pressure. Calculate age and size cuts separately so age-only retirement cannot cross the observed-age boundary." file="/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py" start=160 end=161 priority=2}

2. **The receipt can classify size-driven deletion as age expiry.**

   Line 160 chooses the larger of the age requirement and the size requirement. The receipt at [diagnostic-retention.py:177](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:177) chooses `reason: "age"` whenever *any* age-eligible bytes exist.

   For example, a 300 MiB log containing a 1 MiB aged prefix under the 256 MiB target yields a 44 MiB deletion. The receipt calls that entire operation `"age"`, although **43 MiB was selected solely because of size pressure**. The receipt does not preserve the age-eligible byte count or the separate size-pressure requirement.

   Size-pressure retirement is allowed by the stated policy. Its recorded cause is wrong, which prevents the operator from accurately explaining why recent evidence disappeared. This remains after correcting the block-rounding issue.

::code-comment{title="[P2] Record the actual causes of the selected deletion" body="The chosen cut can be driven primarily by size pressure, but this expression records age whenever ageBytes is nonzero. A 300 MiB log with only 1 MiB age-eligible under a 256 MiB target retires 44 MiB and labels the whole operation age, hiding that 43 MiB was selected for size. Preserve the separate age and size requirements, or record a combined cause, so the retirement receipt accurately explains the loss." file="/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py" start=175 end=177 priority=2}

3. **The aggregate byte fields omit selected logs that could not be maintained.**

   A log whose lock is held by another operation is closed and skipped at [diagnostic-retention.py:124](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:124). It never enters `opened`. Both aggregate measurements consequently omit it: `consoleBytesBefore` at line 153 and `consoleBytesAfter`/`overTargetBytes` at lines 198–201.

   There is an actual cooperating caller: [archive-diagnostic.py:131](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:131) obtains the same exclusive file lock during archive-backed release. If that operation holds a 300 MiB selected log while the other selected logs total 10 MiB, retention can report **10 MiB after cleanup and zero bytes over target**, although the selected paths still contain at least 310 MiB.

   The check correctly reports `status: "degraded"` and names the skipped file. The defect is the unqualified aggregate numbers, not a false overall success. They should include the selected files or explicitly report incomplete measurement rather than a complete-looking zero excess.

::code-comment{title="[P2] Mark skipped-file byte totals as incomplete" body="opened excludes selected logs whose lock could not be acquired, so these fields can understate total console storage. During archive-diagnostic.py release, a locked 300 MiB log plus 10 MiB in other logs produces consoleBytesAfter=10 MiB and overTargetBytes=0 under the 256 MiB policy, while at least 310 MiB remains. status=degraded correctly signals the operation problem, but the aggregate fields still look complete. Account for skipped selected files or make the totals explicitly incomplete/unknown." file="/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py" start=198 end=201 priority=2}

The other examined paths support the following conclusions:

- **Selection and protected paths:** the script constructs only the `out` and `error` filenames for `ogz-prime-v2`, `ogz-supervisor`, `ogz-websocket` and `ogz-stripe` under canonical `services.supervisor.pm2Home/logs`. It does not enumerate application JSONL, financial ledgers, journals, banks or review evidence. Final-component symlinks are refused, and nonregular files or files with multiple hard links are skipped. See [diagnostic-retention.py:111](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:111). I found no reachable selection of those other protected stores under the pinned canonical paths.
- **Canonical configuration and customer editing:** settings revision 26 owns the 256 MiB target, seven-day observed-prefix age and `expire_old_diagnostics` policy at [settings.json:3](/opt/ogzprime/OGZPMLV2/config/settings.json:3). The three controls are registered with their types, ranges and next-storage-check effects at [ConfigLoader.js:2674](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:2674). I traced the authenticated, selected-bot save path through revision/hash checks and the atomic settings write. Retention independently rereads the canonical files on each check. Customer UI editing still requires the settings-owning bot to be connected; the relay reports owner unavailability when it is absent.
- **Open append writers:** retirement uses collapse-range on the existing descriptor, preserving the inode. The script checks currently observable same-user descriptors and refuses a detected writable descriptor lacking `O_APPEND`. Its file lock also coordinates with archive-backed release. This is a source-level safety mechanism, not proof of the installed PM2 writer flags or a guarantee against a new incompatible writer opening after inspection.
- **Failures and retries:** intent is persisted before deletion. An unreconciled pending operation blocks further cleanup and produces a degraded receipt; it is not blindly repeated. Collapse failure also leaves pending evidence and requires inspection on later checks. Permission, configuration and persistence errors produce maintenance failure where the status path remains writable.
- **Maintenance status:** `--status` reads the last saved receipt, adds its age, and expressly directs the operator to inspect service/timer state. It does not establish current service health. A systemd startup failure or timeout can leave an older receipt behind.

Deployment and verification limits remain explicit. The timer schedules a check ten seconds after the service becomes inactive; growth between checks and the final retained filesystem block are allowed exceptions to the cleanup target. The service has a 45-second timeout and hard-coded writable paths matching this pinned configuration. **Its `ReadWritePaths` directories must exist before systemd starts it**; Python’s directory creation occurs later. I did not verify that deployment prerequisite, service installation/enabling, filesystem collapse support, `/proc` visibility, actual PM2 logfile paths or live descriptor flags. Metadata and receipts are outside the eight-log byte target.

I read every line of the new script, service and timer, every candidate diff hunk, and the necessary configuration, UI/WebSocket, PM2 launcher and archive-release edges. The principal source identities are:

| Source | Git blob | Coverage |
|---|---|---|
| `scripts/diagnostic-retention.py` | `a087ce44096660d51d077b8aee2b985de91cbaca` | Full, 244 lines |
| `scripts/systemd/ogz-diagnostic-retention.service` | `37e992eb009fabacc85a09f7ff65addce19d7bbc` | Full, 18 lines |
| `scripts/systemd/ogz-diagnostic-retention.timer` | `ae220c3e73674f832f231b46ec1e6168bef961b4` | Full, 11 lines |
| `config/settings.json` | `5f05564a144265ba1d3804e1f56ba1fd3e171ce5` | Candidate changes and policy owner |
| `foundation/ConfigLoader.js` | `60b90f738a99a70ac99ff905bc791de5cc3266da` | Candidate changes and relevant read/save paths |

The complete 15-file blob/SHA-256 manifest is in tool output chunk `1b1e2d` in the [review transcript](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T21-00-27-01a2765b-5674-7832-9a70-a021edb5f827.jsonl). No parent fixtures, results or diagnoses were read. No tests, maintenance, mutations, paid calls or runtime operations were performed.

---

**Verdict: `found_break` — the earlier P1 steady-state archive/retention conflict is corrected, but one P2 race remains when retention first claims an inode.** This review covers tree `e0c8ea996b8a30631d9c3fd1ed2abeb8f73e0a4b` against base `f7d29264d562e147e9feae5a4158c507611b392d`.

::code-comment{title="[P2] Measure the prefix after acquiring its ownership lock" body="Retention obtains s with fstat before taking the inode lock, then uses that same measurement to establish observations and size accounting after claiming ownership. On an unclaimed inode, the supported archive helper can acquire the lock, complete its release, and unlock between those two operations. Retention then successfully claims the shortened file but records the pre-release size as its initial observed endpoint. For a file below the cleanup target, cut is zero and the later current-size check is skipped. The next check treats the valid preceding archive release as an unexpected external shrink and permanently latches inspectionRequired, disabling future maintenance of that stream even after it grows. If append output conceals the shrink first, the initial observation instead attributes the old prefix measurement to replacement bytes. Refresh and validate the file measurement under the acquired lock before creating observations or calculating the cleanup amount." file="/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py" start=123 end=130 priority=2}

A concrete reachable sequence uses only the two supported helpers:

1. Retention opens an **unclaimed** 16 KiB log and records its size at line 123, then is descheduled before acquiring the lock.
2. Archive release acquires that inode’s lock. There is no retention marker yet, so it verifies the captured source and releases its prefix. On a 4 KiB-block filesystem, this leaves 4 KiB on the same inode. It finishes its receipt and closes the descriptor. [archive-diagnostic.py:132](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:132), [archive-diagnostic.py:148](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:148), [archive-diagnostic.py:160](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:160).
3. Retention resumes, acquires the lock, creates and synchronizes the ownership marker, but uses the earlier 16 KiB measurement for the new observation and opened-file size. [diagnostic-retention.py:139](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:139), [diagnostic-retention.py:153](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:153), [diagnostic-retention.py:170](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:170).
4. With no age expiry or size pressure, `cut <= 0` skips the later `fstat` check. The stale endpoint has already been persisted. [diagnostic-retention.py:184](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:184), [diagnostic-retention.py:195](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:195).
5. If the stream remains below 16 KiB on the next check, retention latches `unexpected_external_shrink`. Later growth cannot clear that flag. The consequence is an avoidable, persistent maintenance stop for a valid ordering of the two helpers; the stream can subsequently grow beyond the cleanup target until inspected. If it regrows before the shrink is seen, the saved initial endpoint instead describes bytes from different prefix generations. [diagnostic-retention.py:157](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:157).

This is confined to the first ownership claim or another newly encountered inode. I did **not** find the previous ordinary archive-release-and-regrowth deletion path once the current retention owner has been established.

The revised ownership boundary otherwise works as follows:

- Retention acquires the same inode lock used by archive release, creates `user.ogz_diagnostic_retention` with `XATTR_CREATE`, and synchronizes the file before proceeding. An unknown marker value is rejected. [diagnostic-retention.py:129](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:129), [diagnostic-retention.py:139](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:139).
- Archive release checks that marker **under its lock** and refuses prefix removal when it exists. The blocked result preserves the source and archive and produces a nonzero command exit. This prevents the previously reviewed second prefix owner from invalidating retention’s established cursor. [archive-diagnostic.py:132](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:132), [archive-diagnostic.py:193](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:193).
- Archive capture remains available. It does not remove source bytes, and its existing source-generation and compressed-content verification remain in place. A competing retention change can cause capture to refuse publication; it does not grant capture authority to release an owned prefix. [archive-diagnostic.py:73](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:73).
- Once an observed shrink flag is successfully saved, later runs check it before accepting growth or computing expiry. That closes the earlier automatic-resumption behavior. [diagnostic-retention.py:157](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:157), [diagnostic-retention.py:184](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:184).

The normal success/failure receipt ordering remains conservative. Retention writes a durable pending intent before collapsing bytes, synchronizes the shortened file, updates the daily receipt and cumulative state, then removes the intent. If it cannot establish completion, the pending intent blocks subsequent retirement. If cumulative state already records the completed range, the next invocation can discard a leftover intent without collapsing it again. [diagnostic-retention.py:102](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:102), [diagnostic-retention.py:209](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:209), [diagnostic-retention.py:220](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:220). Archive release likewise retains its existing durable intent and refuses an unresolved retry. [archive-diagnostic.py:145](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:145), [archive-diagnostic.py:164](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:164).

The canonical 256 MiB/seven-day policy, settings save path, service, and timer are unchanged from the previous reviewed retention pin. The script still limits cleanup to the eight named console streams, preserves their final filesystem block, distinguishes age expiry from size pressure, and reports incomplete measurements without asserting complete combined totals.

Practical limits remain:

- The ownership marker persists beyond the timer’s lifetime. Disabling retention does not itself restore archive-release authority; capture remains permitted.
- The guarantee depends on both current helpers honoring the marker and lock. Arbitrary truncation, marker removal, independent copies with separate state directories, and older helper implementations are outside that ownership protocol.
- The same-user writer inspection is not a guarantee against other users or newly opened positional writers.
- Extended-attribute support, collapse-range support, service installation, live writer descriptors, and runtime behavior were not verified in this source-only review.
- The configured size is a periodic cleanup target, not a quota. Failures, scheduler delay, intervening growth, and retained final blocks can exceed it.

I read the complete current retention script (289 lines) and archive helper (204 lines), the complete incremental diff, and confirmed the configuration/service/timer files are unchanged from the earlier reviewed pin. I did not read parent fixtures/results, run tests or runtime operations, use paid calls, or change files. Both governing AGENTS hashes remain unchanged.

Current source hashes:

- `scripts/diagnostic-retention.py`: `2e7f34ee22c8d15368432ff51d4f3b1f438e987a94eb476393b997a125c46d9d`
- `scripts/archive-diagnostic.py`: `19f26f22d1b9c84f8c35bf2b3ee9cb38871b8f100e7f56f16557e0fbda355c4e`

All cited lines refer to the pinned tree. Session transcript: [rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl).

<oai-mem-citation>
<citation_entries>
MEMORY.md:90-104|note=[alignment scope and current evidence discipline]
</citation_entries>
<rollout_ids>
01a18f90-beda-7523-acf4-6d12e1beb6d7
</rollout_ids>
</oai-mem-citation>

---

**Verdict: `no_break_found` for the supported retention/archive behavior at tree `c88fef1c47c9ddb72114fe8fe1df937c0c1fe7a2`, against base `f7d29264d562e147e9feae5a4158c507611b392d`.** The incremental ownership-order correction resolves the P2 archive-first adoption race. Together with the preceding ownership-marker change, it resolves both findings from this review sequence. I found no new reachable data-loss or automatic-resumption path within the two current helpers’ supported operations.

The only change from `e0c8ea996b8a30631d9c3fd1ed2abeb8f73e0a4b` moves the file measurement and regular-file/link validation **after successful acquisition of the inode lock**. The same protected measurement now supplies the identity, initial observed endpoint, and cleanup-size calculation. Retention can no longer adopt an archive-shortened inode using the earlier, pre-release size. [diagnostic-retention.py:123](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:123), [diagnostic-retention.py:155](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:155), [diagnostic-retention.py:183](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:183).

The supported orderings now have coherent outcomes:

| Ordering | Source-established result |
|---|---|
| Archive release finishes before retention takes the lock | Retention measures the shortened file under the lock and creates observations from the bytes it actually adopts. The prior false-shrink latch and stale initial endpoint do not occur. |
| Archive release still owns the lock when retention attempts it | Retention skips the file as unmeasured and reports another storage operation owns it. It creates no observation from an unlocked measurement. |
| Retention takes the lock first | It measures the file, creates and synchronizes the ownership marker, and retains the lock. A competing archive release cannot collapse it; a later release obtains the lock, sees the marker, and returns blocked without removing bytes. |

The relevant ownership checks are at [diagnostic-retention.py:123](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:123), [diagnostic-retention.py:141](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:141), and [archive-diagnostic.py:132](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:132). Archive capture remains available and does not acquire prefix-removal authority.

The existing success/failure behavior is unchanged by this correction:

- A pending retirement intent is persisted before any collapse. After success, the shortened file is synchronized, the daily receipt and cumulative state are saved, and the intent is removed. An unresolved intent stops subsequent retirement; a leftover intent whose completed range is already recorded does not cause a second collapse. [diagnostic-retention.py:102](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:102), [diagnostic-retention.py:211](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:211).
- A successfully saved inspection-required flag prevents later growth from automatically reactivating suspect age observations. [diagnostic-retention.py:159](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:159).
- Incomplete measurement leaves the combined totals and over-target value unknown rather than claiming a complete total. The result separately reports measured files, removed ranges, errors, and the periodic-target limitations. [diagnostic-retention.py:241](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:241).

The reviewed policy and operating boundaries remain: eight exact PM2 console paths, a combined **256 MiB cleanup target**, seven-day **observed-prefix** age, and authorized diagnostic expiry without mandatory archival. Configuration ownership, settings save consumers, service, and timer are unchanged from the previously reviewed retention candidate.

Practical limits remain:

- This is periodic maintenance, not a hard quota. Intervening writes, delayed or failed checks, and retained final filesystem blocks can exceed the target.
- An established ownership marker continues to block archive release even if the timer is disabled. Capture remains permitted.
- Safety depends on the current helpers honoring the shared lock and marker. Arbitrary truncation, marker removal, independent retention copies using different state directories, and older helper implementations are outside that protocol.
- Unresolved retirement intents require inspection. Filesystem or receipt-write failures can stop maintenance rather than guarantee continued cleanup.
- Actual extended-attribute support, collapse-range support, service installation, live writer descriptors, and runtime behavior remain unverified here.

I reviewed the complete incremental diff and the exact current ownership, observation, receipt, and status paths. The archive helper and all configuration/service/timer files are unchanged from the preceding fully reviewed pin. I ran no tests, probes, runtime operations, or paid calls, read no parent fixtures/results, and changed no files. Both governing AGENTS hashes remain unchanged.

Exact current source hashes:

- `scripts/diagnostic-retention.py`: `15e7b586a3600413c3ebcdc0efbeb0248a80d90bd830f448a44c39d76e8d1e7a`
- `scripts/archive-diagnostic.py`: `19f26f22d1b9c84f8c35bf2b3ee9cb38871b8f100e7f56f16557e0fbda355c4e`

All cited lines refer to tree `c88fef1c47c9ddb72114fe8fe1df937c0c1fe7a2`. Session transcript: [rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl).

<oai-mem-citation>
<citation_entries>
MEMORY.md:90-104|note=[alignment scope and current evidence discipline]
</citation_entries>
<rollout_ids>
01a18f90-beda-7523-acf4-6d12e1beb6d7
</rollout_ids>
</oai-mem-citation>
