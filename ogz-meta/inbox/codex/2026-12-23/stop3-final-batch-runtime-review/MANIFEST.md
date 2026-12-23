# Preservation manifest

Date: 2026-12-23. Source: independent factual review of retained Stop 3 activation evidence at commit `56f66c27893b2dea3ac6179759d4899beaac22df`.

Why kept: reproduce the private-file joins without re-observing runtime, preserve the unsupported stderr chronology finding and its correction, and identify the exact evidence and limits. No raw account messages, state, environment, credentials or service logs are included. The original and corrected document snapshots are historical review inputs; their relative links are not rewritten.

The separate later natural event is outside this frozen review. Parent packet and live state remain untouched.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `README.md` | 8155 | `a86fbe42fcc597785cad26cd4f998de323f1b6fffd211b2b57f8de6123d24ed8` |
| `check-retained.py` | 28521 | `df089657b79d32905123690deca80ec26628300d49e482b937b665be24c0e3d2` |
| `checks.json.gz` | 38870 | `136676fc526d6b28a287285ca9b22f17e4e94a5d3acf7f76eabc567431974ed7` |
| `corrected-README.md` | 6732 | `a9d9e07d014f6dd8d92ba1f44b4a34f642a161737a8372ef4e6d8f0c3534b75c` |
| `corrected-log-attribution-limit.json` | 1036 | `ac9205b4d401485ed3c3b0360408cfd1c38adfa55fd1e88d1a05413718cd8aa7` |
| `initial-README.md` | 5594 | `87ed5b114f322aa8fd9c072622240d2165cc966329f99037e3c6a59023104424` |
| `initial-log-attribution-limit.json` | 786 | `be491778b37293d425581275f947ff4d06798110d32d104dba19cb5f10205374` |
| `run-receipt.json` | 587 | `49bd0da06d604e23991ee5cdfd22acea31bb1e3e4ef6d321ae012baf85da9b4b` |

`checks.json.gz` decompresses to the exact successful stdout identified by `run-receipt.json`; its 729 input digests identify source and retained evidence. The script requires private local captures for the private joins. It imports no production modules and performs no runtime action.
