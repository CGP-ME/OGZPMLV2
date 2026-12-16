2026-12-16 continuation correction to [the v3 review](README.md).

The v3 order-worker cancellation counterexample and its matched paper-mode control are valid method-level receipts. The report's assertion that an ordinary scheduled 15:55 candle reaches that order queue was incomplete: the later full runner pass found `run-empire-v2.js:3268–3275` returns on `getEntryBlockStatus()` before TradingLoop receives that candle. `core/SessionRouter.js:729–741` reports a block for all wind-down phases. Moving the fixture order's creation before cutoff did not address this separate upstream gate.

Consequently, the focused v3 method receipt by itself does **not** establish the report's ordinary scheduled-wind-down interleaving. Preserve the receipt, but do not cite it as end-to-end scheduled production proof. The v4 order-queue correction passes the independent direct-order-worker probe; the current review continues into the real runner gate, which can prevent **all** resting paper LIMIT candle settlement during the soft/warn wind-down interval. That caller behavior will receive its own exact-source receipt and conclusion under `../final-v4/`.

No source was edited for this correction. The original report and logs are retained to make the change in confidence and reachability explicit.


Delivery archive note: complete large source pins and logs are retained losslessly as `.gz` files. Original names, sizes and SHA256 values in this report describe the decompressed bytes. Before reproducing a historical command, decompress its named JSON fixture back to that original path; the isolation launcher itself does not accept `.gz` fixture arguments. The parent entry packet records the archive manifest.
