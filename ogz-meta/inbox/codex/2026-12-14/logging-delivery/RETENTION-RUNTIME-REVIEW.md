# Independent retention service review

**No remaining actionable defect found in the final candidate’s trusted maintenance-helper behavior.** The service arrangement supplies the permissions needed by the existing writer inspection, preserves visible failure when inspection is incomplete, and adds restrictions on specific process-control interfaces. It must be documented as a trusted helper with broad inspection authority; these settings do not establish a complete security boundary against modified or compromised helper code.

Reviewed tree: `4fd1b7d9426376fa11c03ee9d33099631ac4fddd`
Base: `7ebe959b38fa7fdf1f35234905106a0fcefd675c`

I verified that only these two source files differ from the base:

| Source | Candidate SHA-256 |
|---|---|
| `scripts/systemd/ogz-diagnostic-retention.service` | `7e2cb8798c4170e5295eebb24ffcbdb2ef6d8e7edae3a2d35856d595dedce711` |
| `scripts/diagnostic-retention.py` | `14a86e252e714457dc807502c11a95b89ffc1a33dc21dca293a6876f389305dc` |

The previously verified alignment checkpoint remains applicable. I refreshed the two governing bootstrap hashes, both unchanged:

- `AGENTS.md`: `4c3863e22b1e64698a8f22f5076ea31128fbc0c569a062c002f9b443cd6dc491`
- `ogz-meta/AGENTS.md`: `e7dac898f4ec950c871dda9d1912bc9fde51588e909b3f351bf80183da32d6cf`

The concrete recommendation is to retain `User=linuxuser` and the final unit’s bounded capability pair, together with its syscall restrictions and the unchanged fail-closed inspection. Keeping the service under this UID matters: the scanner selects processes using `process.stat().st_uid == os.getuid()`. Merely running it as root would change the inspected population and skip the ordinary `linuxuser` PM2 writers. [Writer selection and inspection](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:25)

There are two separate permission checks behind the reported failures:

- **Process inspection permission.** `/proc/<pid>/fd` dereferencing uses `PTRACE_MODE_READ_FSCREDS`. The kernel checks credentials, dumpability and capabilities. My read-only inspection confirmed PID 1661’s UID/GID are 1000 and its permitted/effective capability set includes bit 35, `CAP_WAKE_ALARM`. A same-UID caller without matching capabilities can fail the commoncap check. Matching that single capability would address only that check; it would not cover the additional non-dumpable processes reported by the parent. `CAP_SYS_PTRACE` addresses these process-inspection checks.
- **Directory access permission.** Non-dumpable processes can expose root-owned `/proc` contents. `CAP_SYS_PTRACE` does not itself bypass the ordinary read/search permissions of a root-owned mode-0500 directory. `CAP_DAC_READ_SEARCH` supplies that separate authority.

These distinctions are documented in the installed [ptrace manual](/usr/share/man/man2/ptrace.2.gz), “Ptrace access mode checking,” the [proc process-directory manual](/usr/share/man/man5/proc_pid.5.gz), and the [capabilities manual](/usr/share/man/man7/capabilities.7.gz). The final unit grants both capabilities through its bounding and ambient sets while retaining `NoNewPrivileges=true`. The installed [systemd execution manual](/usr/share/man/man5/systemd.exec.5.gz) documents this use of ambient capabilities for a non-root service. [Final capability configuration](/opt/ogzprime/OGZPMLV2/scripts/systemd/ogz-diagnostic-retention.service:6)

The actual helper continues to handle incomplete inspection safely. It enumerates descriptors, compares device/inode identity, and reads flags only for matching descriptors. An inaccessible process returns `writer_inspection_denied`; an identified writable descriptor without `O_APPEND` returns `non_append_writer`. Both outcomes skip retirement before the helper writes a pending-removal intent or calls `fallocate`. The permission repair does not introduce a skip list or reinterpret denied access as success. [Descriptor checks](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:33), [retirement gate](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:204)

The candidate also fixes failure visibility. A degraded result is now printed to stderr, which this unit sends to the journal; successful routine output remains suppressed by `StandardOutput=null`. The exit code remains nonzero for degraded results. [CLI result handling](/opt/ogzprime/OGZPMLV2/scripts/diagnostic-retention.py:274), [service output routing](/opt/ogzprime/OGZPMLV2/scripts/systemd/ogz-diagnostic-retention.service:21)

The queued-signal gap identified during this review is resolved in the final pin. The installed systemd syscall tables place `rt_sigqueueinfo` and `rt_tgsigqueueinfo` outside the two denied groups. Tree `4fd1b7d…` explicitly adds both to the denied list. I verified that these two entries are the complete delta from `f0d42a4f…`. The installed `@debug` group also includes `ptrace` and `pidfd_getfd`; the unit separately denies process-memory transfer calls and the listed signal-delivery calls. [Final syscall filter](/opt/ogzprime/OGZPMLV2/scripts/systemd/ogz-diagnostic-retention.service:14)

The following boundaries must remain explicit in delivery documentation:

- **The capabilities grant broader access than `/proc` metadata.** `CAP_DAC_READ_SEARCH` permits reads and directory traversal beyond this helper’s intended paths and authorizes `open_by_handle_at`. `CAP_SYS_PTRACE` permits sensitive process inspection. The source currently uses this authority for descriptor metadata inspection; the authority itself is broader.
- **Read-only `/proc` is not complete filesystem containment.** `/proc/<other-pid>/root` exposes that process’s filesystem and mounts. Access through those magic links can reach a host-writable mount even when the helper’s ordinary filesystem view is read-only. The installed [proc root manual](/usr/share/man/man5/proc_pid_root.5.gz) explicitly documents this namespace behavior. Denial of a write-open on `/proc/self/mem` therefore proves that tested path, not a universal prohibition on writes through every process-related path.
- **Inspection remains scoped to the current UID and is a snapshot.** It does not establish that no root-owned or other-UID writer exists, and it cannot atomically prevent another process from opening a descriptor or changing its flags after inspection. This repair preserves the existing operational contract of the named PM2 streams and their append writers.
- **Capabilities do not override every possible restriction.** An additional LSM policy, a different user namespace, or future host permission changes can still deny access. Such failures must continue to produce degraded status and prevent the affected retirement.

I found no current helper path that invokes PM2, sends signals, connects to a control socket, reads process memory, or modifies trading configuration/state. Its mutations remain the named console files and its retention custody records. Consequently, “no trading control” is supportable as a description of this reviewed helper’s implemented operations. It must not be presented as a comprehensive guarantee about everything a compromised process under this unit could do.

This was an independent source and local-documentation review. I did not run the helper, tests, permission probes or service actions, and I did not inspect the parent’s fixture/results artifacts. The parent reports that the exact final service properties passed the read-only inspection preflight and isolated behavior recheck; those remain separately attributable verification receipts. No production activation is established by this review.

Session transcript: [rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl)

<oai-mem-citation>
<citation_entries>
MEMORY.md:90-104|note=[alignment scope and current evidence discipline]
</citation_entries>
<rollout_ids>
01a18f90-beda-7523-acf4-6d12e1beb6d7
</rollout_ids>
</oai-mem-citation>
