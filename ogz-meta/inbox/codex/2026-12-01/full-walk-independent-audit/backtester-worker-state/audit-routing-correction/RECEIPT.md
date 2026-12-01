# Worker fatal-audit routing correction

The proposed unique worker directories exposed a preexisting audit consumer that silently substituted the shared repository path whenever a configured data directory was outside the repository. The first independent review correctly withheld a clean verdict. Its finding and full packet remain unchanged.

The existing audit-path resolver already supports explicit external directories. Its setDataDir caller now carries that existing choice only when the loaded snapshot is both backtest mode and backed by a validated run descriptor. Ordinary startup retains its existing containment behavior. No new trading setting, execution path, throw or alternate default is introduced.

Four real single-backtest CLI children ran inside mandatory isolation: two simultaneous children before and two after the routing correction, with the same external output directory. Every child reached the actual Alpaca constructor and failed on a deliberately omitted synthetic API-secret value; no provider was called. Before, two fatal records were appended to a synthetic shared operator audit. After, that sentinel stayed byte-identical and each unique external worker directory contained its own one-line mainFatal receipt with a distinct configuration identity. Own descriptors were removed. The fixture restores all 290 pinned files and records every output.

This author reproduction adapts the now-frozen reviewer's external-directory fixture, with that reuse disclosed. It is author integration evidence, not another independent review. The comparison resets only the synthetic shared audit inside the sandbox between phases; no host state is touched. A first saved-evidence assertion expected the environment-variable name in the error; the actual producer says apiSecret. The failed assertion and correction are recorded separately, without another native execution.

The original successful four-launcher integration remains separate. This correction does not establish live audit delivery under disk/permission failure, every optional writer, or profitability. Independent follow-up review remains required before delivery.
