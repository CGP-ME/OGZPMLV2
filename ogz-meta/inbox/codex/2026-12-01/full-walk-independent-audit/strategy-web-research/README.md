# Strategy amendments and candidate research

Trey requested public-web research into possible strategy additions and improvements, including higher-timeframe confirmation for each existing strategy. The two independently prepared packets are now frozen. They support choosing specific experiments; they do not establish profitable changes or authorize implementation.

| Research packet | Coverage | Start here |
| --- | --- | --- |
| Higher-timeframe amendments | All 16 registered strategies, their existing confirmation paths, entry/exit distinctions, causal data requirements and competing explanations | [Recommendations](htf-amendments/RECOMMENDATIONS.md), [per-strategy matrix](htf-amendments/STRATEGY-MATRIX.md), [replay requirements](htf-amendments/REPLAY-REQUIREMENTS.md) |
| Candidate mechanisms | Seven potential amendments/additions, overlap with existing registrations, data/execution requirements, costs and policy conflicts | [Candidate comparison](candidates/REPORT.md), [primary sources and access limits](candidates/SOURCE-LOG.md) |
| Earlier entry/exit research | 44 historical documents collected separately, with original dates, classifications and corrections | [Historical collection](../entry-exit-research/README.md) |

The central conclusion is to compare precisely defined changes to existing strategies before adopting more mechanisms. Higher-timeframe confirmation means different things for a trend continuation, a short-lived reversal and a session-opening setup. Requiring every slower frame to agree can add delay or exclude the move being sought. The reviewed literature does not establish one universal gate for OGZ.

The HTF investigator recommends trend/pullback families as a clear first **confirmation experiment**. The candidate investigator prioritizes relative opening-volume selection for existing stock ORB as a first **additional-information experiment**, followed by cost/liquidity attribution in RSI/RSI2. These address different interventions and are not competing profitability results. Keep an entry-filter comparison separate from exit or sizing changes so its effect can be attributed.

The current-source map matters before any experiment: all 16 registered strategies have the generic confluence booster disabled individually, despite enabled master switches. The separate strategy-MTF path still annotates EMA crossover and can change MADynamicSR, RSI and OGZTPO ranking. RSI's required SMA gate defaults to the trading frame. Raw contract-confidence admission occurs before the separate strategy-MTF adjustment, so a later bonus cannot restore a previously rejected candidate. These are pinned working-source/configuration facts, not a fresh runtime census or an instruction to turn on a switch.

The seven candidate comparisons retain meaningful differences:

- Relative opening volume may supply information absent from the inspected ORB entry, but the paper's direct stop-entry method differs from OGZ's FVG/limit intent.
- Liquidity and turnover deserve measurement in current RSI/RSI2 trades before inventing another filter or cooldown.
- Volatility management for existing trend strategies has contrary out-of-sample evidence and needs comparison with the existing sizing owner.
- Cross-sectional ranking differs from an asset's own momentum, but universe, holding-period and wind-down assumptions need separate feasibility work.
- Pairs and crypto carry need coupled execution, costs and explicit ownership/policy decisions; they are deferred as immediate additions.
- Direct last-half-hour ETF entries conflict with the present equity wind-down requirement.

Parent checks confirmed selected leading-source passages: the author ORB paper's same-opening-window relative volume; reversal research's transaction-cost/universe qualifications; counterevidence to universal volatility scaling; and official HTF documentation's distinction between historical and available confirmed data. The original researchers disclose selected-section or abstract access, failed URLs and version differences. Neither packet is an exhaustive literature review or independent replication. [ORB author paper](https://concretumgroup.com/wp-content/uploads/2026/02/A-Profitable-Day-Trading-Strategy-For-The-U.S.-Equity-Market.pdf), [reversal author manuscript](https://pure.eur.nl/ws/files/47020617/AnotherLook_2011.pdf), [volatility-management counterevidence](https://www.lehigh.edu/~xuy219/research/COWY.pdf), [official HTF timing reference](https://www.tradingview.com/pine-script-docs/concepts/other-timeframes-and-data/#avoiding-repainting).

The parent read both complete conclusions and source/access logs, the full HTF matrix/replay requirements, read receipts and final ordering addition; checked selected current producer/consumer and configuration paths; and independently verified all 58 HTF source pins, seven candidate source pins and 11 manifest-listed frozen artifacts. Prior own-source research was reused with disclosure. These are already aligned returning researchers, not fresh blind replicas. They did not read one another's new proposals before freezing them. [Alignment verification](ALIGNMENT-VERIFICATION.json) and [parent verification](PARENT-VERIFICATION.json) preserve the method and limits.

No feature-on/off OGZ replay, new strategy implementation, threshold selection or profitability measurement was performed. Closed broker-native data, correct historical availability, exact entry/fill/exit behavior, costs, chronological held-out comparison and combined-strategy effects remain prerequisites to meaningful adoption evidence. The separately delivered trial-label repair does not finish that replay work. No trading configuration or runtime process was changed by this research. Original frozen reports remain untouched, with final file identities in [the delivery manifest](DELIVERY-MANIFEST.json).
