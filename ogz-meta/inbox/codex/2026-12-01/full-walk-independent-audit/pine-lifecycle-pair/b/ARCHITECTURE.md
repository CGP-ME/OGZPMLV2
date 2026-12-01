# Independent Pine architecture map — investigator B

This map comes from the current implementation and bounded diagnostics, before comparison with another investigator or earlier research. Exact source identities and actual read ranges are in `READ-COVERAGE.json`; the immutable diagnostic inputs and raw outputs are indexed by `DIAGNOSTICS.md`. A source route is not evidence that a running process used it.

## Intake and execution

```mermaid
flowchart TD
    CLI[Local pine-import.js command] --> Scan[Feature scanner]
    Scan --> Write[Write modules/basename.js]
    Write --> Load[CommonJS require constructs one PineRuntime]
    Load --> Lex[Lexer: tokens; version comments discarded]
    Lex --> Parse[Parser: AST]
    Parse --> Gate[Runtime load validation]
    Gate --> Bar[Repeated evaluate calls]
    Bar --> State[History, variables, call series, session helper]
    State --> TA[PineTALib and shared IndicatorCalculator]
    State --> Bridge[Private PineStrategyBridge]
    Bridge --> Signal[Direction, fixed confidence, levels, multiplier]
    Signal --> Parity[Local strategy-parity tool]
    Signal -. manual registration would be needed .-> Register[StrategyOrchestrator.registerStrategy]
    Register -. conditional extension route .-> Select[Selection and owned exit contract]
    Native[Native modules/SmartMoneySweep.js] --> Select
    Select --> Loop[TradingLoop]
    Loop --> Exec[OrderExecutor and StateManager]
    TA --> Snapshot[Server market-snapshot calculation]
```

There is no demonstrated arrow from a broker acknowledgement, fill, partial fill, rejection, cancellation or final close back into this Pine runtime. The bridge defines `updatePosition`, but the complete Pine caller search found no caller. The native strategy route and the generated interpreter route are separate implementations.

| Boundary | Producer and consumer | Current behavior and status |
|---|---|---|
| Local import | `pine-transpiler/tools/pine-import.js:14–58` | Reads an operator-supplied path, scans text and writes a fixed basename under `pine-transpiler/modules`. It does not construct the parser/runtime before announcing success. Observed CLI success can therefore be followed by a require-time failure. Reimporting the same basename replaces the prior output. |
| Generated persistence | Importer `:32–58`; generated SMS wrapper `:1–12,700–730` | Embeds the original Pine text and constructs one runtime at module load. It is an interpreter wrapper, not an independently compiled native trading strategy. The embedded SMS body matches the raw source after precisely the importer's escaping transformation; see `GENERATED-SOURCE-EQUIVALENCE.json`. |
| Generated evaluator | Importer `:38–52` | Exports only `name` and `evaluate`. Passes the newest element of `ctx.priceHistory`; does not replay preceding history, forward symbol/timeframe/tick context, expose reset, or expose execution feedback. A single cached module instance owns all calls. |
| Direct runtime | `PineRuntime.js:205–249,712–744,871–905` | Direct construction parses and validates independently of the scanner. `evaluate(candle)` receives context from candle fields, and construction also accepts options, but successive calls mutate one object. There is no account/profile/run ownership boundary or reset API in the inspected class. |
| Direct parity replay | `PineParityHarness.js:124–159,219–249` | Normalizes full OHLCV candles and replays a new runtime; omits host context and discards outputs without an entry direction. It compares entry signal sets, not execution events. |
| Native/Pine comparison | `tools/strategy-parity.js:114–156` | Explicitly requires the generated SMS module and compares it with the native SMS implementation. It reads historical data only when invoked; this investigation did not invoke that historical campaign. The retained generated SMS currently fails construction. |
| Registered native SMS | `StrategyOrchestrator.js:55,2022–2080`; `modules/SmartMoneySweep.js:49–68,150–170,275–315` | The orchestrator creates native SMS instances by symbol/frame, calls `update` or `observe`, and receives the native module's own confidence and exit levels. This is a source-supported bot route. The native implementation was read only at its relevant interface and not recertified. |
| Optional custom registration | `StrategyOrchestrator.js:3084–3105,2275–2288,2337–2468` | `registerStrategy` accepts an evaluator. The inspected current-code search found its definition, not a caller registering generated Pine. If one were added, unavailable results are recognized; directionless close/exit updates are skipped. |
| Selection to execution | `StrategyOrchestrator.js:2823–2835,2880–2917,2990–3042`; `TradingLoop.js:1345–1420,1895–1945`; `run-empire-v2.js:3399–3425` | The orchestrator chooses a winner, calculates its own multiplier and constructs/forwards exit ownership. The generated bridge's quantity multiplier is not the multiplier used there. Runtime feedback remains with the bot's execution/state path. This is a conditional Pine route, not observed Pine trading. |
| Asset ownership | `OrderExecutor.js:1769–1801,3023–3041,3190–3214` | Current source reserves pending entries per normalized asset and rejects an already-held asset. These are contrary evidence to a claim that Pine automatically creates multiple production positions. The private bridge can nevertheless disagree with the accepted bot position. No broker exercise was performed. |
| Confirmed closes | `OrderExecutor.js:4803–4824,5417–5438` | Confirmed execution fills go to `StateManager.applyFill`. This narrow handoff read establishes the adjacent consumer; it is not a fresh audit of every broker or fill branch. No Pine callback was found in the Pine implementation/caller search. |
| Shared TA server route | `ogzprime-ssl-server.js:435–485` | The server directly uses PineTALib for RSI, EMA and ATR in market-snapshot output. This makes the shared TA implementation relevant outside the importer. No live request or remote output was inspected. |
| Generic loaders | `core/ModuleAutoLoader.js:124–174,306–328`; `core/ModuleInitializer.js:24–35`; `public/convert-modules.js:1–30` | AutoLoader's default load list is `utils` and `core`; its `modules` alias points at `public/modules`. Arbitrary directory loading is an available generic API, but no caller pointing it at the Pine generated directory was found. ModuleInitializer builds config only. The public conversion script concerns browser modules, not Pine import. |
| Product presentation | `public/features.html:132–155`, `public/index.html:77–82`, `public/pricing.html:85–94` | Source HTML promises drop-in Pine strategies and depicts `ogz transpile`. Package source has no corresponding `ogz` bin declaration. The bounded search found no Pine upload/editor/registration route. This is a source-to-promise mismatch, not proof about what the deployed hostname currently serves. |

## Scope of discovery and absence claims

`SEARCH-RECEIPT.json` retains the exact 613-file current-code enumeration, regexes, exclusions, statuses and output hashes. Separate complete raw outputs are `pine-integration.search.log`, `registration-loaders.search.log` and `bridge-feedback.search.log`. The latter covers 25 Pine JavaScript files. Relevant integration matches were followed with source reads. The registration output includes a very long embedded settings-source string matching `readdirSync`; its full unrelated body was not treated as a source read. The handoff search was recovered as all 322 saved lines after its initial terminal truncation.

Excluded: earlier research and peer packets, technical memory/history, archives/backups, real data/log/state areas, private test snapshots, vendored charting code and the Mercury implementation search surface. These exclusions preserve independence and isolation. They mean the conclusion is **no current Pine registration/upload route found in the enumerated implementation and inspected loaders**, not a universal claim about every possible external caller, deployment or future plugin.

## Ownership and recording boundary

The generated runtime retains variables, capped bar history, capped state history, call caches, session helper state and synthetic bridge positions in one module instance. Direct runtime callers may provide context through constructor options or candle fields, but context is merged rather than used as a new ownership key. There is no script user/account/profile/run partition in this route. The available script input functions return source defaults; no generated configuration input surface was found.

Plots, visual objects and alerts are deliberately ignored. Indicators in the corpus therefore produce internal values but no chart/alert output through this bridge; their absence of trade directions is expected. There is no demonstrated Pine-specific journal, trade report or dashboard series producer. Existing parity output records entry comparisons and can omit an unavailable evaluation entirely. The native bot's journals and public proof artifacts were outside this read permission and were not opened.
