Date: 2026-12-22. Source: independently inspected Git candidate tree `76a2c5dead16d862c804c5409741349a35c91b9f` versus base commit `c652b6e95458336dffddf9153fc762eeb2b70efa` in `/opt/ogzprime/OGZPMLV2`.

Why kept: preserve exact source identity, standalone synthetic fixtures, commands and complete isolated outputs for the configuration-only fee review. The primary candidate is clean within stated coverage. A separate legacy short percentage-fee defect was reproduced identically on base and candidate. No runtime proof, broker rate validation, or production activation is claimed.

- [README.md](README.md) contains scope, results, source paths, the separate finding, named execution limits and delivery boundary.
- [fixtures/source-pin.json](fixtures/source-pin.json) carries candidate overlays, base settings and SHA-256 identities for all 856 eligible source files. It restores only the disposable test snapshot.
- [fixtures/fee-consumers.cjs](fixtures/fee-consumers.cjs) runs actual configuration, order fee/fill, state accounting and report consumers. [consumer-results.json](consumer-results.json) retains all 14 final machine results; [comparison.json](comparison.json) verifies before/after economics.
- [fixtures/legacy-close-contrast.cjs](fixtures/legacy-close-contrast.cjs) and [legacy-comparison.json](legacy-comparison.json) reproduce the unchanged legacy finding and contrasting zero/long cases.
- Each command JSON and matching log records exact argv, fixture/pin identities, result and complete output. The failed first setup is retained along with its original fixture version.
- [review-start-identity.json](review-start-identity.json), [candidate.patch](candidate.patch) and [preservation.json](preservation.json) retain source and shared-workspace boundaries. No reviewer mutation occurred outside this inbox.
- [artifact-manifest.json](artifact-manifest.json) hashes all evidence files except itself and this manifest. No credentials, real journals, learned banks or operator runtime state were copied into fixtures.

Artifact manifest SHA-256: `f5666c9d94e8e7db577ca4ab0b770b1f31ac0dbbc4c760e1bc098ac4db25cee2`.
