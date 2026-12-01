# Final frontend source identity receipt

Source capture: 2026-12-01T17:00:32.007977+00:00

Branch: `codex/archive-legacy-env`
Captured HEAD: `bfab762041ce4545be30c82a61779e7e82390a89`
HEAD tree: `7f63f3723d2ac3682e9d835e34b5b030995208e0`
SHA-256 of full `git ls-files --stage -z`: `6bf99a9843d46421906f986918b8393b76c2ce1639132ed3c15dc30348a20045`

Staged paths: 0. Tracked modified paths: 20. Normal untracked status entries: 3029. These are Git status entries, not a recursive file count.

The 202 final source pins include initial candidates plus newly followed current-source owners. No pinned source differs from its first inventory or any recorded read hash. Inclusion in the manifest does not prove full inspection; COVERAGE.md is authoritative about depth. No private state/journal/bank or public account/proof dataset contents were included.

Initial alignment HEAD was `2ceedbb48fc375e7a2e26d17b847ba2e97c908a6`; observation HEAD also advanced through `eb4fbb57c5fa172abe3fba7f5f6afbce98f3fceb`. The current HEAD above came from shared-workspace changes outside this subagent. This agent did not stage, commit, push or change branch. The alignment receipt separately discloses the early write-tree call; there was no further write-tree after the explicit prohibition.

## Inherited tracked modifications

- ` M CHANGELOG.md`
- ` M config/internals.json`
- ` M config/settings.json`
- ` M core/ExitContractManager.js`
- ` M core/OrderExecutor.js`
- ` M core/StateManager.js`
- ` M core/StrategyOrchestrator.js`
- ` M core/TradingLoop.js`
- ` M core/dto/DecisionLedgerSchema.js`
- ` M foundation/ConfigLoader.js`
- ` M modules/DonchianBreakout.js`
- ` M modules/EMATrendRetest.js`
- ` M modules/PropSafeEMAPullback.js`
- ` M modules/RSI2MeanReversion.js`
- ` M modules/TimeSeriesMomentum.js`
- ` M ogzprime-ssl-server.js`
- ` M test/mercury-astra-challenger.test.js`
- ` M test/session-router-fail-safe.test.js`
- ` M test/trade-replay-capture-contract.test.js`
- ` M trai_brain/mercury-bridge/react-loop.js`

## Dirty or untracked source used by this topic

| Path | Working SHA-256 | HEAD SHA-256 |
| --- | --- | --- |
| config/internals.json | a459c02d7f5143e6b0c91c997d531636eb12ed1d666d8b9873682b6ea06f093b | 148df74689b176cbed305b0df06c884c02900c9ca1c4fe0c31c1a04df66714b7 |
| config/settings.json | f70e40496f72489bf17d832123cb193a39dedc2977558cf9b39adb890fd25cae | 4fab3c38d6efa2df84a3eb1ad2e1dd42da16ab2c727a46251aa0b97c5b18c0cf |
| core/OrderExecutor.js | 599cc7a3badbff5c700a2be649cd1ae52b28f9119da579582326b70ff38a7e4b | f6bae8e02cde1e0a68cea5385c99ecdff9fef5fefd202206f63a0753cbc03804 |
| core/StateManager.js | 94d1c878d1f1dc1e72f4474b344428faf405ac130aa88bb2022818b485a1fd28 | 6c57f51239a6d8a79131faf0c30a4927d9d764a0d465898ec2143dcdc407daff |
| core/TradingLoop.js | b22380af3e28e1085a9dd490bed9fd6f201b46adb778408e2b312f806e98d200 | 476b5cc1070e976fbffeab41345f6395652e5cc5e625c3c6b755097145dd84ff |
| foundation/ConfigLoader.js | 254a1b9ec86ece1032282cf27df7ce97bca2a2db000810cd6550f88a9d35fb8b | eb21c93899d74fdd874a06fcf42175b4451f67b5d0c7ad9e25d9816335cfb869 |
| ogzprime-ssl-server.js | 0589e47ab9239a90e396a0764794ff1590e33ab6dbbbe146ebaacf7083874159 | 17db39d7768c517bcabc66a88c2375994824f5ea9c84e870dc1ff12bc9e62bd2 |
| public/settings.html | 151c2d767051c48bfdfdb4e76b5b99d7ee08b94108d1872e0c3ee2f85b44bf7c | Untracked; no HEAD blob |

The untracked settings layout belongs to the inherited workspace, not this research implementation. Research-owned outputs are confined to this frontend folder. Production-source findings involving dirty files describe the working bytes above; they do not establish committed or running behavior.

## Mechanical review

A file/line-bound check resolves explicit source citations in REPORT.md and ARCHITECTURE.md. It does not validate the meaning of a citation. Focused semantic review checked the relay, checkout, equity, state-frame separation, partial-close consumer and tier/provisioning boundaries against their current source. No production tests or imports were added.
