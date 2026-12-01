# Independent Pine-system findings — investigator A

The current system is a partial Pine interpreter with an importer, generated wrapper, signal adapter and narrow comparison tools. The evidence does **not** support describing the remaining work as a measured 5% discrepancy. Meaning changes occur in accepted programs, the flagship script cannot currently load, and the generated adapter does not represent a complete order/fill/exit lifecycle. The bot’s registered SmartMoneySweep implementation is a separate native program. These conclusions concern the inspected checkout and isolated executions; no production process or account was examined.

The review covers the complete retained Pine implementation and script corpus, its retained tests, the full native reference, and adjacent callers far enough to identify the current contracts. `ARCHITECTURE.md`, `COVERAGE-MATRIX.md`, `SOURCE-READ-MANIFEST.md`, `DIAGNOSTIC-LEDGER.md` and the raw receipt directories provide the supporting detail. “Complete research packet” means this scoped investigation is frozen; it does not certify Pine language compatibility, live broker behavior, profitability, or closure of a walk stop.

## Evidence and source version

Every finding below is tied to the exact whole-file SHA-256 identities in `SOURCE-READ-MANIFEST.md` and its underlying timestamped `SOURCE-READS.jsonl`. Diagnostic `command.json`/`result.json` files additionally pin all Pine implementation files and supplied fixtures. No production source was edited by this investigator. Parent documentation commits can change HEAD/index without changing the researched implementation. `START-CUSTODY.json`, `END-CUSTODY.json` and `CUSTODY-COMPARISON.json` distinguish those cases.

Core identities used throughout: Runtime `129939e8794fb661f0a4ec0718259a653f75192ca11649df7e4b1e258d379a52`; Parser `4a70e93981118f6ed923765b1bf78f45e9272b1a78ce426239b6df5c7712ac4d`; Lexer `9d2472ab0d9e803a9882f3955f0a82e6dfb7294e400de9a743b641b0bb6eba80`; Bridge `f3cee47a117158d2840b1e7601aff85c0cbb32c59ecdd429bdcc5670d98e33a6`; TA `a0222c949e560c499a78e8762b22594599eed87785c9fb887542eb463f13e2bb`; importer `341ad22a8681d1ae320683631ff16bec8f288bbbd4ac757eed36b95ed77371a2`; parity harness `fe0ed9c016fd94c734ccb219aefd6c64a009118a4d8ecb75417a53588d0307bb`.

Evidence labels used below:

- **Observed isolated:** executed the real implementation through the mandated disposable launcher, using retained source and/or synthetic input. This is not live account evidence.
- **Source-supported route:** actual producer/caller/consumer code exists; runtime activation is unverified.
- **Conditional integration:** behavior would matter if the optional adapter is manually registered or a future intake uses it; that route was not found currently wired.
- **Unresolved:** source suggests a concern, but applicable semantics, policy or execution evidence is insufficient for a defect verdict.

## Findings

### A01 — Accepted script values can execute JavaScript outside the Pine language

**Observed isolated; high priority before any untrusted script service.** `diagnostic-capability-v1` constructs a JavaScript function through a string value’s inherited `constructor.constructor`, then calls it. Scanner and runtime both accept the source; the returned value is 42. The payload only performs constant arithmetic. It did not read environment, process, files, network, credentials or trading state.

The admission walk permits arbitrary members on declared values (`PineRuntime.js:428-448`). Generic member invocation directly calls `obj[method](...)` (`1391-1400`), and a function held in script state is directly invoked (`1461-1469`). This exposes JavaScript capabilities through what is presented as a Pine interpreter. Source escaping inside the generated template does not repair this separate runtime path.

The consequence is a missing containment boundary for scripts supplied by another trust domain. No public Pine upload route was discovered, so this report does not assert a remotely exposed production exploit. The optional CLI/runtime path is sufficient to demonstrate the language boundary failure.

**Producer correction:** represent script values and callable members through an explicit Pine capability/type model, with signature-based dispatch and no inherited host-object traversal. Decide and document whether all script sources are operator-trusted; a later upload feature must not assume this interpreter is a sandbox. **Acceptance evidence:** the harmless constructor probe is refused before evaluation; ordinary strings, arrays, allowed methods and user functions still work; independently verify the intended execution isolation separately from helper-test isolation.

### A02 — Import success does not establish that the generated program can load

**Observed isolated and source-supported CLI route.** Importer `pine-import.js:14-24` runs only the regex scanner before writing at `55-59`. It never parses or constructs a runtime first. `diagnostic-semantics-v1` shows exit 0 and a generated module for an unknown TA function and incomplete syntax; requiring those modules then fails. All 26 retained inputs are scanner-accepted in corrected corpus V3, but runtime construction refuses Hull Suite, VuManChu, the flagship and the retained semantics probe. The flagship’s refusal names commission, dayofweek, order/position and a cosmetic string expression.

The two gates also disagree in the other direction: scanner rejects literal `calc_on_every_tick=true`, while direct Runtime accepts it and reports historical bars (`semantics-v1:direct_calc_tick`, `direct_scanner_calc_tick`). This is an alternate invocation route bypassing importer policy, not proof of realtime support.

Output identity is only a basename. A quote in the filename generates invalid JavaScript (`semantics-v1:import_quote'name`); repeated imports with the same basename overwrite the prior artifact. Source text is escaped for the template, but the module-name string is not (`pine-import.js:27-41`). No atomic publish/revision identity or accepted-language manifest is produced.

**Contrary evidence:** selected refusal features stop the importer with exit 2, and the AST gate does refuse many unsupported names before a candle. Those safeguards are useful but incomplete.

**Producer correction:** one authoritative versioned admission result must precede artifact publication and be shared by every invocation route. Include exact source/artifact identity and supported semantics; serialize names safely and define collision/revision ownership. **Acceptance evidence:** invalid syntax, unsupported methods, unsupported execution modes and malformed names cannot leave a falsely successful artifact; a supported script loads and evaluates with the declared host contract before it is presented as usable.

### A03 — Version-blind acceptance changes valid programs and accepts invalid ones

**Observed isolated; documented version-specific defects.** Lexer comments discard the version annotation (`PineLexer.js:119-132`); parser/runtime do not select a language version. Unknown version 999 is accepted. Unknown `@` is silently skipped, making `1 @ + 2` evaluate as 3 (`PineLexer.js:230-231`). Scientific notation `1e-3` is instead refused as an identifier `e`. Types and qualifiers are parsed without a full type/signature model (`PineParser.js:123-159,203-232,320-380`).

`diagnostic-semantics-v2` demonstrates identical lazy `and` behavior for v5 and v6: a function with an array side effect is skipped in both. Constant `5 / 2` produces 2.5 in both. V6 also accepts the removed `when=false` order argument and emits a buy. Official [v6 migration guidance](https://www.tradingview.com/pine-script-docs/migration-guides/to-pine-version-6/) explicitly distinguishes those versions. V5’s `when=false` must suppress the order; the actual V5 bridge failure appears in A07.

Function named arguments and TA named arguments are accepted into AST nodes but not bound consistently: `f(x=4)` produces unavailable output; `ta.sma(source=close,length=2)` reaches an unsupported-node exception. The documented one-argument highest overload loads and then throws; Ichimoku fails at bar zero through this path. Parser accepts descending loops but runtime only increments (`PineRuntime.js:951-965`); `for i=3 to 1` computes zero rather than six. A finite 1005-iteration while loop silently stops at 1000 (`967-980`). [Pine v5 loops](https://www.tradingview.com/pine-script-docs/v5/language/loops/) supports descending iteration.

**Producer correction:** preserve version, source locations, declared types, scopes and call signatures in the program representation; admit only constructs whose semantics are actually implemented. Bound resource use with a truthful failure state rather than a successful partial result. **Acceptance evidence:** paired V5/V6 cases produce their respective meanings; invalid tokens fail at the exact source location; named/positional arguments and supported overloads agree; finite descending and bounded loops complete their documented work.

### A04 — Series and local state lose the intended bar and call identity

**Observed isolated.** First-bar `close[9]` returns the current close rather than unavailable data because `_lookupSeries` clamps the index to zero (`PineRuntime.js:1269-1286`). `x=close; y=x[0]` produces JavaScript `undefined`, confirmed explicitly in `semantics-v2:user_history_zero_explicit`. After 503 candles, `bar_index` is 499; a user variable’s `[1]` is two bars old while `close[1]` is one bar old. The candle list is trimmed before execution, the state list after execution, and bar_index uses list length (`871-894,1028-1033`). [Pine v5 history semantics](https://www.tradingview.com/pine-script-docs/v5/language/operators/) requires current-value offset zero and unavailable values before the dataset.

Local block declarations share global state: a local `x=20` replaces global `x=10`. User functions save/restore one shallow global state object (`1474-1506`), so a persistent local counter returns 1 on every bar. `f(x)=>ta.sma(x,2)` stays unavailable after three bars while the equivalent global SMA yields 13. A final local declaration, valid as a Pine return statement, throws `Unsupported expression type RegularVarDecl`; the retained Madrid script hits this at bar zero. See [Pine v5 functions](https://www.tradingview.com/pine-script-docs/v5/language/user-defined-functions/).

**Contrary evidence:** call-expression history has a separate monotonic ordinal and call-site path; retained tests cover a simple `f(close)[1]` case. That mechanism does not supply local-variable or parameter series history.

**Producer correction:** assign stable bar ordinals and scoped series storage to global variables, blocks and each written function call; make retention independent of logical indexing and preserve current-bar values. **Acceptance evidence:** zero/early/history offsets, function-local persistence, shadowing, independent call sites, conditional calls and streams beyond 500 bars all match an applicable oracle. A longer requested lookback must remain supported or be explicitly refused; truncation cannot silently redefine it.

### A05 — TA dispatch can change both values and side effects

**Observed isolated, with some numerical semantics unresolved.** `_callFunction` evaluates arguments before dispatch, then `_callTAMethod` evaluates/reconstructs them again (`PineRuntime.js:1349-1380,1758-1762`). `semantics-v2:array_ta_argument_repeated` calls a source function that appends one value and observes two appends for one SMA expression. Equivalent derived sources also disagree: `ta.crossover(hl2,10)` is false while `ta.crossover((high+low)/2,10)` is true on the same synthetic crossing. The short path for identifiers uses candle properties that do not contain `hl2` (`1774-1797,2021-2023`).

Runtime rounds several TA outputs to `mintick` (`1799-1812`): the average of 1.01 and 1.02 becomes 1.02 at tick .01, and population standard deviation .005 becomes .01. That is not the mathematical series supplied to the calculation and can change threshold decisions. Direct TA functions do not apply that rounding. The retained fabrication test actually requires this rounding, so a passing retained test would not resolve the semantic concern.

Optional arguments can be accepted and ignored. Anchored VWAP over 10 then 20, with an anchor on the second bar, returns 15 rather than resetting (`1867-1871`; `semantics-v2:vwap_anchor`). Official [v5 release notes](https://www.tradingview.com/pine-script-docs/v5/release-notes/) defines the reset. The stdev `biased=false` argument also leaves the population result unchanged; the exact applicable full reference was unavailable in this run, so that observation is not promoted to a separately verified semantic verdict.

Direct-library missing-data behavior is inconsistent: `crossover([null,1],[0,0])` is true through JavaScript coercion; RSI of `[1,null,3]` yields 75; malformed ATR input yields 0 (`PineTALib.js:74-92,244-254`; `IndicatorCalculator.js:96-136,277-307`). The runtime’s scalar missing-value operators do not protect those delegated functions.

EMA is demonstrably SMA-seeded and recomputed from the retained window. Retained tests reproduce that same assumption. Applicable V5/V6 initialization proof was not recovered; an older official V3 example uses an SMA-style seed. **EMA initialization remains unresolved here**, not a claimed 27.5-versus-23.33 TradingView defect. Exact missing-value rules for every TA method also remain unverified.

**Producer correction:** evaluate each call argument once into a typed series value; use one canonical source resolver and documented per-function arithmetic/warm-up/anchor semantics. Restrict tick quantization to places where the contract actually calls for tradable price rounding. **Acceptance evidence:** equivalent expressions agree; side-effect count is one; exact arithmetic and missing-data cases are checked independently of implementation-derived expected values; EMA and optional overloads get version-qualified primary or exported oracle evidence.

### A06 — Time, sessions and bar-state inputs do not preserve their declared meaning

**Observed isolated.** `time(timeframe,session,timezone)` ignores all arguments and returns the current candle timestamp (or wall time when falsy); the New York 09:30–16:00 filter therefore reports in-session for a candle at 02:00 UTC. The timezone overload of `timestamp()` returns null (`PineRuntime.js:1994-2006`). Official [v5 time documentation](https://www.tradingview.com/pine-script-docs/v5/concepts/time/) gives session/timezone-aware behavior. `_normalizeTimeframe` treats uppercase `1M` as one minute (`759-796`), demonstrated in V2; [Pine timeframe syntax](https://www.tradingview.com/pine-script-docs/v5/concepts/timeframes/) uses `M` for months.

All evaluations are reported as historical, confirmed, new and last, independent of caller bar-finality metadata (`1040-1049`). A provided forming/realtime candle is still confirmed. This is safe only under a restricted, enforced completed-bar caller contract; that contract is not checked by Runtime.

The custom SessionTracker adds another time model. With default 30-minute IVB and 15-minute candles, its first 09:30 candle counts twice and locks the IVB immediately (`SessionTracker.js:29-52`; V1 observation). Reset identity is weekday rather than a full date. Its cash-session test does not exclude weekends or exchange holidays. These are helper behaviors, not proof that all scripts use its fields; many retained scripts use their own `time()` logic instead.

**Producer correction:** make candle identity, completion, timeframe, exchange calendar/timezone and session definition explicit inputs. Implement or refuse each accepted time overload. Correct the helper’s first-bar accounting and date key at its producer. **Acceptance evidence:** before/inside/after-session, DST transitions, repeated weekday dates, month/minute distinctions and forming-versus-completed candles produce an explicit documented result; replay time never falls back to wall-clock time.

### A07 — Strategy orders and exits are reduced to a lossy entry signal

**Observed isolated; downstream trading impact conditional on integration.** `PineRuntime.js:1937-1982` and `PineStrategyBridge.js:16-68,122-160` project declarations into one pending entry/exit slot. Named `id`/`direction` are not bound to entry parameters: a named long entry emits **sell**. Positional quantity 7 becomes 1; explicit zero quantity becomes 1; named quantity 4 becomes a generic sizing multiplier 4. In Pine, non-null `qty` is units, not an equity percentage ([official strategies](https://www.tradingview.com/pine-script-docs/v5/concepts/strategies/)). The flagship itself calculates units from equity and price before passing `qty` (`SmartMoneySweep-v4.pine:546,563`), directly contradicting the bridge comment that quantity is already a percentage.

V5 `when=false` still emits buy. Entry stop/limit instructions do not wait for a price trigger. Two exits collapse to the last one; entry-ID matching, exit quantities, partial reservations, profit/loss offsets and trailing intent are lost. `strategy.close("other",qty_percent=50)` makes the private position flat despite the wrong ID and produces no actionable close signal. Close priority can also be overridden by a same-bar entry. `overrideLevels` carries only stop/take-profit numbers and cannot represent these distinct actions.

The bridge updates its position on signal emission, before any acknowledgment/fill, as direction ±1 rather than filled units. Average price remains null and equity remains the synthetic initial value without the unused feedback method. Rejection, partial fill, cancellation, real close and account identity therefore cannot synchronize through the generated wrapper. Same-direction suppression can prevent a retry after an unfilled/rejected intent. The wrapper exposes only `name/evaluate`.

**Contrary evidence:** explicit basic long/short directions and same-bar stop/target levels can be emitted. The bot has real selection, size caps and exit-contract machinery. Neither fact makes this lossy projection a complete strategy execution contract.

**Producer correction:** define whether this product supports restricted entry signals or full Pine strategies. Admit only that honest subset until typed order intents, IDs, units, stop/limit conditions and fill-driven position ownership exist. Preserve strategy-specific exits under Trey's policies rather than inventing a universal formula. **Acceptance evidence:** supported orders retain meaning across acceptance/rejection, partial/full fills, cancel, partial/full close, reversal and restart; one trade per asset is enforced by the actual owner. A direction-only comparison is insufficient.

### A08 — Generated instances have no reliable scope or replay boundary

**Observed isolated and source-supported optional wrapper.** The importer emits one module-level runtime and feeds only the final `priceHistory` element (`pine-import.js:38-50`). V2 supplies a three-bar history to a two-bar SMA strategy: the first call is neutral because only one bar is processed; submitting the identical history again emits buy because the final candle is counted twice. Reimporting different source under the same basename leaves the old object in Node’s require cache; explicit cache deletion demonstrates that the new source then emits its different direction.

Runtime accepts duplicate and out-of-order timestamps; its counter advances three times for two identical candles and one older candle. Symbol AAA then BBB in one instance preserves AAA’s variables/history while reporting BBB metadata. `_normalizeHostContext` accepts only a small symbol/timeframe/tick subset (`712-744`), so account, profile, user and run ownership are not carried. No reset or factory is exported. A short-key OHLC candle accepted elsewhere in the bot produces a neutral result here because the wrapper does not normalize it; native CandleHelper explicitly supports both forms (`CandleHelper.js:29-77`).

**Producer correction:** give each owned script revision and execution scope a runtime factory, canonical candle adapter, monotonic event identity and explicit initialization/reset/replay protocol. Do not treat require cache as a runtime registry. **Acceptance evidence:** cold-start history matches sequential replay; repeated/revised/out-of-order events cannot double-count; two symbols/accounts/runs cannot share variables, orders or inputs; replacing source has an observable revision transition.

### A09 — An unavailable or failed bar can emit its stale order on a later bar

**Observed isolated; direct runtime trigger.** Evaluation mutates history, variables and pending bridge actions before checking unavailability (`PineRuntime.js:871-901`). The unavailable return bypasses `flushSignal`; exceptions also leave pending state. V1 queues a bar-zero entry then encounters missing mintick. Bar zero returns unavailable; bar one emits the old buy even though the entry condition is no longer true. V2 repeats the effect after a type exception, preserving the pending entry across the failure.

This is not just a diagnostic text problem: intent survives a bar whose calculation was rejected. A consumer that continues evaluation can execute a stale instruction. Current generic orchestration catches many strategy exceptions and continues future evaluations (`StrategyOrchestrator.js:2463-2479`), making that a plausible conditional consumer; Pine registration itself was not found.

**Producer correction:** resolve required external inputs before executing the program and make one-bar calculation/intent publication transactional. An invalid bar must have a defined state transition; it cannot leave an uncommitted instruction available to the next successful bar. External faults require the scoped response and trace dictated by doctrine, not a new internal throw used as a repair. **Acceptance evidence:** missing metadata, invalid candle, type failure and interrupted calculation never leak prior intents; subsequent recovery either replays explicitly or starts from a known checkpoint.

### A10 — Existing parity checks can report success without proving strategy equivalence

**Observed isolated and source-supported tooling.** `PineParityHarness.js:141-219,231-239` collects only direction events and compares sets of `barIndex:direction`. Duplicate events disappear into sets, and timestamps are not compared. V1 supplies two expected events and one actual event with a different timestamp: `match=true` despite countDelta -1. It also returns an empty actual list from a script whose only bar is unavailable, then matches empty expected output. The fixture layer derives `passed` from this comparison (`354-364`).

Candle normalization drops chart context; hash checks are optional when expected hashes are absent. The flagship fixture declares missing TradingView candle/trade exports with null data/trade hashes. Both declared export paths were confirmed absent without reading any market dataset (`PARITY-EXPORT-PRESENCE.json`). This fixture is blocked, not a 95% or 100% result.

The other CLI compares native SMS with generated SMS, defaults to direction only, and stops processing after the mismatch report cap (`tools/strategy-parity.js:129-167`). Confidence/levels are optional, levels only compare when matching directions exist, and mismatches do not force nonzero exit without the explicit flag (`205-237`). Current flagship construction already fails before meaningful evaluation. No broad replay was run.

The corpus catalog test checks only that an outcome category exists and can skip entirely when `.pine` files are absent (`PineCorpus.catalog.test.js:17-52`). The isolation launcher’s source suffix set excludes `.pine`; our corpus diagnostic therefore explicitly preserves source strings in a supplied JSON fixture. Several “golden” tests calculate expected values using the same initialization assumption they test. The 14-value oracle claim in a retained test was not independently reacquired from TradingView, and the retained probe source itself is now load-refused.

**Producer correction:** define separate metrics for syntax coverage, numeric series, signal timing, order intents, fills/exits and integrated policy. Enforce exact oracle identity/context; preserve duplicates, timestamps and unavailable/error states; separate evaluation bounds from reporting bounds. **Acceptance evidence:** an unavailable empty run, duplicate mismatch, time mismatch or truncated comparison cannot pass; a frozen exported oracle establishes each claimed semantic dimension. No compatibility percentage should be stated without its denominator, data, tolerances, source revision and exclusions.

### A11 — Current product integration and public wording overstate the connected path

**Source-supported routes plus scoped absence; no deployment proof.** Search receipts cover 436 tracked source/configuration/artifact files in named application/Pine/tool/public directories, plus an extended source-only search in remaining helper/test/TRAI/tuning areas. The first saved search accidentally included historical result and public proof JSON; no such JSON content matched. Its incorrect code-only scope description is qualified in `BOUNDARY-EXPOSURES.json`. The found generated-module caller is the parity CLI. `registerStrategy` and bridge `updatePosition` have definitions but no corresponding current call sites. Generic orchestrator registration exists; that is an available interface rather than an established Pine product flow.

If a generated strategy were manually registered, the orchestrator would accept basic direction/confidence and candidate `overrideLevels`, but it discards directionless results (`2343-2345`) and computes final sizing independently of the candidate’s ordinary multiplier (`2879-2884,3006-3014`). Consequently, close/update-only events and Pine unit quantity would not survive unchanged. OrderExecutor then consumes that orchestrator contract (`2578-2635`). No fabricated claim is made that Pine currently reaches a live broker.

The actual SmartMoneySweep registration instantiates `modules/SmartMoneySweep.js`, not the generated file. Public source says dropping Pine files converts them to native strategies and illustrates `ogz transpile` (`public/features.html:137-151`, `public/index.html:81-82`), while package.json has no such bin or script. A separate learn-page statement merely says tooling helps port strategies; that narrower statement is consistent with partial tooling.

**Producer correction:** bind published claims and operator status to the actual supported import, registration, configuration and lifecycle path. Define inputs/revisions/user ownership before adding UI plumbing. **Acceptance evidence:** an end-to-end supported sample is imported, admitted, registered, scoped, executed and visibly reported with its real order/exit limitations; rejected/unavailable scripts remain visibly distinct from neutral strategies. Confirm deployed UI separately before claiming the running product is corrected.

### A12 — The native comparison reference is not an interchangeable Pine oracle

**Source-supported divergence, with bounded method observations.** The native SMS module contains its own configuration, confidence mapping and algorithm. Its ATR is a trailing arithmetic mean (`SmartMoneySweep.js:989-1003`), while the Pine library uses Wilder/RMA. The native leaf-method diagnostic returns 2.6666666667 versus the library’s 2.5925925926 on the same five candles. Native targets at `909-948` omit the Pine source’s VWAP candidates (`SmartMoneySweep-v4.pine:494-514`). Native sweep detection reevaluates prior candles against the current VP (`671-700`), whereas the Pine source stores each bar’s earlier sweep result. These differences mean native/generated agreement cannot substitute for a TradingView oracle. Some differences may be intentional strategy policy; this investigation does not authorize homogenizing them.

The native session helper uses a month-only DST approximation (`1014-1047`). With a supplied 09:30 cash-session configuration, the real method admits March 2 and November 20 at 13:30 UTC, while Node’s New York timezone renders both as 08:30. The synthetic receiver and method scope are explicitly recorded in `diagnostic-native-reference-v1`; no actual runtime configuration or provider feed was exercised. This is an adjacent source issue on a registered native route, not a newly authorized broad strategy repair.

**Producer correction:** define the intended native policy separately and stop presenting native output as a semantic oracle. Correct real time conversion at its shared producer when authorized. **Acceptance evidence:** reference provenance and intentional deviations are explicit; native timezone boundaries use real calendar rules; any intended parity comparison pins configuration, source and data rather than comparing unrelated strategy variants.

### A13 — Shared TA results can reach visible analysis under an inaccurate data label

**Source-supported current server route; not executed against a provider.** `ogzprime-ssl-server.js:457-481` calls PineTALib when enough candles exist. When there are too few candles, it computes an RSI-like value from daily price change rather than returning indicator absence. The returned `rsi` is then labeled `RSI(14)` beneath “REAL MARKET DATA” in the analysis prompt (`523-542`), and used in the regime input (`965-969`). This branch is reached by a successful snapshot with insufficient candle history; API keys or real responses were not read or invoked.

This adjacent interface matters because improving PineTALib alone would leave a second producer fabricating indicator evidence. It does not establish a bad live trade or prove the branch is currently active. Server source is inherited dirty work and was preserved.

**Producer correction:** carry real indicator availability/provenance from data acquisition through display/model input. Do not label a price-change heuristic as RSI. **Acceptance evidence:** synthetic insufficient/malformed history yields a named unavailable indicator and an honest user-visible label; sufficient data retains the verified calculation and exact period. No provider or PM2 operation is implied by this recommendation.

## Useful behavior and boundaries that remain intact

The parser handles many retained expression/block/tuple shapes. The runtime explicitly refuses unknown TA methods and unsupported external requests; this is safer than silently fabricating a requested series. Basic global SMA arithmetic, explicit long/short entry projection, several missing-value scalar operations and call-expression history have working bounded examples. Source/template escaping preserves the flagship text exactly. The fixture harness does reject supplied hash mismatches and missing declared exports. Corrected corpus V3 completes 520 synthetic evaluations for 20 of the 24 corpus programs without recorded unavailability or exceptions. These are useful capabilities, not broad compatibility percentages.

Nineteen corpus files are indicators/studies and five are strategies. An indicator producing no order event is expected. Four completing indicators (QQE, Range Filter, Waddah and Braid) retain unavailable core calculation outputs under the synthetic run; no plot capture exists to show them visibly. Full per-script classification and evidence depth are in the matrix. The flagship is a strategy despite its `-v4` filename: its language annotation is V5. The retained probe is an indicator. No script was treated as trade-capable just because construction completed.

## Correction order and policy decisions

Prioritize the accepted-program trust boundary and truthful admission first, then scoped/time-series execution and transactional publication, then explicit order/fill/exit contracts and consumer integration. Numeric/oracle work must accompany each relevant semantic change. Public/product status must describe the actual supported contract throughout. These are producer-level work proposals, not authored repairs or permission to activate a runtime.

Trey must determine the intended product contract where it is not already specified: which Pine versions and constructs are promised; whether only entry-signal studies or full order strategies are supported; which native SMS deviations are intentional; and how script directives interact with strategy-specific bot policy. The standing allocation ceilings and one-trade-per-asset rule are not open to inference. No new trading policy is proposed here.

## Exact limits of this investigation

- No live TradingView execution/export oracle, provider request, account, journal, learned bank, PM2 process, restart, deployment or profitability test was used. Missing flagship export files remain missing.
- Source searches establish only named literal references in the recorded files and ignored-path rules. Dynamically assembled external module paths, untracked application code, alternate deployments and external integrations can remain unknown.
- All retained Pine implementation, corpus and tests were read. Adjacent orchestrator, OrderExecutor, IndicatorCalculator and server files were read only in the manifested relevant ranges. Those systems were not reopened as general audits.
- Existing Jest suites were read but not rerun. Diagnostics are bounded native probes, not new Jest suites or broad backtests. The exact failed/corrected fixture attempts remain preserved; see the diagnostic ledger.
- TA methods were all read but not all independently checked against a version-qualified oracle. EMA initialization, some warm-up/missing-value rules, every optional overload, and every possible grammar/program combination remain outside any compatibility certification.
- No public browser interaction or actual upload route was exercised. Multi-user/account concurrency and broker lifecycle were traced at interfaces rather than simulated with pretend broker acknowledgments.
- Resource exhaustion was assessed from source limits only; no destructive allocation or infinite-loop experiment was run. The interpreter has no demonstrated service-level execution containment.
- Full alignment and independent freezing were respected; no peer or prior research packet was opened. The intended source-search boundary had a disclosed implementation error: tracked historical result/public proof JSON was hashed and searched, though no content hits from those JSON files were returned. Required-document/test-comment/path-list/old-audit-line/restore-CSS exposures and exact affected paths are disclosed in the alignment/read manifests and `BOUNDARY-EXPOSURES.json`; none supplied a technical finding or compatibility baseline.

No “5% off,” “95% compatible,” or “100% parity” conclusion is justified by this evidence.
