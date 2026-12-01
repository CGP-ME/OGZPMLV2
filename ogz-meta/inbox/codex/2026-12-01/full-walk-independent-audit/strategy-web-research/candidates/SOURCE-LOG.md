# Primary-source and inspection log

Research date: **2026-12-01 UTC**. Investigator: `pine_complete_a`. Parent accepted the existing alignment refresh before release. This log records primary materials actually used and the scope of inspection; it does not claim complete-paper reading. No paid Parallel service, repository-aware model/provider call or proprietary query was used. Searches contained only public author names, paper titles and generic mechanisms. Search results included secondary sites, which were not used as evidence.

## Primary material supporting the report

| ID | Direct source and version | Material actually inspected; use and limit |
| --- | --- | --- |
| P1 | Zarattini, Barbon, Aziz, [A Profitable Day Trading Strategy for the U.S. Equity Market](https://concretumgroup.com/wp-content/uploads/2026/02/A-Profitable-Day-Trading-Strategy-For-The-U.S.-Equity-Market.pdf). PDF title page says first version 2024-02-16; current author-site path contains 2026/02. | Title/abstract; relative-volume and strategy sections 3–4; selected timeframe and concluding text. Browser PDF text lines 0–21, 261–343 and selected later matches. Do not treat the hosting path as a verified paper revision date. Author affiliations inspected. A full-text search for `slippage` returned no match; that is not proof that all execution assumptions were audited. |
| P2 | De Groot, Huij, Zhou, [Another Look at Trading Costs and Short-Term Reversal Profits](https://pure.eur.nl/ws/files/47020617/AnotherLook_2011.pdf). July 2011 author manuscript associated with the 2012 journal article. | Abstract/search extract; cost discussion around PDF pp. 10–11; selected turnover/retention, weekly rebalancing and conclusion passages, pp. 16–28. Empirical portfolio construction is not an RSI study. Historical modeled costs are not current broker costs. |
| P3 | Moskowitz, Ooi, Pedersen, [Time Series Momentum](https://research-api.cbs.dk/ws/portalfiles/portal/58851003/time_series_momentum_lasse_heje.pdf), final published version, JFE 104 (2012), 228–250. | Institution cover, abstract/introduction, selected horizon results and section 4.1. PDF text lines 21–93, 759–844 among returned matches. Supports distinguishing own-asset from peer momentum and the original instruments/horizons. No return forecast transferred to OGZ. |
| P4 | Moreira, Muir, [Volatility-Managed Portfolios](https://amoreira2.github.io/alan-moreira.github.io/VolPortfolios_published.pdf), author-hosted published 2017 article. | Opening material/search extracts and transaction-cost discussion/table IV, PDF pp. 12–14. Factor-portfolio evidence; no claim of full replication or intraday applicability. |
| P5 | Cederburg, O'Doherty, Wang, Yan, [On the Performance of Volatility-Managed Portfolios](https://www.lehigh.edu/~xuy219/research/COWY.pdf), JFE 138 (2020), 95–117. | Abstract, introduction and construction, PDF pp. 0–3; search excerpts from conclusion. Direct and implementable out-of-sample comparisons qualify P4. |
| P6 | Jegadeesh, Titman, [Returns to Buying Winners and Selling Losers](https://doi.org/10.1111/j.1540-6261.1993.tb04702.x), Journal of Finance 48 (1993), 65–91. | Publisher-hosted search result/abstract and publication metadata, not full article. Only the stock relative-strength mechanism and multi-month horizon are used. |
| P7a | Liu, Tsyvinski, Wu, [Common Risk Factors in Cryptocurrency](https://cowles.yale.edu/sites/default/files/2022-10/LiuTsyvinskiWu2019%20COMMON%20RISK%20FACTORS.pdf), **2019-04-15 working paper**. | Title/abstract; selected introduction, data and weekly momentum passages, including section 3.2 and shorting discussion. The source also distinguishes successful from insignificant horizons. No historical return figures are adopted. |
| P7b | Same authors, [2022 published version's abstract](https://onlinelibrary.wiley.com/doi/abs/10.1111/jofi.13119), Journal of Finance 77(2), 1133–1177, first published 2022-02-11. | Publisher metadata, abstract and supporting-material listing only. Version difference is material: final abstract describes ten characteristics; 2019 abstract describes nine. No claim that methods or results are identical. Replication ZIP was not downloaded or executed. |
| P8 | Gatev, Goetzmann, Rouwenhorst, [Pairs Trading: Performance of a Relative Value Arbitrage Rule](https://depot.som.yale.edu/icf/papers/fileuploads/2573/original/08-03.pdf), Yale author copy, February 2006 version. | Cover/abstract/introduction, selected entry/next-day execution and excess-turnover passages (PDF pp. 5, 15–19). Daily stock evidence, not current intraday/crypto proof. Yale cover numbering is retained; not presented as the 1999 NBER version. |
| P9 | Schmeling, Schrimpf, Todorov, [Crypto Carry](https://www.bis.org/publications/working-paper-1087-crypto-carry), BIS Working Paper 1087, 2023-04-04. | Official focus/contribution/findings/abstract, browser lines 510–560. Full 54-page paper was not read. Margin/liquidation qualification is explicit in the abstract. |
| P10 | [Kraken Linear Multi-Collateral Derivatives Contract Specifications](https://support.kraken.com/articles/4844359082772-linear-multi-collateral-derivatives-contract-specifications), displayed update 2026-11-13. | Introductory product, perpetual funding and margin sections, browser lines 17–40; some instrument rows were also returned. Used for contract mechanism only. Does not establish the operator's eligibility, account capabilities or costs. No API called. |
| P11 | Gao, Han, Li, Zhou, [Market Intraday Momentum](https://profiles.wustl.edu/en/publications/market-intraday-momentum/), JFE 129(2), 394–414, August 2018. | Author-institution publication record and abstract, browser lines 8–30. Exact return timing is important. Full article and trading-cost details were not read. |
| P12 | Bailey, Borwein, López de Prado, Zhu, [The Probability of Backtest Overfitting](https://www.davidhbailey.com/dhbpapers/backtest-prob.pdf), revised author manuscript 2015-02-27. | Title/abstract opening and holdout/multiple-trial discussion, PDF pp. 5–7. Used to justify retaining trial history and qualifying holdout evidence; no PBO or significance calculation performed. Not represented as the later journal edition. |

[Concretum's author publication index](https://concretumgroup.com/papers/) was used to locate P1. Other titles on that page were incidentally exposed, including newer trend/crypto/volatility papers, but their advertised results are not relied upon. The candidate survey is not exhaustive.

## Access failures and read limits

- P1's [SSRN landing page](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4729284) returned HTTP 403. The author-hosted PDF was accessible.
- The NYU-hosted `TimeSeriesMomentum.pdf` timed out. The CBS final published version was accessible and used.
- NBER's cryptocurrency PDF `w25882` and pairs landing page `w7032` returned HTTP 403. Yale author copies were used with explicit dates.
- The pairs publisher DOI redirected to an inaccessible OUP page. The February 2006 author version supplies the cited mechanism.
- The eScholarship backtest-overfitting record returned a JavaScript/bot-verification page. The author's February 2015 manuscript was accessible.
- The old BIS `publ/work1087.pdf` address redirected to the publication page; the report uses that page's abstract, not an assumed PDF read.
- One combined tool response containing source search output and several long web results was truncated. Subsequent targeted opens/finds recovered the **selected primary passages used in the report**. No full recovery of every incidental search hit or complete-paper reading is claimed.
- Browser extracted text, selected passages and version metadata were inspected; local byte hashes of external PDFs were not captured. URLs and retrieval date identify web sources, not immutable remote-file identities.

## Generic searches issued

The following are the exact query strings retained from this research. None contains repository source, private strategy parameters, runtime information or credentials.

1. `Moskowitz Ooi Pedersen Time series momentum 2012 paper pdf AQR`
2. `Moreira Muir Volatility Managed Portfolios 2017 original paper`
3. `de Groot Huij Zhou Another look at trading costs short term reversal profits 2012 paper`
4. `Gao Han Li Zhou Market Intraday Momentum 2018 original paper`
5. `Zarattini Aziz Barbon 2024 opening range breakout stocks in play paper SSRN`
6. `Liu Tsyvinski Wu Common Risk Factors in Cryptocurrency 2022 NBER`
7. `Gatev Goetzmann Rouwenhorst Pairs trading performance relative value arbitrage rule NBER`
8. `site.bis.org Crypto carry working paper 1087`
9. `Cederburg O'Doherty Wang Yan 2020 On the performance of volatility-managed portfolios author pdf`
10. `Gao Han Li Zhou Market Intraday Momentum 2018 paper pdf author`
11. `Bailey Borwein Lopez de Prado Zhu probability backtest overfitting original paper pdf`
12. `"Common Risk Factors in Cryptocurrency" Liu Tsyvinski Wu pdf site:yale.edu`
13. `"Market intraday momentum" "pdf" site:zhoufinance.com`
14. `"probability of backtest overfitting" site:davidhbailey.com`
15. `"Returns to Buying Winners and Selling Losers" Jegadeesh Titman pdf author`
16. `Gatev Goetzmann Rouwenhorst pairs trading 2006 pdf site:yale.edu`
17. `site.kraken.com funding rate perpetual futures risk official`

## Local source inspection

`SOURCE-READS.jsonl` records the actual numbered reads, whole-file line counts, SHA-256 identities and timestamps. Full reads: `TimeSeriesMomentum.js`, `RSI2MeanReversion.js`, `DonchianBreakout.js`. Partial reads: strategy registrations/toggles and selected evaluation blocks in `StrategyOrchestrator.js`; ORB configuration/entry blocks; first 100 lines of `OgzTpoIntegration.js`. The report does not claim all dependencies were read.

Additional discovery was confined to these commands:

```text
rg -n 'register|new [A-Z]|require\(.*/modules' core/StrategyOrchestrator.js
git ls-files 'modules/*.js'
rg -n 'volume|relative|rvol|opening|entry|evaluate|candidate|rank|spread' modules/OpeningRangeBreakout.js modules/DonchianBreakout.js modules/NoWickImbalance.js
rg -n 'spread|liquid|relativeVolume|relVolume|turnover|rank|volume|htf|HTF' core/StrategyOrchestrator.js modules/RSI2MeanReversion.js modules/TimeSeriesMomentum.js modules/OpeningRangeBreakout.js
git -c core.fsmonitor=false status --short --branch --untracked-files=no
```

Searches inspect each explicitly named source file, including lines not printed as matches. `NoWickImbalance.js` was searched but not read completely. Tracked module inventory returned 14 paths; a path's presence is not proof of registration. No broad JSON, state, journal, learned-bank, PM2, credential or untracked-content inventory was performed for this research. Previously disclosed Pine-research exposures remain historical disclosures; they are not used as new strategy-performance evidence.

The existing branch and inherited dirty work were preserved. Parent-owned changes to `public/command-center.html`, `tools/matrix-sweep.js` and `tools/strategy-lab.js` were not inspected or altered. No duplicate alignment packet was written. Only this assigned `candidates/` directory was written. No post-freeze peer material was read before the independent conclusion.
