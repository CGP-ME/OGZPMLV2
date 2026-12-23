# Dashboard bot identification: preservation manifest

Date: 2026-12-23. Source: independent Astra review by astra_stop3_delivery_review.

Why kept: reproduce the exact candidate through real HTTP session issuance/renewal, WebSocket authentication and role assignment, ordinary production WebSocketManager handshake/settings exchange, and the relay/cache consumers affected by role selection. Complete source evidence, consequences and limits are in README.md. No author outcomes or fixtures were read.

Base: `587ebfc6340c13802df99817b0cfbaa4933d70ac`. Candidate server SHA-256: `ecbd1706ebcb553db231ec3e6dc600778e97469eab67528420efcc5c2e8c6062`. The working server has different bytes and is not the reviewed candidate. Final evidence is base-final.log.gz, candidate-final.log.gz and comparison.json. Initial logs are superseded successful runs before the final ordinary-flow assertions were added.

The full fixtures/source-variants.json payload may be omitted from the committed archive. Preserve its digest and source-manifest.json; fixtures/rebuild-source.py was executed and reconstructs it exactly from published base Git reads and candidate.patch. No private index is needed.

All credentials, sessions and state frames are synthetic and confined to mandatory isolation. Compression round-trips were byte-verified. Concurrent parent changes are recorded in preservation.json and excluded from execution. The reviewer wrote only this assigned directory; production/shared documents, Git/index, host runtime and external services were not modified.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `README.md` | 12408 | `41af3954afcd22eadfcaaabc900634b1f904449f99bb7a5d77525cdcc8b71cad` |
| `base-final.log.gz` | 2892 | `5ee1fd25095c55380e7e4adc705c1b231bc293cb67c4117c6325c014d8ddad92` |
| `base-initial.log.gz` | 2829 | `98d79c9bdd1a1e5b571f70d87f7ebfb80f8e5011a2f186b33d51abe4d07f8579` |
| `candidate-final.log.gz` | 2960 | `8eb4c39d3a3d19950996baf8b510f39899cab38fe631a5f88cdec71b1ba67558` |
| `candidate-initial.log.gz` | 2811 | `695e0b368b18b6877c9720a80cedc782bff329c09151c4dd04ea0016021f502c` |
| `candidate.patch` | 513 | `d327d08922d497225338e0541d3964cc576327e6892c5f00f394595afb3e857e` |
| `comparison.json` | 17500 | `c4bffb815b8c148388a7a9917e1e7e52d2da56cf4e72b00d19744965800331be` |
| `fixtures/compare.py` | 3698 | `74d17b8e241b0722f363caf03f98f6a56a6cf2523408e86a28014b8ac0963fe8` |
| `fixtures/rebuild-source.py` | 2620 | `c6952b5346b1c478fdc1d7ff9a760a36eca4e349a1f795c7fc2753f7a64e772f` |
| `fixtures/review.cjs` | 15507 | `a037e79e27d3877f21e538fdfc38558b8bd145bb09d402eb54f68c71fcfe1c85` |
| `fixtures/source-variant.py` | 1859 | `560d3c77add389bb79ea96c91e0a77ed71e50fbe4f40d3a23f69d5605137fbb6` |
| `fixtures/source-variants.json` | 8558348 | `840d6e97100b7e3dd53147d5a0bc485bb157cf8c780148db9b1168ee5915a609` |
| `preservation-before.json` | 1200 | `eb4abf889c3cd8d7b91f8da2696b80f7f23cf17692b9644fb137cd15cb55f2ef` |
| `preservation.json` | 2717 | `e41df8ae587ee6c5c35450ea60cc205ae64d5583f398821017f6b2f1ea260114` |
| `source-input.json` | 266 | `a8673fdb643140645fc4c040a8b1d838300e9019e67fb1337fa822f46bb64309` |
| `source-manifest.json` | 94517 | `4099265d676743dcef86bb2967838b196475cbf9fe7815185b9f47a085fd8da0` |
