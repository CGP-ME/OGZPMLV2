# Evidence manifest

- Source: independent Astra review of base `0374364ac55189c2a09eaddd1a8e0c771e2e6798` and candidate tree `d117d97fb5f3d023251740abb2f558129187aa1e`.
- Date: 2026-12-16 UTC.
- Why kept: exact source identity, repeatable isolated LIMIT-contract receipt, and the independently reproduced native-DAY versus simulated-order-lifetime defect. The receipt records both successful mechanical checks and the defect; it is not a blanket approval.
- `README.md`: complete review, finding, coverage and limits.
- `source-manifest.json`: eight changed source identities, file sizes, fixture/log hashes and exact command.
- `fixtures/pinned-source.json`: hash-verified source text for the pinned methods and relevant callers/dependencies; no operator state or credentials.
- `fixtures/limit-contract.cjs`: bounded exact-method probe with explicit synthetic venue/state/accounting boundaries.
- `limit-contract.log`: complete isolated command output, exit 0; includes observed failing DAY-order parity.

No runtime activation, implementation mutation, paid/provider invocation or commit occurred in this reviewer lane. Parent coordinates delivery. The directory remains scoped inbox evidence; it does not promote a canonical spec.


Delivery archive note: complete large source pins and logs are retained losslessly as `.gz` files. Original names, sizes and SHA256 values in this report describe the decompressed bytes. Before reproducing a historical command, decompress its named JSON fixture back to that original path; the isolation launcher itself does not accept `.gz` fixture arguments. The parent entry packet records the archive manifest.
