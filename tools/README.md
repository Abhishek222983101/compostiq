# tools/

Plain Node 22 scripts, no dependencies, safe to read before running.

| Tool | What |
|---|---|
| `verify.mjs BATCH` | Verify a passport from a terminal with an independent SHA-256 implementation |
| `sign-sample.mjs UNIT` | Send one signed reading (`--bad-sig`, `--replay`, `--gap` to see the rejections). Secret from the `UNIT_SECRET` env var |
| `provision-unit.mjs UNIT [--real]` | Rotate a unit's secret (printed once, stored AES-GCM encrypted) |
| `tamper.mjs BATCH` / `untamper.mjs BATCH` | Demo: edit one passport event as a DB owner, then see Verify name it |
| `gen-safety-vectors.mjs` | Generate the C++ header from the shared safety vectors |
| `shoot.mjs`, `check-docs.mjs`, `handoff.mjs` | Context-kit helpers |
