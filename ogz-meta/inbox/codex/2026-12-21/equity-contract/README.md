# Own-symbol equity contract repair — 2026-12-21

## Scope and source

Trey authorized proceeding with the reproduced account-equity repair. One logical
change: remove the unlabeled caller-price/entry-price substitution from account
valuation and carry an unavailable valuation through existing sizing and dashboard
consumers. No numerical configuration, fee schedule, strategy rule, persistent
halt, wrapper or new control is introduced.

Branch: `codex/archive-legacy-env`. Base: `e1585572acde734f3822fb2a760b264c9b4b4492`.
Reviewed source candidate: `ebe0004daca11931982d7c5e908f047607de51dc`.
[Candidate and working hashes](review-source-v2.json) identify the seven production
files. Eleven inherited tracked modifications remain separate. The qualified
working run includes inherited sizing/configuration; exact-candidate verification
restores all 856 eligible source files to the pinned candidate inside isolation.
Private source copies and real account/runtime data stay outside this delivery.

## Executed failure and correction

With synthetic $1,000 initial equity and one AAA position entered at $100, the
before-working source used an unrelated $50,000 caller price as AAA's mark. A long
reported $50,900 equity; a short reported -$48,900. The actual executor accepted a
new long entry using the inflated account. The short was incorrectly treated as
having no available capital. The actual CandleProcessor emitted those same bad
account values.

`StateManager.getEquity()` now values each open position only from its own symbol
in the authoritative price map. A missing/nonfinite/nonpositive mark returns null,
records `equity_symbol_price_unavailable` with the missing symbols, and emits the
existing integrity trace when the missing-symbol set changes. Available capital
also remains null. The existing entry-capital check returns `equity_unavailable`
before planning or submission; it creates no persistent halt. Supplying the proper
symbol mark restores valuation and entries automatically. A priced position's
exit remains executable while another held symbol is unpriced.

The StateManager snapshot and CandleProcessor price packet both propagate null
values and pricing/integrity reasons. Header, risk and size consumers clear prior
values when an explicit unavailable result arrives. Open-position rows preserve
unknown current price/P&L, and the aggregate remains unavailable until every row
is priced. Execution of the renderer exposed an intermediate patch defect: after
an unpriced snapshot, a subsequent $1 AAA price move could display $100 P&L by
recomputing from dollar notional. The completed change respects the authoritative
snapshot's unavailable P&L until the next account snapshot.

## Receipts and contrast cases

- [Before-working execution](RESULTS-final-before.json): actual valuation,
  OrderExecutor entry, real disposable state save/load, TradeJournalBridge and
  CandleProcessor. Long/short, caller-price contrasts 1/100/500/50000.
- [Repaired working execution](RESULTS-final-working.json) and
  [exact candidate execution](RESULTS-final-candidate.json): missing/invalid
  marks, named refused entries with no accepted order, own-mark recovery,
  successful long/short entries, missing-mark reload, priced exits with another
  unpriced position, no added symbol halt or pause, and recovery afterward.
- Real panel JavaScript runs against recording DOM/socket objects. The same
  account snapshots reach header, open positions, risk and size-preview handlers.
  Unknown values display `$--.--`, `--` or `WAIT`; normal values return when
  authoritative pricing returns. Explicit zero equity is distinguished from null.
  This is actual handler/render assignment proof, not a browser-layout claim.
- The working configuration's existing fee setting is zero; exact committed
  configuration charges $0.75 on these synthetic entries. Thus the correct 101
  mark yields 1001/999 working equity and 1000.25/998.25 candidate equity. These
  inherited settings were preserved, not reconciled or changed in this repair.
- [Production-runner comparison](replay-comparison.json): exact base and candidate
  each process 256 candles and complete 40 CandlePattern positions; all 25 listed
  identity/economic fields match and both accounts reconcile. This is normal-path
  regression evidence, not profitability calibration or multi-asset acceptance.

Commands and fixture hashes are in `final-*-command.json` and
`replay-*-command.json`. Executable probes live under [fixtures](fixtures/).
A current-working repeat uses:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-21/equity-contract/fixtures/equity-path.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-21/equity-contract/fixtures/candle-price.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-21/equity-contract/fixtures/dashboard-consumers.cjs \
  -- node ogz-meta/inbox/codex/2026-12-21/equity-contract/fixtures/equity-path.cjs
```

Base/candidate receipts additionally use the isolation-only source variant driver
and retained private payload; hashes identify every eligible source before imports.
No host trading-module import, Jest suite, production state mutation, forced live
order or paid Mercury dispatch was used for these diagnostics.

## Setup failures and review

Retained local setup attempts are not counted as product passes: an incorrect
trace field access, reliance on a working-only budget trace field, and an incomplete
synthetic decision-ledger skeleton. The final probe uses the existing saved
`ledgerData.positionSizing.accountEquity` consumer and a valid decision skeleton.
The initial fake DOM lacked a mounted parent; the final DOM fixture attaches its
roots before asserting displayed WAIT. Author checks and independent review stay
separate.

[Independent Astra review](../equity-review/REVIEW.md) under Trey's Mercury
exception found no newly introduced blocking defect in the bounded repair. It
executed 43 named observations on each of base, exact candidate and qualified
working source, including all four held/new-entry direction combinations,
priced exits with another unpriced position, and the actual panel handlers.
The reviewer disclosed historical findings and subsequent author status messages;
this is independent execution, not a claim of perfect blinding. Author probes and
results were not supplied as the reviewer's evidence. No paid Mercury call ran.

## Runtime and remaining limits

Preflight: four canonical services online, paper profile, one saved BTC short,
matching prior canonical configuration and credential hashes, and only the seven
scoped source files changed since the previous activation. Disk has 135 GiB free
(58% used). Positions, journals, pattern banks and the two existing symbol halts
are preserved. [Paper activation and live receipts](RUNTIME.md) now establish
that the delivered repair loaded: six account snapshots reconciled, 497 valuation
packets preserved the contract, and the saved position and halt records survived.

The known future-dated mark acceptance/corrective-mark rejection remains a separate
price-owner defect. This change does not certify mark recency or clock-skew policy.
Independent execution reproduced that defect on both base and candidate. Header
equity still follows account state/balance messages rather than price-only frames;
no live transport timing guarantee is established by the panel fixture. The
existing position-loss text uses a magnitude and negative CSS class. These limits
are disclosed in the review and are not claimed repaired here.
No real broker fill, whole-runner multi-asset/session acceptance or real-browser
rendering is claimed. Stop 3 remains open. Unrelated findings and inherited changes
are not silently declared repaired. No provisional value was introduced.
