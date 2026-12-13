# Phase 6.10 Maintainer Release Decision (`morsetranslators@2.0.0`)

> **Notice: Internal Maintainer Scope & Version Decision — Not Legal Advice or Publication Authorization**
>
> This document records the maintainer's confirmed decision on the distribution scope and target version for `morsetranslators@2.0.0`.
>
> - It is an internal project governance and risk-acceptance record—**not** a formal legal opinion, legal certification, or guarantee of license compliance.
> - It confirms the **distribution boundary (Model A)** and **package version (`2.0.0`)** only.
> - It does **not** authorize `npm publish`, Git tag creation (`v2.0.0`), or GitHub Release creation. Each publication action requires separate, explicit maintainer authorization.

## 1. Decision Metadata

| Item | Value |
| --- | --- |
| Decision date | `2026-12-13` |
| Decision maker | `MorseTranslatorsTeam` (repository maintainer) |
| Authoritative record | [Issue #19 comment #7665227340](https://github.com/MorseTranslatorsTeam/morse-code/issues/19#issuecomment-7665227340) |
| Target package / version | `morsetranslators@2.0.0` (not yet published to npm) |
| Current `main` merge commit (Phase 6.9) | `68b66ac96ed9467c2265d13cebbcd58c301d43e9` ([PR #18](https://github.com/MorseTranslatorsTeam/morse-code/pull/18)) |
| Post-merge CI on `main` | GitHub Actions run `#49061752153` — passed |
| Frozen Phase 6.9 verification baseline | `2ce208697a2fc494a88661151e415540029d2d25` (see [phase-6-9-release-candidate-verification.md](phase-6-9-release-candidate-verification.md)) |

Supporting evidence reviewed:
- [docs/phase-6-5-licensing-evidence.md](phase-6-5-licensing-evidence.md)
- [docs/phase-6-6-lgpl-wasm-audit.md](phase-6-6-lgpl-wasm-audit.md)
- [docs/phase-6-7-internal-license-review.md](phase-6-7-internal-license-review.md)
- [docs/phase-6-9-release-candidate-verification.md](phase-6-9-release-candidate-verification.md)
- [docs/phase-6-5-release-checklist.md](phase-6-5-release-checklist.md)
- [docs/migration-2.0.md](migration-2.0.md)
- [CHANGELOG.md](../CHANGELOG.md)

---

## 2. Confirmed Maintainer Decision

On `2026-12-13`, the maintainer explicitly confirmed the following release scope and version terms in [Issue #19](https://github.com/MorseTranslatorsTeam/morse-code/issues/19#issuecomment-7665227340):

1. **Model A scope only**: This release is strictly limited to **Model A** — the core `morsetranslators@2.0.0` npm tarball.
2. **Core tarball artifact boundary**: The core npm tarball must **not** contain `mpg123-decoder`, `@wasm-audio-decoders/common`, `simple-yenc`, or any `.wasm` payload. (It includes `third-party/mpg123-COPYING.txt` solely as LGPL 2.1 license reference material, as verified in Phase 6.9.)
3. **Optional peer preserved**: `mpg123-decoder@^1.0.3` remains declared strictly as an optional peer dependency (`peerDependenciesMeta.mpg123-decoder.optional: true`) and is not automatically installed with the core package.
4. **Model B1 scope**: Model B1 is described solely as a consumer independently installing and using `mpg123-decoder` locally or inside a Node.js backend **without conveying the decoder to end users**. (A web application hosted on a private server that serves decoder JS/WASM assets to browsers belongs to Model C, not Model B1.)
5. **Excluded distribution models (Models B2, C, and D)**: Packaged Node.js/Electron applications redistributing `node_modules` (Model B2), browser applications bundling or serving decoder JS/WASM (Model C), and downstream commercial browser redistribution (Model D) are **outside** this release scope. Their unresolved licensing items must remain explicitly unresolved.
6. **Nature of Phase 6.7 risk assessment**: [docs/phase-6-7-internal-license-review.md](phase-6-7-internal-license-review.md) is an internal AI-assisted risk assessment, **not** legal advice, legal certification, or legal clearance.
7. **Confirmed version (`2.0.0`)**: The release version remains `2.0.0` (not `1.1.0`).

---

## 3. Version Rationale (`2.0.0` vs. `1.1.0`)

The maintainer confirmed keeping major version **`2.0.0`** under Semantic Versioning based on repository history and compatibility evidence:

- `CHANGELOG.md` and `docs/migration-2.0.md` record `1.0.0` as the prior public npm release.
- Relative to `1.0.0`, `2.0.0` introduces two documented TypeScript declaration breaking changes verified by `npm run verify:compatibility` (see [docs/phase-6-9-release-candidate-verification.md](phase-6-9-release-candidate-verification.md), Section 2.1):
  1. Adding the `ambiguous-morse` branch to the `MorseAutoDecodeResult` status union (breaking exhaustive `status` switches).
  2. Requiring the `reason` field on `supported: false` candidate objects in `ambiguous` results.
- Therefore, releasing as major version `2.0.0` accurately reflects strict TypeScript source-compatibility impact.

---

## 4. Explicitly Excluded Models and Unresolved Risks

The following items remain **unresolved** and apply to Models **B2, C, and D**, which are **excluded** from this Model A core npm release:

- Missing verbatim MIT `LICENSE` text in `mpg123-decoder@1.0.3` and `@wasm-audio-decoders/common@9.0.7`.
- Unresolved `simple-yenc@1.0.4` CRC32 provenance (`src/simple-yenc.js` lines 1–19 referencing GCC `libiberty/crc32.c`, `GPL-2.0-or-later` with a compiled-version linking exception).
- Complete LGPL 2.1 notice package (`COPYING`, `AUTHORS`, prominent notice), corresponding-source delivery plan for `libmpg123`, and un-rebuilt zopfli/minifier wrapper and `puff` WASM.
- Verified LGPL 2.1 §6(a) browser WASM replacement/relinking materials and end-to-end test (or an alternative browser architecture such as an external replaceable WASM or non-LGPL decoder).
- Unaudited later versions within the `mpg123-decoder@^1.0.3` optional peer range.

If this project ever directly distributes artifacts under Models B2, C, or D in the future, those unresolved items must be separately assessed and resolved beforehand.

---

## 5. Separate Publication Authorization Required

Recording this decision completes the Phase 6.10 maintainer decision gate for the Model A scope and `2.0.0` version, but **does not authorize publication**. Before any release occurs, the maintainer must separately and explicitly approve each action in Section 6 of [docs/phase-6-5-release-checklist.md](phase-6-5-release-checklist.md):

1. `npm publish` from the final reviewed `main` commit.
2. Creating and pushing the `v2.0.0` Git tag.
3. Creating the GitHub Release with the reviewed release notes.
4. Post-publish verification from the public npm registry in a clean consumer.
