# Independent Astra source and evidence review

Date: 2026-12-04. Reviewer: `/root/astra_backtest_commands`; session metadata reports `gpt-6-astra`, effort `max`.

Disposition: **the evidence accurately supports the bounded findings; production acceptance is withheld.** This is review of a verification packet, not a clean approval to ship the inherited sizing group.

## Alignment and independence

The reviewer completed alignment before task release. The parent had previously verified full-read coverage for the governing/context documents and the archive members. The refresh confirmed unchanged governing identities, recovered clipped reads, and reread the current Mercury usage and rules. The new reconciliation findings were withheld. The reviewer independently traced both source variants and their producers/consumers before receiving parent results.

The single review question was: “How can entry-budget ownership across position sizing, concurrent requests and broker-order reconciliation fail or cost money in production?” Exact source identities and the source-only transport were supplied, without a diagnosis or desired verdict.

The reviewer froze two source findings before reading the fixture or results:

1. The working consumer reads an equity field absent from contexts produced by the committed executor, throwing before fill accounting.
2. An accepted/unfilled broker order retains its dollars but loses its slot in the new account-wide count after the in-memory request finishes.

The saved-order reproduction was added after the first independent finding. The budget, concurrency and accepted-order lifecycle probes were independently authored by the parent. This distinction prevents presenting a reproduction prompted by a reviewer as a separate blind discovery.

## Evidence reconciliation

The reviewer matched all 20 committed-variant records and 28 working-variant records, plus both completion objects, directly against the final stdout/stderr logs. All observations and log hashes match RESULTS.json. Original attempt3 results agree apart from run identifiers, timestamps, configuration fingerprints and clarified limitations wording. The final helper commands both exited zero without a timeout; that establishes diagnostic completion only.

- Both variants' real StateManager arithmetic matches the explicit position and order inputs. The working plan respects the tested budget ceilings and seeded reservation ownership.
- The current executor refuses a second same-asset concurrent request and the fourth request while three entries remain in memory. Those cases deliberately stop at the fixture pre-order gate.
- Both variants actually dispatch four accepted/unfilled synthetic orders with a limit of three. The working variant reserves $840 and reports $9,160 available; the slot failure is distinct from dollar accounting. These are not four completed fills.
- Both committed-producer/working-consumer direction cases fail before recording the confirmed fill. The six control combinations record 21 shares and settle their orders using real local accounting and synthetic transport.

The source text matches committed and working identities, and all six explicitly checked common-source hashes match. Canonical settings/internals hashes and reported effective trading values match. Full config fingerprints differ because the fixture's disposable dotenv path is unique per invocation.

## Corrections made during review

The parent applied the reviewer's requested qualifications:

1. Specify real executor admission/sizing checks, not an implication that the production EvalRuleEngine ran. That collaborator is explicitly substituted in the fixture.
2. Claim equal canonical configuration hashes and effective values, not equal complete fingerprints.
3. Distinguish seeded partial/settled/in-flight reservation states from actual transport lifecycles. Positions/orders use actual StateManager methods; the pending-map fixture is inserted directly.

The final fixture and RESULTS were frozen during review. REPORT's final sentence clarifying direct pending-map seeding implements the precision note in the reviewer's final response. It changes no observation or conclusion.

## Limits and disposition

No production TradingLoop execution, strategy selection, real broker transport, OS restart/state reload, partial-fill transport lifecycle, journal delivery, nonzero-fee accounting, profitability or whole-bot acceptance is established. Source review traced how persisted contexts are restored, but the behavioral handoff uses retained saved records and fresh executor instances.

The review does not determine Trey's intent for account-wide position count or equity-based sizing. Those policy questions remain separate from the demonstrated compatibility and ownership defects. No production repair was authored, approved or activated in this packet. The reviewer made no edits and ran no probes, trading imports, provider calls or runtime actions.

Reviewed artifact identities:

| Artifact | SHA-256 |
| --- | --- |
| RESULTS.json | `167c0265d33caa0d21e0ba70167034c1991957bf3df20112909e66eb24faa155` |
| fixtures/verify.cjs | `32969c8a59ebe41d8d4b1233272f233ce245817bcaa8448a984be0c3c721e016` |
| fixtures/source-variants.json | `d614d3eba6a0d9f5e20844e500d9c616aace72041d5b0ae4e4b55e2628ea59eb` |
| private/committed-final.log | `4f604ae0f48ab2312668db3069f50fa8b2396d65ed6a92809111f41b0c0f041f` |
| private/working-final.log | `c881d7d29fd638b7bdcc6ad688ecb700d68dd21260027f981c84b35a5bf3e50b` |

See MANIFEST.md for the final report and packet identities. No raw model transcript or operator state is included in this packet.
