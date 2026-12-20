# Equity packet intake and two-source executable reproduction

Trey supplied `ogz-meta/inbox/astra/OGZ-fourth-shape-58fb45c6.zip` and asked for
comparison of GitHub commit `58fb45c6ee79209267cc7a480fbf799f908ef03f` with the
current working tree. The four ZIP entries passed CRC checking. Its SHA-256 is
`5f032a37dab4eff49b32a995bd8cb5182b0b77b50e1170423e87f01d7a50f5b2`.
The archive was read without extracting it over the checkout or running its probe.

**Confirmed in both source views:** missing-symbol valuation substitutes the
caller's unrelated price and marks the result trusted. A future observation also
prevents an earlier corrective tick while valuation continues to trust that price.
These are executed method results with synthetic inputs, not evidence that a live
account experienced these values. No production repair or activation occurred.

## Source identity

The supplied report says it used a downloaded GitHub archive, not the VPS's
uncommitted working files. All eleven supplied file hashes match committed HEAD.
Three differ from the current working files: StateManager, OrderExecutor and the
WebSocket server. The current StateManager difference adds a dashboard field;
the valuation and price-update methods themselves are unchanged.

`git ls-remote --heads origin refs/heads/codex/archive-legacy-env` returned
`58fb45c6ee79209267cc7a480fbf799f908ef03f` before these evidence documents were
committed. [Source pin](fixtures/source-pin.json) records archive, committed and
working hashes. [Complete source views](source-views.json) retain all 856 eligible
snapshot-file hashes. The committed run restored ten differing eligible files
only inside the disposable sandbox and checked every resulting hash before import.
No Git checkout, worktree or host source restoration was performed.

## Actual execution

The author's uploaded probe extracts method text by line ranges and substitutes
several collaborators. This independent intake instead imports real current
ConfigLoader, StateManager, ExitContractManager, PolicyBuilder and OrderExecutor
modules. It creates a synthetic $1,000 account, opens a one-share $100 AAA position
through the real state API, evaluates prices, saves and reloads actual disposable
state, and exercises the existing dashboard-pricing and execution-price methods.
Both long and short directions run. No trading method is copied or replaced.
The canonical synthetic configuration helper supplies fake credentials; the
mandatory isolation launcher excludes real state, credentials and network access.

| Missing AAA mark, caller supplies 50,000 | Current working source | Exact committed source |
| --- | ---: | ---: |
| Long reported equity | 50,900.00 | 50,899.25 |
| Long reported available capital | 50,800.00 | 50,799.25 |
| Short reported equity | -48,900.00 | -48,900.75 |
| Short reported available capital | 0.00 | 0.00 |
| Equity integrity | trusted | trusted |
| Dashboard pricing classification | unpriced_open_position | unpriced_open_position |

The $0.75 difference is the actual entry fee charged by the committed configuration
in this synthetic case; the working configuration charges zero. Neither fee model
nor configuration was changed. The independent uploaded example omitted fees.
Both views produce the same erroneous $49,900 valuation change relative to the
post-fee account base. This is not a new fee-policy decision.

Adding a BBB mark at 50,000 does not supply AAA's missing mark. Both erroneous
long/short results survive real state save/reload. Providing AAA's own mark at 101
changes working equity to 1,001 long / 999 short; committed equity is 1,000.25 /
998.25. The caller's 50,000 then stops influencing AAA's valuation.

The current producer is `StateManager.getEquity` at lines 836–843: the symbol lookup
falls through to an unlabeled caller price. Lines 878–882 label the result trusted.
`getAvailableCapital` at 890–908 consumes it. Source tracing finds the entry
consumer at current `OrderExecutor.js:3470–3471` and the candle-reporting caller at
`CandleProcessor.js:1258`. This run executes valuation/available-capital methods;
it does not execute a new order sized from the erroneous result.

Both views also accept a synthetic AAA=400 observation ten minutes ahead and
reject AAA=101 at the current time as older. Equity then uses 400 and reports
trusted/priced, while actual `OrderExecutor._simulatedPriceEvidence` returns
`execution_price_in_future` for that same observation. This is a disagreement
between consumers. It does not prove such a timestamp arrived from a real broker,
nor test a future mark across reload or decide permitted clock-skew policy.

## Evidence and replay commands

- Working: [command](command.json), [complete output](run-01.log), [parsed results](RESULTS.json).
- Exact commit: [command](command-committed.json), [complete output](run-committed.log), [parsed results](RESULTS-committed.json).
- [Diagnostic](fixtures/equity-current.cjs) and [isolated source selector](fixtures/committed-view.py).

The command files record the actual launcher invocations, source/fixture hashes,
exit status and output hashes. Both finished with exit 0 because they successfully
reproduced the defects and controls, not because the product behavior passed.
The generated `fixtures/source-view-private.json` retains the original dirty-tree
reverse patch locally and is excluded from delivery. The committed-view command
uses that explicit fixture only inside isolation. Recreating it requires comparing
the identified committed source with the separately pinned working source; do not
reuse a stale pin or silently substitute current HEAD. Source drift must be named.

## Disposition of the rest of the supplied report

- Delayed single-candle REST overwrite: retained reported finding; not independently
  rerun in this intake, and its exact downstream strategy effect remains unproved.
- Pending LIMIT/session/quarantine sequence: overlaps the separately assigned Astra
  6.3 investigation. The uploaded completion boundary is a stub; this intake does
  not promote that result to a persisted fill or settle cancellation policy.
- Candle/account identity: open reachability and market-data scope question, not a
  confirmed cross-account order from this intake.
- Startup lock order, early WebSocket close, closed-socket result delivery, token
  budget calculation and MTF zero-sign comparison retain their supplied evidence
  classes; they were not independently re-executed here.
- Supplied price-custody and LIMIT regression observations are supporting evidence,
  not fresh paper-runtime or all-strategy acceptance. Hammer timing stays open.

Next recommended repair priority is the authoritative valuation/price-evidence
contract and its actual sizing/reporting consumers. First establish the reachable
missing/future/stale-mark producers and actual order-sizing consequence. Do not
guess equity, suppress the symptom, change trading thresholds or label every
unverified packet claim a production incident. The confirmation-explanation repair
and the two external verification assignments remain tracked separately.

All eleven inherited tracked modifications were unchanged during execution.
No production code, settings, real state, journals, banks, PM2 service or branch
was changed. No paid model or additional agent was invoked. Author documentation
review cross-checked both raw outputs, parsed results, fee-adjusted contrasts,
source identities and preservation hashes. This is verification evidence only;
no new independent repair review or Stop 3 closure is claimed.
