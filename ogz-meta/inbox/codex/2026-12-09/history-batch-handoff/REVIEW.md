# Independent historical-handoff review

Reviewer: `/root/astra_history_handoff_review`, Astra at max reasoning. The parent
completed the alignment-only checkpoint before assigning source review. Required
doctrine, ruling, bootstrap and Mercury instructions were read in full. No paid
Mercury call occurred; this uses Trey's standing clean-Astra exception.

The one behavior question was: historical candle batch handoff into existing
running consumers — how does this fail or cost money in production? The first
request supplied source identity, scope and access boundaries, not an expected
diagnosis, proposed solution or author results. Required alignment exposed the
historical changelog diagnosis, so perfect blinding is not claimed. Both source
conclusions preceded access to author fixtures/results. No final judge or panel
vote is claimed: this is one independent reviewer.

## First candidate: found_break

Candidate `57d4b2717f76fde997c4b589262b8c179240d79a`, base commit
`63b104f4f14bd8d7fddc93d0db2a9acf38cea46a`, base tree
`79b414b130808361dff5c1abb452228167c12433`.

The reviewer traced a reachable retention mismatch. Native ingestion stamps
`historyOnly: false`; strategy retention keeps some older rows after they leave
the 250-row working view. Candidate CandleProcessor:460 read all retained rows
and :469 promoted every prior false flag into the incoming working set. Runner
:1851 had correctly classified that prefix as history-only. The promoted rows
reached signals as new rows and could enter IndicatorEngine:264 before its saved
checkpoint. Replay at :322 would apply old bars after already accumulated state.
The financial consequence is corrupted decision input after recovery, not an
observed losing trade. TradingLoop:1044 and :1987–2008 consume the engine output;
StrategyOrchestrator:2328 consumes ATR.

The source defect was reproduced before correction delivery using actual native
ingestion, retention and engine checkpoints. The first candidate was never
committed or activated. Its failed result remains preserved in RESULTS.json.

## Revised candidate: no_break_found within the reviewed behavior

Candidate `342615afdf0ba1cf8dddfdd8cdba4f616d3c772d`, same base. Only
CandleProcessor differs from the first candidate. The reviewer confirmed that
current working timestamp membership at :459–471 closes the reported producer
route. Older strategy-only history retains the caller's classification and stays
out of indicator/signal inputs at :477–483.

The revision also keeps root signal history progressive until the existing trim
at :496–507; per-frame history remains bounded before signal calls. The reviewer
traced runner ordering/classification (:1839–1858), store merge (:113), engine
checkpoint ownership (:264), newer observation preservation (:467), market
snapshot (:1882), and the between-frame yield/owner fence (:1923). Decision
consumers and MTF cutoff/scope checks were inspected separately.

Limits: no AST/reference tool was available; parsed-reference completeness is not
claimed. Liveness and gap backfill remain single-candle routes. Source inspection
does not prove actual timing, runtime configuration, profitability or activation.
The batch engine still depends on producer timestamps being compatible with its
retained checkpoint; arbitrary stale external responses remain unproved.

## Verification artifact assessment

Completed separately after both independent source conclusions. The reviewer
found no remaining correspondence mismatch after two reporting corrections.
All 14 custody entries, five retained result-marker objects, four source hashes
per identified run, four old/new comparisons of 14 fields and three subsequent
states matched. The reviewer independently reconciled the 35 older publication
segments (146.592 seconds) and initial elapsed startup time (171.784 seconds).

The first and revised recovery results, actual runner-method/cache results,
five fixture hashes, six recorded commands, dependency census and inherited
preservation matched their claimed scopes. Two corrections were required: repeat
recovery asserts the frame snapshot only, and the catalog has 15 entries. The
reviewer reread both corrections. The revised source was still byte-identical
to the pinned tree at this review.

Limits: the reviewer parsed retained artifacts but did not rerun the probes;
exit codes remain recorded author-run observations. Four changed blobs were
pinned, while dependencies came from the shared inventoried snapshot. Runner
fixture Date.now is frozen, so its batch receipts verify fields and routing with
zero elapsedMs; separate performance.now observations establish isolated timing.
The pre-delivery paper observation was supported; activation was pending at this
source-delivery checkpoint. The subsequent [activation review](activation/REVIEW.md)
records the separate completed runtime assessment.
No provider call or runtime operation was performed by the reviewer.
