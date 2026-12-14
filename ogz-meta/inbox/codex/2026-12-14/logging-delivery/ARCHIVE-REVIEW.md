# Archive-helper independent review history

**Verdict: `found_break` — the source-generation check closes the previously reported overlapping-capture sequence, but receipt publication can still overwrite another operation’s verified archive.** With overlapping artifact names, a subsequent release can remove source bytes whose contents are no longer retained by that archive.

Reviewed tree `e98b7a249fdf28776ab134eb352ff477087f4b17`, base `7fc9d72ebd57ec3c577d481059fc69af80ca42d7`. The working script matches the pinned source: SHA256 `59da6ab3a3e6c48c5f12897f808694196b49877e89a6b6ffecfbb956d816f135`. The governing `AGENTS.md` hashes remain unchanged.

::code-comment{title="[P1] Publish receipts without replacing another operation's archive" body="Receipt publication still uses os.replace, while --archive accepts paths that can overlap another capture's generated receipt path. Capture A can pass its initial checks for x.gz and x.gz.receipt.json, pause, and let capture B publish its archive as x.gz.receipt.json. After release B verifies and closes that archive, A can resume and replace it with A's JSON receipt here. B then verifies its unchanged source and collapses the prefix, leaving that prefix absent from both its source and its now-overwritten archive. This uses only supported capture/release operations and satisfies the unchanged-source contract. Publish receipts without replacing existing artifacts, or otherwise enforce exclusive ownership of the entire generated artifact namespace." file="/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py" start=33 end=40 priority=1}

The reachable sequence uses two different, unchanged diagnostic source files:

1. **Capture A selects archive `x.gz`.** Its receipt path is consequently `x.gz.receipt.json`. [Both initial existence checks pass](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:70), and A pauses before publishing.
2. **Capture B selects archive `x.gz.receipt.json`.** The CLI [accepts the supplied archive path without reserving generated artifact names](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:172). B completes capture and publishes its own receipt as `x.gz.receipt.json.receipt.json`.
3. **Release B reads its receipt and verifies its archive.** [The archive handle closes after the compressed-content check](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:123). B pauses before changing its source.
4. **Capture A resumes.** Its own archive publication succeeds because `x.gz` remains absent. It then [writes its receipt](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:111), and `os.replace` replaces B’s archive at `x.gz.receipt.json` with A’s JSON receipt. B’s former temporary archive path has already been unlinked, so it does not preserve another copy.
5. **Release B resumes.** B’s source has remained unchanged throughout. Its identity, size, modification time, and prefix hash checks therefore pass. [The collapse removes its captured prefix](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:153), and [the result declares `archivePreserved: True`](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:160), despite B’s archive having been replaced.

Choose distinct source contents and a source size large enough for a nonzero release: the removed portion of B is then absent from B’s remaining source and from the overwritten archive. No crash, receipt editing, source mutation, hash collision, or unrelated cleanup process is needed.

This requires **overlapping artifact names**. It does not establish a failure when every operation uses a disjoint artifact namespace. However, that restriction is neither enforced by the CLI nor stated in the current script’s operating contract.

The earlier protections are effective for their reviewed paths:

- [The new captured-size and modification-time comparison](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:138) rejects the prior example involving an appended tail and rejects a second stale receipt after another release changes the source size.
- [Completion and intent checks under the source lock](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:128) prevent repeating an interrupted or completed release using the same receipt.
- [Archive publication through `os.link`](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:102) prevents one capture from replacing an already published archive through the archive-publication path. The remaining finding comes from the separate receipt writer.
- Under the [documented append-only contract](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:2), a normal append after final verification extends the file beyond the verified captured prefix. The release length remains smaller than the captured size, so that append is outside the removed range.

I read the complete pinned script and relevant installed filesystem-operation documentation. This was source-only: no helper invocation, probes, tests, parent fixtures/results, host cleanup, Git mutation, paid calls, or production operations. I did not establish that the current archive destination names overlap, and I did not verify actual filesystem collapse or crash durability. Those remain runtime limits; the finding above follows from the helper’s own permitted producer/release sequence.

<oai-mem-citation>
<citation_entries>
MEMORY.md:90-104|note=[alignment scope and current evidence discipline]
</citation_entries>
<rollout_ids>
01a18f90-beda-7523-acf4-6d12e1beb6d7
</rollout_ids>
</oai-mem-citation>

---

**Verdict: `no_break_found` for the requested behavior under the documented operating contract.** I did not identify a remaining sequence of supported capture/release operations that removes diagnostic bytes whose exact contents are absent from the retained archive.

This is a source-review conclusion, not runtime verification or authorization to release a particular host file.

Reviewed tree `e2162950fc2f194091267e64c110342dedfd027e`, base `117c60f2442826c679090600dfa7543459b19bf4`. I read all 191 lines of the pinned script. Its SHA256 is `d7bbcdbba6fa56abd5cc161ee1a97163b36e6bf3ff329c7801815afb80a2826e`, matching the working file. The governing `AGENTS.md` hashes remain unchanged.

The revised producer/release interaction supports that conclusion:

- **Capture establishes the archived contents.** It reads the initial source length, rejects a source that changes during capture, decompresses the result and verifies its length and hash, then records both decoded and compressed identities. See [capture and verification](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:82).
- **Neither archive nor receipt publication replaces an existing artifact.** Both publication paths now use `os.link`, which fails when the destination already exists. The previous sequence in which one capture’s receipt overwrote another capture’s archive therefore stops at receipt publication, leaving the other archive intact. See [receipt publication](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:33) and [archive publication](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:103).
- **Release verifies both retained archive and current source.** It checks the archive’s compressed identity, then checks the source’s device, inode, captured size, modification time, and prefix hash. A further size/time check detects a change during source verification. See [release validation](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:126).
- **Competing releases are serialized, with retry checks inside the lock.** A completed receipt returns without another collapse. An existing unfinished intent blocks the release. The intent is written and synced before the destructive operation. See [lock and retry checks](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:131) and [intent-before-collapse ordering](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:153).
- **The removed range stays inside the verified captured bytes.** The calculation chooses a block-aligned prefix strictly smaller than the captured length. Under the stated append-only contract, a normal append after verification remains beyond that range. See [release-length calculation](/opt/ogzprime/OGZPMLV2/scripts/archive-diagnostic.py:149).

The previously reported overlapping-capture sequence is also rejected: the operation now explicitly requires an unchanged source until verification, and an earlier release changes the size checked against the second capture’s receipt. Ordinary appends between capture and release likewise cause rejection. This means a continuously written log may require another capture and a sufficiently quiet interval; source inspection does not establish that any current host log satisfies those conditions.

Interruption handling preserves the evidence boundary, although it can require manual inspection. A failed capture can leave a partial or published archive without a completed receipt. A failure after durable release intent can leave the source either unchanged or already shortened, with the intent blocking an automatic retry. If completion publication fails after collapse, the archive and intent remain; the command’s failure does not imply that no source change occurred. These are explicit recovery limits, rather than paths that discard the retained archive.

The realistic outside-operation boundaries remain:

- The source lock is advisory. Another program that truncates, rewrites, or rotates the source during the final verification-to-collapse interval does not obey the append-only contract.
- The helper does not protect an archive from an unrelated program deleting or overwriting it after verification. Its archive handle closes before source release. The revised helper’s own publication paths no longer provide the reported overwrite mechanism.
- Receipts and archive storage are trusted operator-controlled artifacts. This review does not establish protection against forged receipts, redirected parent directories, storage corruption, or external artifact removal.
- Filesystem support, actual collapse behavior, and power-loss durability were not exercised. Unsupported collapse leaves an intent requiring inspection; it does not become an automatic retry.

I used only pinned source, the focused revision diff, relevant installed Linux manuals, and the installed PM2 append-writer source. I read no parent fixtures or results and ran no helper, probes, tests, cleanup, Git mutations, paid calls, or production operations. No prefix release was performed by this review.

<oai-mem-citation>
<citation_entries>
MEMORY.md:90-104|note=[alignment scope and current evidence discipline]
</citation_entries>
<rollout_ids>
01a18f90-beda-7523-acf4-6d12e1beb6d7
</rollout_ids>
</oai-mem-citation>
