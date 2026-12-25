# Reproduce the bounded independent execution

Extract `evidence.tar.gz` under the original review directory, preserving `fixtures/`. The archive contains the original candidate and baseline bytes and the final four-file candidate plus unchanged core callback owner. The fixture writes those bytes **only after** verifying the disposable launcher namespace marker. It never replaces host source.

From `/opt/ogzprime/OGZPMLV2`, run the following for final and then change `final` to `baseline` for its comparison:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-25/nonfiring-review/fixtures/review.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-25/nonfiring-review/fixtures/final-source.json \
  -- node ogz-meta/inbox/codex/2026-12-25/nonfiring-review/fixtures/review.cjs final final-source.json
```

The last complete `REVIEW_JSON:` line contains cases, frames, rendered text/title receipts, failures, source hashes and the accepted synthetic settings Save. The nine final and nine baseline receipts are already retained as `attempt5-final.json` and `attempt5-baseline.json`. `decision-comparison.json` records their exact comparison; `attempt-notes.md` distinguishes failed fixture attempts from the original candidate's reproduced unit failure.

Unchanged dependencies and canonical config are supplied by the launcher's disposable source snapshot. The retained 48-source hash manifest identifies their inspected version; use baseline `7a2476ac15c12293a32b07de2d3ee6130b2d8bf0` plus the pinned final candidate for exact reproduction. This is not an instruction to switch or modify the shared production checkout. The parent owns any authorized source reconstruction/delivery.
