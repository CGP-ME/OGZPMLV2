# Independent Astra review — occupied-asset entry admission

Status: clean for the focused static source review. Actual execution and browser evidence remain separately identified; this verdict does not certify the whole bot.

Reviewer: `/root/backtester_independent_b`, under Trey's clean independent Astra exception while Mercury is unpaid. No Mercury call or multi-model panel is represented. The parent accepted full reading coverage only after the reviewer recovered its earlier alignment omissions and all truncations, explained the applicable rules/conflicts, and the parent checked all 30 reported document/archive identities against current files. This included bootstrap, full agent rules, maintained and dated masters, verified digest, Trey Doctrine/Rulings, required historical context, exported memory rules and the complete Mercury usage guide. Today's author results, fixtures and changelog conclusions were excluded from the source investigation.

## Exact technical dispatch

> One source-review question: For entry admission when an asset already has a managed position, how does candidate tree 6838e58f0788e7e9d3ae9a5bfcd954485ec189c7, compared with base 2b36a0665a21e53ce90f7837b25dd38ac5d73482, fail or cost money in production? Trey's established requirement is one trade per asset regardless of strategy, timeframe or direction. The only production path changed in this candidate is core/OrderExecutor.js. Independently inspect this pinned tree and its actual callers and state producers/consumers. Report reachable triggers, consequences and source line evidence; a defect is not required. Distinguish introduced defects, preexisting issues and missing evidence. Check whether you previously authored or reviewed this exact guard change and disclose that before relying on reviewer independence.
>
> Read-only source review under Trey's Astra exception. Do not read today's author receipts, fixtures, CHANGELOG conclusions or another reviewer's answers; no provider calls, probes, runtime actions, edits, staging or delegation. No author outcome or preferred diagnosis is supplied. Return your complete answer and source identity. Parent owns documentation and delivery.

## Disclosed exposure

This is an independent source review, not a fresh blind review. The reused agent previously audited the backtester and worked on input admission, learned-bank handling, Matrix axes, CSV precision/saved profit factor and alternate entrypoints. Required historical alignment also contains technical narratives. The reviewer disclosed prior OrderExecutor reads at source SHA-256 `dd2eb22f274825093c8e1dc6a05f2d1ae8aee0447c38ab8602515971ccc21b76`, differing from candidate SHA-256 `add318760cd7298e694cd4609fcc1e7f1d1d601b291e9104695b8fd4030fbf90`. It reported no retained record of authoring or reviewing this exact guard delta before this assignment and did not author it in its previous assigned writing tasks. The parent does not claim that prior familiarity has no possible influence.

## Complete returned review

**Disposition: clean for this focused static source review.** I found no introduced defect in the candidate's rejection of a new entry when the asset already has a managed position. It enforces Trey's stated rule across strategy, timeframe and direction. This is a source-review conclusion; no execution or live-account verification was authorized or performed.

The exact reviewed identities are:

| Item | Identity |
|---|---|
| Base commit | `2b36a0665a21e53ce90f7837b25dd38ac5d73482` |
| Base tree | `b13d5032153ea4fa0567e69194f6d52376f39515` |
| Candidate tree | `6838e58f0788e7e9d3ae9a5bfcd954485ec189c7` |
| Base `OrderExecutor.js` blob | `803ba8006c9256e1fb541d9b6b95d06a5d39df55` |
| Candidate `OrderExecutor.js` blob | `9eb44bcf5aac8a7047748e940cf0848add5dc608` |
| Candidate file SHA-256 | `add318760cd7298e694cd4609fcc1e7f1d1d601b291e9104695b8fd4030fbf90` |

The full tree comparison changes only `core/OrderExecutor.js`: six insertions and eleven deletions. All line references below refer to the **pinned candidate**, rather than the dirty working tree.

**Independence disclosure.** I did not author this guard change and found no retained record of previously reviewing this exact delta. I have substantial prior backtester authorship/review exposure. My frozen broad-audit manifest records earlier reads of a different `OrderExecutor.js` version, including its entry-call region, with SHA-256 `dd2eb22f274825093c8e1dc6a05f2d1ae8aee0447c38ab8602515971ccc21b76`. This is therefore not an unexposed blind review. One caller search also incidentally displayed `tools/run-audit.js:54`, a historical generic TradingLoop walk question; I did not open that file or follow its question. No current author receipts, fixtures, CHANGELOG conclusions or peer answers were read.

The source supports the following behavior:

1. **The base permitted additional same-direction positions.** Its guard searched only for an opposite-direction trade. Other existing gates did not universally enforce one trade per asset: TradingLoop uses a configurable position count, while `_entryConcurrencyBlock` counts matching strategy and direction and permits certain twin entries. The pinned settings contain `positionSizing.maxPositions: 3`. With an existing long position, a qualifying long signal from another strategy could therefore reach another order under the base, increasing exposure and execution costs contrary to Trey's rule. See `core/TradingLoop.js:1641`, `core/OrderExecutor.js:1835` and `config/settings.json:1606`.

2. **The candidate rejects that additional entry before execution.** The guard obtains all managed trades for the symbol and returns `asset_already_open` when one exists. It does not filter by strategy, timeframe or direction. `getTradesBySymbol` normalizes the requested symbol, and the position producer stores that same normalized symbol. The caller emits `ORDER_BLOCKED` and returns `success: false` before entry-plan construction, simulation, webhook submission or broker submission. See `core/OrderExecutor.js:1767`, `core/OrderExecutor.js:3152`, `core/StateManager.js:3997` and `core/StateManager.js:4129`.

3. **The actual caller preserves the rejection receipt.** TradingLoop calls the runner wrapper, which delegates to this OrderExecutor. TradingLoop consumes the returned Boolean success and reason generically; the reason change does not require a matching branch there. Scoped production-source searches found no consumer that depends on the removed `same_symbol_hedge_blocked` string. See `run-empire-v2.js:3352`, `run-empire-v2.js:3424` and `core/TradingLoop.js:1917`.

4. **Exits and remaining-position accounting retain their existing paths.** The guard applies to `BUY` and `SELL_SHORT`, so it does not reject `SELL` or `COVER`. A partial close retains the remaining managed trade, which continues to block another entry; full closure removes that trade. Reconciliation of subsequent fills on an already accepted broker order reaches `_completeTradeExecution` directly and updates the existing trade rather than passing through new-entry admission again. See `core/OrderExecutor.js:50`, `core/OrderExecutor.js:241`, `core/StateManager.js:1458`, `core/StateManager.js:1787` and `core/StateManager.js:2039`.

**A relevant preexisting producer conflict remains visible.** NoWick can emit twin entries, each carrying a `0.5` sizing multiplier, and consumes the paired pending levels when generating that signal. TradingLoop executes those entries sequentially. Once the first establishes a managed position, this candidate rejects the second. The first retains its existing sizing factor; the patch does not combine or resize the pair. Actual quantity also depends on existing caps and share constraints. See `modules/NoWickImbalance.js:355`, `core/StrategyOrchestrator.js:2954`, `core/TradingLoop.js:1880` and `core/OrderExecutor.js:2597`.

That changes realized exposure compared with allowing both twins. I classify the multi-entry producer as a **preexisting policy conflict**, and the second-entry rejection as the intended consequence of Trey's requirement—not an introduced admission defect. This review supplies no authority to choose a replacement sizing policy.

**Material limits:** this guard reads one process's managed state; it does not establish broker reconciliation, cross-process exclusivity or repair existing duplicates. StateManager's insertion code still lacks a universal one-asset constraint. However, the traced canonical entry caller serializes operations by symbol and awaits each fanout entry, so I did not establish a reachable concurrent bypass through that caller. These limits do not constitute demonstrated candidate regressions. See `core/TradingLoop.js:977` and `core/StateManager.js:1501`.

No required check remains outstanding for this static disposition. Governing-file and Mercury guide/config hashes rechecked unchanged. One hash command initially used a nonexistent bridge-local `mercury.config.json`; I corrected it to the repository-root file. Truncated source passages were recovered. Final HEAD remained the assigned base. I made no source edits, staging, probes, runtime actions, provider calls or delegation.

## Parent disposition

The parent read the complete answer, confirmed the reviewed blob/hash matches the staged source and independently checked the cited NoWick producer, Orchestrator forwarding, sequential TradingLoop fanout and execution sizing against the pinned candidate. Accepted for this specific admission repair, with the NoWick producer/sizing policy conflict recorded in README, the active finish plan and CHANGELOG. No replacement NoWick size or strategy policy is selected here. The returned review text above retains all technical findings, limits and disclosures; file links are rendered as candidate-relative source references to avoid implying that dirty working-file line numbers identify this tree.

Executed before/after, native replay and real-browser results are separate evidence in this packet; the source-review verdict does not stand in for them. Prior exposure remains explicit. No Mercury call, panel consensus or fresh RAG context is claimed. Runtime activation is separate.
