# Phase 6.5 Release Checklist

This checklist is the reproducible gate for publishing `morsetranslators@2.0.0`.
Completing the release candidate does not authorize publication. npm publication,
the Git tag, and the GitHub Release each require a separate explicit maintainer
decision.

## 1. Prerequisites

- [ ] `main` contains the reviewed release-candidate merge commit.
- [ ] Post-merge CI for that commit is green.
- [ ] The working tree is clean apart from intentionally ignored local files.
- [ ] `review-draft/` remains untracked and is not part of the commit or tarball.
- [ ] Licensing clearance has been accepted by a qualified maintainer or reviewer.

## 2. Version and metadata

- [ ] `package.json` and the root `package-lock.json` entry both report `2.0.0`.
- [ ] No dependency versions changed for this release.
- [ ] `CHANGELOG.md` has a dated `2.0.0` section.
- [ ] `README.md` links the migration guide, Phase 6.5 evidence, and Phase 6.6 audit.
- [ ] `docs/migration-2.0.md` is current with the public declarations.

## 3. Licensing gate (blocking)

- [ ] `docs/phase-6-5-licensing-evidence.md` has been reviewed.
- [ ] LGPL 2.1 notice obligations for `libmpg123` are satisfied for the intended
      distribution model.
- [ ] Corresponding-source and relinking/replacement obligations are documented.
- [x] The published WASM was rebuilt byte-for-byte from the recorded upstream source
      revision; see `docs/phase-6-6-lgpl-wasm-audit.md`.
- [ ] No claim of legal approval is made by automated checks or engineering reports.

Publication must not proceed while any licensing item above is unresolved.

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
- [ ] The tarball contains `dist`, declarations, `README.md`, `LICENSE`,
      `CHANGELOG.md`, the notices, the migration guide, the licensing evidence, and
      the Phase 6.6 audit report.
- [ ] The tarball contains no `src/`, `tests/`, `examples/`, `scripts/`,
      `review-draft/`, temporary artifacts, or `.wasm` files.

Record the actual tarball filename, file count, and test count in the release PR.

## 5. Independent review

- [ ] A reviewer other than the implementing agent has inspected the diff.
- [ ] The reviewer has checked the public API and migration claims against the code.
- [ ] The reviewer has checked the licensing evidence and unresolved risks.
- [ ] CI is green on the final reviewed commit.

## 6. Publication (separate authorization required)

Only after every item above is complete and the maintainer explicitly approves:

- [ ] `npm publish` from the reviewed commit.
- [ ] Create and push the `v2.0.0` Git tag.
- [ ] Create the GitHub Release with the reviewed notes.
- [ ] Install `morsetranslators@2.0.0` from the public registry in a clean consumer
      and repeat the smoke checks.

Do not combine candidate preparation with publication in a single unreviewed step.
