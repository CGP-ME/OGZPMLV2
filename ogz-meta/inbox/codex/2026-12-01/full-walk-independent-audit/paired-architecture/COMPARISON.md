# First round versus two fresh architecture investigations

The paired experiment found substantial agreement about the implementation, one newly established reachability correction to an earlier finding, and differences in coverage and policy interpretation. It did not establish a direct A-versus-B contradiction about the same executed behavior on the same source. Neither matching answers nor the larger number of findings establishes correctness.

Both originals were frozen before this comparison. No findings were supplied to either investigator for discovery, and neither was asked to revise its answer to match another. The parent compared the original seven topic reports with each new submission and compared A with B. All examined source identities still match; changing research-only HEADs do not explain the differences.

## Evidence and method

| Submission | Actual recorded implementation coverage | Map | Preserved component evidence |
|---|---|---|---|
| A | 115 files: 43 complete, 72 partial; 33,278 unique lines | 50 nodes, 75 edges | Two actual-method experiments: learned-bank read and harvested-pack mismatch |
| B | 95 files: 28 complete, 67 partial; 25,768 unique lines | 58 nodes, 86 edges | One failed fixture version retained; corrected version records four component observations, with disclosed stubs |
| First seven topic reports | 197 source identities; coverage and prior qualifications preserved separately | Topic-specific maps | Original fixtures and parent reviews remain authoritative about their own limits |

The pair examined 78 common implementation files, 37 additional A-only files and 17 B-only files: 132 distinct files. Thirty-one pair files were outside the first seven reports' source-identity set. That is additional coverage, not 31 additional defects. Inventory, read coverage, findings, executed observations and correctness are separate counts. The original 96 first-round finding headings are attributed claims, not 96 independent confirmed defects.

The parent verified A's 35 frozen artifacts and B's 33, all 537 graph source anchors against their recorded read ranges, current examined hashes, and the first-round identities. There is no examined-source drift or cross-report hash conflict. This is an integrity check, not an independent reread or proof of every mapped edge. See [PARENT-VALIDATION.json](PARENT-VALIDATION.json), [PARENT-REVIEW.md](PARENT-REVIEW.md), [FIRST-ROUND-CLAIMS.json](FIRST-ROUND-CLAIMS.json), [FIRST-ROUND-COVERAGE.json](FIRST-ROUND-COVERAGE.json) and [CLAIM-CROSSWALK.json](CLAIM-CROSSWALK.json).

The experiment was independent of peer answers, but not perfectly blind. Both received app-supplied historical context and technical statements inside mandatory operating documents. A accidentally saw old review-question snippets and read 37 excluded inventory paths for metadata. B accidentally hash/regex-scanned 20 generated JSON inputs. The parent checked retained metadata and B's zero retained content matches without reopening the excluded inputs. Those scope errors are disclosed in the originals and reduce the strength of any blanket method-compliance claim; they are not hidden by successful checks.

## Discrepancies and qualifications

### 1. An earlier visible-button claim is wrong for the named page

First-round EX01 says the served legacy dashboard displays clickable Close 50% / Close All controls. A's architecture line 83 says the manager is hidden. These refer to the same file and source version, so this is a real contradiction about reachability.

Current source resolves it: [CSS](/opt/ogzprime/OGZPMLV2/public/unified-dashboard.html:1824) hides the manager with `!important`, and its [container](/opt/ogzprime/OGZPMLV2/public/unified-dashboard.html:2850) also has inline hidden styling. The buttons remain in the [DOM](/opt/ogzprime/OGZPMLV2/public/unified-dashboard.html:2906); their [handler](/opt/ogzprime/OGZPMLV2/public/js/operator/trade-manager.js:62) still emits unsupported actions. A synthetic DOM callback does not establish that a user can see or click that control in the delivered page.

**Disposition:** preserve the handler mismatch as dormant code, withdraw EX01's demonstrated visible-button premise, and narrow the earlier parent review at exits/PARENT-REVIEW.md:20 accordingly. That parent review did not catch the hidden container. This correction does not dismiss the separate current command-palette pause/resume defect or B13's different customer-control-panel page.

### 2. The public proof writer exists

The original Exits report's publisher-absence statement conflicted with Accounting AC16. The first parent review already corrected that before this pair. A F14 and B's architecture line 111 independently locate the executable writer at [ogz-meta/claudito-logger.js](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:599).

**Disposition:** the earlier absence claim remains rejected. A independently corroborates the missing account/mode scope in the optional publication projection. B establishes writer presence and its gate, not every accounting defect. Publication is disabled in the examined settings; no public output was validated or published.

### 3. Sizing agreement does not settle the policy

A F04 and B B05 agree about the 1% base, confidence/confluence scaling, 5%-of-available ceiling, 7.5%-of-equity cap and 25% aggregate constraint. The parent rechecked the [calculation](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:3287). First-round S01 established the lower ceiling and explicitly withdrew the claim that a 1% base alone proves a violation.

Trey then asked whether an outside DeepSeek opinion was needed or the answer was already available. A direct authority recheck resolves part of this: his own [Part A words at line 52](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md:52) say **“Up to like 5% of the account”**; his later [line 94](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md:94) says **“make boosted like 7.5 and 25.”** His dynamic-entry example is at line 34. This authority is available without relying on Part B's interpretation. Smaller normal allocations are not inherently violations; that portion does not need a new decision or outside opinion.

A says clipping at an allowed smaller per-trade cap is not independently a defect. B emphasizes that the lower ceiling prevents a 7.5% allocation on a flat account. Both statements can be true. Both reports overreach when a normal allocation below 5% becomes evidence of a policy violation. The exact boost qualification and the intended interaction of normal and boosted caps remain unestablished by this evidence; they should first be traced against existing approvals, not invented by another model.

**Disposition:** accept the mechanical calculation and cap interaction; reject the fixed-5%-normal premise. Retain only the narrower boost/cap question. Do not count two opinions as authorization to raise caps, invent a curve, or force every trade to exactly 5%. This is a difference in judgment plus a repeated interpretation error, not opposite source behavior. No DeepSeek call is needed to resolve the quoted upper-bound rule or the hidden-panel fact.

### 4. TRAI's map must not imply that its stored category knowledge reaches the prompt

B's architecture line 89 says core can retrieve semantic/static context. First-round T12 traced a narrower result: the prompt includes a category name and journal memory, but not the loaded category body. The parent rechecked [core/trai_core.js:426](/opt/ogzprime/OGZPMLV2/core/trai_core.js:426): memory lines and a category label enter the prompt before direct generation.

**Disposition:** qualify B's broad phrase. It does not overturn T12 or establish functioning semantic retrieval of static category content. A's more limited description of conversation memory and a named but uncalled tool dispatcher is compatible. Both maps' bot/relay split also does not overturn T01's separate broken bot-chat caller. Engineering Mercury RAG is a different system.

### 5. Different guarantees and synthetic numbers are not contradictions

- Both maps describe same-asset reservations and pending-capital accounting. First D22/S06 concerns the separate global maximum-position count after submission returns. Correct reserved dollars do not prove that count is correct.
- Both map normal broker intent/fill reconciliation. That does not clear the separate conditional webhook acknowledgement, price or account-owner findings in S08/S09/AC12/EX06/EX07.
- First AC05 used actual StateManager behavior and an example ending at 10,079 state balance while its headline stayed 10,000. B02 uses a disclosed fake state-close result of +10 while exercising the actual report runner. A F06 is static. They corroborate the omitted terminal-close projection; their different numbers are not conflicting measurements of one experiment.
- First D02 originally called ties registration order. The parent already qualified that to existing candidate order, which can include prior sorting. Both new reports support the latter. None establishes the required confluence/upside tie-break.
- A's native-frame and indicator-interface map does not refute first D05–D10/D19 numerical/history findings. B's scoped-bank description does not refute L1/L4's different feature/authorization questions.

## What the two new investigators found in common

| Behavior | A | B | Earlier evidence and comparison |
|---|---|---|---|
| Backtest persistence disabled but learned input still read | F01, actual ConfigLoader and UPM | B01, actual UPM with fixture config | L3/T06 independently corroborated at the read boundary; presence of a real operator bank remains unobserved |
| Equal-score winner chosen by candidate order | F03 | B06 | D02 corroborated; upside/confluence policy still needs definition |
| Current sizing calculation and limits | F04 | B05 | S01/D17 mechanical agreement; policy qualification above |
| PID APIs not connected to active outcomes/sizing | F05 | B07 | D17/L8 corroborated within captured caller searches |
| Window-end closes outside headline recorder totals | F06 | B02, bounded runner observation | AC05 corroborated; window-end rows exist separately |
| Browser CSV analysis lacks production-run submission | F07 | B10, actual parser observation | Extends the topic reports' coverage; B also demonstrates OHLC rows being called zero-PnL trades |
| No established surviving crash-flatten owner | F09 | B04 | AC15/EX09/R01 corroborated as a source/authority gap; no real crash or account checked |
| Provider-backed HTTP outside dashboard session boundary | F10 | B09 | T02 corroborated; A also traces caller token budget, related to part of T03; public exposure/cost remains conditional |
| Starter tier missing, seven-day versus month offer | F11/F12 | B11 | Independently matches the earlier parent customer-path inspection; not a new defect count merely because two agents repeat it |
| Success/fulfillment claims lack an evidenced handoff | F13 | B12 | Same parent customer-path boundary; external fulfillment remains unknown |
| Pine exists but is not automatically installed in the active strategy registry | F08 | Architecture:97 | A promotes a specific finding; B supplies compatible mapping, not an independent execution test |

They also independently map the four-process topology, two canonical configuration owners, native symbol/frame input, strategy-owned exits, per-asset occupancy, scoped journal/replay, separate bot/relay TRAI paths, and owner-confirmed settings/stop edits. These implemented controls are not erased by the findings. Source topology is not live acceptance.

## Complementary coverage

| Topic | Additional evidence | What it does not establish |
|---|---|---|
| Harvested-pack dimensions | A F02 executes the actual producer and consumer: one generated pattern loads, zero match, multiplier 1. Agrees with L6/T08. | B's map of the pack does not recheck this contract; no actual trade effect or model call |
| Optional public-proof account scope | A F14 agrees with AC16; B maps writer and publication gate | No current mispublished account or approval to publish |
| Crypto typed fee profile | A F15 traces both current definitions as stock-only and the class rejection | No approved crypto fee schedule; refusing unsupported input is preferable to invented fees |
| Current pause/resume transport | B03 captures zero forwarded pause/resume messages and a forwarded settings control using the actual relay callback. Agrees with R10. | A's working settings/stop routes do not certify generic commands; no full browser-to-bot rehearsal |
| Pattern exit model | B08 traces start/stop tracking but no evaluateExit caller, related to L8's optional-path limits | Not proof all strategy exits are broken; wiring evaluation would grant new behavior |
| CSV result truth | B10 observes two OHLCV rows become two zero-PnL losing trades; A F07 establishes the broader missing-run path | Not a whole backtest or a ban on legitimate recorded-trade imports |
| Customer emergency-stop page | B13 finds a separate legacy page that only logs a positions-closed assertion | Not the hidden trade-manager panel corrected above, and not the owner-confirmed current stop editor |
| Docker entry point | B14 finds an absent launcher. The parent also checked Dockerfile:44, which attempts chmod on that missing file before CMD. | Source-supported build obstacle; no image build, deployment failure, or current live outage was observed |

## What remains from the first round

The detailed [claim crosswalk](CLAIM-CROSSWALK.json) retains all 96 original headings and identifies exact or partial corroboration, the reachability correction, policy qualifications, and claims not independently re-established by this pair. An unmentioned finding is not a clean review.

The fresh maps do not exhaustively repeat the earlier leaf-strategy, indicator, fee allocation, partial-fill, exit retry, crash-window, recovery-ordering, daily-loss, feature-provenance, public-equity, UI-status or model-resource investigations. Their broader product coverage complements those deeper reports. The first-round parent qualifications and failed-fixture disclosures still apply.

No code repair, policy vote, runtime action, model/provider call or new research wave follows from this packet. Trey can now decide which specific remaining behavior needs another check, which policy needs defining, and which bounded repair to authorize. The original maps and findings remain unchanged so the comparison can be challenged later.
