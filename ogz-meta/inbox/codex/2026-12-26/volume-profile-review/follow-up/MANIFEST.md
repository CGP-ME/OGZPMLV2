**Corrected-source follow-up evidence manifest — December 26, 2026.**

This is the independent follow-up for corrected tree `27dde6fcc036ff1edddd6da4055a745e6ea8b97f`, baseline `011e544042d7d5538ab36351da41be6e0b6c23f5`. Keep it with the unchanged original packet to distinguish the rejected upper-bin behavior from the corrected result, and to preserve the pending upstream and runtime boundaries.

[REPORT.md](REPORT.md) is the scoped verdict. [follow-up-members.json](follow-up-members.json) inventories every exact file in [follow-up-evidence.tar.gz](follow-up-evidence.tar.gz); each member was reopened and byte-compared with its local original. It contains the report, source pin and exact corrected source, follow-up wrapper, bounded boundary fixture, and both commands' complete receipts/stdout/stderr.

The established behavioral fixture and preloader are deliberately reused from the original packet. Their exact bytes are already retained in `../first-review-evidence.tar.gz`; the follow-up command receipts identify their SHA256. For standalone reproduction extract the original archive at the review packet root and this archive under `follow-up/`; preserve the repository-relative paths. The wrapper requires the corrected working source and matching baseline HEAD, and all application execution goes through `scripts/test-isolated.py`. Do not overwrite frozen original outputs.

The successful established run contains actual producer/caller/consumer execution with synthetic inputs. The four boundary assertions exercise one corrected bin-ownership family. A green process exit is not the verdict: the readable report identifies actual outcomes, changed ranking consequences, source identities and the limits of this evidence. The original fixture failure remains in the original archive; there is no failed follow-up attempt.

Archive: `321684582052321ade3105f8964ffe5b45948a3400b91b0e982370fd22b6967e`; 11 members; 617973 original bytes; 43612 compressed bytes.
