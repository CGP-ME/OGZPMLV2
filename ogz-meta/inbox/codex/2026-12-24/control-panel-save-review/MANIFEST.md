# Independent Save review preservation manifest

Source: HEAD `e2a0f090a62105f58d12985b1680b22f51936038`, verified input bytes and current production paths. Date: 2026-12-24 UTC. Kept to preserve independent executable Save/routing evidence, the open CP-SAVE-1 timing display finding, and sanitized joins to the separately retained real-browser no-op receipt. Raw private evidence is not copied. Initial review is frozen before the proposed timing correction.

| File | Bytes | SHA-256 |
|---|---:|---|
| `README.md` | 8614 | `c6f761afdcaa2d0db4c4e2d1f390dfb56f1299dd236fea37116a11e39c530426` |
| `browser-check.log` | 435 | `35833997a342f2dddc6f903e8e9bd5c8154c76bbcc21f5df43b0646754bf1fc0` |
| `browser-receipt-checks.json` | 7736 | `a0646c9751140b0e8e140db2979053d4487e5ee080a4a4bbc99b309411e564e3` |
| `check-browser-receipts.py` | 6349 | `5db65b4b955241f7f511434f305ce8dc3e11efaa5ae1235e51735b85a9436053` |
| `fixtures/review.cjs` | 22961 | `ed9e51f34f2f6925f4f0116c69a33b3c56a952ae5853c04b00d567789d3f8576` |
| `fixtures/source-pin.json` | 2284 | `b8055aa2f55a5a38397613f27ac369cda3b88e2a479149dd3de53c38454c1502` |
| `results.json` | 8695 | `9997446bc74d8aaed848e7bd756d6fffbe1a902e93230ad31f6cc1bbf8a48814` |
| `run-1.log` | 5594 | `251595861eff668b431a6939554e5873e4238739fcad5e6bda5499b5b25a7e7e` |
| `run-2.log` | 8458 | `efc9341823a0536158e66451be6f26e9d7a514339045aea9e3c337ea168f36b5` |
| `run-3.log` | 8527 | `d213303d3f060a8ffe6125ce95181f7ec47ec18ee848844c9c8179509d54d31a` |

Delivery note: the secret scanner rejected the fictional fixture literal `test-dashboard-token`. The delivered fixture uses the explicitly named placeholder `placeholder-dashboard-token`; no real credential was present. Original executed fixture SHA-256 was `09ba32169a7d447461e2763649a12e0a349c09d8b821252003ba3f6bb0f79c44` and remains retained privately. Report, outcomes and all production source hashes are unchanged. The modified fixture literal is a delivery-only naming change, not a new execution receipt. No scanner rule or gate was bypassed.
