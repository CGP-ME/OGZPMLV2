# Combined evidence quality review

The retained evidence supports the stated bounded comparisons. No blocking receipt or comparison-integrity flaw was found. This review checks the coordinator's fixtures and receipts; it does not independently approve owner patches. The reviewer authored the initial BreakRetest history change and the NoWick, MA and EMA changes. Their independent owner reviews remain separate.

Read-only validation on 2027-01-01 confirmed all three normalized receipts equal the complete JSON records in their stdout, their receipt hashes match `SUMMARY.json`, their recorded fixture hashes match the retained executable fixtures, and the final commands exited zero through `scripts/test-isolated.py`. All **42/42/41 recorded production hashes** independently match the final files. Different command HEADs do not hide a loaded-source difference. TPO's `base` field names its historical comparison baseline; `version=candidate` and its recorded imports identify the executed current code.

| Receipt | Verified bounded result |
| --- | --- |
| `paper-2.json` | 17 scenarios across seven registered strategy owners; complete returned current DTO and selected state match first-call history consumption against chronological observation. All 2,668 explicit preceding registered calls return no directional candidate. |
| `event-only-2.json` | Two EMA scenarios; the same DTO/state equality, with zero directional returns from 498 preceding calls. |
| `tpo.json` | All 24 named checks pass, covering the retained startup, forward/earlier-history, same-bar/revision, scope, emission and TTL comparisons. |

The general fixture calls actual registered closures, supplies prior history with `entriesEnabled=false`, and enables only the final current evaluation (`fixtures/integrated-history.cjs:78–103`). Native/strategy/daily history is cut off at each current candle end. It does not replay historical order lifecycles. Zero historical candidate returns means the **3,166 explicit preceding registered calls**; the general fixture does not independently intercept every internal preload call. TPO separately collects signal events and checks that history ingestion emits at most the actual current signal. Its chronological positive reference deliberately emits historical control signals; those are reference events, not broker orders. No order execution path is exercised here.

The preserved initial attempt and final fixture differ only by a fixed `Date.now`, omission of EMA's API-call `updates` diagnostic from selected state, and explanatory receipt fields. Initial paper failure shows a four-millisecond LiquiditySweep receipt timestamp difference; initial event-only failure shows `updates` 51 versus 231. Final comparisons retain exact scores, reasons, instruction DTOs and native candle timing. Paper configuration hashes match the current files. Event-only resolved configuration differs only in its fingerprint and the explicitly supported `entryEventsOnly=true` control. TPO's confluence and TTL=2 controls are explicit constructor overrides in the fixture; canonical settings are recorded unchanged. No hidden numerical policy adjustment was found in these fixtures.

The proof limits are material and remain explicit:

- These are combined-source registered-closure comparisons, not a full ranking/risk/order pipeline, live admission, runtime activation or customer-display proof. Listing all 16 registrations is not behavioral coverage of all 16.
- State is deliberately selected. NoWick's JSON serialization does not preserve Map/Set contents; separate independent custody evidence is required. MA's selected state also does not include its pullback latch. The current DTO comparisons remain exact, but these receipts alone cannot certify all lifecycle custody.
- This general fixture covers preloaded/chronological history equality; delayed-interior and consumed-setup claims belong to the separate owner receipts. A case named `ordinary_flat` describes its input and does not assert a neutral strategy result.
- TPO's ETH scope-only contrast adds 500 to close/high/low but leaves open unchanged (`tpo/fixtures/history-consumption.cjs:148`). Its asserted result demonstrates separate owner instances; it is not valid-native-OHLC admission evidence for that ETH contrast. The main TPO series and current comparisons are unaffected by this qualification.
- Final paper stderr retains 160 `SmartMoneySweep ... profile_history_incomplete` messages during preceding warmup prefixes; these are not concealed. Its final current comparisons pass. The other final stderr streams contain only the isolation notice.

No production modules were imported or executed for this review. No tests were rerun, no owner source was reviewed for self-approval, and no production/configuration/state/Git/runtime changes were made. Only this review receipt was written.
