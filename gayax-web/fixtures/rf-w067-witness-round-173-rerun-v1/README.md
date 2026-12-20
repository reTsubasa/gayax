# RF-W067 browser witness supersession v1

`browser-witness.json` is a byte-for-byte frozen copy of the real RF-W067
browser rerun captured at `2026-12-20T00:17:47.653Z` through
`2026-12-20T00:18:34.784Z`.

- Source: `gayax-web/output/forward-rf-w067-inventory-action-continuity-browser/round-173/browser-witness.json`
- Frozen fixture: `gayax-web/fixtures/rf-w067-witness-round-173-rerun-v1/browser-witness.json`
- Bytes: `9,871,549`
- Lines: `234,949`
- SHA-256: `4894c8a616189fbab2d8b1d7d07948af9e21935fee59acdf28e65a0f34ef5bfa`
- Result: `13/13` assertions passed, `13/13` scenarios passed, no server
  errors, no diagnostics entries, `fatalError=null`.

E188 previously pinned the mutable, ignored output file
(`9,869,547` bytes, `234,905` lines, SHA-256
`7e22bcb3c00ae514697d8bb6c02662541bafa3331cbc1a0b7d6789cc888edf91`).
A legitimate RF-W067 browser rerun replaced that file, so E188 now pins this
immutable snapshot and records the supersession explicitly in its evidence and
manifest.

Rules:

1. Never regenerate, overwrite, prettify, or partially trim this fixture in
   place.
2. Do not restore or copy the fixture back over the mutable W067 output path.
3. Any future witness refresh requires a new fixture path, a new supersession
   record, and a deliberately re-audited E188 baseline.
