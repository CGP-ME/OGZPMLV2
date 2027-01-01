# Reproduction commands

Run from `/opt/ogzprime/OGZPMLV2` after extracting the retained `fixtures/` members of `review-evidence.tar.gz` into this review directory. These commands use the required launcher; no raw host trading-module import is needed. The fixture checks all 15 current production bytes against the pinned candidate manifest. Baseline mode compiles the stored exact base source in memory under the original module filenames.

Main candidate execution (completed exit 0):

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/source-fixture.json --fixture ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/independent-review.cjs -- node ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/independent-review.cjs candidate > ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/candidate-run3.stdout 2> ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/candidate-run3.stderr
```

Main baseline execution (completed exit 0):

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/source-fixture.json --fixture ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/independent-review.cjs -- node ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/independent-review.cjs baseline > ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/baseline-run3.stdout 2> ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/baseline-run3.stderr
```

Targeted candidate execution (completed exit 0):

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/source-fixture.json --fixture ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/review-bootstrap.cjs --fixture ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/custody-reporting.cjs -- node ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/custody-reporting.cjs candidate > ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/candidate-targeted3.stdout 2> ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/candidate-targeted3.stderr
```

Targeted baseline execution (completed exit 0):

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/source-fixture.json --fixture ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/review-bootstrap.cjs --fixture ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/custody-reporting.cjs -- node ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/fixtures/custody-reporting.cjs baseline > ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/baseline-targeted3.stdout 2> ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/review/baseline-targeted3.stderr
```

Preparation failures used the main candidate command with earlier fixture revisions and corresponding `candidate-initial`, `candidate-run1`, and `candidate-run2` output filenames. Their unmodified complete stdout/stderr remain archived. The final fixture is the corrected executable reproduction; the report identifies every setup correction. Targeted1 and targeted2 outputs are also retained.
