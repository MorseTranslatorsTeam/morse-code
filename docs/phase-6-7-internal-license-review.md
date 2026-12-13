# Phase 6.7 Internal LGPL 2.1 Risk Assessment and Release-Path Decision

> **Notice: Internal AI-Assisted Risk Assessment — Not Legal Advice**
>
> This document is an internal, evidence-based license-risk assessment prepared by project maintainers with automated tooling assistance. It is **not** a formal legal opinion, **not** legal advice, **not** a legal certification, and **not** a guarantee of license compliance.
>
> This report does **not** mark the licensing gate complete, does **not** authorize `npm publish`, does **not** authorize creating a Git tag or GitHub Release, and does **not** modify runtime code, dependencies, peer ranges, or the WASM distribution strategy. It awaits independent review and an explicit maintainer decision.

Assessment date: 2026-12-13  
Baseline commit: `main` (`aa9e676`, post-Phase 6.6)  
Related evidence:
- [docs/phase-6-5-licensing-evidence.md](phase-6-5-licensing-evidence.md)
- [docs/phase-6-6-lgpl-wasm-audit.md](phase-6-6-lgpl-wasm-audit.md)
- [docs/phase-6-5-release-checklist.md](phase-6-5-release-checklist.md)
- [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)
- [third-party/mpg123-COPYING.txt](../third-party/mpg123-COPYING.txt)

---

## 1. Executive Summary

The licensing risk of `morsetranslators@2.0.0` is **not uniform across distribution models**. The key factual boundary established by inspecting the real packed candidate tarball (`morsetranslators-2.0.0.tgz`) and source code is:

- `morsetranslators` itself is 100% MIT-licensed project code (`LICENSE`, `Copyright (c) 2026 MorseTranslatorsTeam`).
- The candidate npm tarball contains **zero runtime dependencies**, **zero `.wasm` files**, **zero `mpg123-decoder` or `@wasm-audio-decoders/common` files**, and **zero `libmpg123` source code, headers, or derived constants**.
- `mpg123-decoder` is declared solely as an **optional peer dependency** (`peerDependencies: { "mpg123-decoder": "^1.0.3" }`, `peerDependenciesMeta.mpg123-decoder.optional: true`). Under npm, installing `morsetranslators` alone does **not** automatically install `mpg123-decoder`.
- The MP3 adapters ([src/adapters/mp3/index.ts](../src/adapters/mp3/index.ts) and [src/adapters/mp3/browser.ts](../src/adapters/mp3/browser.ts)) invoke `mpg123-decoder` exclusively through a runtime dynamic `import('mpg123-decoder')` and call its public JavaScript API (`MPEGDecoder`, `MPEGDecoderWebWorker`, `.ready`, `.decode()`, `.free()`).

Because LGPL 2.1 obligations attach to **copying, modifying, and distributing the Library (or a work containing portions of the Library)**—and explicitly exclude a separate "work that uses the Library" distributed in isolation (LGPL 2.1 Section 5)—publishing the core `morsetranslators` npm tarball alone has a materially different and lower risk profile than bundling `mpg123-decoder` into a browser application or redistributing a combined bundle.

### Summary Decision Table

| Distribution Model | Who Conveys LGPL `libmpg123` WASM? | Apparent Risk Rating | Confidence | Practical Assessment |
| --- | --- | --- | --- | --- |
| **A. Publishing only the `morsetranslators` npm package** | **Not conveyed** by `morsetranslators` tarball | **Low** | High (artifact boundary); Medium-High (legal interpretation) | Separable from browser bundling. Core tarball contains no LGPL code or WASM; MP3 adapter is a "work that uses the Library" in isolation (LGPL 2.1 §5). Requires clear boundary documentation and keeping `peerDependenciesMeta.optional: true`. |
| **B. Node.js consumer separately installs `mpg123-decoder`** | **npm registry** conveys to the consumer; consumer runs it locally (not distributed). If a vendor republishes `node_modules` / a packaged app, **that vendor** conveys it. | **Low** (for `morsetranslators` maintainer) / **Medium** (for a vendor redistributing a packaged Node app) | High | Running a program using the Library is outside LGPL 2.1 (§0). `morsetranslators` does not redistribute the decoder. Any downstream vendor who redistributes `node_modules` or a bundled Node binary assumes LGPL 2.1 §4/§6 and third-party notice obligations. |
| **C. Browser application bundles `mpg123-decoder` / WASM** | **The browser application operator / distributor** conveys the combined JS+WASM bundle to every visitor's browser | **High** (as-is, without a compliance package) | High | Inlining compressed LGPL WASM inside JS (`EmscriptenWasm.js`) and stringifying it into a Blob Worker does **not** fit LGPL 2.1 §6(b) shared-library linking. Distributor faces §6 notice, LGPL copy, §6(a)/(c)/(d) corresponding source + relinking/replacement duties, plus missing upstream MIT license texts and un-rebuilt `puff` WASM. |
| **D. Downstream product redistributes a browser bundle** | **Downstream distributor** conveys the combined product + LGPL WASM + transitive dependencies | **High / Blocked** (for turnkey pass-through from this repo today) | High | Same §6 obligations as Model C, plus commercial/proprietary terms must allow customer modification and reverse engineering for debugging (§6 para 1), downstream must deliver its own source/relinking materials, and `^1.0.3` peer range is unaudited beyond `1.0.3`. |

### Recommended Internal Release Boundary (Pending Review)

Without changing dependencies or removing MP3 functionality today, the lowest-risk, lowest-maintenance internal path is **Option 1 + Option 2** (see Section 8):
1. Treat **Model A** (publishing `morsetranslators` to npm with `mpg123-decoder` kept strictly as an optional peer) and **Model B** (local consumer installation in Node.js) as the supported scope of a core package release, **provided** documentation explicitly states that **Models C and D (bundling/redistributing `mpg123-decoder` in a browser app or downstream product) are not covered or pre-cleared by the core package release**.
2. Do **not** claim LGPL compliance for browser bundles until either (a) a complete notice/source-offer/relinking package is built and reviewed, or (b) the browser adapter/decoder architecture is changed to an externally replaceable WASM or non-LGPL decoder.
3. Keep the release gate **closed** until independent ChatGPT review of this report is complete and the maintainer records an explicit decision.

---

## 2. Exact Artifact and Dependency Inventory

All package metadata, tarballs, and upstream commits below were verified directly against the local workspace (`npm pack`), `package-lock.json`, `node_modules`, npm registry metadata (`npm view`), and GitHub API tree queries at the exact recorded commits on 2026-12-13.

### Locked Dependency Graph

```text
morsetranslators@2.0.0 (MIT)
├── runtime dependencies: (none)
├── optional peerDependencies:
│   └── mpg123-decoder@^1.0.3 (optional: true; audited ONLY at 1.0.3)
│       ├── embeds libmpg123 WASM (99,479 bytes, LGPL-2.1, submodule 08247b31)
│       └── @wasm-audio-decoders/common@9.0.7 (declared MIT; no license file)
│           ├── embeds modified puff WASM + source (zlib-style Mark Adler notice)
│           ├── @eshaz/web-worker@1.2.2 (Apache-2.0; Copyright 2020 Google LLC)
│           └── simple-yenc@1.0.4 (MIT; Copyright 2021-2023 Ethan Halsall)
└── devDependencies (not shipped in morsetranslators tarball):
    ├── mpg123-decoder@1.0.3 (test & WASM audit only)
    ├── simple-yenc@1.0.4 (WASM audit script only)
    ├── typescript@^5.9.3
    └── vitest@^5.1.2
```

### Artifact Identity Table

| Artifact | Exact Version | Registry Integrity (`sha512`) | Tarball SHA-256 | Source Repository & Exact Commit | Tarball Size / Files | Transformation / Embedding Status |
| --- | --- | --- | --- | --- | --- | --- |
| `morsetranslators` (candidate) | `2.0.0` | `sha512-UDX6nyd/+NhpXqRmAO1O/SAlL4luaOhlpPOkeJpTraEqh1Q5xlEwX4ZEc9akxKAQX0CYpzGEv2Jh0tvgdkoF8w==` | `89b6581ede2035850edb704f94f16a4da603acda74f63c5ba9d425066dc18504` | `https://github.com/MorseTranslatorsTeam/morse-code` (`aa9e676`) | 73,755 B (260,004 B unpacked) / 81 files | TypeScript compiled to ESM JS + `.d.ts` in `dist/`; no `.wasm`, no `mpg123-decoder`, no bundled dependencies |
| `mpg123-decoder` | `1.0.3` | `sha512-+fjxnWigodWJm3+4pndi+KUg9TBojgn31DPk85zEsim7C6s0X5Ztc/hQYdytXkwuGXH+aB0/aEkG40Emukv6oQ==` | `5207b35109ec884e7d47ab89b670bc86438399f681e1a6c26716003b3949cc5c` | `https://github.com/eshaz/wasm-audio-decoders` (`8f2428c1cd96b54dab74836c8471ff75fe35cbee`) | 191,282 B unpacked / 9 files | Auto-generated `src/EmscriptenWasm.js` embeds zopfli+yenc-compressed WASM; `dist/mpg123-decoder.min.js` is minified bundle |
| Embedded `libmpg123` (inside `mpg123-decoder@1.0.3`) | `1.29.0` (configure) | N/A (embedded in `src/EmscriptenWasm.js`) | Uncompressed WASM SHA-256: `f0e9e8848367320ccb757e4092f0d6809668cfe38f43139d47b447151d7dff6b` (99,479 B) | `https://github.com/madebr/mpg123.git` (`08247b317163175e62035893af3ff9e71a5dfefd`) | Embedded inside 1 WASM binary | Compiled with Emscripten 4.0.7 + C bridge (`mpeg_frame_decoder.c`), then zopfli/yenc-compressed into JS; byte-identical WASM verified in Phase 6.6 |
| `@wasm-audio-decoders/common` | `9.0.7` | `sha512-WRaUuWSKV7pkttBygml/a6dIEpatq2nnZGFIoPTc5yPLkxL6Wk4YaslPM98OPQvWacvNZ+Py9xROGDtrFBDzag==` | `052220a48a739f2de5419d35dd393ebd89b06ffa2b69f4e9cd6742bfd7c37070` | `https://github.com/eshaz/wasm-audio-decoders` (`e4f7eef8cda48719a884023582d8efc5b8d76f6c`) | 10 files | Contains unminified JS + `src/puff/*` C source and build script; `src/WASMAudioDecoderCommon.js` embeds compiled `puff` WASM as `puffString` |
| Embedded `puff` (inside `@wasm-audio-decoders/common@9.0.7`) | `2.3` (21 Jan 2013, modified) | N/A (source & embedded WASM in common) | N/A (not independently rebuilt) | Orig: `https://github.com/madler/zlib/tree/master/contrib/puff`; modified copy in `eshaz/wasm-audio-decoders` (`e4f7eef8...`) | 4 files in `src/puff/` + embedded WASM string | Explicitly modified to inline into library (`src/puff/README`); compiled WASM embedded in `WASMAudioDecoderCommon.js` (`puffString`), not independently rebuilt |
| `@eshaz/web-worker` | `1.2.2` | `sha512-WxXiHFmD9u/owrzempiDlBB1ZYqiLnm9s6aPc8AlFQalq2tKmqdmMr9GXOupDgzXtqnBipj8Un0gkIm7Sjf8mw==` | `92af6282372f58bba0bc3afbb6df63136e3efd9ab9afa4262be0de0d6ccb682d` | `https://github.com/eshaz/web-worker` (`8d1e4bbf49f283fe59fdda20f633286148770696`) | 9,172 B (30,716 B unpacked) / 8 files | Unminified ESM (`browser.js`, `node.js`) and CJS (`cjs/browser.js`, `cjs/node.js`) |
| `simple-yenc` | `1.0.4` | `sha512-5gvxpSd79e9a3V4QDYUqnqxeD4HGlhCakVpb6gMnDD7lexJggSBJRBO5h52y/iJrdXRilX9UCuDaIJhSWm5OWw==` | `52151d29797654e08019f3d45e5f22c16ebc3c356258b00926aa4db636012fbd` | `https://github.com/eshaz/simple-yenc` (`3f87552b39abc2791f1e5331cb444a2726abeb86`) | 8,276 B (23,416 B unpacked) / 9 files | Source (`src/simple-yenc.js`) plus Rollup builds (`dist/esm.js`, `dist/index.js`); README notes default CRC32 adapted from GCC `libiberty/crc32.c` |

### Verified `morsetranslators-2.0.0.tgz` Non-`dist/` Contents

`npm pack` produces 81 files: 72 compiled JS/declaration files under `dist/` plus exactly 9 root/docs files:
- `CHANGELOG.md`
- `LICENSE`
- `README.md`
- `THIRD_PARTY_NOTICES.md`
- `docs/migration-2.0.md`
- `docs/phase-6-5-licensing-evidence.md`
- `docs/phase-6-6-lgpl-wasm-audit.md`
- `package.json`
- `third-party/mpg123-COPYING.txt`

No `src/`, `tests/`, `examples/`, `scripts/`, `review-draft/`, `.wasm` files, or `mpg123-decoder` files are present.

---

## 3. License Text and Copyright Evidence Matrix

This matrix records only what is **actually present** in the published npm tarballs and exact upstream Git commits. Missing notices are recorded as unresolved gaps and are **not** fabricated.

| Artifact | `package.json` `license` Field | LICENSE / COPYING / NOTICE in npm Tarball | Copyright & License Headers in Published Source Files | Upstream Root License Files at Exact Commit | Evidence Status / Gap |
| --- | --- | --- | --- | --- | --- |
| `morsetranslators@2.0.0` | `MIT` | `LICENSE` (full MIT text, `Copyright (c) 2026 MorseTranslatorsTeam`); `THIRD_PARTY_NOTICES.md`; `third-party/mpg123-COPYING.txt` | None required beyond `LICENSE`; no third-party code copied into `src/` | `LICENSE` | Complete for project code |
| `mpg123-decoder@1.0.3` | `MIT` | **None** (no `LICENSE`, `COPYING`, or `NOTICE`) | `dist/mpg123-decoder.min.js` line 1: `/* Copyright 2021-2025 Ethan Halsall. This file is part of wasm-audio-decoders. https://github.com/eshaz/wasm-audio-decoders */`; `src/*.js` have **no** copyright or license headers; `src/EmscriptenWasm.js` marked auto-generated | **None** (root contains only `README.md`, which states project-originated source is MIT and external submodules may differ) | **GAP**: No verbatim MIT permission notice text in tarball or upstream repo. Owner to resolve: Ethan Halsall (`eshaz/wasm-audio-decoders`). |
| Embedded `libmpg123` (`08247b31`) | N/A | **None** in `mpg123-decoder@1.0.3` tarball | Stripped/compiled into WASM binary; no copyright or LGPL notice in `EmscriptenWasm.js` or `mpg123-decoder.min.js` | `COPYING` (LGPL 2.1 + GPL 2 text; `Copyright (c) 1995-2020 by Michael Hipp and others`, maintainer Thomas Orgis), `AUTHORS`, `README` | **GAP in upstream npm tarball**: `mpg123-decoder` does not ship `COPYING` or `AUTHORS`. This repo ships `third-party/mpg123-COPYING.txt` (whitespace-normalized) but not `AUTHORS`. |
| `@wasm-audio-decoders/common@9.0.7` | `MIT` | **None** (no `LICENSE`, `COPYING`, or `NOTICE`) | Ethan Halsall's JS files (`WASMAudioDecoderCommon.js`, `WASMAudioDecoderWorker.js`, `utilities.js`) have **no** copyright or license headers | **None** (same monorepo root `README.md`) | **GAP**: No verbatim MIT permission notice text in tarball or upstream repo. Owner to resolve: Ethan Halsall (`eshaz/wasm-audio-decoders`). |
| Embedded `puff` (in `@wasm-audio-decoders/common@9.0.7`) | N/A | `src/puff/README`, `src/puff/puff.h`, `src/puff/puff.c` included in tarball | `puff.h`: `Copyright (C) 2002-2013 Mark Adler, all rights reserved` + 3-clause zlib-style license; `puff.c` references `puff.h`; `src/puff/README` states: *"This copy of puff has been altered from the original to be inlined into this library."* | Same files at `e4f7eef8...` | Source notice present & alteration marked in npm tarball. **Gap for bundled JS**: minified browser bundles typically strip comments and omit `src/puff/*`, and `puffString` WASM was not independently rebuilt. |
| `@eshaz/web-worker@1.2.2` | `Apache-2.0` | `LICENSE` (full 201-line Apache-2.0 text); no `NOTICE` file | `browser.js`, `node.js`, `cjs/browser.js`, `cjs/node.js` all carry `Copyright 2020 Google LLC` + Apache-2.0 header | `LICENSE`, `README.md` | Complete in npm tarball. Note: Apache-2.0 §4(a) requires giving recipients a copy of the License when redistributing in source or object (bundled) form. |
| `simple-yenc@1.0.4` | `MIT` | `LICENSE` (`Copyright 2021-2023 Ethan Halsall` + full MIT text) | `package.json` + `LICENSE` | `LICENSE`, `README.md` | Complete in npm tarball. Minor provenance note: `README.md` states default CRC32 function was adapted from GCC `libiberty/crc32.c` (unverified whether copyrightable expression was copied). |

---

## 4. Distribution-Model Assessments

Each model explicitly separates **artifacts conveyed by this repository's npm package** from **artifacts conveyed by a consumer or downstream distributor**.

### Model A: Publishing Only the `morsetranslators` npm Package

- **Artifacts conveyed by `morsetranslators`**: Only the 81 files in `morsetranslators-2.0.0.tgz` (project-authored TypeScript compiled to `dist/`, `LICENSE`, `README.md`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`, `third-party/mpg123-COPYING.txt`, and Phase 6.5/6.6 docs). **Zero** files from `mpg123-decoder`, `@wasm-audio-decoders/common`, `@eshaz/web-worker`, `simple-yenc`, `libmpg123`, or `puff` are conveyed.
- **npm optional peer behavior**: Verified in `scripts/verify-package.mjs`. Because `mpg123-decoder` is listed in `peerDependencies` with `peerDependenciesMeta.mpg123-decoder.optional: true`, running `npm install morsetranslators` installs **only** `morsetranslators` (`added 1 package`). No decoder or WASM is downloaded or installed unless the user explicitly installs `mpg123-decoder`.
- **Adapter code vs. decoder binary**:
  - [src/adapters/mp3/index.ts](../src/adapters/mp3/index.ts) (33 lines) performs `await import('mpg123-decoder')` inside `decodeMp3()` and calls `new mod.MPEGDecoder()`, `.ready`, `.decode()`, and `.free()`.
  - [src/adapters/mp3/browser.ts](../src/adapters/mp3/browser.ts) (57 lines) performs `await import('mpg123-decoder')` inside `decodeMp3()` and calls `new MPEGDecoderWebWorker()`, `.ready`, `.decode()`, and `.free()`.
  - [src/adapters/mp3/common.ts](../src/adapters/mp3/common.ts) implements pure MP3 header/frame validation and PCM normalization without any `libmpg123` header files, constants, or source derivatives.
- **License analysis**:
  - **Established fact**: The tarball conveys no copy or portion of `libmpg123`.
  - **Reasonable interpretation**: Under LGPL 2.1 Section 5 (para 1), a program containing no derivative of any portion of the Library that is designed to work with the Library is a *"work that uses the Library"* and, **in isolation**, *"is not a derivative work of the Library, and therefore falls outside the scope of this License."*
  - **Assumptions**: (1) `npm` and other package managers continue honoring `peerDependenciesMeta.*.optional: true` and do not auto-install optional peers; (2) publishing `morsetranslators` without bundling `mpg123-decoder` does not constitute distributing a combined executable under Section 6.
  - **Unresolved question**: Whether `docs/phase-6-5-licensing-evidence.md` / `THIRD_PARTY_NOTICES.md` should also state even more prominently that the core release covers only Model A/B and does not pre-clear browser bundling.
- **Risk rating**: **Low** (Confidence: High on artifact boundary; Medium-High on legal interpretation).

### Model B: A Node.js Consumer Separately Installs `mpg123-decoder`

- **Artifacts conveyed by `morsetranslators`**: Same as Model A (core package only).
- **Artifacts conveyed by third parties**: When a Node.js user runs `npm install morsetranslators mpg123-decoder`, the **npm registry** conveys `mpg123-decoder@1.0.3` (and its transitive dependencies) directly to the user. `morsetranslators` never hosts, bundles, or redistributes `mpg123-decoder`.
- **Sub-case B1 — End user runs the code locally / on a private server**:
  - **Established fact**: LGPL 2.1 Section 0 explicitly states: *"Activities other than copying, distribution and modification are not covered by this License; they are outside its scope. The act of running a program using the Library is not restricted..."*
  - **Reasonable interpretation**: Neither `morsetranslators` nor a Node.js user running the installed packages internally triggers LGPL 2.1 redistribution obligations.
  - **Risk rating for `morsetranslators` maintainer**: **Low** (Confidence: High).
- **Sub-case B2 — Downstream vendor redistributes the installed `node_modules` or a packaged Node application (e.g., Electron, Docker image, single-executable app)**:
  - **Artifacts conveyed by downstream vendor**: The vendor now distributes `mpg123-decoder@1.0.3` (containing LGPL `libmpg123` WASM), `@wasm-audio-decoders/common@9.0.7` (containing modified `puff`), `@eshaz/web-worker@1.2.2` (Apache-2.0), and `simple-yenc@1.0.4` (MIT).
  - **Reasonable interpretation**: The redistributing vendor triggers LGPL 2.1 Section 4 (if conveying the Library as a separate package) and/or Section 6 (if conveying a combined work/executable), plus Apache-2.0 §4 and MIT notice obligations. Note that in an unbundled Node `node_modules` tree, replacing `node_modules/mpg123-decoder` is technically much closer to a replaceable module mechanism than a minified browser bundle, **but** the upstream `mpg123-decoder@1.0.3` tarball itself omits `COPYING`, `AUTHORS`, and an MIT `LICENSE` file, so the vendor still inherits those upstream notice gaps.
  - **Risk rating for downstream redistributor**: **Medium** (Confidence: Medium-High).

### Model C: A Browser Application Bundles `mpg123-decoder` / WASM

- **Artifacts conveyed by `morsetranslators`**: Same as Model A (core package only).
- **Artifacts conveyed by the browser application operator**: When a web application imports `morsetranslators/mp3` (or `morsetranslators/mp3/browser`) with `mpg123-decoder` installed and bundles it (via Vite, Webpack, esbuild, Rollup, etc.), the built JavaScript assets served to every browser client **contain and convey**:
  1. `morsetranslators` MIT code (`dist/adapters/mp3/browser.js`, etc.).
  2. `mpg123-decoder` wrapper JS + the compressed 99,479-byte LGPL 2.1 `libmpg123` WASM payload embedded as a `dynEncode` string inside `src/EmscriptenWasm.js` (or `dist/mpg123-decoder.min.js`).
  3. `@wasm-audio-decoders/common` JS + the embedded compiled `puff` WASM string (`puffString`) used to decompress the `libmpg123` WASM at runtime.
  4. `simple-yenc` decode code (MIT) and `@eshaz/web-worker` browser shim (Apache-2.0, `Copyright 2020 Google LLC` — though in browsers `globalThis.Worker` is preferred, bundlers may still include the import unless tree-shaken).
- **Why this is structurally difficult under LGPL 2.1**:
  - Serving JavaScript/WASM to a user's browser is widely treated in open-source compliance practice as **distribution** of object/executable form to the recipient.
  - Because the `libmpg123` WASM is compressed and embedded directly inside the bundled JS—and then stringified via `Function.prototype.toString()` into a `Blob` Web Worker (`WASMAudioDecoderWorker.js`)—the bundle is a combined work containing portions of the Library (LGPL 2.1 Section 5 para 2 & Section 6).
  - Section 6(b) (*"uses at run time a copy of the library already present on the user's computer system"*) does **not** fit a browser bundle where the compressed WASM is delivered inside the app's own JS bundle.
  - Therefore, a browser distributor relying on LGPL 2.1 Section 6 must satisfy the notice + license-copy + modification/reverse-engineering-permission terms **and** one of Section 6(a), 6(c), or 6(d) (corresponding source for `libmpg123` plus relinkable object/source of the work that uses the Library, along with scripts/utilities needed to reproduce the executable).
  - In addition, bundlers/minifiers typically strip the 1-line Ethan Halsall banner and `Google LLC` Apache-2.0 header, and omit `src/puff/puff.h` and `simple-yenc/LICENSE`, creating MIT, Apache-2.0, and zlib notice omissions unless explicitly preserved.
- **Risk rating**: **High** (as-is, without a compliance package and replacement/relinking workflow) (Confidence: High).

### Model D: A Downstream Product Redistributes a Browser Bundle

- **Artifacts conveyed by `morsetranslators`**: Same as Model A (core package only).
- **Artifacts conveyed by the downstream product**: All Model C artifacts plus the downstream product's own application code (which may be proprietary/commercial).
- **Additional compounding obligations**:
  1. **Modification & reverse-engineering permission (LGPL 2.1 §6 para 1)**: The downstream product's license/EULA **must** permit *"modification of the work for the customer's own use and reverse engineering for debugging such modifications."* Standard proprietary EULAs that forbid reverse engineering conflict with §6.
  2. **Relinking materials for the downstream app (§6(a) & §6 para 4)**: If the downstream app is closed-source and bundles `mpg123-decoder` into a single minified/obfuscated bundle, the downstream distributor must provide object code or unbundled modules plus build scripts/utilities so a customer can replace `libmpg123` and rebuild the combined bundle—something this repository cannot supply on behalf of a third-party app.
  3. **Pass-through notices**: The downstream distributor must include prominent LGPL 2.1 notice, full LGPL 2.1 text, `libmpg123` copyright (`Michael Hipp and others`) & `AUTHORS`, Apache-2.0 text (if `@eshaz/web-worker` is retained), `simple-yenc` MIT notice, `puff` modification/zlib notice, and address the missing MIT license texts for `mpg123-decoder` and `@wasm-audio-decoders/common`.
  4. **Peer range drift (`^1.0.3`)**: A downstream product installing `morsetranslators` might resolve a newer `mpg123-decoder@1.x` whose WASM, submodule commit, and notices were never audited by Phase 6.5/6.6.
- **Can this repository provide a turnkey compliance package today?** **No.** While this repo can supply upstream pointers and `libmpg123` build evidence for `1.0.3`, it cannot satisfy downstream-specific EULA terms, downstream app relinking artifacts, or missing upstream MIT license texts.
- **Risk rating**: **High / Blocked** (for turnkey pass-through from this repo today) (Confidence: High).

---

## 5. LGPL 2.1 Section-to-Obligation Mapping

All quotes below are taken verbatim from [third-party/mpg123-COPYING.txt](../third-party/mpg123-COPYING.txt) (LGPL version 2.1, February 1999).

| Section | Key Wording (Minimum Excerpt) | Applicable Artifact & Models | Fact vs. Interpretation / Assumption / Unresolved Question |
| --- | --- | --- | --- |
| **§0** (Scope & Definitions) | *"A 'work based on the Library' means either the Library or any derivative work under copyright law..."*; *"'Source code' ... means the preferred form of the work for making modifications to it. For a library, complete source code means all the source code for all modules it contains, plus any associated interface definition files, plus the scripts used to control compilation and installation of the library."*; *"Activities other than copying, distribution and modification are not covered by this License... The act of running a program using the Library is not restricted..."* | `libmpg123` WASM (Models B1, B2, C, D) | **Fact**: Running `mpg123-decoder` locally (Model B1) is outside LGPL 2.1. **Fact**: Complete source for `libmpg123` includes C source, `mpeg_frame_decoder.c` bridge, `configure`/Makefile scripts. **Unresolved**: Whether zopfli/terser JS minification scripts must also be reproduced as part of "scripts used to control compilation and installation" (Phase 6.6 reproduced WASM only, not JS compression). |
| **§1** (Verbatim Source Distribution) | *"...conspicuously and appropriately publish on each copy an appropriate copyright notice and disclaimer of warranty; keep intact all the notices that refer to this License and to the absence of any warranty; and distribute a copy of this License along with the Library."* | `libmpg123` source & corresponding source offers (Models B2, C, D) | **Fact**: `mpg123-decoder@1.0.3` tarball omits `COPYING` and `AUTHORS`. **Interpretation**: Any distributor conveying `libmpg123` must supply `COPYING` (LGPL 2.1 text) and appropriate copyright notice (`Copyright (c) 1995-2020 by Michael Hipp and others`, plus `AUTHORS`). |
| **§2** (Modified Library) | *"a) The modified work must itself be a software library. b) You must cause the files modified to carry prominent notices stating that you changed the files and the date of any change. c) You must cause the whole of the work to be licensed at no charge to all third parties under the terms of this License."* | `libmpg123` compiled to WASM + `mpeg_frame_decoder.c` bridge (Models B2, C, D) | **Fact**: Phase 6.6 verified `libmpg123` WASM was built from unmodified submodule `08247b31` plus upstream's `mpeg_frame_decoder.c` and Emscripten 4.0.7 (`RUNTIME_TABLES`). **Interpretation**: Compiling/translating C to WASM is a "modification" under §0 (*"translation is included without limitation in the term 'modification'"*), and linking `mpeg_frame_decoder.c` into the WASM module creates a work based on the Library. **Assumption**: Distributing the exact upstream `wasm-audio-decoders` source + `libmpg123` submodule satisfies §2(a)-(c) for the WASM module itself if licensed under LGPL 2.1. |
| **§4** (Object/Executable Form of the Library) | *"...accompany it with the complete corresponding machine-readable source code, which must be distributed under the terms of Sections 1 and 2 above..."*; *"offering equivalent access to copy the source code from the same place satisfies the requirement..."* | Standalone distribution of `mpg123-decoder` WASM (Model B2; upstream npm distribution) | **Fact**: `mpg123-decoder@1.0.3` on npm does not include `libmpg123` source or `COPYING` in the tarball; it links to GitHub in `package.json`/`README.md`. **Interpretation**: A distributor who redistributes `mpg123-decoder` as a standalone library must provide equivalent access to the complete corresponding source (e.g., hosted archive of `wasm-audio-decoders@8f2428c1` + `mpg123@08247b31` from the same distribution site, rather than relying solely on third-party GitHub remaining available). |
| **§5** ("Work that Uses the Library" vs. Linked Executable) | *"A program that contains no derivative of any portion of the Library, but is designed to work with the Library by being compiled or linked with it, is called a 'work that uses the Library'. Such a work, in isolation, is not a derivative work of the Library, and therefore falls outside the scope of this License. However, linking a 'work that uses the Library' with the Library creates an executable that is a derivative of the Library... Section 6 states terms for distribution of such executables."* | `morsetranslators` MP3 adapter in isolation (Model A) vs. combined browser bundle (Models C, D) | **Fact**: `src/adapters/mp3/*` uses zero `libmpg123` headers, macros, or code; it only dynamically imports `mpg123-decoder`. **Reasonable interpretation**: When `morsetranslators` is published to npm without `mpg123-decoder` (Model A), it is a "work that uses the Library" in isolation and falls **outside** LGPL 2.1. When a bundler combines `morsetranslators` + `mpg123-decoder` into a browser bundle (Models C, D), the resulting bundle contains portions of the Library and falls under **Section 6**. |
| **§6** (Combined Works / Executables) | *"...distribute that work under terms of your choice, provided that the terms permit modification of the work for the customer's own use and reverse engineering for debugging such modifications. You must give prominent notice... supply a copy of this License... Also, you must do one of these things: a) Accompany the work with the complete corresponding machine-readable source code for the Library ... and ... complete machine-readable 'work that uses the Library', as object code and/or source code, so that the user can modify the Library and then relink... b) Use a suitable shared library mechanism... c) ...written offer, valid for at least three years... d) ...offer equivalent access to copy the above specified materials from the same place."* | Combined browser bundle (Models C, D) and bundled Node apps (Model B2) | **Fact**: `mpg123-decoder` embeds compressed WASM inside JS; browsers do not have a system-installed `libmpg123` shared library. **Reasonable interpretation**: §6(b) is **not** satisfied by current browser bundling. Distributors in Models C/D must satisfy §6 notices + LGPL copy + modification/reverse-engineering permission + §6(a)/(c)/(d) corresponding source and relinking materials. **Unresolved**: Whether a separately fetched `.wasm` file or unbundled ES module import map in a browser would be accepted as functionally equivalent to §6(a) relinking or §6(b) dynamic linking. |
| **§7** (Combined Libraries) | *"You may place library facilities that are a work based on the Library side-by-side in a single library together with other library facilities not covered by this License ... provided that ... a) Accompany the combined library with a copy of the same work based on the Library, uncombined ... b) Give prominent notice..."* | Relevant **only** if `morsetranslators` ever bundled `mpg123-decoder` inside its own library distribution | **Fact**: `morsetranslators-2.0.0.tgz` does **not** bundle `mpg123-decoder` or WASM. **Interpretation**: §7 is **not triggered** by Model A. It would be triggered if a future release bundled `mpg123-decoder` into a single library package. |
| **§10** (Automatic Direct License & No Further Restrictions) | *"Each time you redistribute the Library (or any work based on the Library), the recipient automatically receives a license from the original licensor... You may not impose any further restrictions on the recipients' exercise of the rights granted herein. You are not responsible for enforcing compliance by third parties with this License."* | Downstream redistribution (Models B2, C, D) | **Fact**: `morsetranslators` is not responsible for enforcing third-party compliance with LGPL 2.1 when third parties independently obtain `mpg123-decoder`. **Interpretation**: Downstream distributors (Model D) cannot use proprietary EULA clauses or DRM/technical restrictions to block recipients from exercising LGPL 2.1 rights over the `libmpg123` portion. |

---

## 6. MIT, Apache-2.0, and zlib (`puff`) Notice Gaps

Even if LGPL 2.1 were completely resolved, the optional dependency chain has specific non-LGPL notice obligations and gaps:

1. **Missing MIT License Text for `mpg123-decoder@1.0.3` and `@wasm-audio-decoders/common@9.0.7`**
   - **Fact**: Both packages declare `"license": "MIT"` in `package.json`, and the upstream monorepo `README.md` states project-originated code is MIT. However, neither npm tarball nor the upstream Git repository at `8f2428c1` / `e4f7eef8` contains a `LICENSE` file or verbatim MIT permission notice text.
   - **Why `package.json` metadata is not enough**: Standard MIT terms require that *"The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software."* Without an authoritative upstream license text, a downstream distributor cannot copy a verbatim upstream permission notice without either obtaining confirmation/a `LICENSE` file from Ethan Halsall (`eshaz/wasm-audio-decoders`) or documenting the upstream omission as a known gap.
   - **Status**: Unresolved upstream evidence gap. Do not fabricate a missing `LICENSE` file.

2. **Apache-2.0 Obligations for `@eshaz/web-worker@1.2.2`**
   - **Fact**: Includes a full 201-line `LICENSE` file (Apache-2.0), no `NOTICE` file, and `Copyright 2020 Google LLC` headers in all JS files.
   - **Obligation (Apache-2.0 §4(a) & §4(c))**: Anyone redistributing `@eshaz/web-worker` in source or object (bundled) form must give recipients a copy of the Apache-2.0 license (§4(a)) and retain copyright notices in source distributions (§4(c)).
   - **Gap in browser bundles**: Standard minifiers strip the `Copyright 2020 Google LLC` header and do not emit the `LICENSE` file unless configured to output a third-party license bundle.

3. **zlib-Style License & Modification Notice for `puff` (inside `@wasm-audio-decoders/common@9.0.7`)**
   - **Fact**: `src/puff/puff.h` contains Mark Adler's zlib-style license (`Copyright (C) 2002-2013 Mark Adler, all rights reserved`):
     - Clause 1: Origin must not be misrepresented.
     - Clause 2: *"Altered source versions must be plainly marked as such, and must not be misrepresented as being the original software."*
     - Clause 3: *"This notice may not be removed or altered from any source distribution."*
   - **Fact**: `src/puff/README` properly marks the copy as altered. However, `src/WASMAudioDecoderCommon.js` embeds a compiled `puff` WASM binary (`puffString`) that was **not** independently rebuilt in Phase 6.6.
   - **Gap**: For source redistributions, `puff.h` and the alteration notice must remain intact. For browser bundles, although zlib clause 3 applies to source distributions and clause 1 does not strictly mandate binary acknowledgment, omitting any mention of the modified `puff` component creates an audit discrepancy; additionally, `puffString` WASM reproducibility remains unverified.

4. **MIT License for `simple-yenc@1.0.4`**
   - **Fact**: Full `LICENSE` (`Copyright 2021-2023 Ethan Halsall` + MIT text) is present in the npm tarball.
   - **Obligation**: Any distributor conveying `simple-yenc` (bundled in Models C/D or redistributed `node_modules` in Model B2) must include its copyright and MIT permission notice.
   - **Minor provenance note**: `simple-yenc/README.md` notes its default CRC32 function was adapted from GCC `libiberty/crc32.c` (public-domain/GPL-family provenance not audited here; flagged as a minor open item if `simple-yenc` is bundled).

---

## 7. Source Delivery and Browser WASM Replacement / Relinking Analysis

### Inspected `mpg123-decoder@1.0.3` Browser Architecture

Direct inspection of `node_modules/mpg123-decoder/src/MPEGDecoder.js`, `src/MPEGDecoderWebWorker.js`, `src/EmscriptenWasm.js`, and `node_modules/@wasm-audio-decoders/common/src/WASMAudioDecoderCommon.js` and `src/WASMAudioDecoderWorker.js` shows the exact runtime chain:

1. **Static embedded payload**: `src/EmscriptenWasm.js` stores the compiled `libmpg123` WASM as a zopfli-compressed, yenc-encoded string (`EmscriptenWASM.wasm`).
2. **Runtime decompression via `puff` WASM**: `WASMAudioDecoderCommon.getModule()` calls `inflateDynEncodeString()`, which decodes the `puffString` WASM via `simple-yenc`, instantiates `puff` WASM, inflates `EmscriptenWASM.wasm` to the 99,479-byte `libmpg123` WASM binary, and compiles it via `WebAssembly.compile(data)`.
3. **Inline Blob Worker**: `WASMAudioDecoderWorker` serializes `MPEGDecoder`, `WASMAudioDecoderCommon`, and `EmscriptenWASM` via `Function.prototype.toString()` into a `Blob` (`URL.createObjectURL(...)` in browsers; `data:` URI in Node.js) and transfers the compiled `WebAssembly.Module` to the Worker via `postMessage`.
4. **Dynamic import in `morsetranslators`**: [src/adapters/mp3/browser.ts](../src/adapters/mp3/browser.ts) calls `await import('mpg123-decoder')`, which most browser bundlers statically resolve and inline into the app's JS bundle (or a split chunk).

### What a Recipient Would Need to Replace the LGPL WASM

Under the current `mpg123-decoder@1.0.3` architecture, a browser end user **cannot** simply drop a replacement `.wasm` file onto their filesystem or into a browser extension and have the bundled web app load it automatically. To replace `libmpg123` in a bundled browser app today, a recipient needs:

1. **Corresponding `libmpg123` + bridge source**:
   - `eshaz/wasm-audio-decoders` at `8f2428c1cd96b54dab74836c8471ff75fe35cbee` (including `Makefile`, `src/mpg123-decoder/src/mpeg_frame_decoder.c`, `emscripten-pre.js`, `emscripten-post.js`, compression/minification scripts).
   - `madebr/mpg123` submodule at `08247b317163175e62035893af3ff9e71a5dfefd`.
   - Build toolchain specs (Emscripten 4.0.7, autoconf/automake/libtool/pkgconf, Node.js).
2. **Re-packaging step**: Rebuilding `EmscriptenWasm.tmp.js` and re-running the upstream compression/wrapping pipeline to produce a replacement `EmscriptenWasm.js` (note: Phase 6.6 reproduced the 99,479-byte WASM binary, but did **not** re-run the zopfli compression + JS minification wrapper).
3. **Relinking into the browser application**:
   - **If the browser app is open-source (e.g., MIT)**: A recipient can clone the app, override `mpg123-decoder` (via `package.json` `overrides` / bundler alias) with their rebuilt package, and re-run the app's build command. Under LGPL 2.1 §6(a)/(d), providing the app's source + build config + `libmpg123` corresponding source is a credible relinking path.
   - **If the browser app is closed-source / proprietary**: Providing only a minified bundle does **not** let the recipient relink a modified `mpg123-decoder` unless the distributor either (a) supplies unbundled/relinkable object modules + bundler config (§6(a)), or (b) loads `mpg123-decoder` (or the `.wasm` module) as an external, unbundled ES module / URL whose replacement is documented and supported at runtime.

### Feasibility Conclusion for Browser WASM Replacement

- **For open-source browser apps**: Feasible via source-based rebuild + `overrides`/alias (§6(a)/(d)), **provided** the app distributor also ships the full LGPL 2.1 notice, `COPYING`, `AUTHORS`, corresponding source archive/offer, and resolves the non-LGPL notice gaps.
- **For closed-source browser apps using the current inline-JS WASM architecture**: **Not practically turnkey** without architectural changes (e.g., externalizing the `.wasm` URL or decoder ES module so it can be swapped without rebuilding the proprietary bundle) or shipping relinkable build inputs under §6(a).

---

## 8. Comparison of Practical Release Paths

Per Issue #13, the five candidate release paths are compared below **without modifying any code, dependencies, or package exports**.

| Option | Description | Engineering Cost | User Impact | Artifact Boundary | Apparent License Risk | Remaining Assumptions |
| --- | --- | --- | --- | --- | --- | --- |
| **Option 1**: Core npm release with explicit browser-bundle exclusion | Publish `morsetranslators@2.0.0` to npm keeping `mpg123-decoder` as an optional peer (`optional: true`), and explicitly document in `README.md` / `THIRD_PARTY_NOTICES.md` that browser-bundle redistribution of `mpg123-decoder` is **not** covered or pre-cleared by this release. | **Very low** (docs-only follow-up) | **Minimal** — all existing core + MP3 APIs preserved; browser bundlers get clear warning instead of silent risk | **Clean**: npm tarball contains zero LGPL/WASM files | **Low** for `morsetranslators` npm publication; **High** remains for any user who chooses to bundle `mpg123-decoder` into a browser app | Assumes npm/yarn/pnpm do not auto-install optional peers; assumes LGPL 2.1 §5 covers the isolated adapter; maintainer accepts documenting browser bundling as user's own obligation |
| **Option 2**: Core npm release + documented consumer-installed peer boundary (Node.js) | Combine with Option 1: continue supporting consumers who separately install `mpg123-decoder` in Node.js, with clear responsibility boundaries, upstream source/commit links, and notice guidance for anyone who later redistributes. | **Very low** (docs-only follow-up) | **None** — Node.js MP3 users keep full functionality | **Clean**: `morsetranslators` conveys no decoder; npm registry conveys it directly to the user | **Low** for `morsetranslators` and local Node users (LGPL §0); **Medium** for vendors redistributing packaged Node apps | Assumes downstream vendors read and honor the boundary notice when redistributing `node_modules` |
| **Option 3**: Full compliance package + browser WASM replacement/relinking workflow | Build and maintain a complete notice bundle (`THIRD_PARTY_NOTICES.md`, `licenses/*`, `AUTHORS`, `SOURCE_OFFER.md`), host/mirror corresponding source archives, verify zopfli/minifier + `puff` WASM rebuilds, resolve upstream MIT license text with Ethan Halsall, and document/test a browser relinking workflow. | **High** (upstream coordination, hosting corresponding source, CI for full JS+`puff` rebuild, ongoing per-version re-audit) | **Positive** for open-source browser bundlers; still partial for closed-source apps unless WASM is externalized | **Mixed**: still relies on upstream `mpg123-decoder` inline WASM architecture and pinned `1.0.3` | **Medium** (substantially reduced for open-source browser apps, but still depends on upstream MIT text and §6 relinking acceptance) | Assumes Ethan Halsall adds/confirms MIT license text; assumes peer range is pinned or re-audited on every bump; assumes hosted source mirror is maintained |
| **Option 4**: Split MP3 adapter into a separate npm package (e.g., `@morsetranslators/mp3`) | Move `src/adapters/mp3/*` out of `morsetranslators` into a separate package so the core package has zero mention or peer dependency on `mpg123-decoder`. | **Medium–High** (breaking API change from 1.0.0/2.0.0-rc, new package repo/publishing, migration docs, test refactor) | **Negative** — breaks existing `./mp3`, `./mp3/node`, `./mp3/browser` subpaths | **Very clean** for core package; **unchanged** for the separate MP3 package (which still has the exact same optional-peer / browser-bundling profile) | **Low** for core (marginally cleaner optics than Option 1); **Unchanged** for MP3 package | Does **not** solve Models C or D; only moves the `./mp3` adapter across a package boundary at significant breaking-change cost |
| **Option 5**: Temporarily disable or exclude browser MP3 bundling | Remove or gate `./mp3/browser` until an externally replaceable WASM or non-LGPL browser decoder (e.g., Web Audio `AudioContext.decodeAudioData`) is implemented. | **Medium** (API/export removal or replacement implementation + tests) | **Negative** for browser MP3 users unless replaced by Web Audio API | Removes browser MP3 adapter path from `morsetranslators` | **Eliminates** project-facilitated Model C/D exposure; **Low** for core + Node | Note: in browsers, `AudioContext.decodeAudioData` natively decodes MP3 without shipping any LGPL WASM—a strong future engineering alternative if browser MP3 without LGPL is desired, though outside Phase 6.7 scope |

---

## 9. Unresolved Questions

The following items remain **open** and are **not** resolved by this internal assessment:

1. **Authoritative MIT license text for `mpg123-decoder@1.0.3` and `@wasm-audio-decoders/common@9.0.7`**: Neither npm tarball nor the upstream `eshaz/wasm-audio-decoders` repo includes a `LICENSE` file. Upstream confirmation or a `LICENSE` file from Ethan Halsall is needed before any downstream distributor can include a verbatim MIT permission notice for those packages.
2. **Un-rebuilt JS compression/minification layer and `puff` WASM**: Phase 6.6 proved byte-identical reproduction of the 99,479-byte `libmpg123` WASM, but did not independently re-run zopfli compression + JS minification for `EmscriptenWasm.js` or rebuild `puffString` WASM from `src/puff/puff.c`.
3. **LGPL 2.1 §6 browser relinking acceptability**: Without formal legal counsel, it remains an assumption (not a legal certainty) whether source-based rebuild of an open-source browser app satisfies §6(a)/(d), or whether an externalized `.wasm` / ES module loader would be required for closed-source browser apps.
4. **Peer range `^1.0.3` vs. exact audited version `1.0.3`**: `package.json` declares `mpg123-decoder@^1.0.3`, whereas Phases 6.5–6.7 audited only `1.0.3`. Any future `1.x` release installed by a user is unaudited.
5. **Missing `AUTHORS` file in `third-party/`**: `third-party/mpg123-COPYING.txt` references `AUTHORS` for the full contributor list, which is present in `madebr/mpg123@08247b31` but not yet copied into this repository.
6. **CRC32 provenance in `simple-yenc@1.0.4`**: `simple-yenc/README.md` notes its default CRC32 function was adapted from GCC `libiberty/crc32.c`; this has not been independently audited.
7. **No formal legal opinion**: This assessment reflects internal maintainer + AI review of license texts and artifacts only.

---

## 10. Recommended Internal Release Boundary and Concrete Next Steps

### Recommended Path: **Option 1 + Option 2** (Preserve Functionality, Separate Core Release from Browser Bundling)

Splitting the core npm package into a separate `@morsetranslators/mp3` package (Option 4) incurs a breaking API change without solving browser LGPL bundling. Dropping MP3 support entirely (Option 5) is unnecessary for publishing a tarball that contains no LGPL code.

Instead, the most practical, risk-controlled internal path is:

1. **Adopt a clear two-tier release boundary**:
   - **Covered by `morsetranslators@2.0.0` npm release (Models A & B1)**: Publishing the MIT-licensed `morsetranslators` npm tarball (which contains no decoder and no WASM) with `mpg123-decoder` kept strictly as an optional peer dependency (`peerDependenciesMeta.mpg123-decoder.optional: true`), and local consumer installation in Node.js.
   - **Explicitly NOT covered / NOT pre-cleared (Models B2, C, D)**: Redistributing `mpg123-decoder` inside a browser bundle, Electron/packaged Node app, or downstream commercial product. Document clearly that any distributor who bundles or redistributes `mpg123-decoder` assumes its own LGPL 2.1, MIT, Apache-2.0, and zlib obligations.
2. **Wait for independent ChatGPT review of this PR** before making any release-gate decision.
3. **If the maintainer approves Option 1 + Option 2 after review**, execute a small, targeted **Phase 6.8 release-boundary documentation PR** (before any npm publish) to:
   - Add an explicit **Distribution & Licensing Boundary** section in `README.md` and `THIRD_PARTY_NOTICES.md` distinguishing Models A/B from Models C/D and stating that browser bundling of `mpg123-decoder` is not pre-cleared by this package.
   - Optionally include `third-party/mpg123-AUTHORS.txt` from `madebr/mpg123@08247b31` alongside `third-party/mpg123-COPYING.txt` for completeness.
   - Record the maintainer's explicit internal risk-acceptance decision in the release checklist (marking it as an internal maintainer decision, not external legal clearance).
4. **Future optional engineering track (post-2.0.0, if turnkey browser MP3 without LGPL is desired)**:
   - Evaluate replacing or supplementing the browser MP3 adapter with Web Audio API (`AudioContext.decodeAudioData`), which decodes MP3 using the browser's built-in codec and eliminates LGPL WASM bundling entirely for browser consumers.

---

## 11. Verification Appendix

Exact commands run during this assessment on 2026-12-13 (branch `feat/phase-6-7-internal-license-review`, base `aa9e676`):

```sh
# 1. Inspect installed third-party packages, file lists, and copyright/license headers
node -e '...' # inspected node_modules/{mpg123-decoder,@wasm-audio-decoders/common,@eshaz/web-worker,simple-yenc}

# 2. Fetch npm registry metadata for @eshaz/web-worker@1.2.2 and simple-yenc@1.0.4
npm view @eshaz/web-worker@1.2.2 gitHead license dist.integrity dist.tarball --json
npm view simple-yenc@1.0.4 gitHead license dist.integrity dist.tarball --json

# 3. Pack candidate morsetranslators@2.0.0 and registry tarballs in a temporary directory and compute SHA-256
npm pack --pack-destination <tmp> --json
npm pack @eshaz/web-worker@1.2.2 --pack-destination <tmp> --json
npm pack simple-yenc@1.0.4 --pack-destination <tmp> --json

# 4. Verify upstream root license files at exact commits via GitHub API
gh api 'repos/eshaz/wasm-audio-decoders/contents?ref=8f2428c1cd96b54dab74836c8471ff75fe35cbee'
gh api 'repos/eshaz/web-worker/contents?ref=8d1e4bbf49f283fe59fdda20f633286148770696'
gh api 'repos/eshaz/simple-yenc/contents?ref=3f87552b39abc2791f1e5331cb444a2726abeb86'
gh api 'repos/madebr/mpg123/contents?ref=08247b317163175e62035893af3ff9e71a5dfefd'

# 5. Repository verification suite
npm run audit:mpg123-wasm
npm run verify:package
git diff --check
```

Key verified hashes and refs:
- `morsetranslators-2.0.0.tgz` SHA-256: `89b6581ede2035850edb704f94f16a4da603acda74f63c5ba9d425066dc18504` (81 files, 73,755 bytes, 0 `.wasm` files)
- `mpg123-decoder@1.0.3` tarball SHA-256: `5207b35109ec884e7d47ab89b670bc86438399f681e1a6c26716003b3949cc5c` (`gitHead`: `8f2428c1cd96b54dab74836c8471ff75fe35cbee`)
- Embedded `libmpg123` WASM SHA-256: `f0e9e8848367320ccb757e4092f0d6809668cfe38f43139d47b447151d7dff6b` (99,479 bytes, header `0061736d01000000`, submodule `08247b317163175e62035893af3ff9e71a5dfefd`)
- `@wasm-audio-decoders/common@9.0.7` tarball SHA-256: `052220a48a739f2de5419d35dd393ebd89b06ffa2b69f4e9cd6742bfd7c37070` (`gitHead`: `e4f7eef8cda48719a884023582d8efc5b8d76f6c`)
- `@eshaz/web-worker@1.2.2` tarball SHA-256: `92af6282372f58bba0bc3afbb6df63136e3efd9ab9afa4262be0de0d6ccb682d` (`gitHead`: `8d1e4bbf49f283fe59fdda20f633286148770696`)
- `simple-yenc@1.0.4` tarball SHA-256: `52151d29797654e08019f3d45e5f22c16ebc3c356258b00926aa4db636012fbd` (`gitHead`: `3f87552b39abc2791f1e5331cb444a2726abeb86`)
