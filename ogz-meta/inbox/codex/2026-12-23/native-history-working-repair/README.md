# Native cached history reaches working inputs — candidate, 2026-12-23

Author disposition: source candidate complete; independent review and parent delivery/activation remain separate requirements. Production write boundary was `run-empire-v2.js` only, `loadCandleHistory` and its `hydrateActiveTimeframeFromRest` call. No sizing policy or durable learning-disposition implementation is included.

The cache-restoration producer previously marked every older native candle retained-only, including when REST returned fewer candles than the working window could hold. Consequently, valid available history could be excluded from indicators and FeatureExtractor, or discarded when no strategy-specific retained-history request needed it.

The candidate derives the working timestamp window from current working candles, validated older native cache and incoming REST candles. It admits cache candles inside the existing working capacity and retains excess older history separately. Cache/REST overlap still belongs to REST, and newer existing observations retain their values when promoted from retained-only. No aggregation, substitute feature, readiness gate, configuration value or cap was introduced. The existing cache identity remains venue/symbol/timeframe, with restored data stamped into the current execution scope.

Source: `run-empire-v2.js:1567-1591,1866-1878`. Exact scoped diff: `candidate.patch`.

## Actual before/after contrasts

Both sides execute actual runner hydration, CandleStore/CandleProcessor, SessionRouter startup/admission, the completed-native-candle boundary, native ingestion, TradingLoop capture/runTradingCycle, indicators, FeatureExtractor, StrategyOrchestrator and OrderExecutor entry planning. Order submission stops at the final entry-gate transport boundary. No callbacks fabricate strategy results.

| Native-close contrast | Working candles before → after | Feature availability before → after |
| --- | --- | --- |
| Full requested 576 REST candles | 250 → 250 | available → available |
| Eighteen REST, genuinely no more history, then next close | 19 → 19 | unavailable → unavailable |
| Nineteen REST, then next close | 20 → 20 | available → available |
| Eighteen REST plus 40 older cached candles, then next close | 19 → 59 | unavailable → available |
| Cache exceeding capacity | 19 → 250 | unavailable → available |
| Ten cached timestamps overlapping REST | 19 → 59 | unavailable → available |
| Repeated hydration before next close | 19 → 59 | unavailable → available |
| Cache from a different broker | 19 → 19 | unavailable → unavailable |
| Newer existing observation in retained-only cache | 19 → 250 | unavailable → available; newer value preserved |

All nine contrasts additionally execute duplicate and older native-close boundary checks and actual ingestion updates. They admit one entry-plan call, reject a second decision for those duplicate/older closes, retain unique sorted timestamps, and preserve every overlapping REST/native OHLCV value. The working history stays at or below 250. The separate indicator engine retains its existing 2000-candle configuration; a full window followed by one native close has 251 engine candles on both baseline and candidate.

For ordinary full history, genuinely short history, readiness at the twentieth close, and foreign-broker cache, exact indicator inputs/features, winner, confidence, sizing factors and planned amount matched. The actual ConfigLoader settings view was identical. The cached-history cases now expose previously omitted real inputs to strategies: the 40-cache example changes from CandlePattern/$125.04249 to EMASMACrossover/$208.19585000000004. That is an observed consequence of restored history, not a changed ranking or sizing rule. `comparison.json` includes every amount and contrast.

The genuinely short case still reports only `bbPosition` unavailable and reaches its existing CandlePattern entry plan. This repair does not invent a Bollinger value or require learning features before entry. The separate no-entry-feature completion disposition and customer-configurable learned sizing remain findings in `../learning-sizing-reconciliation/README.md`.

## Commands and source identity

From repo root:

```text
python3 ogz-meta/inbox/codex/2026-12-23/native-history-working-repair/run.py before-03
python3 ogz-meta/inbox/codex/2026-12-23/native-history-working-repair/run.py after-03
python3 ogz-meta/inbox/codex/2026-12-23/native-history-working-repair/compare.py
git diff --check -- run-empire-v2.js
```

The first two commands run the mandatory `python3 scripts/test-isolated.py --fixture ... -- node ...` launcher. Exact argv/fixture hashes and successful exit codes are in the matching command receipts; complete outputs/results are retained. The receipt-only Python comparison executes no trading modules. Nine comparison assertions passed; baseline defects remain explicit in the table.

- Base runner SHA-256: `469aa06d0816b185ab56ecd301ca1a6149f931bfb9d71d51515736fb8bae5429`.
- Candidate runner SHA-256: `876ff89af9ab297fa5389fde74ff7275a205ce90ed05416e388cd8e0c08cd6e3`.
- Source base HEAD: `641a8a8673309e8c33222ebb379a81b040abb2e7`; base runner blob: `b44fd35ec385d233f7da95e7d1d6ada7ba3cc12c`.
- Candidate patch SHA-256: `58a7e014835a08d8010f2fc3f4957aa55e5f9a03e2a041111332d0094b5a9fcf`.
- Current source-pin SHA-256: `17aa8fce2edfd678f2e7ee34f08dce13d58d603365acaeb67d90f36e9f2743f3`.

The before-side overlay is one compressed private runner blob, regenerated from the immutable git blob above and verified before writing only inside isolation. There is no worktree or duplicate source tree. Each result pins actual executed bytes. Between final before/after runs, the only differing loaded module among 156 is the runner. Final freshness matched all candidate loaded modules; the only change among 26 initially pinned production files was the runner. Parent delivery advanced HEAD/index during this work; this author made no index or git mutations.

Earlier before-02 stopped at launcher validation because `.gz` is not an accepted fixture source extension; it executed no production module. The compressed payload was moved into an allowed JSON fixture and the final paired runs passed. Earlier successful eight-case runs and the intermediate nine-case candidate remain as receipts.

## Limits and preservation

The market/account inputs and completed-native messages are synthetic. Actual methods execute in production callback order; subscription registration, a real broker socket, actual fills, PM2 activation and customer-visible behavior were not exercised. No real state, learned bank, credentials or runtime mounts were used. No full Jest run or profitability calibration is claimed. The existing `test/candle-history-runtime-timeframe.test.js` still describes the retired no-argument cache API; that inherited test was not changed or reported passing.

All production edits are confined to the two named runner locations. No shared docs/catalog/register, settings, other production file, staging, commit, push, restart, paid call or subdelegation occurred. Independent review owns its own evidence; this author report is not that review.
