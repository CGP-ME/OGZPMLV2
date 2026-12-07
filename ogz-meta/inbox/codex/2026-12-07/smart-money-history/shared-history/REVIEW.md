# Independent Astra review

December 7, 2026 UTC. Reviewer: fully aligned `astra_backtest_commands`.
Mercury was not called: Trey authorized clean independent Astra review while
Mercury is unavailable. This record reports that review, not a Mercury verdict.

Base: `b9ee35cb6d46e22a2ed9995d6cdbdfab64c4e9be`.
Reviewed production tree: `a7c3304cef7a9611df38f75cbab6ca7c1724e199`.
The later changelog prefix is prose; all nine production blobs remain identical.

Two source-first questions examined native-history custody through profile
calculation, then completed-history persistence/restoration. The reviewer froze
source findings before opening the implementer's execution evidence. No
introduced source blocker was established in the supported forward history,
restart and stock/crypto profile paths.

The reviewer confirmed admission by broker/symbol/frame, completion, acquisition
origin, valid OHLC and observation time; scoped restore after successful REST
hydration; retention-only separation from ordinary warmup and native liveness;
and inactive-slot preservation with completed-observation merging. Hydration's
top-level transport readiness does not imply profile readiness or a successful
save. Cache failures remain explicit and can leave a later restart without enough
history. Atomic rename does not prove power-loss durability, concurrent writers
or preservation since the last periodic save.

All 12 published result groups were reconciled independently against the complete
raw completion object. The reviewer found an inconsistent OHLC future candle in
the initial fixture. The corrected full run uses O=101, H=103, L=99, C=102, retains
every prior assertion and has zero candle-contract warnings or assertion errors.
No material artifact discrepancy remains.

Examined artifact SHA-256 identities:

| Artifact | SHA-256 |
| --- | --- |
| fixtures/history-contract.cjs | `2dc3deea9e2c2b2d768cb5a69d3ec1c9ebc81d55c7a4af035983c3e32d60cc71` |
| fixtures/source.json | `2d5812465891a340d10392eed6ccfef18fb8e137e7e936217171abe8c84513b1` |
| private/contract.log (local only) | `ba76bc731529b5f523d72d531c67478313ef7930b8627b25d35dfd95a9edfec0` |
| RESULTS.json | `7618f162f5966f9c11c7a62ce8a1fd2d3a32dd78243a877defdffa89d3edbafb` |
| README.md | `6dffa75294a2fceb9b96779c3f4d5cc7dd14e58c95daf7d52b6e2c67991cb0f9` |

Limits: the execution manifest identifies 854 working-source files and ten
inherited dirty bodies outside the candidate. The ordinary-consumer comparison
uses one non-primary BTC-USD/1m context and excludes observation timestamps; it
does not execute the root mirror. Controlled hydration constructs explicit
dependencies rather than full startup. Native daily automatic history remains
unavailable. Provider coverage, broker transitions, interruption recovery, full
replay, natural trades, runtime acceptance and profitability are not established
by these offline results. Those limits are not converted into passing claims.

The reviewer made no edits or Git mutations and ran no probes, trading imports,
provider calls or runtime operations.
