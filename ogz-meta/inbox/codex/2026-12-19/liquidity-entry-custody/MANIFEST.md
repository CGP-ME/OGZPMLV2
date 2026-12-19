# Evidence provenance

- Source: current VPS production files at parent `3ff600bb501a1ffe6fa5071de7a37ff5320fef67`,
  staged candidate and qualified working hashes in `review-source.json`.
- Date: December 19, 2026; receipt times are explicit UTC where present.
- Why kept: reproduce lost LiquiditySweep instructions, verify the LIMIT repair
  through actual production consumers, preserve independent review and delivery limits.
- Hermes's unchanged fixture supplies the original four reproductions. The derived
  `fixtures/sweep-entry.cjs` supplies explicit synthetic marks and subsequent bars;
  no production strategy output is replaced. It retains the original fixture's
  broader setup code for the named ORB and MARKET contrasts.
- `fixtures/source-variants.json` contains source hashes and code-only patches for
  exact candidate/base selection inside mandatory isolation. It is not an operator
  configuration migration or a second working checkout.
- Compressed logs/JSON are synthetic helper output. `private/` contains starting
  working source and, if activation follows, private runtime evidence. It must not
  be staged or published. Raw credentials and real state are not public receipts.
- Initial failed fixtures and source-pin setup attempts remain explicit. Their
  outputs are not acceptance evidence. Final named evidence is indexed in README.
- This packet is an inbox evidence packet, not canonical strategy policy. Stop 3
  and the independent hammer-timing issue remain open.

- Detailed synthetic outputs are delivered losslessly in `artifacts.tar.gz`;
  `ARTIFACTS.json` records each original path, byte count and SHA-256. The archive
  was read back and every member verified against the retained original.

- `delivery.json`, `activation-command.json`, `runtime-*.json`,
  `startup-dashboard-observation.json`, `RUNTIME-RESULTS.json` and `RUNTIME.md`
  retain the separately authorized paper activation. Public summaries contain
  selected facts and hashes; full state, account identifiers and raw runtime logs
  remain private. No natural LIMIT fill was observed.
