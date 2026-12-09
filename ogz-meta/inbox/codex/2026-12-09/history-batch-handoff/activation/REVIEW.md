# Runtime evidence review

Reviewer: `/root/astra_history_handoff_review`, fully aligned Astra at max
reasoning, under Trey's clean-Astra exception. This assessment followed the
separate source review and isolated-evidence review in the parent REVIEW.md.
It examined retained artifacts and collector/observer/verifier implementation;
the reviewer issued no live runtime/provider commands, ran no fixtures or
trading imports, and made no writes.

Conclusion: the retained artifacts support execution of the reviewed handoff in
the restarted paper bot, followed by continuing BTC decisions and delivery to
the dashboard observer. No unresolved mismatch remains in that bounded claim.
This is not whole-bot acceptance or a claim that every strategy is ready.

## Independently checked correspondence

- All 29 artifact-custody entries match their recorded size and hash. The four
  production hashes match source commit
  `51926cf786f4907e470568368e995e6d3241b81e`, review tree
  `342615afdf0ba1cf8dddfdd8cdba4f616d3c772d` and isolated results.
- The retained 854-file manifests differ from the previous activation only in
  those four production files and the changelog. Before, after and final source
  manifests match. Only the bot changes PID, 1909156 to 2004744, with one restart.
  The collector checks its entrypoint, working directory, environment and paper
  profile; new-process logs contain the new batch receipts.
- Boundary records retain the same configuration hashes. Runtime proof reports
  paper mode and liveTrading false; both saved decisions carry its fingerprint
  and canonical config hashes. Environment, dotenv equality and recomputed
  configuration hashes are collector/verifier evidence; the reviewer checked
  their implementation and correspondence without querying live processes.
- Initial hydration completes 15.646 seconds after process start. Seven REST
  publication batches total 2,569 ms; seven cache restorations add 29 ms. Each of
  the seven preserved native observations matches an earlier accepted candle
  by scope, symbol, timeframe, end time and close. Those native receipt times
  fall after the corresponding fetch cutoff and before batch publication.
- Both natural BTC-USD 1m analyses match retained persisted HOLD decisions,
  including their scope and configuration identity. Both readiness cutoffs
  equal the analysis candle-end times. Seven dashboard batch events and two
  readiness events match the raw bot trace fields exactly. Authentication
  succeeded, no dashboard error was recorded, and the served panel hash matches
  the source manifest. This proves local relay delivery, not browser rendering
  or external-hostname behavior.
- Independent before/final state comparison confirms the BTC paper short's
  checked entry/policy fields and remaining quantity are unchanged. All 1,899
  prior closed rows remain equal, with no added closed row. The 3,223 journal
  path/prefix preservation result is collector-only: the initial manifest and
  collector are retained, but complete final journal bodies are unavailable
  for an independent prefix comparison.

## Corrections and limits

The reviewer found a timing ambiguity: the original wording called 2,569 ms the
total batch work, omitting cache restoration. README, changelog, correspondence
JSON and OBS-015 were corrected and reread. REST publication is 2,569 ms; all
14 recorded applications total 2,598 ms. Neither is total startup/network time.

This window covers one crypto symbol, seven hydrated frames and two subsequent
1m analyses. Stock-session startup latency remains unobserved. Subsequent 1m
SmartMoneySweep analyses report 780/1,950 qualifying candles. The hydration event
also reports 312/390 on 5m and profile_count_unavailable on 1d. These are visible
readiness limits, not newly established defects or repaired behavior.

Captured stderr contains history-shortage notices and one untimestamped
StateManager dashboard closure. The new process records its connection and
subsequent delivery is independently corroborated. No named TypeError,
ReferenceError, SyntaxError or RangeError appears in that captured stderr;
universal error freedom is not established.
