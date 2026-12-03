# Independent RSI paper-activation evidence review

**Finding:** The fixed artifacts support loading the delivered RSI ownership change through the bot-only paper restart, while preserving the recorded positions, prior closed trades and canonical configuration. I found no contradiction to that bounded conclusion. This was activation of the identified working source, including inherited edits; it was not a pristine checkout of commit `f6a5552f1895afb99fc338087930654ad4bb47ec`. It does not establish a natural qualifying RSI entry, fill or profitable outcome.

I independently inspected the fixed artifacts and underlying captures, without reading the parent's new verification conclusion. Governing alignment remains accepted. I refreshed the top CHANGELOG entry, HEAD/source identities and branch status: `codex/archive-legacy-env`, the stated source commit, and 20 inherited tracked modifications. The CHANGELOG's statement that PM2 had not yet loaded the module explicitly describes source-delivery time; it does not contradict this later activation.

**What the evidence establishes**

- The command receipt and raw PM2 output agree on a successful restart of only `ogz-prime-v2`. The bot PID changes from 710674 to 748584; its restart count increments once. The other three service PIDs/start times/restart counts remain unchanged in the boundary records. The captured interval is December 3, 18:46:32–18:49:12 UTC; the new bot configuration proof is at 18:47:09.240 UTC.
- All three 854-row source manifests are identical. Only CHANGELOG differs from the retained working-source baseline. The RSI module matches the reviewed/delivered blob exactly; the working orchestrator differs from that commit only by the two documented inherited blank lines. The fresh-process startup records RSI active (`private/after-ogz-prime-v2-stdout.log:399,553`), followed by actual strategy evaluations. Together with the unchanged source and the direct require/registration at delivered `core/StrategyOrchestrator.js:56,1627-1631`, this supports loading the new owner. There is no separate in-process module-byte attestation.
- I compared all saved state rows, not just the public summary. Both open positions retain their entry terms, quantities and frozen exit policies. All 1,459 closed rows are identical, with unchanged trade counts, realized P&L and balance. Only market prices/times and position excursion/lowest-price metrics change. The after/final state copies are identical. No symbol halt or pause is added. Transition identity/epoch/event metadata advances, while its active scope, `TARGET_ACTIVATED` status and unfrozen-entry setting remain unchanged. Therefore “preserved state” means preserved trading records and terms, not byte-identical entire state.
- The settings/internals raw-file identities match all three captures. I independently recomputed their canonical hashes from those same identified file contents; both equal the bot/relay receipts (settings revision 24, internals 15). The raw bot proof specifies paper execution, live trading false and backtest false. Its fingerprint equals the relay's bot-owner fingerprint. The captured process environments report canonical launch values and no listed alternate override paths; these are fixed collector observations, not fresh `/proc` reads by this reviewer.
- I checked all eight captured log windows against their byte lengths, SHA-256 values, saved offsets and inode identities. Independent parsing reproduces the before/after-configuration trace counts. The new-process portion contains ten complete analyses across five symbols, all `1m` HOLD decisions. Their analysis/decision/autopsy fields agree. I also rehashed the ten subsequently retained raw autopsy rows against the already-fixed receipt: all row hashes match **excluding the line terminator**, and symbol/timeframe/paper mode agree. The rows contain zero strategy signals and no trade ID.

**Limits and contrary observations retained**

- The raw window includes four analyses before the new configuration proof; they cannot be credited to the restarted process. Only the ten subsequent analyses support the natural decision observation.
- No natural RSI candidate, order or fill appears. Startup hydration reports 35 streams ready, but the first post-start evaluations have 61 candles and the unchanged RSI regime-MA requires 200 trading-frame candles. Hydration status is not proof that every strategy's history requirement is satisfied. The previously reviewed missing-input-to-HOLD limitation remains.
- Stderr contains a dashboard WebSocket closure and a one-candle gap warning. Subsequent captures show reconnection; the gap event at raw stdout line 7352 reports coverage complete and zero newly recovered candles. I do not turn those observations into a claim that the entire interval was uninterrupted or that a new missing bar was inserted. No broker execution, all-timeframe entry behavior or long-running health is certified.
- The private journal baseline contains 2,344 unique paths totaling 162,604,682 bytes. The reviewed collector compares each saved prefix hash and records all preserved after/final, with no missing/changed prefixes. This supports the collector's preservation observation. The packet does not retain every post-state journal byte, so I did not independently rehash all post-state prefixes. Likewise, dotenv preservation is supported by its retained baseline identity and collector comparison, without exposing or rereading credentials.
- The relay receipt identifies the bot configuration owner; it is not an independent configuration snapshot for every process role. Source manifests establish the captured working bytes, not approval of every inherited modification.

**Identities examined**

Delivered orchestrator SHA-256: `1dfedc8a023e364b31539f0acafdae038b6bb4eb8f3dff4157e0a40ca1b491da`; captured working orchestrator: `7d54b9e092b4cdb20fa2ddc3891f85525d7cb57bd02c5020c82d4e18010eed8b`; RSI module: `d785c5453e47667d7b0bef1891824324a10d720b22237a9de49013ec38244ff0`.

Canonical settings hash: `9326c48ce3fcf543e0e3e1fc4c4b8fbc2c7e11e072b1081f44fb01ffbc79a56e`; internals hash: `e83b5126028d7958b061b065ae3e1417951099c7ceb9c6876e9a2351dd4719bf`. The corresponding raw file hashes are `11875cd14de6437a245fa9d4bbe00932b6dd2f8707644b181c0dbd75bf8c7d89` and `a459c02d7f5143e6b0c91c997d531636eb12ed1d666d8b9873682b6ea06f093b`. Hash production was checked against the identified working `foundation/ConfigLoader.js:2197-2210,2282-2290` (`ffd5f9aaefcf9c0dbd202d1d3cf475c9c39182333282a16d3dd3468335b921cd`).

SHA-256 artifact custody, paths relative to this activation folder:

```text
aa8ff414093e8e07e442db4a2fa718ce7e54bb8bdde79ca777bd3a56e2c5a93f  activation-command.json
85dc4c76fe2fb91ae64430bb1984ef87f8aa13863bb8fc1bc9dca64fb3defefe  before-boundary.json
e5ca2b56cfe52d0aa540e9a7fe62a9852ef00f12e7ef59e7f3635348432a15e3  after-boundary.json
aec12d93c343209967cce29a99773b0dd4fedbdef27199f726eaa7164ead3fdf  final-boundary.json
b79b2fb91b3adbaa8db237fdb680319ff7e301e84c06c4ebd6ca860d3ad73e3a  canonical-config-check.json
e34951579c167da1704893ff494281459170fc938ed5bdfd136a4450edfc34bc  log-windows.json
f79ccd113dafefc312f22612fc045cb89a117ad499b559950681259eb2f2b9c3  passive-window-summary.json
e24575d24eae80dbc26a5fdc4499c3a1a1af3bded3b000ae755370a5111badd9  live-timeframe-verification.json
90d643770af8c92d54e02bd56f6da80230341d699c0d4e0212fec6aa9aa3fb1b  saved-autopsy-custody.json
00b6113af242761d49fd955feb63f4f7ffe7cc346634153e04fbca1fc3a5d65d  fixtures/capture-boundary.py
1c6b363d04ef6efe9624200c5c64b8cb5ce85dc55f208dfc446aede4de164afb  private/{before,after,final}-source.json (each)
23b96e2faf36259a266781bd41eeb8bcfa31c21b54cf91824903cf435bc4f877  private/before-state.json
8ac0f3fc5d4f2413759d9256039f5c6b58c1c65d3ca5c99c92caf331419c218e  private/{after,final}-state.json (each)
e2053898e3db2e82e0aed1db90c80667962c7049c3ac7c137dd39c9fe35237f7  private/before-transition.json
1219b89d67f478767b869d5b46e39f90bb809116d5a8b647add2293b9793a6fb  private/{after,final}-transition.json (each)
c2a4c0b5230c72a02b8d4b1f58abe820f10654a42703e8718ae1473a5e7dca74  private/before-journal.json
c4d574d7a9a02d20d75c982e064051a328b0da193bda69812dfe20c33b614d79  private/before-dotenv-identity.json
25cf5f6530f3a63c4cf1538b60fe3358c5b0025bd30f774f2900c9d15b7e8957  private/before-log-offsets.json
0dbaf9c11ebdbc8880b833259907a5a5f7755900b47d18fcb10244d384e6ba17  private/after-log-offsets.json
9c315ad4b6c0341f2ba26a2a1d6d0c15a38843f87e3643f16bbe33f6c075eb44  private/final-log-offsets.json
4989d47104f5e508fc348d775b639278c844dfde973a7970b4196977da1a26f5  private/activation-stdout.log
6043339c3fbdf86ef7afe3a02a83c69bbe69db4fee7a2b5cc1b308006b2eb741  private/after-ogz-prime-v2-stdout.log
7748443bf2ef520abf74a2b273649a61fcbbb08df733b465940fea2f0da6eef9  private/after-ogz-prime-v2-stderr.log
c25df8dd570f96cde1b16dac76d4f6782048d32bb539eef8eab695a2963f8737  private/after-ogz-websocket-stdout.log
d894cab6e7865f0658cf7e3118a80400fd704378f9e7e51724dd471b1b622953  private/matched-autopsy-rows.jsonl
```

The other five service-log windows and activation stderr are empty, SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`. The refreshed top CHANGELOG entry (through the next heading boundary) hashes to `cc7a0e5bdc21f56dcf158b76b950cc41115f47385268cd3ad944856135514052`.

I wrote only this review. No runtime request, replay, trading-module import, paid call, production/configuration/state edit, staging, commit or restart was performed by this review. Raw state, account-bearing records and credentials remain private.
