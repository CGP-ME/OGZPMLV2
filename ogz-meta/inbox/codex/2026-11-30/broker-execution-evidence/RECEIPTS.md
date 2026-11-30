# Broker execution evidence: verified source, startup integration open

## Scope and status

Trey authorized the producer-first execution repair on 2026-11-30: preserve the original order identity, distinguish an acknowledgment from a fill, account for confirmed execution once, and prove the behavior. This packet records that repair, not completion of Stop 3 or the whole walk.

The reviewed source tree is `0bc9938662ef842dc855c904d5ae7eaac7be0a01`, based on `791200a30638ffa3aeee3947307b3ef634532ad3`. Twelve production files changed. [review-source.json](review-source.json) identifies their exact bytes; [REPAIR.patch](REPAIR.patch) contains the source diff. The shared checkout also has inherited work. The candidate excludes that work, and the combined checkout was separately exercised. No PM2 restart, external order, account mutation, journal deletion or learned-bank change was performed.

**Automatic recovery after a nonflat broker restart is not complete.** SessionRouter's existing startup rule rejects open broker orders and live positions before the runner reaches original-order reconciliation. The new durable record survives state reload, but a full runner restart can still enter that existing hold. Extending startup policy is awaiting Trey; this patch does not silently bypass the hold. Runtime activation remains separate.

## What changed and why

1. Alpaca and Kraken submissions carry a saved client order reference. Their order-evidence methods preserve requested quantity separately from cumulative executed quantity, notional, status and evidence source. Missing execution data does not become a requested-size fill. Kraken's actual lot rounding is respected without increasing the intended quantity.
2. OrderRouter reads or cancels the same broker/account/order that owns the saved intent. Alpaca and Kraken explicitly implement this evidence contract. A broker lacking it is refused before native dispatch.
3. OrderExecutor saves identity and approved trade context before sending, then feeds confirmed increments through the existing accounting consumers. A lost submission reply causes lookup of the original order, never an automatic replacement submission. Pending ownership is scoped to that symbol. An exit's cancellation request is durable even if a status read is already running; cancellation is followed by order evidence, since an acknowledgment cannot prove the final fill.
4. StateManager persists applied cumulative quantity/notional/fee and reporting receipts with the position change. Repeated evidence does not add the same execution twice. Entry increments retain the original trade, strategy and frozen exit policy. Exit increments reduce the actual remaining quantity. Pending entry capital remains reserved until execution is resolved.
5. TradeJournal, TradeJournalBridge and TradeReplayCapture retain incremental entry evidence and stable fill identity. A recording failure retains a retry receipt without granting the journal trading authority. Identical-sized exit legs remain distinct. A legacy pending exit with no durable execution context is explicitly unresolved; absence from open orders no longer grants retry permission.
6. The existing runner lifecycle invokes reconciliation. Its exit monitor tracks the broker read without waiting before checking unrelated healthy positions. The explicit deadline is `config/internals.json` → `executionPolicy.orderExecutor.brokerRequestDeadlineMs = 15000`, validated by ConfigLoader. No additional service, environment switch or fallback configuration was introduced.

The fee charged to internal accounting remains the configured fee model, snapshotted when the order is saved. Cumulative fee calculation applies a minimum once per order, not once per partial fill. Broker-reported fees are preserved separately as evidence. This does **not** implement final broker-fee reconciliation.

## Observed behavior

Every executable probe used `python3 scripts/test-isolated.py`; production imports ran only in its disposable source/filesystem/process/network environment. Credentials and market responses were synthetic. No Jest tests were added or run.

| Observation | Actual result |
| --- | --- |
| Broker accepts ten-share entry but reports zero filled | No position; original intent and planned capital remain reserved |
| Entry fills four shares at $101, then ten cumulative at $102 | One trade; final quantity 10, notional $1,020, original strategy and policy retained |
| Same execution snapshot repeats | No duplicate position quantity, fee or trade count |
| Exit fills four shares at $110, then ten cumulative at $112 | Actual increments are 4 at $110 and 6 at $113.33333333333333; gross profit totals $100 |
| Submission reply is lost | Saved client reference finds the original order; no replacement dispatch |
| Account/symbol mismatch or unavailable order evidence | No fabricated fill or position mutation; original order remains explicitly unresolved |
| Exit arrives while partial-entry status read is held in flight | Cancellation request persists, original order is canceled, filled three-share short remains accounted for and is then covered |
| First-entry or incremental journal append fails | Position accounting persists; reporting receipt remains; state reload and retry restore the journal without applying execution twice |
| Two equal-sized exits share price and timestamp | Both journal rows remain present under distinct fill IDs |
| Kraken order evidence | Native 0.01 quantity, $901 notional and $2.34 reported fee retained; closed-order client-reference recovery succeeds; ambiguous identity and explicit rejection remain explicit |
| Broker read remains pending during runner monitor | Both healthy-symbol exit callbacks run; pending read remains tracked through settlement |
| Complete paper entry/partial/full exit, long and short | Actual orchestrator, executor, state, journal and replay paths end flat; two symbols recorded; no trading pause; reporting available after journal reconstruction |

[observed-results.json](observed-results.json) contains values extracted from the completed logs, their hashes, and source identity. The native execution scenario made eight submissions, ended with no unresolved orders, and produced $131 gross less $4.50 configured fees = $126.50 accumulated state P&L on the pinned candidate. The inherited working configuration charges zero in this fixture and therefore records $131; that configuration difference was not shipped as part of this repair.

The paper observation initially failed two strict floating-point balance comparisons at approximately 1e-11 dollars. The copied fixture now uses 1e-8 absolute tolerance for those two comparisons; no production rounding change was made. This is documented in [fixtures/paper-boundary.cjs](fixtures/paper-boundary.cjs).

## Independent review and corrections

A fully aligned independent Astra reviewed one question: **for broker order evidence becoming recorded entry/exit position quantities, how does this fail or cost Trey money in production?** It read the pinned source before the implementation plan, fixture conclusions or changelog.

Initial tree `8541f80234941421ed9c1d8844266e9894cdc548` received `found_break`:

- An in-flight ordinary reconciliation discarded an exit's cancellation request. [before-cancel-overlap-proof.log](before-cancel-overlap-proof.log) reproduces the missing durable request. The producer now saves it before checking worker ownership, and that worker consumes it.
- An incremental journal append exception left the previous entry row in a variable used to report success. [before-incremental-journal-proof.log](before-incremental-journal-proof.log) reproduces the discarded receipt. The acknowledgment now explicitly reports failure, retaining the durable receipt.

Revised tree `0bc9938662ef842dc855c904d5ae7eaac7be0a01` received `no_break_found` **within active-session execution accounting**, with the startup limitation still open. The reviewer verified all twelve source hashes and all 27 exact-tree overlay files, then inspected the execution, Kraken and monitor fixture evidence. It did not independently rerun the probes. The author separately ran the complete long/short paper observations. Mercury was not invoked under Trey's standing clean-Astra exception; this is one independent review, not full-panel agreement. Review is separate from the successful behavior observations and from runtime acceptance.

## Reproduction and proof limits

The fixture entrypoints are `fixtures/prove-execution.cjs`, `fixtures/prove-kraken.cjs`, `fixtures/prove-monitor.cjs` and `fixtures/prove-paper.cjs`. The paper probe also needs `fixtures/paper-boundary.cjs`. Pass each untracked fixture with `--fixture` before the launcher's `--`, followed by `node <fixture>`. For example, from the repo root:

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-11-30/broker-execution-evidence/fixtures/prove-execution.cjs -- node ogz-meta/inbox/codex/2026-11-30/broker-execution-evidence/fixtures/prove-execution.cjs
```

That command observes the current checkout. The pinned-candidate runs additionally supplied the local `fixtures/candidate-overlay.json` and every source file named by it, then passed `--candidate`. Those private source copies are not committed: they duplicate repository source and exclude unrelated inherited changes. The published hashes identify the reviewed source independently of those local copies. [review-source.json](review-source.json) and the final Git commit allow the delivered source to be checked before a later rerun.

Material limits:

- Axios was mocked. No actual broker fill, authenticated endpoint, HTTP socket cancellation or broker-side timeout was observed. The cancellation probe proves AbortSignal propagation to the HTTP-call boundary.
- StateManager reload plus a new executor in the same process proves persisted order/progress recovery, not full runner or process restart. The SessionRouter startup hold remains consequential and unresolved.
- Kraken's controlled closed-order lookup covers one page. Provider pagination and an actual account history were not exercised.
- The monitor observation executes extracted production methods with controlled external operations, not an entire running bot.
- Internal fee estimates are not broker-statement reconciliation. The separately traced completed-trade outcome, learning direction and old financial-halt clearance questions remain open.
- The bot has not loaded this patch. Deployment and natural paper receipts require a separate approved activation, with inherited source/config/state accounted for.
