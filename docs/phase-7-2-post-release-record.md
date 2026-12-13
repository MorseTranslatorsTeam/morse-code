# Phase 7.2 Post-Release Evidence Record (`morsetranslators@2.0.0`)

> **Scope & Disclaimer**
>
> This document archives the observed, verifiable post-release evidence for `morsetranslators@2.0.0` published under the confirmed **Model A** distribution scope ([docs/phase-6-10-maintainer-release-decision.md](phase-6-10-maintainer-release-decision.md)).
>
> - The internal licensing assessment in [docs/phase-6-7-internal-license-review.md](phase-6-7-internal-license-review.md) is an internal AI-assisted risk assessment—**not** formal legal advice, legal certification, or legal clearance.
> - Publishing the core Model A npm tarball does **not** resolve the documented licensing items for **Models B2, C, and D** (packaged Node/Electron redistribution, browser JS/WASM bundling/serving, and downstream commercial browser redistribution). Those items remain explicitly **unresolved** in [docs/phase-6-5-release-checklist.md](phase-6-5-release-checklist.md) Section 3.3.

Archive date: `2026-12-13`

---

## 1. Release Lifecycle Timeline

| Milestone | Evidence / Reference |
| --- | --- |
| Release candidate & licensing evidence | Phase 6.5 ([PR #10](https://github.com/MorseTranslatorsTeam/morse-code/pull/10)), Phase 6.6 WASM reproducibility ([PR #12](https://github.com/MorseTranslatorsTeam/morse-code/pull/12)) |
| Internal LGPL 2.1 risk assessment | Phase 6.7 ([PR #14](https://github.com/MorseTranslatorsTeam/morse-code/pull/14), [phase-6-7-internal-license-review.md](phase-6-7-internal-license-review.md)) |
| Distribution boundary documentation | Phase 6.8 ([PR #16](https://github.com/MorseTranslatorsTeam/morse-code/pull/16)) |
| Release-candidate verification | Phase 6.9 ([PR #18](https://github.com/MorseTranslatorsTeam/morse-code/pull/18), frozen baseline `2ce208697a2fc494a88661151e415540029d2d25`) |
| Confirmed maintainer Model A / `2.0.0` decision | Phase 6.10 ([PR #20](https://github.com/MorseTranslatorsTeam/morse-code/pull/20), [Issue #19](https://github.com/MorseTranslatorsTeam/morse-code/issues/19#issuecomment-7665227340)) |
| Final read-only preflight | Phase 7.0 ([PR #22](https://github.com/MorseTranslatorsTeam/morse-code/pull/22), frozen baseline `9cd056e7195d128e45f89b60186fb9a617acbacd`) |
| Stage-only OIDC workflow merged to `main` | Phase 7.1 ([PR #24](https://github.com/MorseTranslatorsTeam/morse-code/pull/24), merge commit `ba66dcd4217939b307f68dc8eb2b41bf1682295a`) |
| Main push CI green | [Run `#49108469100`](https://github.com/MorseTranslatorsTeam/morse-code/actions/runs/49108469100) — both jobs passed |
| Stage-only npm Trusted Publishing run | [Run `#49099709806`](https://github.com/MorseTranslatorsTeam/morse-code/actions/runs/49099709806) — both jobs passed (`npm stage publish`, Stage ID `a1bda1ea-1437-4064-8ea6-65cb9cf35ec1`) |
| Staged tarball local verification & 2FA promotion | Verified locally, then manually approved on npmjs.com with 2FA; published to public npm registry at `2026-12-13T11:38:25.257Z` (per `npm view` metadata) |
| Annotated Git tag & GitHub Release | Tag `v2.0.0` (`a29035ab4ce3ffef5874ad3f8629e90ac91377cd`) -> `ba66dcd4217939b307f68dc8eb2b41bf1682295a`; Release published at `2026-12-13T12:17:23Z` |

---

## 2. Repository, CI, and Stage-Only Workflow Evidence

- **Released `main` commit**: `ba66dcd4217939b307f68dc8eb2b41bf1682295a` (Phase 7.1 / PR #24 merge).
- **Main push CI**: [GitHub Actions run `#49108469100`](https://github.com/MorseTranslatorsTeam/morse-code/actions/runs/49108469100) — successful:
  - `verify` job: passed.
  - `Verify Release Tarball (ubuntu-24.04 / npm 11.21.3, No Publish)` job: passed.
- **Stage-only Trusted Publishing workflow**: [GitHub Actions run `#49099709806`](https://github.com/MorseTranslatorsTeam/morse-code/actions/runs/49099709806) — manually dispatched from `main` using [`.github/workflows/stage-release.yml`](../.github/workflows/stage-release.yml):
  - `Verify Release Candidate (No OIDC)`: passed.
  - `Stage Verified Tarball to npm (OIDC Only)`: passed (`npm stage publish` only; **no direct `npm publish` command was executed**).
  - Assigned **Stage ID**: `a1bda1ea-1437-4064-8ea6-65cb9cf35ec1`.

---

## 3. Staged Tarball Local Verification

Before manual 2FA approval on npmjs.com, the staged tarball (`morsetranslators-2.0.0-a1bda1ea-1437-4064-8ea6-65cb9cf35ec1.tgz`) was verified locally:

| Check | Observed Result |
| --- | --- |
| Filename | `morsetranslators-2.0.0-a1bda1ea-1437-4064-8ea6-65cb9cf35ec1.tgz` |
| SHA-256 | `c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc` (exact match to frozen baseline) |
| SHA-1 | `cbde373da9c22ee42e791ab2a86c30745c2d207f` |
| Compressed size | `76,107` bytes |
| Tar entry count | `81` |
| Required files present | `package/package.json`, `package/README.md`, `package/CHANGELOG.md`, `package/THIRD_PARTY_NOTICES.md`, `package/third-party/mpg123-COPYING.txt` (plus `dist/`, `LICENSE`, and release docs) |
| Forbidden-file scan | Passed — zero `mpg123-decoder`, `@wasm-audio-decoders/common`, `simple-yenc`, `.wasm`, `src/`, `tests/`, `examples/`, `scripts/`, `review-draft/`, or `node_modules/` entries |

*Operational note*: An initial npm CLI `stage download` attempt returned `E401`; the staged tarball was subsequently obtained locally and passed all cryptographic and content checks listed above prior to 2FA promotion.

---

## 4. Public npm Registry Verification (After Manual 2FA Approval)

Following manual 2FA approval/promotion of the staged release on npmjs.com, read-only queries against `https://registry.npmjs.org/` confirmed:

| Field | Observed Registry Value |
| --- | --- |
| `version` | `2.0.0` |
| `dist-tags.latest` | `2.0.0` |
| `versions` | `["0.0.0-stage", "1.0.0", "2.0.0"]` |
| `time["2.0.0"]` | `2026-12-13T11:38:25.257Z` (`modified`: `2026-12-13T11:38:25.523Z`) |
| `dist.tarball` | `https://registry.npmjs.org/morsetranslators/-/morsetranslators-2.0.0.tgz` |
| `dist.shasum` (SHA-1) | `cbde373da9c22ee42e791ab2a86c30745c2d207f` |
| `dist.integrity` | `sha512-awFQIQ1i90qG3NLERkKQ40cFPUs1qp6I0Zp++vWL7WjFx2+QZ86ixvd6mIwKpaDToPIcWhPinOJCycMUVxhk5Q==` |
| `dist.fileCount` / `dist.unpackedSize` | `81` / `267,144` bytes |
| `dist.attestations` | `url`: `https://registry.npmjs.org/-/npm/v1/attestations/morsetranslators@2.0.0`; `provenance.predicateType`: `https://slsa.dev/provenance/v1` (registry metadata recorded as observed; no separate independent cryptographic provenance verification was run in this phase) |

---

## 5. Clean Public Consumer Verification

In a fresh temporary directory against the public npm registry:

- `npm install --registry=https://registry.npmjs.org/ morsetranslators@2.0.0` succeeded.
- `encode("SOS")` returned `... --- ...`.
- `decode("... --- ...")` returned `SOS`.
- Consumer smoke test printed `PASS: morsetranslators@2.0.0`.
- `npm audit` reported `0` vulnerabilities.

---

## 6. Git Tag and GitHub Release Evidence

| Item | Verified Value |
| --- | --- |
| Annotated tag | `v2.0.0` |
| Tag object SHA | `a29035ab4ce3ffef5874ad3f8629e90ac91377cd` |
| Tag target commit | `ba66dcd4217939b307f68dc8eb2b41bf1682295a` (matches `main`) |
| Tag signature status | **Unsigned** (`verification.reason: "unsigned"` via GitHub Git Tags API) |
| GitHub Release URL | https://github.com/MorseTranslatorsTeam/morse-code/releases/tag/v2.0.0 |
| Release title / ID | `morsetranslators 2.0.0` / `480375934` |
| Published at / flags | `2026-12-13T12:17:23Z`; `draft: false`; `prerelease: false`; `/releases/latest` resolves to `v2.0.0` |
| Release asset | `morsetranslators-2.0.0-a1bda1ea-1437-4064-8ea6-65cb9cf35ec1.tgz` (`76,107` bytes, GitHub server-side digest `sha256:c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc`, verified via `gh release download`) |

### Preservation of `v1.0.0` Release
- The prior [`v1.0.0` GitHub Release](https://github.com/MorseTranslatorsTeam/morse-code/releases/tag/v1.0.0) (`publishedAt: 2026-12-11T01:34:52Z`, `isDraft: false`, `isPrerelease: false`) remains published and unchanged.

---

## 7. Non-Blocking Observations & Future Follow-Ups

1. **Unsigned `v2.0.0` Git tag**: GitHub reports `v2.0.0` (`a29035ab4ce3ffef5874ad3f8629e90ac91377cd`) as `unsigned`. Per release hygiene, the already-published tag was **not** rewritten or force-pushed; signed tags (`git tag -s`) are recommended for future releases.
2. **Initial CLI `npm stage download` `E401`**: Documented above as an operational observation for future staged-release runs when the local CLI is not authenticated.
3. **Unresolved Models B2 / C / D licensing items**: All five items in [docs/phase-6-5-release-checklist.md](phase-6-5-release-checklist.md) Section 3.3 remain **unresolved** and out of scope for this Model A release.
