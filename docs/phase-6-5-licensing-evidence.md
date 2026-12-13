# Phase 6.5 MP3 Licensing Evidence

## Status

**Licensing clearance: unresolved. Publication is blocked until a qualified
maintainer/legal review accepts the evidence and remaining gaps.**

This report is factual engineering evidence, not legal advice and not a legal
approval. It audits the optional `mpg123-decoder@1.0.3` dependency and its bundled
`libmpg123`/WASM artifacts. It does not change the dependency, decoder, or
distribution strategy.

Audit date: 2026-12-13.

Phase 6.6 adds a byte-identical WASM rebuild and a distribution-model review package:
see [phase-6-6-lgpl-wasm-audit.md](phase-6-6-lgpl-wasm-audit.md). The Phase 6.6
evidence resolves the binary reproducibility gap but does not provide legal clearance.

## Audit scope and version boundary

This audit covers only the exact artifacts identified below:

- `mpg123-decoder@1.0.3`
- `@wasm-audio-decoders/common@9.0.7`
- the `libmpg123` source revision recorded for that `mpg123-decoder` release

The package declares the optional peer range `mpg123-decoder@^1.0.3`. That range
allows future 1.x releases that were not inspected here. This evidence is not
transferable to another version, another tarball, or another resolved dependency
graph. Any change to the installed MP3 decoder version requires a fresh audit before
publication or redistribution. The version range expresses compatibility intent, not
licensing clearance.

## Distribution boundary in this repository

`morsetranslators` is MIT-licensed. The core package does not bundle
`mpg123-decoder`, `@wasm-audio-decoders/common`, or any `.wasm` file.
`mpg123-decoder` is an optional peer installed separately by the user. Applications
that install or bundle it may distribute additional third-party code and must assess
their own obligations.

The Phase 6.5 package verification asserts that the `morsetranslators` tarball contains
no `.wasm` file and no bundled MP3 decoder.

## `mpg123-decoder@1.0.3` package identity

| Item | Value |
| --- | --- |
| npm package | `mpg123-decoder@1.0.3` |
| npm tarball | `https://registry.npmjs.org/mpg123-decoder/-/mpg123-decoder-1.0.3.tgz` |
| npm integrity | `sha512-+fjxnWigodWJm3+4pndi+KUg9TBojgn31DPk85zEsim7C6s0X5Ztc/hQYdytXkwuGXH+aB0/aEkG40Emukv6oQ==` |
| Tarball SHA-256 | `5207b35109ec884e7d47ab89b670bc86438399f681e1a6c26716003b3949cc5c` |
| Source repository | `https://github.com/eshaz/wasm-audio-decoders` |
| npm `gitHead` | `8f2428c1cd96b54dab74836c8471ff75fe35cbee` |
| Package-declared license | MIT |
| Package file count / unpacked size | 9 files / 191,282 bytes |

### Published file hashes

| File | SHA-256 | Upstream Git blob at `gitHead` | Match |
| --- | --- | --- | --- |
| `README.md` | `cd7fb6613358df298b63184d3a3eff8046b455a94aec8addb3c60ae961297bee` | `161eceefc5bdfdbf87b8d8e24fb3f654ad1c73fa` | Yes |
| `index.js` | `88e6ec00ea80c0f44a25d38c7803f577179a2b92a984328a10557111643217e3` | `3b05df9d1d5fec3e71131ae81f20b1c8aa9a2858` | Yes |
| `package.json` | `164e2ad9a9ac0478e02e41713ae1c360df5f623a85ceb6f9523ae9c826ec65de` | `f4ee1bf8b2fe9397890eb770b5ff5a8e149ff3b6` | Yes |
| `src/EmscriptenWasm.js` | `8049f11cca486999538aa1b296ad18508d49d182a16cd6e1835f00148075db1a` | `6b517aba7819cd061ec1b4ddfdaf3df4854695a0` | Yes |
| `src/MPEGDecoder.js` | `ce4644a29d71dda50a1b78615f1de5cc68022b289a9e89ce5a6a6178f9b7904a` | `1441507ae9363239cb8515207aa9435a6b44cd24` | Yes |
| `src/MPEGDecoderWebWorker.js` | `504a8acb126a28a538583f20920a18abe578081e9c503acaba2e5ab7e526de43` | `ebacd33b6e5920b74f76a789860ed7a84e5689af` | Yes |
| `types.d.ts` | `3698b39bf7391058d2878ecee255d75b3d16b9a8edb630a02a68dba0cd550cb5` | `5b101c974e6b520982702d78b1fccd58444af552` | Yes |
| `dist/mpg123-decoder.min.js` | `c13a80f0455795eb0c8a1c7844fb5e567cf37acc00fdd3e1f3e6b89f7b4601ce` | `bed952cea06928df714d363935efcf1919f15365` | Yes |
| `dist/mpg123-decoder.min.js.map` | `67a2e85fbf2ff889fed02209343185b87a9f17c737e766adca1064b4c620e1b6` | `bb22cafc42b57319cf622b1a8f18dd38db7be4ea` | Yes |

All nine published files are byte-identical to the upstream repository blobs at the
recorded `gitHead`. The npm tarball does **not** contain a `LICENSE`, `COPYING`, or
`NOTICE` file, and the upstream repository root at that revision also has no root
license file. The only MIT declaration is the `license` field in `package.json`.

## Relationship to `libmpg123`

- The upstream `.gitmodules` maps `modules/mpg123` to `https://github.com/madebr/mpg123.git`.
- The upstream tree records the submodule commit as `08247b317163175e62035893af3ff9e71a5dfefd`.
- The upstream [mpg123 COPYING text](https://raw.githubusercontent.com/madebr/mpg123/08247b317163175e62035893af3ff9e71a5dfefd/COPYING) has SHA-256 `c22482728a634a8dfdb4ff72a96d4c1ed64cd8f3e79335c401751ac591609366`.
- This repository's `third-party/mpg123-COPYING.txt` has SHA-256 `2d4a13fd7c8ba90aa38eb4ee4895d668a05f10909b8ee603b3b4f12a2387d2e6`; after normalizing trailing spaces and tabs, it is line-for-line equal to the upstream text.
- `src/EmscriptenWasm.js` is marked as auto-generated and embeds a compressed WebAssembly module as a `dynEncode` string. The upstream `Makefile` contains the `mpg123-decoder` build target, the submodule path, Emscripten flags, and the `COMPRESSION_ITERATIONS=464` minification step.

The file-to-upstream correspondence is verified. Phase 6.6 independently rebuilt the
published WASM from this source revision with Emscripten 4.0.7 and obtained a
byte-identical 99,479-byte module. See
[phase-6-6-lgpl-wasm-audit.md](phase-6-6-lgpl-wasm-audit.md) for the build record and
SHA-256 comparison. The JavaScript compression/minification layer was not re-run.

## `@wasm-audio-decoders/common@9.0.7`

| Item | Value |
| --- | --- |
| npm integrity | `sha512-WRaUuWSKV7pkttBygml/a6dIEpatq2nnZGFIoPTc5yPLkxL6Wk4YaslPM98OPQvWacvNZ+Py9xROGDtrFBDzag==` |
| Tarball SHA-256 | `052220a48a739f2de5419d35dd393ebd89b06ffa2b69f4e9cd6742bfd7c37070` |
| npm `gitHead` | `e4f7eef8cda48719a884023582d8efc5b8d76f6c` |
| Package-declared license | MIT |

All published source files match upstream blobs at that commit except
`package.json`, whose only difference is `version: 9.0.6` upstream versus `9.0.7`
in the npm package. The tarball has no license file. The included `puff` README,
`puff.h`, and `puff.c` retain the Mark Adler/zlib notices; upstream identifies this
`puff` copy as modified.

## Applicable LGPL 2.1 questions

`libmpg123` is distributed under LGPL 2.1. When a distributor conveys a work that
contains or links the library, the unresolved review must address at least:

1. **Notices**: the LGPL 2.1 text and copyright notices must accompany the distribution. The `mpg123-decoder` npm tarball does not include them, so a downstream distributor may need to add them.
2. **Corresponding source**: the exact `libmpg123` source revision and build scripts must be made available in the form required by LGPL 2.1. Phase 6.6 reproduced the published WASM byte-for-byte from the recorded submodule commit; the remaining question is how the source and build materials will be delivered to recipients.
3. **Relinking / replacement**: the distributor must determine how a recipient can modify the LGPL-covered library and relink or replace it in the distributed form, especially for a browser bundle that embeds WASM.
4. **Modification status**: the upstream build materials identify generated and modified components, including the modified `puff` copy. The notice package must describe those modifications accurately.
5. **Interaction with the MIT-licensed wrapper**: the review must distinguish the MIT-licensed JavaScript wrapper from the LGPL-covered native library and document which obligations apply to each artifact.

## Resolved and remaining gaps

Resolved in Phase 6.6:

- The published WASM payload was rebuilt byte-for-byte from the recorded
  `libmpg123` source revision with the documented Emscripten version.

Still unresolved:

- No qualified legal/maintainer review has accepted the LGPL 2.1 plan.
- The npm tarball does not include a standalone license text for the MIT wrapper.
- The downstream notice/source-offer package for a bundled browser application has not been drafted or reviewed.
- The browser-bundle relinking/replacement method has not been accepted by a reviewer.

Because these gaps remain, **do not publish `morsetranslators@2.0.0`**. Completing the
release candidate does not constitute licensing clearance.

## Reproduction

Representative commands used for this audit:

```sh
npm pack mpg123-decoder@1.0.3 --json
npm pack @wasm-audio-decoders/common@9.0.7 --json
npm view mpg123-decoder@1.0.3 gitHead license repository.url dist.integrity
npm view @wasm-audio-decoders/common@9.0.7 gitHead dist.integrity
git hash-object node_modules/mpg123-decoder/src/EmscriptenWasm.js
```

Tarball and file SHA-256 values can be recomputed with `shasum -a 256` or Node.js
`crypto.createHash('sha256')`. Git blob hashes were compared with the GitHub tree API
for `eshaz/wasm-audio-decoders` at `8f2428c1cd96b54dab74836c8471ff75fe35cbee` and
`e4f7eef8cda48719a884023582d8efc5b8d76f6c`.
