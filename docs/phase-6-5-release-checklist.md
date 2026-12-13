# Phase 6.5 Release Checklist

This checklist is the reproducible gate for publishing `morsetranslators@2.0.0`.
Completing the release candidate or updating boundary documentation does not
authorize publication. `npm publish`, the Git tag, and the GitHub Release each
require a separate explicit maintainer decision.

> **Disclaimer**: [docs/phase-6-7-internal-license-review.md](phase-6-7-internal-license-review.md)
> is an internal, AI-assisted risk assessment—**not** a formal legal opinion,
> legal certification, or guarantee of license compliance.

## 1. Prerequisites

- [x] `main` contains the reviewed release-candidate, boundary-documentation, Phase 6.9 verification, and Phase 6.10 decision commits (`9cd056e7195d128e45f89b60186fb9a617acbacd`, [PR #20](https://github.com/MorseTranslatorsTeam/morse-code/pull/20); see [phase-7-0-release-preflight.md](phase-7-0-release-preflight.md)).
- [x] Post-merge CI on `main` (`9cd056e7195d128e45f89b60186fb9a617acbacd`) is green (GitHub Actions run `#49062993391`).
- [x] No tracked-file modifications; `review-draft/` is present as an untracked (not git-ignored) local directory (`git status --short`: `?? review-draft/`) and is excluded from commits and the packed tarball (verified in Phase 6.9).
- [x] `review-draft/` remains untracked, untouched, and excluded from commits and the packed tarball (verified via `git status` and real `npm pack` in Phase 6.9).
- [x] The maintainer has recorded an explicit target distribution boundary (**Model A**, version `2.0.0`) and internal release decision for this release (see [phase-6-10-maintainer-release-decision.md](phase-6-10-maintainer-release-decision.md) and [Issue #19](https://github.com/MorseTranslatorsTeam/morse-code/issues/19#issuecomment-7665227340); separate authorization is still required for Section 6 publication actions).

## 2. Version and metadata

- [x] `package.json` and the root `package-lock.json` entry both report `2.0.0` (verified in Phase 6.9).
- [x] No unintended runtime dependency or optional peer range changes were introduced (`dependencies: null`, optional peer `mpg123-decoder@^1.0.3`; verified in Phase 6.9).
- [x] `CHANGELOG.md` has a dated `2.0.0` section.
- [x] `README.md` links the migration guide, Phase 6.5 evidence, Phase 6.6 audit, Phase 6.7 internal review, and clearly states the Model A / B1 / B2 / C / D distribution boundaries (merged in PR #16).
- [x] `THIRD_PARTY_NOTICES.md` matches the Phase 6.7 mixed-license, missing MIT text, and `simple-yenc` CRC32 provenance evidence (merged in PR #16).
- [x] `docs/migration-2.0.md` is current with the public declarations (verified alongside `verify:compatibility` in Phase 6.9).

## 3. Licensing and distribution-boundary gate (blocking)

Evaluate release readiness **against the exact artifact and distribution model actually being published** rather than treating all deployment models identically. Do **not** check off unresolved items as resolved.

### 3.1 Target distribution boundary for this release

- [x] Record the target release scope explicitly before publication: confirmed as **Model A** (core `morsetranslators@2.0.0` npm tarball only, with **Model B1** described solely for consumer-installed local/server-side Node.js execution without conveying the decoder to end users; Models B2/C/D excluded) in [phase-6-10-maintainer-release-decision.md](phase-6-10-maintainer-release-decision.md) and [Issue #19](https://github.com/MorseTranslatorsTeam/morse-code/issues/19#issuecomment-7665227340).
- [x] Review [docs/phase-6-5-licensing-evidence.md](phase-6-5-licensing-evidence.md), [docs/phase-6-6-lgpl-wasm-audit.md](phase-6-6-lgpl-wasm-audit.md), and [docs/phase-6-7-internal-license-review.md](phase-6-7-internal-license-review.md) (independently reviewed and merged in PR #12 and PR #14; acknowledged in Phase 6.10 decision record).
- [x] Engineering evidence: the published `mpg123-decoder@1.0.3` WASM (99,479 bytes) was rebuilt byte-for-byte from `madebr/mpg123@08247b31` (see `docs/phase-6-6-lgpl-wasm-audit.md`).
- [x] Confirm no document, PR, or release note claims formal legal approval or legal compliance certification (verified across Phases 6.5–6.10; re-verify final release notes before Section 6 publication).

### 3.2 Model A & Model B1 checks (required for core npm tarball release)

- [x] **Model A artifact boundary verified**: `npm pack` and `npm run verify:package` confirm the candidate `morsetranslators-2.0.0.tgz` tarball (`81` files, `76,107` bytes, SHA-256 `c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc`) contains **no** `mpg123-decoder`, **no** `@wasm-audio-decoders/common`, **no** `simple-yenc`, and **no** `.wasm` files (see [phase-6-9-release-candidate-verification.md](phase-6-9-release-candidate-verification.md)).
- [x] **Optional peer behavior verified**: `package.json` keeps `mpg123-decoder` in `peerDependencies` with `peerDependenciesMeta.mpg123-decoder.optional: true`, and isolated consumer testing confirmed `npm install morsetranslators-2.0.0.tgz` does not automatically install `mpg123-decoder` (see Phase 6.9 Section 4.1).
- [x] **Model B1 scope accurately documented**: `README.md` clearly narrows Model B1 to local or server-side Node.js execution where the decoder is never transmitted to users, and classifies private-server web apps sending JS/WASM to browsers under Model C (merged in PR #16).
- [x] **Non-coverage of Models B2 / C / D documented**: `README.md` and `THIRD_PARTY_NOTICES.md` clearly state that this core npm release does not provide a turnkey compliance package or legal clearance for Models B2, C, or D (merged in PR #16).
- [x] **Explicit maintainer decision recorded**: Maintainer explicitly accepted the internal risk assessment for publishing **Model A** (`morsetranslators@2.0.0` core npm package) under the documented boundary in [phase-6-10-maintainer-release-decision.md](phase-6-10-maintainer-release-decision.md) and [Issue #19](https://github.com/MorseTranslatorsTeam/morse-code/issues/19#issuecomment-7665227340) (separate authorization still required for Section 6 publication actions).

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
npm run browser:smoke
git diff --check
```

- [x] All commands pass on the frozen candidate commit (`9cd056e7195d128e45f89b60186fb9a617acbacd`; 20 test files / 676 tests passed; real `Chrome/159.0.8154.58` `browser:smoke` passed; byte-identical tarball verified against Phase 6.9; see [phase-7-0-release-preflight.md](phase-7-0-release-preflight.md) and [phase-6-9-release-candidate-verification.md](phase-6-9-release-candidate-verification.md)).
- [x] `verify:package` installs the real tarball with and without the optional MP3
      peer and passes the root and MP3 subpath checks (also independently confirmed in isolated consumers in Phase 6.9 Section 4).
- [x] `verify:compatibility` compares the candidate with published `1.0.0` and the
      expected TypeScript source differences are the only breaks reported (Phase 6.9 Section 2.1).
- [x] Actual `npm pack` inspection confirms the tarball contains `dist`, declarations,
      `README.md`, `LICENSE`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`,
      `third-party/mpg123-COPYING.txt`, the migration guide, the licensing evidence,
      and the Phase 6.6 audit report (`morsetranslators-2.0.0.tgz`, 81 files, 76,107 bytes, SHA-256 `c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc`).
- [x] The tarball contains no `src/`, `tests/`, `examples/`, `scripts/`,
      `review-draft/`, temporary artifacts, `mpg123-decoder` files, or `.wasm` files (Phase 6.9 Section 3).

Record the actual tarball filename, file count, and test count in the release PR.

## 5. Independent review

- [x] A reviewer other than the implementing agent has inspected the diffs across the release-candidate, audit, boundary, verification, and decision PRs (PRs #10, #12, #14, #16, #18, and #20 merged into `main` at `9cd056e7195d128e45f89b60186fb9a617acbacd`; Phase 7.0 preflight PR review pending).
- [x] The reviewer has checked the public API and migration claims against the code (verified in PR #10 and re-confirmed via `verify:compatibility` in Phases 6.9 and 7.0).
- [x] The reviewer has checked the licensing evidence, distribution boundaries, and unresolved risks (independently reviewed in PRs #12, #14, #16, #18, and #20).
- [ ] CI is green on the final reviewed commit (pending review and merge of the Phase 7.0 preflight PR).

## 6. Publication (separate authorization required)

Only after every applicable item above is complete and the maintainer explicitly approves:

- [ ] `npm publish` from the reviewed commit.
- [ ] Create and push the `v2.0.0` Git tag.
- [ ] Create the GitHub Release with the reviewed notes.
- [ ] Install `morsetranslators@2.0.0` from the public registry in a clean consumer
      and repeat the smoke checks.

Do not combine candidate preparation or boundary documentation with publication in a single unreviewed step.
