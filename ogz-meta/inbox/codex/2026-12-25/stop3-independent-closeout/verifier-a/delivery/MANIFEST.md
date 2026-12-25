# Verifier A delivery manifest

Source: commit `3b751e40ca8ecd6a5bea2c12bbc562268f12067f`, tree `235e4a55cfc15cca268373068cf0bdcfeb9feec5`. Date: December 25, 2026. Kept to preserve the complete independently selected eight-item verification, failed attempts, source identities and subsequent evidence qualifications without staging loose expanded outputs.

The first-pass [REPORT](REPORT.md) and [48-row coverage](COVERAGE.md) remain frozen. Read them with the separate [equal-exchange response](../EVIDENCE-EXCHANGE-RESPONSE.md), which qualifies the L-09 passive-consumer wording and earlier private-custody characterization. [EVIDENCE](EVIDENCE.md) explains provenance, exact commands, isolation seams and failed attempts.

The [archive](evidence.tar.gz) contains the original census plus every file under fixtures/, results/ and metadata/. It excludes peer evidence and the separate equal-exchange response. [manifest.json](manifest.json) lists every member with byte size and SHA256. Every member was reopened and compared byte-for-byte against its original: **186/186 matches**. The archive holds **47 command receipts, 92 separate application-output files plus embedded capability output, seven nonzero fixture attempts, and all 29 distinct explicitly admitted fixture paths**. Two extra stdout/stderr files are byte-identical materializations of the embedded capability output, not extra commands. These counts describe evidence custody, not passing behavior.

Archive: `936028` bytes; SHA256 `5b96e9cb1e7e7c69731a37c9ccad7bc0eb574e87af11d942389ea05f273fa7d5`. Uncompressed member bytes: `11323717`.

| Readable file | SHA256 |
| --- | --- |
| `delivery/REPORT.md` | `47a88ee2a9c35f27fe74a9dff12b6fffb520edbbd609bc18a7e836cc1f8fabc9` |
| `delivery/COVERAGE.md` | `51e50e330d02efb8f96c6155be05ca8ab345f2d12e44531fd655614fc8a5b881` |
| `delivery/EVIDENCE.md` | `74cfac90b660f38c3a3f9d9b45c05d95962a2733e1742832275e3ecbd535f6a1` |
| `EVIDENCE-EXCHANGE-RESPONSE.md` | `522f5badc56c369c465ef2ff037a89bb532723294fe715e74b8230334937fa39` |


Required delivery is the six files in this delivery/ directory plus ../EVIDENCE-EXCHANGE-RESPONSE.md. No external inherited untracked fixture must be staged. Recorded failed fixture versions are archived; early missing contemporaneous fixture-hash maps remain explicit limits. Packaging read and compared artifacts only; no new application probe, production/configuration/runtime write, provider call or Git mutation occurred.

A host-only packaging assertion initially expected 92 output files and found 94 because it also counted the two materialized capability files. Their bytes were checked against the embedded receipt, and the distinction is now explicit. This was a packaging count error, not a product failure or additional test.
