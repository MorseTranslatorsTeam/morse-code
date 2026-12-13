# Phase 6.5 Release Checklist

This checklist is the reproducible gate for publishing `morsetranslators@2.0.0`.
Completing the release candidate or updating boundary documentation does not
authorize publication. `npm publish`, the Git tag, and the GitHub Release each
require a separate explicit maintainer decision.

> **Disclaimer**: [docs/phase-6-7-internal-license-review.md](phase-6-7-internal-license-review.md)
> is an internal, AI-assisted risk assessment—**not** a formal legal opinion,
> legal certification, or guarantee of license compliance.

## 1. Prerequisites

- [ ] `main` contains the reviewed release-candidate and boundary-documentation commits.
- [ ] Post-merge CI for the target release commit is green.
- [ ] The working tree is clean apart from intentionally ignored local files.
- [ ] `review-draft/` remains untracked and is not part of the commit or tarball.
- [ ] The maintainer has recorded an explicit target distribution boundary and internal release decision for this release (see Section 3).

## 2. Version and metadata

- [ ] `package.json` and the root `package-lock.json` entry both report `2.0.0`.
- [ ] No unintended runtime dependency or optional peer range changes were introduced.
- [ ] `CHANGELOG.md` has a dated `2.0.0` section.
- [ ] `README.md` links the migration guide, Phase 6.5 evidence, Phase 6.6 audit, Phase 6.7 internal review, and clearly states the Model A / B1 / B2 / C / D distribution boundaries.
- [ ] `THIRD_PARTY_NOTICES.md` matches the Phase 6.7 mixed-license, missing MIT text, and `simple-yenc` CRC32 provenance evidence.
- [ ] `docs/migration-2.0.md` is current with the public declarations.

## 3. Licensing and distribution-boundary gate (blocking)

Evaluate release readiness **against the exact artifact and distribution model actually being published** rather than treating all deployment models identically. Do **not** check off unresolved items as resolved.

### 3.1 Target distribution boundary for this release

- [ ] Record the target release scope explicitly before publication (recommended internal boundary from Phase 6.7: **Model A** core npm tarball only, with **Model B1** local/server-side Node.js execution without conveying the decoder to end users).
- [ ] Review [docs/phase-6-5-licensing-evidence.md](phase-6-5-licensing-evidence.md), [docs/phase-6-6-lgpl-wasm-audit.md](phase-6-6-lgpl-wasm-audit.md), and [docs/phase-6-7-internal-license-review.md](phase-6-7-internal-license-review.md).
- [x] Engineering evidence: the published `mpg123-decoder@1.0.3` WASM (99,479 bytes) was rebuilt byte-for-byte from `madebr/mpg123@08247b31` (see `docs/phase-6-6-lgpl-wasm-audit.md`).
- [ ] Confirm no document, PR, or release note claims formal legal approval or legal compliance certification.

### 3.2 Model A & Model B1 checks (required for core npm tarball release)

- [ ] **Model A artifact boundary verified**: `npm pack` and `npm run verify:package` confirm the candidate `morsetranslators-2.0.0.tgz` tarball contains **no** `mpg123-decoder`, **no** `@wasm-audio-decoders/common`, **no** `simple-yenc`, and **no** `.wasm` files.
- [ ] **Optional peer behavior verified**: `package.json` keeps `mpg123-decoder` in `peerDependencies` with `peerDependenciesMeta.mpg123-decoder.optional: true`, and `npm install morsetranslators` does not automatically install `mpg123-decoder`.
- [ ] **Model B1 scope accurately documented**: `README.md` clearly narrows Model B1 to local or server-side Node.js execution where the decoder is never transmitted to users, and classifies private-server web apps sending JS/WASM to browsers under Model C.
- [ ] **Non-coverage of Models B2 / C / D documented**: `README.md` and `THIRD_PARTY_NOTICES.md` clearly state that this core npm release does not provide a turnkey compliance package or legal clearance for Models B2, C, or D.
- [ ] **Explicit maintainer decision recorded**: Maintainer explicitly accepts the internal risk assessment for publishing **Model A** (core npm package) under the documented boundary.

### 3.3 Models B2, C, and D — NOT pre-cleared by core npm release

The following distribution models are **outside** the pre-cleared scope of a core `morsetranslators` npm release. If this project ever directly distributes a packaged Node/Electron app (Model B2), a bundled browser app serving decoder JS/WASM (Model C), or a downstream commercial bundle (Model D), **all** of the unresolved items below must be separately assessed and resolved before shipping those artifacts:

- [ ] *(Unresolved — affects Models B2, C, D)* Missing verbatim MIT license text in `mpg123-decoder@1.0.3` and `@wasm-audio-decoders/common@9.0.7`.
- [ ] *(Unresolved — affects Models B2, C, D)* `simple-yenc@1.0.4` CRC32 provenance (`src/simple-yenc.js` lines 1–19 vs. GCC `libiberty/crc32.c` `GPL-2.0-or-later` + compiled-version linking exception).
- [ ] *(Unresolved — affects Models B2, C, D)* Complete LGPL 2.1 notice package (`COPYING`, `AUTHORS`, prominent notice) and corresponding-source delivery plan for `libmpg123` (including zopfli/minifier wrapper and `puff` WASM reproducibility if required).
- [ ] *(Unresolved — affects Models C, D)* Verified LGPL 2.1 §6(a) browser WASM replacement/relinking materials and end-to-end test (or architectural change to an external replaceable WASM / non-LGPL browser decoder).
- [ ] *(Unresolved — affects Models B2, C, D)* Unaudited later versions within the `mpg123-decoder@^1.0.3` optional peer range.

## 4. Candidate verification

Run from a clean checkout at the release commit:

```sh
npm ci
npm test
npm run build
npm run typecheck:examples
npm run audit:mpg123-wasm
npm run verify:package
npm run verify:compatibility
git diff --check
```

- [ ] All commands pass on the exact commit to be released.
- [ ] `verify:package` installs the real tarball with and without the optional MP3
      peer and passes the root and MP3 subpath checks.
- [ ] `verify:compatibility` compares the candidate with published `1.0.0` and the
      expected TypeScript source differences are the only breaks reported.
- [ ] Actual `npm pack` inspection confirms the tarball contains `dist`, declarations,
      `README.md`, `LICENSE`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`,
      `third-party/mpg123-COPYING.txt`, the migration guide, the licensing evidence,
      and the Phase 6.6 audit report.
- [ ] The tarball contains no `src/`, `tests/`, `examples/`, `scripts/`,
      `review-draft/`, temporary artifacts, `mpg123-decoder` files, or `.wasm` files.

Record the actual tarball filename, file count, and test count in the release PR.

## 5. Independent review

- [ ] A reviewer other than the implementing agent has inspected the diff.
- [ ] The reviewer has checked the public API and migration claims against the code.
- [ ] The reviewer has checked the licensing evidence, distribution boundaries, and unresolved risks.
- [ ] CI is green on the final reviewed commit.

## 6. Publication (separate authorization required)

Only after every applicable item above is complete and the maintainer explicitly approves:

- [ ] `npm publish` from the reviewed commit.
- [ ] Create and push the `v2.0.0` Git tag.
- [ ] Create the GitHub Release with the reviewed notes.
- [ ] Install `morsetranslators@2.0.0` from the public registry in a clean consumer
      and repeat the smoke checks.

Do not combine candidate preparation or boundary documentation with publication in a single unreviewed step.
