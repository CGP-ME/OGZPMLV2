# Independent Astra review — saved-order equity receipts

Reviewer: `/root/astra_backtest_commands`, gpt-6-astra/max, with accepted full alignment and fresh identity reconciliation. Review completed 2026-12-04 under Trey's clean-Astra exception; no Mercury call.

Neutral behavior question: “How does entry receipt and decision-ledger production for a saved broker order fail or cost money in production when the order is reconciled by this candidate?” Source conclusion was frozen before the author results were read.

Base `9c607a2e26a1380e62910ed2781959a66f06bd2e`; candidate `476ff9734bbfe37f0a11e2a24c068d867c174177`; OrderExecutor SHA-256 `f84d60ede68e8c730983dbc5d3c1a5dc70f5ea75c04d98aa00a9a7faa25e3797`.

**Outcome:** no introduced blocker established in the scoped candidate. Existing producers capture equity in the entry plan before persisting context; both candidate entry branches consume that owned value. Available capital remains separate. Candidate source evidence: OrderExecutor:2647, :3793, :4027–4050, :4302–4324. Submission, quantities, fees and capacity policy are unchanged by this diff.

**Evidence reconciliation:** independently checked all 24 comparison and six exact-candidate records against full logs, including quantities, settlement and sizing arithmetic. Two old committed-producer/defective-inherited-consumer failures reproduce; all 28 compatible cases succeed. Exact-candidate cases restore the other 18 modified JS/JSON files to their committed versions. With another fee-bearing entry, equity is $9,999.25, available capital $8,999.25, confirmed size $180 / 18 shares; receipt fraction is 180 / 9999.25. Repeated reconciliation does not apply the settled fill again.

**Review correction resolved:** the initial report's broad “No trading method is replaced or bypassed” wording was qualified. Executor, state and contract methods are actual; pre-order admission and broker transport are explicit fixture collaborators. Reviewer verified the corrected report.

**Limits:** complete fills and synthetic transport, not partial/cancellation races, arbitrary event reordering, an OS restart, full loop, EvalRuleEngine acceptance, journal transport or runtime activation. The field means captured submission-time equity. It is retained by the current ledger path, although not separately declared/validated by the position-sizing schema. No arbitrary malformed legacy context compatibility is claimed. Reviewer performed no writes, probes, provider calls or runtime actions.

Verified artifact hashes:
- Fixture: `ebe37e327992f322f0e54ef43915d2d6954ebab76e6ab6ebf6b05738f3b4da19`.
- Source transport: `1c290116ee797cd423c32c1269378052285620afd8b5d45a29617a248be3b3b3`.
- Results: `15ad864716737799cfd35e5c367a93ef151e89c6069497a97c2abe76d07912a1`.
- Working log: `9449c04b399b6a606bfd62ba77aea9cb268d68f73058c707ae1fc34dd1dae0c1`.
- Candidate log: `8d3a42762564d149936a8fc08fd46ba1c0be029ff7d6ababd908412973504f89`.
- Report: `adf791298d4ac5a4304bd1c9ca9076b6f1435c033d1640e092efdee642496242`.
