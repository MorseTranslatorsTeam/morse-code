# Phase 6.9 Release Candidate Verification (`morsetranslators@2.0.0`)

> **Notice: Engineering Release-Candidate Verification — Not Legal Clearance or Publication Authorization**
>
> This document records reproducible engineering verification of the `morsetranslators@2.0.0` release candidate against the Model A / Model B1 verification scope defined in Issue #17. It is **not** a formal legal opinion, **not** legal clearance, and **not** an authorization to run `npm publish`, create a Git tag, or create a GitHub Release.
>
> Models **B2, C, and D** (packaged Node/Electron redistribution, browser JS/WASM bundling, and downstream commercial browser redistribution) remain outside the verified core-package boundary and retain their documented unresolved licensing items.

Verification date: `2026-12-13`

---

## 1. Frozen Verification Baseline

| Item | Verified Value |
| --- | --- |
| Baseline branch / commit | `origin/main` @ `2ce208697a2fc494a88661151e415540029d2d25` |
| Verification branch | `release/phase-6-9-v2-verification` |
| Post-merge CI on `main` | Passed (GitHub Actions run `#49060662350`) |
| Operating system & arch | macOS `15.3.2` (Build `24D81`), `Darwin 24.3.0 arm64` |
| Node.js | `v22.20.0` |
| npm | `11.19.0` |
| Working tree status at start | No tracked-file modifications; `review-draft/` is present as an untracked, non-ignored local directory (`git status --short`: `?? review-draft/`; `git check-ignore -v review-draft/`: no match), untouched and excluded from commits and tarball |
| `package.json` name / version | `morsetranslators` / `2.0.0` |
| `package-lock.json` root name / version | `morsetranslators` / `2.0.0` |
| Runtime `dependencies` | None (`null`) |
| `peerDependencies` | `{ "mpg123-decoder": "^1.0.3" }` |
| `peerDependenciesMeta` | `{ "mpg123-decoder": { "optional": true } }` |

---

## 2. Full Verification Matrix

The eight runtime, build, audit, package, compatibility, and browser commands below—as well as the `npm pack` tarball inspection (Section 3) and isolated consumer checks (Section 4)—were executed against the frozen baseline (`origin/main` @ `2ce208697a2fc494a88661151e415540029d2d25`) with **zero failures** and **zero skipped checks**. `git diff --check` was executed both on the frozen baseline and again after completing the PR documentation changes in `release/phase-6-9-v2-verification` (exit code `0` in both runs):

| Command | Execution Scope | Exit Code | Key Observed Result |
| --- | --- | :---: | --- |
| `npm ci` | Frozen baseline (`2ce2086`) | `0` | Installed 41 packages, audited 42 packages, 0 vulnerabilities |
| `npm test` | Frozen baseline (`2ce2086`) | `0` | **20 test files passed (20/20)**, **676 tests passed (676/676)**, **0 failed**, duration `2.53s` |
| `npm run build` | Frozen baseline (`2ce2086`) | `0` | Clean TypeScript build (`dist/` ESM JS + `.d.ts`) succeeded |
| `npm run typecheck:examples` | Frozen baseline (`2ce2086`) | `0` | `tsc -p tsconfig.examples.json` succeeded with 0 errors |
| `npm run audit:mpg123-wasm` | Frozen baseline (`2ce2086`) | `0` | `verified: true` (`mpg123-decoder@1.0.3`, `99,479` bytes, header `0061736d01000000`, SHA-256 `f0e9e8848367320ccb757e4092f0d6809668cfe38f43139d47b447151d7dff6b`) |
| `npm run verify:package` | Frozen baseline (`2ce2086`) | `0` | `morsetranslators-2.0.0.tgz` (`81` files, `76,107` bytes); verified root entry, declared subpaths, Node/browser conditions, no-peer fallback, and real Spanish `Ñ` MP3 decoding |
| `npm run verify:compatibility` | Frozen baseline (`2ce2086`) | `0` | Compared published `1.0.0` vs. candidate `2.0.0` tarball (see Section 2.1) |
| `npm run browser:smoke` | Frozen baseline (`2ce2086`) | `0` | Passed in real **`Chrome/159.0.8154.58`** (see Section 2.2) |
| `git diff --check` | Frozen baseline (`2ce2086`) and final PR diff (`release/phase-6-9-v2-verification`) | `0` | Clean (no whitespace/conflict markers in PR documentation diff) |

### 2.1 Compatibility Check (`1.0.0` -> `2.0.0` Candidate)

- **Runtime exports**: Zero removals across root, `./mp3`, `./mp3/node`, and `./mp3/browser`. Nine additive root exports (`decodeCandidates`, `encodeOperationalSignal`, `encodeProsign`, `getOperationalSignal`, `getOperationalSignals`, `getProfile`, `getProsign`, `getProsigns`, `listProfiles`).
- **Default runtime behavior**: Identical default root text/WAV outputs, identical default Node MP3 manual/auto decode (`hello-mono-64.mp3`), identical legacy automatic-decode statuses (`decoded`, `ambiguous`, `unsupported-morse`, `no-signal`, `no-match`), preserved `RangeError` type and legacy message prefixes.
- **TypeScript source compatibility (expected breaking changes documented in `docs/migration-2.0.md`)**:
  - Typical non-exhaustive TypeScript consumer: compiles on both `1.0.0` and `2.0.0`.
  - Exhaustive `status` switch: fails on candidate due to new `ambiguous-morse` branch.
  - Literal unsupported candidate construction: fails on candidate due to required `reason` field.
  - SemVer recommendation reported by script: `2.0.0`.

### 2.2 Browser Smoke Test (`Chrome/159.0.8154.58`)

Executed against real local Chrome (`Chrome/159.0.8154.58`, **not skipped**):
- Browser MP3 Spanish `Ñ` manual / auto decode: `Ñ` / `Ñ`
- Browser MP3 default International rejection: `unsupported-morse`
- Profile-aware WAV manual / auto decode: `MAÑANA` / `MAÑANA`
- Default International WAV decode: `SOS`; accented text rejected
- Unknown profile and input limit rejected before Worker creation
- Profile change clears stale results (`""`) and discards in-flight request results (`""`)
- CSP blocked WASM as expected with diagnostic message: `MP3 decoding was blocked by Content Security Policy. Check script-src wasm-unsafe-eval and worker-src blob.`

*(Note: this smoke test exercises the local repository example with the dev-installed `mpg123-decoder@1.0.3`; it is an engineering functionality test and does not change the Model C browser-bundling licensing boundary.)*

---

## 3. Actual `npm pack` Tarball Inspection

Generated directly via `npm pack --pack-destination <tmp> --json` from `2ce208697a2fc494a88661151e415540029d2d25`:

| Metric | Observed Value |
| --- | --- |
| Filename | `morsetranslators-2.0.0.tgz` |
| File count | `81` (`72` files under `dist/`: 36 `.js` + 36 `.d.ts`; `9` root/docs files) |
| Compressed size | `76,107` bytes |
| Unpacked size | `267,144` bytes |
| Tarball SHA-256 | `c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc` |
| npm integrity (`sha512`) | `sha512-awFQIQ1i90qG3NLERkKQ40cFPUs1qp6I0Zp++vWL7WjFx2+QZ86ixvd6mIwKpaDToPIcWhPinOJCycMUVxhk5Q==` |

### Required Files Present (All Verified)
- `dist/` runtime ESM JS (36 files) and TypeScript declarations (36 files)
- `CHANGELOG.md`
- `LICENSE`
- `README.md` (includes Phase 6.8 `Distribution and Licensing Boundaries` section)
- `THIRD_PARTY_NOTICES.md` (includes Phase 6.8 mixed-license & unresolved-gap disclosures)
- `third-party/mpg123-COPYING.txt` (LGPL 2.1 license reference text only)
- `docs/migration-2.0.md`
- `docs/phase-6-5-licensing-evidence.md`
- `docs/phase-6-6-lgpl-wasm-audit.md`
- `package.json`

### Forbidden Files Absent (Zero Hits)
- `mpg123-decoder` package files: **0**
- `@wasm-audio-decoders/common` package files: **0**
- `simple-yenc` package files: **0**
- Any `.wasm` payload: **0**
- `src/`, `tests/`, `examples/`, `scripts/`: **0**
- `review-draft/` or local audit temporary files: **0**

---

## 4. Isolated Consumer Installation Verification (Optional Peer Behavior)

Two fresh, isolated consumer projects were created in temporary directories and tested against the real packed `morsetranslators-2.0.0.tgz`:

### 4.1 Consumer 1 — Core Only (Without Installing `mpg123-decoder`)

- Install command: `npm install <path-to>/morsetranslators-2.0.0.tgz`
- `npm ls --all --depth=10`:
  ```text
  consumer-no-peer
  `-- morsetranslators@2.0.0
    `-- UNMET OPTIONAL DEPENDENCY mpg123-decoder@^1.0.3
  ```
- `package-lock.json` installed packages: `["node_modules/morsetranslators"]` (1 package only).
- `node_modules/mpg123-decoder` exists: **`false`** (npm did **not** auto-install the optional peer).
- Runtime check:
  - `encode("SOS")` -> `"... --- ..."`
  - `decode("... --- ...")` -> `"SOS"`
  - `generateWav("SOS", { wpm: 20 })` -> `142,928` bytes; `decodeWav(...)` -> `"SOS"`
  - `decodeMp3(truncatedFrame)` rejected malformed input before decoder import (`"Truncated MP3 frame"`), and `npm run verify:package` separately confirmed that calling `decodeMp3` with a valid MP3 without the peer throws the documented missing-peer error (`MP3 support requires the optional mpg123-decoder package`).

### 4.2 Consumer 2 — Explicit `mpg123-decoder@1.0.3` Installation (Model B1 Node.js Path)

- Install command: `npm install <path-to>/morsetranslators-2.0.0.tgz mpg123-decoder@1.0.3`
- `npm ls --all --depth=10`:
  ```text
  consumer-with-peer
  +-- morsetranslators@2.0.0
  | `-- mpg123-decoder@1.0.3 deduped
  `-- mpg123-decoder@1.0.3
    `-- @wasm-audio-decoders/common@9.0.7
      +-- @eshaz/web-worker@1.2.2
      `-- simple-yenc@1.0.4
  ```
- Lockfile dependency boundary:
  - `node_modules/morsetranslators` has `dependencies: null` and `peerDependencies: { "mpg123-decoder": "^1.0.3" }`.
  - The 4 decoder-chain packages (`mpg123-decoder@1.0.3`, `@wasm-audio-decoders/common@9.0.7`, `@eshaz/web-worker@1.2.2`, `simple-yenc@1.0.4`) appear solely because the consumer explicitly installed `mpg123-decoder@1.0.3`.
- Runtime check (`morsetranslators/mp3/node`):
  - `hello-mono-64.mp3`: `sampleRate: 22050`, `channels: 2`, `integrity: "declared-length-verified"`, `decodeMp3Morse` -> `"HELLO WORLD"`, `decodeMp3Auto` -> `{ status: "decoded", text: "HELLO WORLD" }`.
  - `spanish-enye-128.mp3` (`profile: "spanish"`): `decodeMp3Morse` -> `"Ñ"`.

---

## 5. Known Limitations and Unresolved Licensing Items

- **Engineering limitations**: As documented in `README.md`, WAV/MP3 decoding expects clean signals, automatic decoding does not infer Farnsworth timing or apply filtering automatically, and browser MP3 decoding requires WebAssembly, Web Worker, and compatible CSP (`wasm-unsafe-eval` / `blob:` worker).
- **Unresolved licensing items (affecting Models B2, C, and D — NOT resolved by this phase)**:
  - Missing verbatim MIT `LICENSE` text in `mpg123-decoder@1.0.3` and `@wasm-audio-decoders/common@9.0.7`.
  - Unresolved `simple-yenc@1.0.4` CRC32 provenance (`src/simple-yenc.js` lines 1–19 vs. GCC `libiberty/crc32.c`, `GPL-2.0-or-later` with compiled-version linking exception).
  - LGPL 2.1 notice package (`COPYING`, `AUTHORS`), corresponding-source delivery, un-rebuilt zopfli/minifier wrapper and `puff` WASM, and unverified LGPL 2.1 §6(a) browser WASM replacement/relinking workflow.
  - Unaudited later versions within `mpg123-decoder@^1.0.3`.

---

## 6. Conclusion

From an engineering standpoint, `morsetranslators@2.0.0` at `2ce208697a2fc494a88661151e415540029d2d25` passes all automated tests (676/676), TypeScript checks, frozen WASM identity audit, package verification, `1.0.0` compatibility matrix, real Chrome browser smoke test, real `npm pack` content audit, and isolated no-peer / with-peer consumer checks.

**This report is engineering verification evidence only.** It does **not** constitute legal advice, legal clearance, or publication authorization. Formal release approval, `npm publish`, Git tagging, and GitHub Release creation remain blocked pending independent review of this PR and an explicit maintainer decision for the target distribution boundary.
