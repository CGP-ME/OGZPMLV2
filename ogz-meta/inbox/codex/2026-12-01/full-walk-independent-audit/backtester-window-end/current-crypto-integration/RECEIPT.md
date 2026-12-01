# Crypto terminal-close integration

The real production runner executed the same 360 synthetic BTC-USD 15m bars before and after the terminal change, using the explicitly selected `crypto_placeholder` profile (0.50% maker and taker; actual venue costs remain unverified). Both runs were inside the mandatory isolation launcher with exact source restoration and a passive final-state observer. TRAI was disabled only in disposable descriptors.

Before: 49 ordinary recorded closes, one separate terminal diagnostic close, and a mismatch between recorded net (-187.4934689736123) and actual state realized P&L (-190.17913964004967). After: 50 recorded closes including the final long sale. Recorded net (-190.306358983687) matches realized P&L within floating precision; the flat account is 9809.693641016313 from a 10000 starting balance. All entry and exit fees match executed notional times 0.005, including the final sale, and total fees are 106.56098214430658. The changed terminal value includes the executor's actual simulated execution/slippage path; it is not merely a copied old diagnostic value.

All 16 economic fields of the previous 49 closes remain unchanged. The final diagnostic row exactly references its ordinary full close and is marked `includedInTrades: true`. No duplicate trade or fee is counted. The last-candle position has zero holding duration, not a made-up one-minute minimum. `VERIFICATION.json` preserves 65 checks and source/result hashes; all checks passed.

This verifies one synthetic crypto replay with equal assumed rates, not actual exchange charges, real liquidity-side classification, fill realism, multi-asset/native-MTF parity or profitability. No running bot, broker account, provider or real stored state was changed. Independent review is separate.
