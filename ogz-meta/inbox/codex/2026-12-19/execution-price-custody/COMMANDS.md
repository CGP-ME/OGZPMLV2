# Retained verification commands

Run at `/opt/ogzprime/OGZPMLV2`. Source pins intentionally refuse drift. These commands
use synthetic inputs, disposable state and the repository isolation launcher. They
are mechanism checks; they do not invoke PM2, a funded broker, or parameter selection.
Full original outputs are in the matching `.log.gz` files and `log-archives.json`.

```bash
price_packet=ogz-meta/inbox/codex/2026-12-19/execution-price-custody/fixtures
price_market=ogz-meta/inbox/codex/2026-12-10/confirmation-selection/fixtures

# Exact reviewed candidate: actual exit owners, StateManager and journal.
python3 scripts/test-isolated.py \
  --fixture "$price_packet/source-variant.py" \
  --fixture "$price_packet/source-variants.json" \
  --fixture "$price_packet/execution-cases.cjs" \
  -- python3 "$price_packet/source-variant.py" candidate \
  node "$price_packet/execution-cases.cjs"

# Exact candidate immediate/resting/aged-at-save LIMIT paths, both directions.
python3 scripts/test-isolated.py \
  --fixture "$price_packet/source-variant.py" \
  --fixture "$price_packet/source-variants.json" \
  --fixture "$price_packet/limit-cases.cjs" \
  -- python3 "$price_packet/source-variant.py" candidate \
  node "$price_packet/limit-cases.cjs"

# Identical historical input through the real runner: parent, candidate, working.
for price_view in before candidate working; do
  python3 scripts/test-isolated.py \
    --fixture "$price_packet/source-variant.py" \
    --fixture "$price_packet/source-variants.json" \
    --fixture "$price_packet/replay.py" \
    --fixture "$price_market/replay-plan.json" \
    --fixture "$price_market/market.json" \
    -- python3 "$price_packet/source-variant.py" "$price_view" \
    python3 "$price_packet/replay.py"
done

# Exact candidate final-position close at a truncated historical window.
python3 scripts/test-isolated.py \
  --fixture "$price_packet/source-variant.py" \
  --fixture "$price_packet/source-variants.json" \
  --fixture "$price_packet/replay.py" \
  --fixture "$price_market/replay-plan.json" \
  --fixture "$price_market/market.json" \
  -- python3 "$price_packet/source-variant.py" candidate \
  python3 "$price_packet/replay.py" window-close
```

The qualified working LIMIT run uses `working` instead of `candidate`. Earlier
working exit runs used the execution fixture directly under the same launcher;
`RESULTS.json` retains their source identity. The independent review has its own
fixture and full commands in the adjacent `execution-price-review` packet.

The runtime collectors are separate read-only operational tools under Trey's
activation authorization. They read actual state and authenticated local dashboard
transport, so their raw output remains private; they are not offline test commands.
