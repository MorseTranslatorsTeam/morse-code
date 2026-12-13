# Phase 7.0 Final npm 2.0.0 Release Preflight (`morsetranslators@2.0.0`)

> **Notice: Release Preflight Only — No Publication Performed or Authorized**
>
> This document records the final read-only registry, artifact, and clean-consumer preflight for `morsetranslators@2.0.0` under the confirmed **Model A** distribution scope ([docs/phase-6-10-maintainer-release-decision.md](phase-6-10-maintainer-release-decision.md)).
>
> - **No `npm publish`, `npm stage publish`, dist-tag change, Git tag creation, or GitHub Release creation was performed or authorized in this phase.**
> - **No npm account, 2FA, token, or trusted-publisher settings were modified, and no secrets or `.npmrc` contents were read or printed.**
> - This report is engineering preflight evidence only—**not** legal advice, legal certification, or legal clearance. Models **B2, C, and D** remain outside this release scope with their unresolved licensing items unchanged.

Preflight date: `2026-12-13`

---

## 1. Frozen Release Candidate & Environment

| Item | Verified Value |
| --- | --- |
| Frozen `origin/main` commit | `9cd056e7195d128e45f89b60186fb9a617acbacd` (PR #20 merge commit) |
| Post-merge CI on `main` | GitHub Actions run `#49062993391` — passed |
| Preflight branch | `release/phase-7-0-release-preflight` |
| Operating system & arch | macOS `15.3.2` (Build `24D81`), `Darwin 24.3.0 arm64` |
| Node.js / npm | `v22.20.0` / `11.19.0` |
| Working tree status at start | No tracked-file modifications; `review-draft/` is present as an untracked, non-ignored local directory (`git status --short`: `?? review-draft/`; `git check-ignore -v review-draft/`: no match), untouched and excluded from commits and tarball |
| `package.json` / `package-lock.json` root | Both `morsetranslators@2.0.0` |
| `private` / `publishConfig` | `private: false`, `publishConfig: { "registry": "https://registry.npmjs.org/", "access": "public" }` |
| `repository.url` | `https://github.com/MorseTranslatorsTeam/morse-code.git` (exact match) |
| Runtime `dependencies` / optional peer | `dependencies: null`; `peerDependencies: { "mpg123-decoder": "^1.0.3" }`; `peerDependenciesMeta.mpg123-decoder.optional: true` |
| Existing `v2.0.0` Git tag (local / `origin`) | None (`git tag -l 'v2.0.0*'` and `git ls-remote --tags origin 'refs/tags/v2.0.0*'` both empty) |
| Existing `v2.0.0` GitHub Release | None (`gh release list --limit 10` shows only `morsetranslators 1.0.0`, tag `v1.0.0`, `Latest`) |

---

## 2. Read-Only npm Registry and Account Preflight

All registry queries explicitly targeted `https://registry.npmjs.org/`.

| Command | Exit Code | Observed Result |
| --- | :---: | --- |
| `npm config get registry` | `0` | `https://registry.npmjs.org/` |
| `npm view morsetranslators name version versions dist-tags time maintainers repository license --json --registry=https://registry.npmjs.org/` | `0` | `versions: ["0.0.0-stage", "1.0.0"]`, `dist-tags: { "latest": "1.0.0" }`, `maintainers: ["morsetranslators <support@morsetranslators.com>"]`, `license: "MIT"`, `repository.url: "git+https://github.com/MorseTranslatorsTeam/morse-code.git"` |
| `npm view morsetranslators@1.0.0 version dist.tarball dist.integrity --json --registry=https://registry.npmjs.org/` | `0` | `version: "1.0.0"`, `dist.tarball: "https://registry.npmjs.org/morsetranslators/-/morsetranslators-1.0.0.tgz"`, `dist.integrity: "sha512-kWKljdzjcTCvmtzY87iwYmlXU9gGV5Uv2S5Pcptt+eD6ispy4GrGBAhIAFj+B/4MBN1KUH2K3RdeJJBIPcjpwQ=="` |
| `npm view morsetranslators@2.0.0 version --json --registry=https://registry.npmjs.org/` | `1` | `E404`: `"No match found for version 2.0.0"` |
| `npm whoami --registry=https://registry.npmjs.org/` | `1` | `E401 Unauthorized - GET https://registry.npmjs.org/-/whoami` (not authenticated in this CLI environment) |
| `npm owner ls morsetranslators --registry=https://registry.npmjs.org/` | `0` | `morsetranslators <support@morsetranslators.com>` |
| `npm access list collaborators morsetranslators --json --registry=https://registry.npmjs.org/` | `1` | `E401`: `"Unable to authenticate, your authentication token seems to be invalid."` |

### Registry & Account Conclusions

1. **`2.0.0` is confirmed unpublished**: `npm view morsetranslators` succeeded (exit `0`) and returned the complete version list `["0.0.0-stage", "1.0.0"]` (`created: 2026-12-11T01:21:44.313Z`, `1.0.0: 2026-12-11T01:23:21.417Z`, `modified: 2026-12-11T01:57:00.102Z`), with `latest` pointing to `1.0.0`. The `E404` from `npm view morsetranslators@2.0.0` is therefore a conclusive version-not-found response rather than a network, rate-limit, or authentication failure.
2. **Account identity and publish permission are unverified in this environment**: Because this CLI environment is not authenticated to npm (`npm whoami` and `npm access list collaborators` returned `E401`), publish access, 2FA configuration, and trusted-publisher settings could **not** be verified automatically. Per Issue #21 boundaries, no login was performed and no credentials or `.npmrc` files were inspected. The maintainer must complete the manual npmjs.com checks in Section 6 before any future publication authorization.

---

## 3. Final Candidate Verification Matrix (`9cd056e`)

The eight runtime, build, audit, package, compatibility, and browser commands below—plus the `npm pack` tarball audit (Section 4) and clean-consumer checks (Section 5)—were executed against the frozen baseline `9cd056e7195d128e45f89b60186fb9a617acbacd` with **zero failures** and **zero skipped checks**. `git diff --check` passed both on the frozen baseline and on the final PR diff:

| Command | Execution Scope | Exit Code | Key Observed Result |
| --- | --- | :---: | --- |
| `npm ci` | Frozen `main` (`9cd056e`) | `0` | Installed 41 packages, audited 42 packages, 0 vulnerabilities |
| `npm test` | Frozen `main` (`9cd056e`) | `0` | **20 test files passed (20/20)**, **676 tests passed (676/676)**, **0 failed**, **0 skipped** (`2.12s`) |
| `npm run build` | Frozen `main` (`9cd056e`) | `0` | Clean TypeScript build (`dist/` ESM JS + `.d.ts`) succeeded |
| `npm run typecheck:examples` | Frozen `main` (`9cd056e`) | `0` | `tsc -p tsconfig.examples.json` succeeded (0 errors) |
| `npm run audit:mpg123-wasm` | Frozen `main` (`9cd056e`) | `0` | `verified: true` (`mpg123-decoder@1.0.3`, `99,479` bytes, header `0061736d01000000`, SHA-256 `f0e9e8848367320ccb757e4092f0d6809668cfe38f43139d47b447151d7dff6b`) |
| `npm run verify:package` | Frozen `main` (`9cd056e`) | `0` | `morsetranslators-2.0.0.tgz` (`81` files, `76,107` bytes); root entry, declared subpaths, Node/browser conditions, no-peer fallback, and real Spanish `Ñ` MP3 decoding all passed |
| `npm run verify:compatibility` | Frozen `main` (`9cd056e`) | `0` | Published `1.0.0` -> `2.0.0`: 0 runtime export removals, 9 additive root exports, identical default text/WAV/MP3 behavior and legacy statuses; strict TS breaks only on exhaustive `status` switch (`ambiguous-morse`) and literal unsupported candidate (`reason`); SemVer recommendation `2.0.0` |
| `npm run browser:smoke` | Frozen `main` (`9cd056e`) | `0` | Passed in real **`Chrome/159.0.8154.58`** (all 8 checks passed; not skipped) |
| `git diff --check` | Frozen `main` (`9cd056e`) and final PR diff | `0` | Clean |

---

## 4. Exact Final Tarball Inspection (`npm pack`)

Generated directly via `npm pack --pack-destination <tmp> --json` from `9cd056e7195d128e45f89b60186fb9a617acbacd`:

| Metric | Observed Value |
| --- | --- |
| Filename | `morsetranslators-2.0.0.tgz` |
| File count | `81` (`72` files under `dist/`: 36 `.js` + 36 `.d.ts`; `9` root/docs files) |
| Compressed size | `76,107` bytes |
| Unpacked size | `267,144` bytes |
| Tarball SHA-256 | `c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc` |
| npm integrity (`sha512`) | `sha512-awFQIQ1i90qG3NLERkKQ40cFPUs1qp6I0Zp++vWL7WjFx2+QZ86ixvd6mIwKpaDToPIcWhPinOJCycMUVxhk5Q==` |

### Comparison with Phase 6.9 Tarball
The tarball generated at `9cd056e` is **byte-for-byte identical** to the Phase 6.9 tarball (`2ce2086`): same 81 files, 76,107 bytes compressed, 267,144 bytes unpacked, and identical SHA-256 `c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc`. This is expected because Phases 6.9 and 6.10 modified only repository-only release documentation (`docs/phase-6-5-release-checklist.md`, `docs/phase-6-9-release-candidate-verification.md`, `docs/phase-6-10-maintainer-release-decision.md`), none of which are in `package.json.files`.

### Model A Boundary Confirmation
- **Required files present**: All 72 `dist/` ESM JS and `.d.ts` files, `CHANGELOG.md`, `LICENSE`, `README.md`, `THIRD_PARTY_NOTICES.md`, `third-party/mpg123-COPYING.txt` (LGPL 2.1 license reference text only), `docs/migration-2.0.md`, `docs/phase-6-5-licensing-evidence.md`, `docs/phase-6-6-lgpl-wasm-audit.md`, and `package.json`.
- **Forbidden files absent (`0` hits)**: Zero files matching `mpg123-decoder`, `@wasm-audio-decoders/common`, `simple-yenc`, `.wasm`, `src/`, `tests/`, `examples/`, `scripts/`, `review-draft/`, `.npmrc`, `.env`, or credentials.

<details>
<summary>Full 81-file tarball manifest (<code>morsetranslators-2.0.0.tgz</code>)</summary>

```text
CHANGELOG.md
LICENSE
README.md
THIRD_PARTY_NOTICES.md
dist/adapters/mp3/browser.d.ts
dist/adapters/mp3/browser.js
dist/adapters/mp3/common.d.ts
dist/adapters/mp3/common.js
dist/adapters/mp3/index.d.ts
dist/adapters/mp3/index.js
dist/alphabet.d.ts
dist/alphabet.js
dist/audio/analyzer/index.d.ts
dist/audio/analyzer/index.js
dist/audio/analyzer/signal-analyzer.d.ts
dist/audio/analyzer/signal-analyzer.js
dist/audio/decoder/audio-decoder.d.ts
dist/audio/decoder/audio-decoder.js
dist/audio/decoder/auto-decoder.d.ts
dist/audio/decoder/auto-decoder.js
dist/audio/decoder/index.d.ts
dist/audio/decoder/index.js
dist/audio/detector/index.d.ts
dist/audio/detector/index.js
dist/audio/detector/morse-detector.d.ts
dist/audio/detector/morse-detector.js
dist/audio/estimator/index.d.ts
dist/audio/estimator/index.js
dist/audio/estimator/wpm-estimator.d.ts
dist/audio/estimator/wpm-estimator.js
dist/audio/filter/index.d.ts
dist/audio/filter/index.js
dist/audio/filter/morse-audio-filter.d.ts
dist/audio/filter/morse-audio-filter.js
dist/audio/frequency/fft.d.ts
dist/audio/frequency/fft.js
dist/audio/frequency/frequency-estimator.d.ts
dist/audio/frequency/frequency-estimator.js
dist/audio/frequency/index.d.ts
dist/audio/frequency/index.js
dist/audio/index.d.ts
dist/audio/index.js
dist/audio/parser/index.d.ts
dist/audio/parser/index.js
dist/audio/parser/wav-parser.d.ts
dist/audio/parser/wav-parser.js
dist/audio/timing.d.ts
dist/audio/timing.js
dist/audio/timing/farnsworth-timing.d.ts
dist/audio/timing/farnsworth-timing.js
dist/audio/types.d.ts
dist/audio/types.js
dist/audio/validate-segments.d.ts
dist/audio/validate-segments.js
dist/audio/wav.d.ts
dist/audio/wav.js
dist/audio/waveform.d.ts
dist/audio/waveform.js
dist/decoder.d.ts
dist/decoder.js
dist/encoder.d.ts
dist/encoder.js
dist/index.d.ts
dist/index.js
dist/normalize.d.ts
dist/normalize.js
dist/operational-signals.d.ts
dist/operational-signals.js
dist/profiles.d.ts
dist/profiles.js
dist/prosigns.d.ts
dist/prosigns.js
dist/types.d.ts
dist/types.js
dist/validate.d.ts
dist/validate.js
docs/migration-2.0.md
docs/phase-6-5-licensing-evidence.md
docs/phase-6-6-lgpl-wasm-audit.md
package.json
third-party/mpg123-COPYING.txt
```

</details>

---

## 5. Clean-Consumer Verification

Tested in two isolated temporary directories (cleaned up afterward; `review-draft/` untouched):

### 5.1 Consumer 1 — Core Only (No Optional Peer Installed)
- Installed packages in `package-lock.json`: `["node_modules/morsetranslators"]` (1 package).
- `npm ls --all --depth=10`: `morsetranslators@2.0.0` -> `UNMET OPTIONAL DEPENDENCY mpg123-decoder@^1.0.3`.
- `node_modules/mpg123-decoder` present: `false`.
- Runtime checks: `encode("SOS")` -> `"... --- ..."`, `decode` -> `"SOS"`, `generateWav` (`142,928` bytes) + `decodeWav` -> `"SOS"`. Calling `decodeMp3(hello-mono-64.mp3)` threw `"MP3 support requires the optional mpg123-decoder package"`.

### 5.2 Consumer 2 — Explicit `mpg123-decoder@1.0.3` Installed (Model B1 Node.js Path)
- Installed packages in `package-lock.json`: `morsetranslators@2.0.0`, `mpg123-decoder@1.0.3`, `@wasm-audio-decoders/common@9.0.7`, `@eshaz/web-worker@1.2.2`, `simple-yenc@1.0.4`.
- Lockfile confirms `node_modules/morsetranslators` has `dependencies: null` and `peerDependencies: { "mpg123-decoder": "^1.0.3" }`; the decoder tree was installed solely because the consumer explicitly requested `mpg123-decoder@1.0.3`.
- Runtime checks (`morsetranslators/mp3/node`): `hello-mono-64.mp3` decoded (`22050 Hz`, `2 ch`, `declared-length-verified`, manual `"HELLO WORLD"`, auto `decoded` / `"HELLO WORLD"`); `spanish-enye-128.mp3` (`profile: "spanish"`) decoded `"Ñ"`.

---

## 6. npm Publishing Policy & Manual Account Checklist

Because this preflight CLI environment is unauthenticated (`E401`) and `npm whoami` alone does not verify trusted-publisher authorization or 2FA settings, the maintainer must manually verify the following on **npmjs.com** before any future publication authorization:

1. **Package ownership & publish access**: Confirm the publishing npm account (`morsetranslators <support@morsetranslators.com>`) is an active owner/maintainer with write/publish access to `morsetranslators`.
2. **2FA & package publishing-access policy**: Confirm 2FA is enabled on the account and review the package's publishing-access policy on npmjs.com. Per current official npm security guidance, publishing requires 2FA (or trusted publishing for supported CI/CD), and bypass-2FA granular tokens are scheduled for deprecation—do **not** create a bypass-2FA token.
3. **Trusted Publisher status**: Check on npmjs.com whether `morsetranslators` has a configured GitHub Actions Trusted Publisher (and if so, verify the exact repository `MorseTranslatorsTeam/morse-code`, workflow filename, and environment). Do not modify trusted-publisher settings during preflight.
4. **Select future publication method**: In a separate authorization step after this PR is reviewed and merged, the maintainer must explicitly choose the publication method (interactive 2FA `npm publish`, npm staged publishing, or a separately reviewed GitHub Actions trusted-publishing workflow).

---

## 7. Draft GitHub Release Notes (`v2.0.0` — Not Published)

> **Draft only**: Do not publish until the maintainer authorizes `npm publish`, the `v2.0.0` Git tag, and the GitHub Release.

```markdown
## morsetranslators 2.0.0

### Highlights

- **Opt-in text & audio profiles**: Added opt-in profiles (`extended-punctuation`, `spanish`, `german`, `french`, and `portuguese`) while preserving `international` (ITU-R M.1677-1) as the default across text, timing, WAV, and optional MP3 APIs.
- **Profile & candidate inspection APIs**: Added `listProfiles()`, `getProfile()`, `decodeCandidates()`, ITU operational-signal helpers (`getOperationalSignals()`, `getOperationalSignal()`, `encodeOperationalSignal()`), and verified amateur-radio prosign helpers (`getProsigns()`, `getProsign()`, `encodeProsign()`).
- **Normalization & diagnostics**: Added Unicode NFC normalization, typographic punctuation aliases, and Unicode code point / UTF-16 offset details in `RangeError` diagnostics.
- **Ambiguity reporting**: Distinguished automatic WPM ambiguity (`ambiguous`) from profile character ambiguity (`ambiguous-morse`) with per-candidate reasons.
- **Reliability fixes**: Restored the 1.0.0 `RangeError` contract for missing-options invalid WAV calls in `decodeWav()`, and fixed browser MP3 example stale/in-flight result handling on profile changes.

### Breaking Changes (TypeScript Source Compatibility)

Runtime exports have no removals and default International text/WAV/MP3 outputs are preserved. Strict TypeScript consumers should review [`docs/migration-2.0.md`](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/migration-2.0.md) for two declaration changes:
1. `MorseAutoDecodeResult.status` adds the `'ambiguous-morse'` branch (affects exhaustive switches).
2. `supported: false` candidates in `ambiguous` results now require a `reason` field.

### Distribution & Licensing Boundary (Model A Core Package)

- This release covers **Model A only**: the core `morsetranslators@2.0.0` npm tarball (MIT-licensed project code, TypeScript declarations, documentation, and `third-party/mpg123-COPYING.txt` solely as LGPL 2.1 license reference text).
- The core npm tarball contains **zero runtime dependencies**, **no `mpg123-decoder`**, **no `@wasm-audio-decoders/common`**, **no `simple-yenc`**, and **no `.wasm` files**.
- Optional MP3 decoding uses `mpg123-decoder@^1.0.3` as an optional peer dependency (`optional: true`), which is not installed automatically with `morsetranslators`.
- **Models B2, C, and D** (packaged Node/Electron apps redistributing `node_modules`, browser apps bundling or serving decoder JS/WASM—including from private servers—and downstream commercial browser redistribution) are **outside** this release scope and are not pre-cleared. See [`THIRD_PARTY_NOTICES.md`](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/THIRD_PARTY_NOTICES.md) and [`docs/phase-6-7-internal-license-review.md`](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/phase-6-7-internal-license-review.md) (internal risk assessment, not legal advice).
```

---

## 8. Unresolved Risks & Preflight Conclusion

- **Unresolved licensing items (Models B2, C, D only — unchanged)**: Missing MIT `LICENSE` text in `mpg123-decoder@1.0.3` and `@wasm-audio-decoders/common@9.0.7`; unresolved `simple-yenc@1.0.4` GCC `libiberty/crc32.c` provenance; LGPL 2.1 notice/source-offer package, un-rebuilt zopfli/minifier wrapper and `puff` WASM; unverified LGPL 2.1 §6(a) browser WASM replacement/relinking workflow; unaudited later versions in `^1.0.3`.
- **Unverified account item**: npm authentication, 2FA, and trusted-publisher configuration require manual verification on npmjs.com by the maintainer (Section 6).
- **Engineering preflight result**: All automated tests (676/676), WASM audit, compatibility check, real Chrome 159 smoke test, public registry availability check (`2.0.0` unpublished), final tarball audit (byte-identical to Phase 6.9), and clean-consumer checks **passed**.

**No publication action was performed or authorized by this preflight.**
