# Broker execution evidence repair

Trey approved this route on 2026-11-30: preserve order identity before submission, distinguish acknowledgment from execution, apply actual fills without duplicate accounting, and reconcile the original order before another attempt. Prove actual behavior, independently review, record and push completed logical changes. Runtime activation remains separate.

## Existing ownership and intended changes

- `brokers/AlpacaAdapter.js`, `brokers/KrakenIBrokerAdapter.js`, `kraken_adapter_simple.js`: preserve client references on submission; expose the specific broker order's actual cumulative quantity, price/notional, status and evidence source. Do not infer a fill from the requested quantity or a limit price. Missing or malformed external evidence remains explicit.
- `core/OrderRouter.js`: route evidence reads to the same broker/account as submission, preserving order identity. Broker APIs continue to own their wire formats.
- `core/OrderExecutor.js`: distinguish accepted/pending orders from fills; retain the approved trade context for completion and recovery; consume execution evidence through the existing entry/exit recording path. Resolve pending orders before another dispatch, without interpreting absence from open orders as permission to retry.
- `core/StateManager.js`: use the existing durable state transaction to preserve pending order ownership and applied execution progress. Only confirmed fills change position quantities. Entry increments and exit decrements must retain original strategy, scope and policy.
- `run-empire-v2.js`: connect completion/recovery to the existing startup and monitoring lifecycle; do not add another daemon or independent polling service.
- Existing journal/bridge consumers will retain confirmed execution identity and incremental entry evidence wherever required to keep state and receipts consistent. The journal remains a recorder, without trading authority.

The exact diff must retain the 20 inherited modifications identified in `baseline.json`. Private source copies in `private-baseline/` exist to isolate this work; they are not deliverables.

## Verification obligations

Use actual production methods in the required isolated launcher, with synthetic broker responses only at the HTTP/broker boundary. Observe before/after behavior for acknowledgment without a fill; a confirmed fill whose price differs from the decision price; partial and repeated evidence; terminal cancellation/rejection; lost submission reply and client-reference lookup; persisted recovery; account/symbol/order mismatch; and unavailable evidence. Preserve the original trade/strategy and avoid duplicate order dispatch or accounting. Check recording consumers, not just function return values. No Jest suite is being added.

Paper simulation remains explicitly simulated. Offline proof is not external broker execution proof, and a pushed commit is not a running-process activation.

## Open work kept separate

- Confidence remains an unresolved setup-strength scoring discussion: explain contributions, compare strategies fairly, and implement the intended confidence/confluence/potential-upside ordering only after policy agreement.
- Whole-trade net outcomes, learned direction attribution, and the supported clearance policy for pre-existing financial halts remain recorded in the ownership trace. This repair does not silently decide those policies or clear unrelated halts.

## Primary API references

- Alpaca Trading API: https://docs.alpaca.markets/us/reference/getorderbyorderid-1 and https://docs.alpaca.markets/us/reference/getorderbyclientorderid
- Kraken QueryOrders: https://docs.kraken.com/api-reference/account-data/query-orders-info
- Kraken client-reference recovery: https://docs.kraken.com/api-reference/account-data/get-open-orders and https://docs.kraken.com/api-reference/account-data/get-closed-orders

These define the external fields. Current repository producers and consumers determine how they must be preserved here.
