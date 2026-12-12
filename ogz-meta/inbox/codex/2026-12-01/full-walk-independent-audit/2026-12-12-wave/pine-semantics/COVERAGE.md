# Actual coverage and preservation

This lane's source-reading record is [SOURCE-READS.json](SOURCE-READS.json). [MANIFEST.json](MANIFEST.json) consolidates ranges and current/hash-at-read identities. These files record identity and coverage; they do not contain complete source text.

There are **17 distinct files and 4,975 unique lines** in the consolidated read scope: **13 complete files**, including two assignment/context documents, and four partially read adjacent/generated files. Eleven code files were read completely: the scanner, lexer, parser, runtime, strategy bridge, TA library, array helper, session helper, parity harness, importer and native comparison tool. The runtime's 2,026 lines and parser's739 lines were read in segments.

| Partial file | Exact inspected ranges | Purpose and remaining limit |
| --- | --- | --- |
| pine-transpiler/modules/SmartMoneySweep-v4.js | 1–42;694–730 | Header/inputs and generated wrapper ownership. The internal strategy body was not re-audited. Successful loading/evaluation of this generated file was not claimed. |
| ogzprime-ssl-server.js | 430–496 | Direct PineTALib consumer and returned indicator fields. Full endpoint/data provider/customer-display behavior not established. This is inherited dirty code, separately hashed. |
| core/IndicatorCalculator.js | 72–158;239–310 | Delegated RSI and ATR owners. Remaining indicator implementations/callers were not audited. |
| core/StrategyOrchestrator.js | 40–56;1888–1918 | Native SmartMoneySweep import and registration/evaluation path. This is not a fresh full strategy audit. |

Bounded symbol searches covered relevant code under pine-transpiler, core, modules, foundation, tools and scripts, plus run-empire-v2.js, ogzprime-ssl-server.js and package.json where specified in the public tool record. Search scope is not full-read coverage. A search accidentally included Pine __tests__ matching lines; it exposed assertion values and historical labels. Full tests, corpus scripts, the retained probe, Pine README/status documents, historical reports, repair receipts and peer findings were not opened. This exposure remains part of the independence limit.

Two guessed search paths, core/StrategyRegistry.js and tools/pine-import.js, did not exist. The actual importer is pine-transpiler/tools/pine-import.js. Missing guessed paths are not product defects. No recursive scan of cognition-history, copied archives or untracked evidence piles was performed.

One combined tool response truncated the parser's501–739 request after665;666–739 was then retrieved separately. A truncated official v5 operators result was also replaced by a separate complete relevant retrieval. No final full-read claim depends on an unrecovered range. Official documentation coverage is section-specific in [PRIMARY-SOURCES.md](PRIMARY-SOURCES.md).

Full startup/alignment reading had already been parent-verified before this lane. The parent reconfirmed governing hashes unchanged on release. That work remains in the conversation; this packet does not replace it with a new alignment form. Required governance and preceding learning work exposed prior technical claims, but those were not adopted as Pine evidence.

At the manifest check, all inspected **code** hashes still match the read identities. The parent-owned wave README changed as other packets were delivered; MANIFEST retains its read hash and current hash separately, with stillMatches=false. The observed HEAD is68cdbc97f743bdf602078f1eb89c417ddcff2862, advanced by the parent's work from this lane's starting dd34597f3977ec7d073f4d1399bf7b6828af66e7. The branch remains codex/archive-legacy-env. These changes do not identify any running build.

All nine inherited non-changelog tracked files match the initial wave baseline exactly: config/settings.json, core/OrderExecutor.js, core/StateManager.js, foundation/ConfigLoader.js, ogzprime-ssl-server.js, test/mercury-astra-challenger.test.js, test/session-router-fail-safe.test.js, test/trade-replay-capture-contract.test.js and trai_brain/mercury-bridge/react-loop.js. CHANGELOG.md has parent-owned delivery updates and remains dirty; this researcher did not edit it. The earlier frozen learning artifacts were not modified.

**Parent maintenance handoff.** Shared observability/provisional registers remain parent-owned, so these are source-only candidate updates, not claims that the registers were edited:

| Operator question / control | Exact owner/value and observed effect | Inspection surface and evidence limit |
| --- | --- | --- |
| What does an imported Pine program support, refuse or fail to provide? | Scanner feature/refusal lists F:82–149; load gate R:255–610; unavailable record R:827–860; one bridge signal B:122–160 | CLI/error/trace-producing source and reduced parity result H:357–363. No customer browser, natural runtime or external TradingView proof. |
| How much history is retained? | R:879 maxLookback=500; call-history caps also500 at1098/1320 | Internal implementation, with public bar_index coupled to history length. This value is not verified as sufficient for every accepted script. |
| What limits a while loop? | R:971 iter<1000 | Internal implementation; truncation does not create a named result. No calibration or behavioral run here. |
| Where do signal confidence and quantity defaults come from? | B:125/137 confidence=0.75; B:28 qty fallback=1; B:127 sizingMultiplier=1, then135 copies entry qty | Signal output; no evidence these constants represent calibrated confidence or correct general Pine sizing. |
| What capital/feedback does Pine observe? | B:6 equity=10000; B:166 updatePosition is the external setter | Generated wrapper/comparators do not feed fills back. This default is not evidence of a live account balance or applied initial_capital. |
| What does the native comparator measure by default? | tools/strategy-parity.js:31 fields=['direction'];125 warm-up minBar=200;129–130 levels epsilon1e-6/confidence epsilon1e-9;224 default cap8000;32 maxReport25 | CLI JSON; optional comparisons are selected explicitly. These are harness controls, not validated trading settings or an external equivalence threshold. |

No technical diagnostics, runtime imports, test suite, replay, external compiler or TradingView account was used. No private payload or state was read. Verification here consists of segmented source inspection, official-document research, artifact/citation checks and hash comparison. Source-proven mechanisms, proposed external observations, and production/customer acceptance remain separate.

