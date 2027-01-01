# SmartMoneySweep initial-history repair — January 1, 2027

**Historical first candidate.** The final correction and exact-source reruns are recorded in [SMS-RECOVERY.md](SMS-RECOVERY.md); that later evidence supersedes this initial cursor limitation. This report remains the original before/after record.

Frozen owner SHA256: `ed5f2e67c5f51d1090449cffadf7597a9f185b1f945c425a4ec4365d22772dac` (`modules/SmartMoneySweep.js`). `SMS-SOURCE.json` records the original source and exact loaded orchestrator/fixture identities; the coordinator owns that caller and final pin. `sms.diff` contains the owner change.

The actual original registered strategy with 135 native 15-minute candles returned SELL 0.625 with `ivbDirection=0` on its first evaluation, while the original observation-only prefixes followed by the same current candle returned BUY 0.625 with `ivbDirection=1`. The correction returns the exact original chronological current DTO and retained state. The ordinary complete-profile control also matches exactly (`sms-baseline.json`, `sms-candidate1.json`).

The owner observes unseen eligible prefixes through the existing observation-only method before current evaluation. Each prefix retains the existing registered minimum and strategy/native-profile readiness checks. Its strategy history rows and cutoff are clipped to that candle's end; the existing IVB range filter receives the same cutoff. This restores first-break direction without consuming a historical sweep or returning a historical candidate. Scoring, confidence, exits, customer values and current entry/consumption policy are unchanged.

All 15 final contrasts pass in `sms-contrasts2-candidate.json`: exact cold and gap results; disabled-current then enabled, repeated and next calls; next session; mirrored first break; unavailable profile; no historical candidate or consumed sweep; registered minimum; native profile and IVB cutoffs; direct public API; scope separation. Original chronological outputs/state remain exact for the normal, current-disabled, next-session, mirrored and unready controls. The first 14-check run preceded the coordinator's fifth minimum-history argument; the final 15-check receipt executes that caller and explicitly verifies the minimum boundary. Original-source comparisons remain in `sms-contrasts-baseline.json`.

Exact final command (exit 0):

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2027-01-01/history-consumption-family/session-strategies/fixtures/sms-contrasts.cjs --fixture ogz-meta/inbox/codex/2027-01-01/history-consumption-family/session-strategies/fixtures/baseline-registered.json --fixture ogz-meta/inbox/codex/2027-01-01/history-consumption-family/session-strategies/fixtures/cases.json -- node ogz-meta/inbox/codex/2027-01-01/history-consumption-family/session-strategies/fixtures/sms-contrasts.cjs candidate SmartMoneySweep
```

The same launcher/fixtures with `baseline SmartMoneySweep` executes the exact saved original owner/orchestrator; `history.cjs` exercises the two original causal/control cases. All results use synthetic candles through actual production methods, not broker orders, runtime activation or customer-visible proof. No new settings or calibrated values were introduced. Delayed interior restoration arriving after later candles were already observed is explicitly not solved by the initial-history cursor and remains open for the authorized family work, with consumed-setup semantics preserved. Independent review and delivery remain coordinator-owned.
