# Independent complete-topic Pine investigation — B

The current Pine subsystem is an interpreter with a partial signal adapter. It is not demonstrated to preserve full Pine strategy meaning through the bot's execution lifecycle. Its own retained SmartMoneySweep source and generated wrapper currently refuse to load; other accepted scripts expose concrete execution differences. The searched bot route registers the separate native SmartMoneySweep implementation. I did not establish a running generated-Pine trading route or a deployed upload route.

This is the independently constructed result before peer/previous-finding exchange. It covers the whole discovered topic through source, all retained scripts, adjacent consumers and bounded diagnostics, with the exact unexamined boundaries stated below. It does not certify compatibility, broker execution, live operation or profitability and does not close a walk stop.

## Evidence identity and interpretation

Baseline branch: `codex/archive-legacy-env`. Initial HEAD was `1740f1be0a62d78797bda6719a1025583624a42f`; parent documentation commit `3344e397aed8ff7b08c4a98388261698fff2815f` was expected. Worktree source, including inherited dirty files, is the inspected implementation. `SOURCE-BOUNDARY.json` records the final comparison; `READ-COVERAGE.json` gives the full SHA-256 and actual ranges for every source cited below. A file:line reference in this report identifies that worktree hash, not an assertion that the file equals HEAD.

Versioned probes carry explicit Pine annotations, but no synthetic diagnostic was compiled on TradingView. The comparisons below concern the local accepted computations and individually documented semantics, not certification of each entire diagnostic script by TradingView.

Principal identities:

| Source | SHA-256 |
|---|---|
| `pine-transpiler/core/PineRuntime.js` | `129939e8794fb661f0a4ec0718259a653f75192ca11649df7e4b1e258d379a52` |
| `pine-transpiler/core/PineStrategyBridge.js` | `f3cee47a117158d2840b1e7601aff85c0cbb32c59ecdd429bdcc5670d98e33a6` |
| `pine-transpiler/core/PineParser.js` | `4a70e93981118f6ed923765b1bf78f45e9272b1a78ce426239b6df5c7712ac4d` |
| `pine-transpiler/core/PineLexer.js` | `9d2472ab0d9e803a9882f3955f0a82e6dfb7294e400de9a743b641b0bb6eba80` |
| `pine-transpiler/core/PineFeatureScanner.js` | `b2e56f4025f41ee7882fa91a5c524c3085a530d26dea1390b66e0c7161fe3aab` |
| `pine-transpiler/tools/pine-import.js` | `341ad22a8681d1ae320683631ff16bec8f288bbbd4ac757eed36b95ed77371a2` |
| `pine-transpiler/core/PineTALib.js` | `a0222c949e560c499a78e8762b22594599eed87785c9fb887542eb463f13e2bb` |
| `pine-transpiler/core/PineParityHarness.js` | `fe0ed9c016fd94c734ccb219aefd6c64a009118a4d8ecb75417a53588d0307bb` |
| `core/StrategyOrchestrator.js` | `df3ecf1d07f8043307de060bab64f5393da869f5d24fcb88cb9b387b76b8639c` |
| `core/OrderExecutor.js` | `599cc7a3badbff5c700a2be649cd1ae52b28f9119da579582326b70ff38a7e4b` |

Evidence levels used below are: **observed isolated behavior**, **source-supported current route**, **conditional integration consequence**, and **unresolved semantic/policy gap**. Priorities describe what must be addressed before claiming supported Pine execution; they do not assert that the currently running bot incurred these losses. All eight diagnostic attempts, including two fixture/setup failures, are preserved in `DIAGNOSTICS.md` with commands, exact fixtures, complete stdout/stderr and original exit status.

## B1 — Generated output and public promise exceed demonstrated integration

**Evidence/status:** Source-supported local import and public-source claims; observed generated-module failure; no demonstrated production Pine strategy registration.

The importer writes a wrapper that constructs one interpreter and exports `name/evaluate` (`pine-import.js:32–58`). `tools/strategy-parity.js:114` explicitly requires the retained generated SMS wrapper. The corpus diagnostic confirms both that wrapper and the raw v5 SMS source refuse construction, with the same named unsupported features. In contrast, `StrategyOrchestrator.js:55,2022–2080` uses `modules/SmartMoneySweep.js`, whose native interface was traced separately.

The current public feature HTML promises drop-in strategies and real exit-contract execution (`public/features.html:137–154`); the homepage repeats that claim (`public/index.html:81–82`), and pricing lists the transpiler (`public/pricing.html:92`). The 613-file discovery and generic-loader reads found no matching generated-Pine registration/upload route or package `ogz` bin. The consequence is an operator-readiness and product-truth gap, not proven live orders. Contrary evidence: a local importer, a direct runtime API, a generic manual registration API and a substantial retained test suite do exist. Generic external/manual callers remain possible outside the inspected route.

**Producer correction and acceptance:** Define the supported product entry point and supported script contract first. Its producer must validate the actual runtime artifact, preserve identity/configuration and wire a scoped instance into the intended consumer before announcing readiness. Acceptance must demonstrate one supported script from intake through registration and a synthetic execution lifecycle with attributable output; unsupported SMS must receive an accurate refusal. Public claims should describe the verified capability. This does not authorize deployment or silently broaden Pine support.

## B2 — Import admission can announce success for an unusable or replaced artifact

**Evidence/status:** Observed isolated CLI behavior, directly reachable through the existing local importer.

`pine-import.js:14–21` invokes only the text scanner; `:27–58` uses the input basename to generate and directly overwrite a module. Scanner refusals cover six patterns (`PineFeatureScanner.js:91–126`) while runtime admission is a separate gate (`PineRuntime.js:205–249`). In `import-v1`, malformed syntax and unsupported request source exit the CLI with status 0 and write artifacts that fail on require. A filename containing a quote produces invalid JavaScript because the generated module-name string is unescaped; source-body escaping itself is present. Two inputs with the same basename replace the same output with a different hash. No remote attacker route was established; the demonstrated trigger is a local operator import.

Contrary evidence: `varip` is refused by the CLI with exit 2 before writing, and unknown functions are named by the runtime load gate. Conservative refusal of security requests is an acceptable unsupported-feature decision. The defect is inconsistent readiness/publication, not the mere absence of security support. The runtime API can also bypass scanner-only refusals; the direct calc-on-every-tick observation illustrates that split.

**Producer correction and acceptance:** Use one versioned semantic admission contract shared by all supported entry points; parse/validate before publication. Generate identifiers using an actual string serializer, retain source/artifact identity, and make replacement behavior explicit and atomic. Prove valid import/load, unsupported refusal without a new ready artifact, malformed name handling and deliberate repeat-import identity. Do not fix this solely by adding a late throw after a misleading success.

## B3 — Accepted order calls lose conditions, binding, order type, quantity and exit meaning

**Evidence/status:** Observed isolated behavior with explicit v5 cases; conditional money-risk if registered for execution.

Argument lowering uses positional values for entry ID/direction, named values for options, and drops positional exit ownership (`PineRuntime.js:1937–1981`). The bridge stores one entry and one exit (`PineStrategyBridge.js:16–68`) then emits a direction/levels object (`:122–160`). `versioned-v2` shows `when=false` still emitting a buy and fully named `direction=strategy.long` emitting a sell with undefined private position size. A stop buy at 999 emits immediately on a bar near 100. Quantity 3 becomes multiplier 3 while private size becomes 1. `runtime-v1` additionally records positional/zero quantity fallback, overwritten pending entries, an unrelated exit ID yielding levels, and dropped partial-exit percentage. These are exact observed outputs, not filled trades.

`strategy.close("OTHER")` resets the private position even though its ID does not match, and returns no close action. `flushSignal` explicitly maps a pending close to `direction:null`; the optional orchestrator route ignores directionless results (`StrategyOrchestrator.js:2337–2344`). Exit-only level updates therefore also lack an execution intent on that route. The bridge comments acknowledge that stop-entry simulation is unfinished; that is useful contrary evidence to interpreting the omission as hidden, but the call remains admitted and lowered as a different order.

The official v5 strategy contract distinguishes pending order types, entry-ID ownership, quantity/partial exits and closes. The v6 migration guide confirms that `when` is meaningful in v5 and removed in v6; it must not be treated as a versionless optional hint. [v5 strategies](https://www.tradingview.com/pine-script-docs/v5/concepts/strategies/), [v6 migration](https://www.tradingview.com/pine-script-docs/migration-guides/to-pine-version-6/).

**Producer correction and acceptance:** Bind every admitted signature once at AST validation and lower to a typed intent that preserves order kind, ID/owner, direction, quantity units, condition, stop/limit and partial-close meaning. Reject unsupported intent forms accurately before they can turn into market directions. Preserve Trey's one-asset ownership and approved allocation ceilings; Pine pyramiding/reversal policy requires an explicit product decision. Prove no order for v5 `when=false`, correct named direction, pending stop/limit behavior, matching-ID exits, partial-size meaning, cancellation and an actual close action under a synthetic executor.

## B4 — Bridge position changes precede execution and have no discovered feedback path

**Evidence/status:** Source-supported bridge behavior and observed isolated state; production consequence conditional on manual/new integration.

`PineStrategyBridge.js:4–10` initializes size 0, average price null, equity 10000 and an empty trade list. Header settings are merely assigned to `bridge.config` (`PineRuntime.js:1419`); they do not update those values. `flushSignal:141` changes private size to the direction immediately. `close:48–59` clears it immediately. `updatePosition:166–170` could receive execution truth, but the complete Pine feedback search finds only its declaration. The generated module exports no feedback API.

The stop-entry probe observes size 1, average null and equity 10000 after emission, even with quantity 3 and a header initial capital of 25000. Same-side future entries are then suppressed. A downstream rejection, partial fill or final close cannot reconcile this private state through the discovered adapter. The native executor's current source instead reserves assets and mutates confirmed close state through `StateManager.applyFill` (`OrderExecutor.js:3023–3041,3190–3205,4803–4824,5417–5438`). Those are important contrary facts: real asset guards exist, and no live Pine bypass of them was demonstrated.

**Producer correction and acceptance:** Make accepted-order/fill/reject/cancel/partial/final-close events the producer of strategy position truth. Keep pending intent distinct from filled ownership; use explicit strategy instance and account/symbol/frame/run identity. Prove state after acknowledgement without fill, partial fill, reject, cancel, full fill and final close, including retry and same-asset contention. Preserve the real execution owner and exit contract; do not invent a second position authority inside the interpreter.

## B5 — An unavailable evaluation can emit its stale entry on a later bar

**Evidence/status:** Observed explicit-v5 behavior and exact producer/consumer ordering.

`evaluate` appends history and executes statements before returning unavailability (`PineRuntime.js:871–897`); bridge pending actions are cleared only by a successful flush (`:901`; `PineStrategyBridge.js:156–158`). In `supplement-v4`, bar zero queues an entry and then accesses missing `syminfo.mintick`. It returns `strategy_unavailable` while retaining the pending entry. Bar one no longer meets the script's `bar_index==0` entry condition, but emits that old buy. The original exploratory fixture also demonstrates retained pending state after a thrown cast error; that invalid-static-input case is a recovery observation, not a claim that TradingView accepts the cast.

The unavailable record correctly names the missing host input and the orchestrator recognizes such records. Those safeguards do not undo the partially mutated runtime/bridge. Continuing the same instance can therefore turn a correctly reported unavailable bar into an incorrect later signal.

**Producer correction and acceptance:** Evaluate a bar's state and intents as a coherent candidate; only commit them when the whole admitted computation succeeds with required inputs. Preserve the failure record without retaining a tradable pending action from that failed bar. Prove the two-bar sequence emits no delayed order, that a later valid new intent works, and that function-local failure restores its scope. For an external failure in an activated trading route, apply the established detect/flatten/halt-symbol/trace doctrine through the owning execution path; do not use a silent catch or invent a second recovery owner.

## B6 — History values and ownership change at ordinary runtime boundaries

**Evidence/status:** Observed explicit-v5 history and cross-symbol behavior; conditional adapter/integration consequences.

History and state snapshots are separately capped at 500 (`PineRuntime.js:877–894`), `bar_index` uses capped length (`:1033`), and lookup uses the current history index against pre-commit state history (`:1269` vicinity). `versioned-v2` returns the current close for first-bar `close[1]` and undefined for current user-variable `a[0]`. In `supplement-v4` after 503 bars, current `a=503`, `bar_index=499`, `a[1]=501` and `a[0]=502`. Official v5 history semantics require current indexing and a monotonically increasing bar number; buffer trimming is not permission to change them. [v5 operators](https://www.tradingview.com/pine-script-docs/v5/language/operators/).

The importer provides only the newest candle (`pine-import.js:47–50`), so its first call with three historical candles has one-bar warm-up, unlike direct three-bar replay. It owns one module-level runtime. Direct calls can supply identity through constructor options or candle fields, but `_mergeHostContext` merges it without resetting state (`PineRuntime.js:712–744,871–872`). Changing from symbol AAA at 100 to BBB at 200 yields SMA 150 and suppresses BBB's same-direction entry using AAA's synthetic position. Duplicate and older timestamps also advance state; no ordering boundary is enforced by this API.

Contrary evidence: a monotonic internal `_barOrdinal` already exists for call caches, and separate runtime instances naturally isolate their own state. Callers that create one instance per scope and supply exactly one ordered closed candle avoid some adapter failures. The current generated wrapper supplies neither a factory nor that ownership contract.

**Producer correction and acceptance:** Preserve absolute bar identity and correctly aligned current/prior series independently of storage caps. Make the adapter create/replay/reset instances by explicit script/account/profile/symbol/frame/run identity and forward context. Enforce or document an ordered closed-bar ingress contract at its real producer. Prove values at bars 0/1/499/500/502, histories longer than storage, cold-start replay, independent interleaved symbols/frames and the chosen duplicate/out-of-order behavior.

## B7 — Version, scope and control-flow semantics are partially erased

**Evidence/status:** Observed v5/v6 differences against official versioned semantics; some admission observations remain narrower.

The lexer discards comments including the version annotation (`PineLexer.js:69` and comment handling), and skips unknown characters (`:230–231`). Parser declaration paths discard type/qualifier metadata (`PineParser.js:121–159,194–213`). Its final comma-declaration queue can remain undrained at EOF (`:52–64,214–231`). Runtime variables share state (`PineRuntime.js:915–946`), and function locals are temporarily installed then removed/restored (`:1473–1507`). A block `x=2` changes outer `x=1`; function-local `var n` returns 1 on every call/bar. QQE, Range Filter, Waddah and Braid finish the corpus fixture with missing core computed values; this is observed corroboration, not an external numerical diagnosis of every null.

The v5 and v6 probes both use lazy `and` and both compute constant `5/2` as 2.5. Those results agree with the tested v6 rules and differ from the documented v5 rules. v6 descending `for 3 to 1` executes zero times; its documented range executes three. The current `while` cap silently stops a valid 1,002-iteration calculation at 1,000 and continues with `finished=false` (`PineRuntime.js:953–980`). [v6 migration](https://www.tradingview.com/pine-script-docs/migration-guides/to-pine-version-6/), [v6 loops](https://www.tradingview.com/pine-script-docs/language/loops/), [v5 variable declarations](https://www.tradingview.com/pine-script-docs/v5/language/variable-declarations/), [v5 function scopes/history](https://www.tradingview.com/pine-script-docs/v5/language/user-defined-functions/).

Contrary evidence: the runtime maintains call-site IDs/path history and has explicit unsupported-name/type gates. Many arithmetic and tuple cases pass retained tests. Conservative feature refusal is preferable to inventing values. The exact final-declaration-only function syntax was not externally executed; its Madrid/probe runtime failure is reported as observed acceptance/execution inconsistency. The arbitrary-version and unknown-character probes are admission observations, not full grammar coverage.

**Producer correction and acceptance:** Retain version/types/scopes in the AST; implement only declared supported semantics and refuse other versions/forms before execution. Allocate persistent function state by lexical call scope; evaluate supported branches/loops with correct version behavior. Bound resource work explicitly without returning a successful partial computation. Acceptance includes paired v5/v6 truth/side-effect cases, local shadowing and persistence, descending ranges, complete or clearly unavailable loop results and EOF declaration preservation.

## B8 — A no-op string result can become a buy predicate

**Evidence/status:** Observed explicit-v5 signal fabrication through an accepted expression.

`str` belongs to `NOOP_NAMESPACES` (`PineRuntime.js:17–20`). The runtime's direct visual-condition refusal recognizes some expression shapes, but storing a no-op result into a variable defeats that distinction. `versioned-v2` evaluates `s=str.contains("abc","z")` then `if s` and emits a buy; `s` is the truthy `{__pineNoop:true}` sentinel. `str.contains` is computational membership, not merely chart formatting. [v5 release notes](https://www.tradingview.com/pine-script-docs/v5/release-notes/).

Contrary evidence: the direct `if str.contains(...)` exploratory case is refused by the current visual-condition gate. The issue is producer classification and value flow through an alias, not a complete absence of validation.

**Producer correction and acceptance:** Separate computational strings from deliberately ignored visual values in admission and typed value flow. Implement the supported computational operation or refuse its dataflow before a trading predicate can see a sentinel. Prove false membership stays false through assignment, function return and nesting, and that ignored visual calls cannot influence an order. Do not add scattered truthiness guards while retaining an incorrectly typed producer.

## B9 — TA argument binding and evaluation can change values or side effects

**Evidence/status:** Observed explicit-v5 failures/value changes; numerical scope carefully limited.

Named TA arguments remain AST `NamedArgument` nodes and reach scalar/expression evaluation without signature binding; `ta.sma(source=close,length=2)` loads but fails on its first bar. A one-argument `ta.highest(2)` loads then dereferences a missing second argument (`PineRuntime.js:1799–1812`). The retained Ichimoku script reaches the equivalent failure. These forms have official examples. [v5 built-ins](https://www.tradingview.com/pine-script-docs/v5/language/built-ins/), [v5 function FAQ](https://www.tradingview.com/pine-script-docs/v5/faq/functions/).

The runtime rounds scalar window outputs to host tick (`:1812,1834,1841,1855,1871`): SMA of 1 and 2 with tick 1 becomes 2. `math.round(1.2345,2)` becomes 1 because the implementation accepts only the first argument (`:81`). Pine distinguishes explicit precision rounding from tick rounding. The computed-series crossover path calls `_getSeries("hl2")`, which reads a nonexistent raw candle property (`:1775,2021–2022`), unlike window-series resolution; the v5 hl2 cross probe misses the known 1→2 crossing of 1.5.

Finally, argument evaluation occurs before the TA dispatcher and again while resolving raw series arguments (`PineRuntime.js:1349–1379,1758` vicinity). In the corrected explicit-v5 supplemental probe, `ta.sma(f(),2)` calls `f` twice per bar, pushing `[1,1,2,2]` into an array after two bars. That is a side-effect count observation independent of EMA seeding assumptions.

Contrary evidence: full-field simple SMA without tick rounding can return 1.5; selected warm-up/numeric checks, tuple MACD and many retained numerical tests work. Direct `PineTALib` calls used by the server do not go through the runtime's tick-rounding wrapper. Exact TradingView EMA/RSI/ATR missing-value and seed behavior was not recovered here; those observations are not promoted to verified external mismatches.

**Producer correction and acceptance:** Normalize supported signatures/overloads and one evaluation of each argument at a single semantic boundary. Preserve internal calculation precision and compute derived OHLC series consistently. Prove positional/named equivalence, highest/lowest shorthand, precision/tick independence, derived-series crossing and exactly one function side effect. Then compare complete indicator series including warm-up/missing values with versioned external exports. Do not use the retained suite's green count as that oracle.

## B10 — Session, timeframe and array defaults can fabricate usable values

**Evidence/status:** Observed explicit-v5 cases plus source-supported helper behavior; live ingress consequence conditional.

`time()` ignores its supplied session/timeframe/timezone and returns the candle timestamp or wall-clock fallback (`PineRuntime.js:1994`). The versioned supplemental probe returns a timestamp for a New York cash-session filter at 02:00 UTC. The timeframe normalizer matches `1M` as a one-minute form (`:759–790`), producing `period="1"` and `isminutes=true`. These differ from documented v5 session exclusion and month notation. [v5 sessions](https://www.tradingview.com/pine-script-docs/v5/concepts/sessions/), [v5 timeframes](https://www.tradingview.com/pine-script-docs/v5/concepts/timeframes/).

The runtime hardcodes confirmed/historical bar flags (`:1037–1049`), even for the probe's explicitly forming input. That may be consistent with a strictly historical-only contract, but no ingress rejection establishes that contract in this API. Compact OHLCV fields are not normalized by the runtime; the exploratory compact candle produces undefined close/null SMA. No claim is made that the inspected active bot actually sends such a compact candle to generated Pine.

`SessionTracker.js:22–52` resets by weekday, not date, and counts the opening bar twice. Its independent probe locks a two-bar opening range after one bar and retains the prior range on the next same-weekday sample. The runtime calls this helper but ignores its returned range information, limiting the demonstrated trading reach of this helper defect.

`PineArray.js:7–20` fills omitted float/int initialization with zero and directly delegates index assignment/access. Versioned float-array default is zero; exploratory out-of-bounds set grows a length-two array to five. v5 specifies missing defaults and bounded indices. Persistent same-array historical reference identity is expressly **not** a finding. [v5 arrays](https://www.tradingview.com/pine-script-docs/v5/language/arrays/).

**Producer correction and acceptance:** Carry explicit native timeframe/date/session and completed-bar identity from the ingress producer. Support the exact admitted time overloads or refuse them; avoid wall-clock substitution for missing historical data. Date-key helper state and count each bar once. Preserve missing array initialization and validate admitted index/size operations before mutation. Prove off-session missing results, month/minute distinction, repeated-week dates, first range bar, the declared forming/duplicate policy, default arrays and out-of-range behavior. DST/calendar and resource-exhaustion coverage remain outstanding.

## B11 — Existing verification does not define the recalled percentage and can hide omissions

**Evidence/status:** Observed comparator behavior and source-supported verification boundaries.

`PineParityHarness.js:141–159` removes outputs without a direction, including unavailable evaluations. Comparison keys are bar-index plus direction (`:171–208`); a Set ignores duplicate multiplicity and does not compare execution price, quantity, timestamp, stop/exit meaning or fees. The direct comparator probe reports `match:true` with expected count 2, actual count 1 and count delta -1; the unavailable replay becomes an empty signal list. This does not prove a complete top-level fixture passes in every such case, but it proves these comparator helpers cannot establish those omitted dimensions.

The retained SMS parity fixture expects source/data/trade export identities but lacks the actual required export files (`pine-transpiler/fixtures/parity/sms-v4.fixture.json:1–14`; harness `:260–318`). The local native/Pine tool defaults to direction comparison, optionally adds confidence/levels and stops after its mismatch cap (`tools/strategy-parity.js:30–36,122–156`); it is not a TradingView order oracle. The corpus catalog asserts that each construction outcome has a status (`PineCorpus.catalog.test.js:46–52`), including refusal. That is useful inventory coverage, not a compatibility pass.

All fourteen retained suites pass (136 tests) after exact public Pine fixture restoration. The initial missing-file failure is preserved, and the restoration does not alter interpreter code or test expectations. Existing “golden” and historical “TV oracle” names/comments were treated as leads; no original exported oracle was independently recovered. The corpus's 22 constructors that load, twenty scripts completing 550 synthetic bars, direction counts and retained assertion counts are different denominators.

**There is no measured 95% baseline in this investigation.** The inspected current tools do not define the operator's recalled “5% off.” Numerical agreement, signal agreement, order/exit meaning, accepted-language coverage and product integration remain separate. Historical status/architecture narratives were intentionally postponed by the independent-reading instruction and cannot supply an independent baseline here.

**Producer correction and acceptance:** A parity-result producer must retain unavailable/error rows and compare the precise declared contract: ordered bar identity, values/warm-up, signal multiplicity, IDs/order kind/quantity, exits/partials, fills and fees when those are in scope. Attach immutable source/input/export identities and state what was actually compared. Acceptance must reject the duplicate-count mismatch and unavailable-empty case, distinguish blocked/missing oracle from success, and report each dimension independently. A broad backtester rewrite is not authorized by this recommendation.

## Supported behavior and non-findings retained

Unknown functions and many unsupported names fail with named `PINE_LOAD_REFUSED` evidence. Missing host data can produce structured unavailability instead of a fabricated tick. Scanner refusals, direct visual-condition refusal, numeric type checks and missing-value propagation work in their exercised paths. Existing tuple/call parsing, mathematical and TA tests provide useful regressions. Native asset ownership guards exist; there is no demonstrated Pine bypass. Indicator files are not expected to emit trade directions, and their ignored visualization output is an explicit implementation choice. SAR's legacy boolean direction, all numerical seeding/missing-value conventions, and final declaration-only function syntax retain the stated version/reference limits. No profit, compatibility percentage, live use or broker state is inferred from the corpus.

## Policy and acceptance boundaries

Trey's normal allocation wording is **up to 5%**, a ceiling; it does not instruct every trade to begin at 5%. The independently read walk also supplies the boosted/aggregate limits, one trade per asset across frames/strategies/directions, native broker candles and strategy-owned exits. This report does not invent a conversion from arbitrary Pine units/cash/percent quantities, pyramiding or automatic reversal into those rules. The policy question is which Pine intent forms the product will support under that established ownership contract; unsupported forms should be refused accurately until that choice is implemented.

The concrete correction order is admission/identity and input ownership; semantic binding and state/history producers; typed order/exit intents with execution feedback; then externally sourced multidimensional parity and accurate product readiness. These are recommendations only. No production/configuration fix, staging, commit, push, PM2 operation, broker/provider call, real state/journal/bank/credential read, installation, RAG build or child agent occurred.

Outstanding acceptance evidence: genuine versioned TradingView numerical/order exports; every optional retained input branch; exact legacy SAR direction semantics; complete missing-value/seed/anchor behavior; scoped generated integration; acknowledgement/partial-fill/reject/cancel/final-close reconciliation; actual live/deployed route; DST/calendar/resource/interruption behavior. The adjacent native bot was read only far enough to establish the Pine boundary, not reopened as a broad strategy/broker/backtest audit. Those gaps remain explicit after research completion.
