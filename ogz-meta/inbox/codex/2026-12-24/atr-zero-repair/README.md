# Stop 3 item 6 — compare measured zero ATR with the configured minimum

Scope: correct the existing ATR eligibility owner in `core/StrategyOrchestrator.js`.
No new trading value, signal producer, safety mechanism or customer control.
The original eight-item disposition remains authoritative.

## Reproduction and correction

At baseline `8efaffb1b1c72ee1d9488009ef463824c46e5ecb`, the actual shared
IndicatorEngine produces ATR zero from 240 flat candles using its existing
period 14. The actual registered EMA strategy produces a SELL candidate. With
the ATR filter enabled and minimum 0.4%, the orchestrator returns SELL and an
exit contract while its ATR contributor says `passed: null, reason: atr_zero`.
A small positive ATR below that same minimum correctly produces HOLD. This is
an executed inconsistency in the existing comparison, not a proposed threshold.

The corrected owner computes a percentage for every finite nonnegative ATR,
including zero, and compares it with the existing effective minimum. Unavailable
ATR has percentage `null`, not invented zero. Existing strategy/timeframe/global
threshold resolution and the disabled-filter behavior remain unchanged.

**Existing missing-ATR policy is not silently changed:** it still publishes an
unavailable contributor and skips this filter. A separate finite volatility can
permit contract creation, as the explicit consumer contrasts demonstrate. This
repair does not certify that policy or change it into a new entry restriction.

## Executed proof

`before.json` and `after.json` in the [complete compressed evidence](raw-evidence.tar.gz) run the same first fixture against
the before and corrected sources in mandatory isolation. The eight observations
are:

| Actual input/control | Before | Corrected |
| --- | --- | --- |
| Measured zero, enabled 0.4% minimum | SELL; gate skipped | HOLD; zero explicitly below 0.4% |
| Small positive ATR below minimum | HOLD | HOLD |
| Ordinary positive ATR above minimum | BUY | BUY |
| Customer Save sets minimum to zero | SELL | SELL; zero explicitly passes zero |
| Customer Save disables filter | SELL | SELL |
| Customer Save restores enabled 0.4% floor | SELL; gate skipped | HOLD |
| Explicit null ATR plus finite volatility | BUY; unavailable gate | Same admission; unknown percentage remains null |
| Absent ATR plus finite volatility | BUY; unavailable gate | Same admission; unknown percentage remains null |

Save calls execute the real ConfigLoader API against disposable sandbox files;
operator settings are unchanged. The null/absent rows are consumer-boundary
contrasts, not a claim that the supplied populated history naturally produces
missing indicators. Only the real EMA registration is retained using the
production removeStrategy API; strategies are not replaced by invented votes.

The [first fixture](fixtures/atr-comparison-first.cjs) is preserved unchanged for
the paired runs. The [consumer fixture](fixtures/atr-comparison.cjs) adds the
actual TradingLoop filtered-receipt producer, checking that rejection reason,
zero percentage and `passed: false` survive its serialization without a
normalization error. Its `after-consumer.json` receipt in the same archive retains the executed source hashes. The [artifact manifest](evidence-manifest.json) records each member and archive hash; every member was verified byte for byte against the preserved raw original.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/atr-zero-repair/fixtures/atr-comparison.cjs -- node ogz-meta/inbox/codex/2026-12-24/atr-zero-repair/fixtures/atr-comparison.cjs
```

Baseline execution requires the recorded baseline source, not merely adding
`--before` to corrected code. [Candidate identity](candidate-source.json)
pins a tree containing this single production change. The separate UPM retention
repair is not part of this candidate.

## Review and runtime boundary

[Independent Astra review](../atr-zero-review/README.md) executed 23 cases on
each pinned source and found no actionable candidate defect in this behavior.
Its independently constructed native histories produce zero-ATR BUY and SELL
candidates with a valid isolated ATR period of one; the correction rejects both
under the existing positive floor. It also executes strategy/timeframe/global
threshold precedence, strict threshold equality, ordinary positive ATR, the
disabled filter and actual TradingLoop autopsy and dashboard payload producers.
The review did not receive this author's fixtures or conclusions. Its separate
all-flat period-14 history produces no EMA candidate; zero ATR does not itself
imply a signal, and different histories must not be conflated.

The parent read the complete review before delivery under Trey's clean-Astra
Mercury exception; no paid provider was called. Source delivery and paper
activation are pending at this writing. These synthetic checks do not establish
a full runner/session, submitted order, broker fill, realized loss, naturally
flat live market or actual customer-browser occurrence. The separate volume
requirement now has an executed producer/recovery consequence in
[its scope proposal](../measurement-closeout/volume-repair/SCOPE-PROPOSAL.md);
no volume production edit has been included in this ATR repair. The broader
original requirements remain open; this document does not replace or silently
narrow them. No host setting or provisional value changed.
