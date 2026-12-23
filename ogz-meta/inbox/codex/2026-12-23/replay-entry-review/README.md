# Independent replay entry-instruction review

Question: How can replay-entry instruction recording fail or mislead the operator in production?

**Disposition: no candidate-introduced defect reproduced in the bounded review.** The change preserves the supplied entry-instruction object in newly captured replay entries, including its requested/resolved distinctions. Existing saved entries are not migrated; missing historical instructions remain unknown.

Candidate: `bd0e5e8fd097e71c2c088650ad93d37836245578` versus base `bd20c4cee5c804397fdbf51b6e28fb481b744dfd`. Only `core/TradeReplayCapture.js` differs: one added assignment at line 184. The full candidate file was read, lines 1–437. Its SHA256 is `472e959195e1fc4d88238782e8f579e36c9500e825e28c53201930a2eb9c9490`; the isolated probe asserts that hash before importing it. The exact base source is also hash asserted and executed for comparison. No author fixtures, results or conclusions were read.

## Executed evidence

The independent fixture executes the actual OrderExecutor entry planner, OrderRouter/Alpaca limit-price rules, TradeJournalBridge.recordEntry, TradeJournal persistence, and candidate TradeReplayCapture. Synthetic active-trade facts carry the real planner's instruction object into the bridge. Each case checks the saved `.entry.json`, a fresh capture instance completing the exit from disk, another reload collecting the configured post-exit window, and the completed replay JSON. It also mutates caller-owned instructions after capture and verifies both memory and disk snapshots remain unchanged.

| Case | Observed result |
|---|---|
| LIMIT BUY | Requested 9.875 and resolved 9.87 survive, including nested venue increment/lifetime metadata |
| LIMIT SELL_SHORT | Requested 10.125 and resolved 10.13 survive with sell-side metadata |
| Explicit MARKET | Requested MARKET and resolved market remain explicit; limit fields remain null |
| No order-type hint | Requested type remains null while the real planner's resolved market value remains recorded |
| Entire instruction object absent | Journal, saved entry and completed replay contain null; no invented MARKET instruction |
| Exact base comparison | Base capture omits the instruction field for all five inputs |
| Pre-existing base entry file | Candidate recapture returns the old snapshot; completed replay still lacks the field |

The single isolated command exited 0. All five ordinary/contrasting cases recorded both journal and replay successfully, reached a complete post-exit window, and retained deep-equal instruction values. No visibility-failure trace events were emitted. See `review-v1.log` for the command and raw output, `results.json` for structured results, and `fixtures/review.cjs` for the independent executable cases.

## Source path and compatibility limit

`core/OrderExecutor.js:2882-2887` produces requested/resolved order type and limit geometry. `core/TradeJournalBridge.js:158-200` clones active-trade provenance, including instructions at 183; `recordEntry:733-788` passes the normalized entry to both journal and replay. The candidate records another detached copy at `core/TradeReplayCapture.js:184`, writes the saved entry at 206–208, reloads it at 230–237, and carries `pending.entry` into the completed packet at 291. The completed replay loader at 402–410 returns the saved packet without filtering the new field.

The existing-file branch at `core/TradeReplayCapture.js:141-152` returns a previously saved entry without adding the new field. The legacy case executed this path using an exact base-generated file and confirmed that later finalization also lacks instructions. This is a compatibility limitation, not a newly introduced data-loss regression or a requirement to invent old intent. Operators/consumers must not interpret an absent historical field as proof that a MARKET order was requested. No migration or UI behavior is established by this candidate.

## Exact scope and limits

This is isolated producer/recording/persistence evidence, not live runtime or dashboard proof. No broker order, network request, whole runner, TradeJournalBridge.start lifecycle, real journal filesystem, PM2 activation or UI consumer was executed. Exit finalization used the actual capture method with synthetic completed-exit facts; the full bridge exit-accounting route was source inspected but not invoked. No unrelated journal-policy audit was performed.

`source-receipt.json` records the exact candidate/base trees, executed source hashes and artifact hashes. The target and recording path (`TradeReplayCapture`, `TradeJournalBridge`, `TradeJournal`) match the candidate. Four existing working dependencies used to produce valid inputs differ from that tree: `OrderExecutor`, `StateManager`, `ConfigLoader`, and `config/settings.json`; their exact isolated hashes are retained. Thus this review does not claim a full clean-tree candidate runtime run. The added capture line and its actual producer/recording consumers were exercised directly.

The branch remained `codex/archive-legacy-env`; HEAD remained `bd20c4cee5c804397fdbf51b6e28fb481b744dfd`. The index SHA256 remained `aca1073ba54672b2dbc49c1950b8df19e4e279f5ad6e2f89539394272e540563`, with no staged paths. This agent wrote only the assigned review inbox. No production, config, index, Git, shared documentation, runtime, state or bank files were changed.
