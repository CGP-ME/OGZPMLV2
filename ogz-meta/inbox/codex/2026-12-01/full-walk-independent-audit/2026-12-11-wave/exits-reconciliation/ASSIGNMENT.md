# Position management through reconciliation

Research begins only after the parent verifies alignment and explicitly releases this assignment. Discover the current path yourself; do not read the collection's earlier findings or another lane's answers before freezing your own report.

Trace the complete lifecycle from an owned position through each strategy's management and exit decisions, all execution/fill events, final accounting and broker reconciliation. Cover active, optional, alternate and orphaned paths, identifying their actual callers and configuration.

Include strategy ownership and selectable exit methods; stops/targets; partial profit-taking; break-even and trailing behavior; manual flattening; competing/repeated exit requests; partial/rejected/unknown fills; interrupted exits; retry/cancellation ownership; positions and reservations; all entry/exit fees and realized outcomes; persistence and recovery; broker/local mismatches; symbol-specific halts and clearance; account/mode identity; stock/crypto wind-down, flattening, reconciliation and transition. Follow crash and intentional-stop handling only where necessary to establish who can manage existing exposure; do not turn this into another boot/configuration audit.

Establish how a position's strategy, direction, quantities, marks and economics remain associated across asynchronous events and restart. Trace journal, completed-position, learning, TRAI and dashboard consumers far enough to determine whether they receive the same facts and whether unsupported or failed actions are visibly distinguishable from success. Multiple partial fills must be evaluated as a full lifecycle, not merely by inspecting one final row.

Do not impose a universal exit method, profitability setting, new halt controller or automatic broker action. Customer-selectable strategy policy is distinct from the mechanics that execute it. Where user intent is unresolved, state the actual policy question rather than selecting an answer. Source reachability, isolated behavior and real broker/runtime proof are separate.

Write only this lane's `REPORT.md`, `ARCHITECTURE.md`, `COVERAGE.md`, `SOURCE-MANIFEST.json`, synthetic `fixtures/` and `receipts/`. Use selective isolated production-method diagnostics, identifying mocked boundaries and limitations. Every finding needs current source identity, a reachable producer/consumer path, consequence, contrary evidence and required acceptance proof. Freeze the first report and notify the parent before comparison or implementation discussion.
