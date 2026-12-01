# Independently reconstructed Pine architecture

This map describes the inspected checkout, not a running deployment. Source identities and actual read ranges are in `SOURCE-READ-MANIFEST.md`; scoped literal-reference searches are preserved in `SOURCE-SEARCHES.json` and `EXTENDED-SEARCH.json`. Historical architectural documents and peer findings were not used.

```mermaid
flowchart TD
  FILE[Operator supplies a Pine file] --> IMPORT[pine-import CLI]
  IMPORT --> SCAN[Regex feature scanner]
  SCAN --> WRITE[Generated JavaScript with embedded source]
  WRITE --> REQUIRE[Consumer requires generated module]
  REQUIRE --> RUNTIME[Singleton PineRuntime]
  RUNTIME --> LEX[Lexer then parser]
  LEX --> VALIDATE[AST admission walk]
  VALIDATE --> EVAL[Evaluate one received candle]
  EVAL --> HISTORY[500-candle history and state snapshots]
  EVAL --> TA[PineTALib and shared RSI / ATR]
  EVAL --> SESSION[SessionTracker]
  EVAL --> BRIDGE[Pending entry / exit / close bridge]
  BRIDGE --> SIGNAL[Direction, fixed confidence, levels, multiplier]
  HARNESS[Parity fixture harness] --> RUNTIME
  DUAL[Native versus generated parity CLI] --> REQUIRE
  DUAL --> NATIVE[Separate native SmartMoneySweep]
  ORCH[Built-in orchestrator registration] --> NATIVE
  NATIVE --> SELECT[Selection and exit contract construction]
  SELECT --> EXEC[OrderExecutor budget and order path]
  SERVER[Dashboard server market-data routes] --> TA
  SIGNAL -. no registered caller found .-> CUSTOM[Generic registerStrategy interface]
  CUSTOM -. conditional integration .-> SELECT
```

The dashed edges are possible API combinations, not established current wiring.

| Component | Actual producer and consumer | Scope / persistence | Classification |
|---|---|---|---|
| `pine-transpiler/tools/pine-import.js:8-59` | Reads a command-line path; scans it; writes `pine-transpiler/modules/<basename>.js`. The generated file embeds source and imports the runtime. | Basename determines output identity; overwrite has no revision/user namespace. Importing does not parse or evaluate the script. | Optional operator CLI; a real invocation path. No HTTP upload or package `ogz transpile` command found in the inspected routes/package. |
| `PineFeatureScanner.js:3-149` | Regex inspection supplies feature/refusal lists to importer; runtime construction does not invoke it. | Stateless per scan; detects selected unsupported forms rather than a complete grammar/version contract. | Active importer gate; a separate admission policy from runtime. |
| `PineLexer.js:52-235`, `PineParser.js:52-735` | Source to tokens to AST, with locations on tokens and partial grammar support. | Version annotation is removed as a comment; declared types/qualifiers do not survive as enforced runtime types. | Shared by every runtime caller. |
| `PineRuntime.js:205-610` | Parses immediately; recursively validates selected names, namespaces and cosmetic-value uses. | One state object, declared-name set, call-history map, session helper and bridge per instance. No complete signature/version/type check. | Current interpreter, with explicit named refusals and demonstrated acceptance gaps. |
| `PineRuntime.js:871-902` | Receives one candle, merges some metadata, updates history/session, executes AST, snapshots state, returns unavailable record or bridge signal. | 500 retained candles and snapshots; independent monotonic call ordinal; script variables and bridge remain alive across calls. | Actual computation route. No candle revision/deduplication, scope transition, rollback or restart protocol. |
| `PineTALib.js:4-255` | Scalar/window implementations consumed by runtime; RSI/ATR delegate to `core/IndicatorCalculator.js`. | Recomputed from arrays passed by caller; runtime trims those arrays to 500 bars and rounds several outputs to tick size. | Also used directly by `ogzprime-ssl-server.js:464-467`; changes affect more than Pine imports. |
| `PineArray.js:2-74` | Runtime exposes static constructors/functions and instance objects. | JavaScript array-backed references; snapshots are shallow. | Partial array semantics, with exposed JavaScript object capabilities. |
| `helpers/SessionTracker.js:16-74` | Runtime calls `update(candle)` on every evaluation, independent of script `time()` calls. | Fixed New York cash hours and default IVB parameters; weekday-based reset and loss counter. | Custom helper, not a full exchange/session model. |
| `PineStrategyBridge.js:16-170` | Strategy calls mutate pending entry/exit/close slots; `flushSignal()` projects them into the generic strategy signal. | One pending entry and exit; guessed direction-only position; initial equity 10000. A fill-update method exists but no current caller was found. | Signal adapter, not an order ledger or broker emulator. |
| Generated module `SmartMoneySweep-v4.js:716-730` | Module-level runtime plus `{name,evaluate}`. `evaluate(ctx)` passes only the final `priceHistory` element. | Node require cache shares the singleton; no factory, reset, context/config/fill callback or full-history initialization. | Retained generated example; actual load refused on current source. Template identity matches fully read original Pine. |
| `PineParityHarness.js:118-364` | Loads source/candles/expected signals; creates a fresh runtime; keeps direction events; compares bar/direction sets. | Source/candle/trade hashes are checked only when supplied; context metadata is stripped during candle normalization. | Narrow signal comparison; missing flagship exports block that fixture. |
| `tools/strategy-parity.js:111-237` | Compares native SmartMoneySweep output with generated module output on caller-selected historical candles. | Singleton generated state; default warm-up and report cap; stops evaluation once report cap is reached. | Alternate offline caller. It cannot establish TradingView parity; current generated flagship load prevents a useful comparison. No historical campaign was run. |
| `modules/SmartMoneySweep.js`, `StrategyOrchestrator.js:2022-2072` | Built-in registration constructs/calls the separate native module, passing latest candle plus history; returns native confidence/levels. | Orchestrator keeps native instances per symbol and timeframe (`936-955`). Native configuration is resolved separately from Pine input defaults. | Source-supported bot route. Actual running configuration and activity were not inspected. |
| `StrategyOrchestrator.js:2270-2479,2879-3014` | Generic strategies are evaluated, qualified, geometrically checked and ranked; selected levels become exit-contract overrides. Final sizing is computed from confluence/regime, not the candidate’s simple sizing multiplier. | The generic contract is entry-oriented; directionless updates are discarded at `2343-2345`. | Conditional consumer for a future/manual Pine registration; no existing Pine registration found. |
| `OrderExecutor.js:2578-2635` | Consumes orchestrator size multiplier and frozen exit contract; caps requested USD by budget/exposure constraints before unit conversion. | Actual trade ownership and broker acknowledgment/fill state lie here and elsewhere in the bot, not in Pine bridge slots. | Inspected interface only. No claim that Pine currently reaches it. No new broker audit. |
| `ogzprime-ssl-server.js:412-503,505-543,961-987` | Market-data function calls PineTALib; results feed analysis/regime prompts. | Independently fetched daily candles; insufficient-data branch fabricates an RSI-like number from price change. | Actual source route to displayed/model-consumed information, with no live HTTP/provider execution in this assignment. |
| `public/features.html:137-151`, `public/index.html:81-82` | Marketing says files become native strategies and depicts an `ogz transpile` command. | Static HTML; no upload/review/configuration flow was found by the scoped searches. | Source-visible product claim; deployed rendering is unverified. |

The observed executable signal shape is `{direction, confidence, overrideLevels, sizingMultiplier, reason}`. `confidence` is 0.75 even for neutral results; entry `qty` becomes `sizingMultiplier`. It is not an acknowledgment, accepted broker order, fill, close request, partial-close quantity or account-scoped position snapshot. The bridge’s `updatePosition` method does not by itself connect those contracts.

One-trade-per-asset and strategy-specific risk policy remain bot responsibilities. Pine same-direction suppression on its private guessed position is not evidence of the required broker/account-aware enforcement. Normal allocation remains **up to** 5%, with the approved ceilings and other doctrine unchanged. No proposal here invents an allocation formula or authorizes enabling Pine trading.
