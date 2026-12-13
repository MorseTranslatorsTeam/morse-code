# Phase 6.6 LGPL 2.1 Review Package and WASM Reproducibility Audit

## Status

**Engineering result: the published `mpg123-decoder@1.0.3` WebAssembly module was
rebuilt byte-for-byte from the recorded upstream source and submodule revision.**

**Licensing clearance: still unresolved. Publication of `morsetranslators@2.0.0`
remains blocked until a qualified maintainer or legal reviewer records an accepted
distribution plan.**

This document is engineering evidence. It is not legal advice, not a legal opinion,
and not a claim of license compliance. It does not change dependency versions, the
optional peer range, the decoder, or the WASM distribution strategy.

Audit date: 2026-12-13.

## Frozen audit scope

The audit applies only to the following artifacts. The `^1.0.3` peer range does not
extend this evidence to any later release.

| Artifact | Frozen identity |
| --- | --- |
| `mpg123-decoder` | `1.0.3` |
| `mpg123-decoder` npm integrity | `sha512-+fjxnWigodWJm3+4pndi+KUg9TBojgn31DPk85zEsim7C6s0X5Ztc/hQYdytXkwuGXH+aB0/aEkG40Emukv6oQ==` |
| `mpg123-decoder` tarball SHA-256 | `5207b35109ec884e7d47ab89b670bc86438399f681e1a6c26716003b3949cc5c` |
| `mpg123-decoder` npm `gitHead` | `8f2428c1cd96b54dab74836c8471ff75fe35cbee` |
| Upstream repository | `https://github.com/eshaz/wasm-audio-decoders` |
| `libmpg123` submodule revision | `08247b317163175e62035893af3ff9e71a5dfefd` |
| `@wasm-audio-decoders/common` | `9.0.7` |
| common npm integrity | `sha512-WRaUuWSKV7pkttBygml/a6dIEpatq2nnZGFIoPTc5yPLkxL6Wk4YaslPM98OPQvWacvNZ+Py9xROGDtrFBDzag==` |
| common tarball SHA-256 | `052220a48a739f2de5419d35dd393ebd89b06ffa2b69f4e9cd6742bfd7c37070` |
| common npm `gitHead` | `e4f7eef8cda48719a884023582d8efc5b8d76f6c` |
| `@eshaz/web-worker` | `1.2.2`, Apache-2.0, license file present |
| `simple-yenc` | `1.0.4`, MIT, license file present |

The `morsetranslators` candidate tarball itself contains no MP3 decoder, no
`@wasm-audio-decoders/common`, and no `.wasm` file. The optional peer is installed
separately by the user.

## Published WASM extraction

The published `mpg123-decoder@1.0.3` package embeds its WASM as a zopfli-compressed
dynEncode string inside `src/EmscriptenWasm.js`. The audit script extracts that
payload without executing the decoder:

```sh
npm run audit:mpg123-wasm
```

Observed result:

| Item | Value |
| --- | --- |
| Uncompressed WASM bytes | `99,479` |
| WASM SHA-256 | `f0e9e8848367320ccb757e4092f0d6809668cfe38f43139d47b447151d7dff6b` |
| WASM magic | `0061736d01000000` |
| Published `EmscriptenWasm.js` SHA-256 | `8049f11cca486999538aa1b296ad18508d49d182a16cd6e1835f00148075db1a` |

The extraction uses the published file as-is. The compressed dynEncode layer is
decoded with the same `simple-yenc@1.0.4` package resolved by the published decoder,
then inflated as a raw DEFLATE stream.

## Clean rebuild result

A fresh clone of the upstream repository was checked out at
`8f2428c1cd96b54dab74836c8471ff75fe35cbee`, with `modules/mpg123` initialized at
`08247b317163175e62035893af3ff9e71a5dfefd`.

Toolchain used:

| Tool | Version / identity |
| --- | --- |
| OS | macOS 15.3.2, arm64 |
| Node.js | `v22.20.0` |
| Emscripten | `4.0.7` (`8dc91db45bf96c174531006839472a3924d105aa`) |
| autoconf | `2.73` |
| automake | `1.20` |
| libtool | `2.6.2` |
| pkgconf | `3.0.11` |
| libmpg123 configure version | `1.29.0` |

The upstream README documents Emscripten 4.0.7 and the commands `npm run configure`
and `npm run build`. For this focused audit, only the `mpg123-decoder` target was
built.

### Build procedure used

```sh
git clone https://github.com/eshaz/wasm-audio-decoders.git
cd wasm-audio-decoders
git checkout 8f2428c1cd96b54dab74836c8471ff75fe35cbee
git submodule update --init modules/mpg123

source /path/to/emsdk/emsdk_env.sh
make mpg123-configure
make src/mpg123-decoder/src/EmscriptenWasm.tmp.js
```

### Environment workaround recorded

On this macOS/autoconf combination, the upstream `config.status` generated an
incomplete 1-line `modules/mpg123/src/config.h` containing only the appended
`NOQUIET` define. The generated `src/config.h.in` was complete. Regenerating
`src/config.h` from `src/config.h.in` with the `defines.awk` script embedded in
upstream `config.status` produced the expected 529-line file, including
`HAVE_STRING_H`, `HAVE_UNISTD_H`, and `RUNTIME_TABLES`. No upstream source file was
edited.

This is an environment/autotools observation, not a change to the decoder source or
the published artifact. A Linux build environment may generate `config.h` without
this workaround.

### Rebuild comparison

```sh
npm run audit:mpg123-wasm -- --rebuilt /path/to/wasm-audio-decoders/src/mpg123-decoder/src/EmscriptenWasm.tmp.js
```

| Artifact | Bytes | SHA-256 |
| --- | --- | --- |
| Published WASM | `99,479` | `f0e9e8848367320ccb757e4092f0d6809668cfe38f43139d47b447151d7dff6b` |
| Clean rebuild | `99,479` | `f0e9e8848367320ccb757e4092f0d6809668cfe38f43139d47b447151d7dff6b` |

Result: **byte-for-byte identical**. This resolves the Phase 6.5 binary-to-source
reproducibility gap for the WASM module.

The audit did not re-run the later zopfli compression and JavaScript minification
steps. The published `EmscriptenWasm.js` was shown to embed the matching uncompressed
WASM, so the remaining unverified layer is the deterministic compression/minification
wrapper, not the decoder binary.

## Source-to-artifact map

| Published artifact | Source / upstream location | Evidence |
| --- | --- | --- |
| `src/EmscriptenWasm.js` WASM payload | `src/mpg123-decoder/src/EmscriptenWasm.tmp.js` built by upstream Makefile | Rebuilt byte-identical WASM |
| Emscripten JS glue | Emscripten 4.0.7 generated output plus upstream `emscripten-pre.js` / `emscripten-post.js` | Generated by the same target; not separately diffed |
| Decoder entry API | `src/mpg123-decoder/src/MPEGDecoder.js`, `MPEGDecoderWebWorker.js`, `index.js` | Published files match upstream Git blobs |
| mpg123 C bridge | `src/mpg123-decoder/src/mpeg_frame_decoder.c` and headers | Built by the documented target |
| `libmpg123` native source | `modules/mpg123` at `08247b317163175e62035893af3ff9e71a5dfefd` | Submodule revision confirmed |
| Runtime tables / build configuration | `modules/mpg123/src/config.h` generated by upstream `configure` | `RUNTIME_TABLES` enabled as documented |
| `puff` inflater | `@wasm-audio-decoders/common/src/puff/puff.c`, `puff.h`, `README` | Source and Mark Adler notice present in npm package; modified copy identified by upstream README |
| WASM decompression helper | `@wasm-audio-decoders/common/src/WASMAudioDecoderCommon.js` | Publishes the embedded puff WASM string; not independently rebuilt in this phase |
| Worker wrapper | `@eshaz/web-worker@1.2.2` | Apache-2.0 license file present |
| dynEncode encoding | `simple-yenc@1.0.4` | MIT license file present |

## Distribution-model compliance matrix

The following are evidence questions for a qualified reviewer, not legal conclusions.

| Model | Artifacts conveyed | Notices currently available | Corresponding source available | Open questions |
| --- | --- | --- | --- | --- |
| A. Core `morsetranslators` without MP3 peer | MIT project code, declarations, README, notices | `LICENSE`, `THIRD_PARTY_NOTICES.md`, `mpg123-COPYING.txt` | Not applicable to LGPL; no decoder conveyed | Confirm that no optional MP3 artifact is present in the tarball |
| B. Node.js consumer installs `mpg123-decoder` separately | Application code plus separately installed `mpg123-decoder@1.0.3` and `@wasm-audio-decoders/common@9.0.7` | Decoder package has no LICENSE/COPYING file; only package metadata and README; common package also has no license file | Upstream repository, submodule revision, Makefile, and rebuild commands are identified | Determine whether the application conveys the decoder or only the user installs it; confirm MIT notice text and LGPL notice/source delivery for any redistribution |
| C. Browser application bundles decoder/WASM | MIT wrapper, LGPL-covered `libmpg123` WASM, modified `puff`, `simple-yenc`, worker wrapper | `THIRD_PARTY_NOTICES.md`, mpg123 COPYING text, puff notice in source; no standalone decoder MIT text | Source and rebuild instructions now proven for the mpg123 WASM; puff source is present but puff WASM was not independently rebuilt | Determine LGPL notice/source-offer form, modification notice, and how a recipient can replace/relink the embedded WASM in the built bundle |
| D. Downstream product redistributes a browser bundle | All artifacts in model C plus the downstream application | Depends on the downstream bundle; current package notices are incomplete for a standalone MIT decoder text | Depends on the downstream bundle; upstream source references are documented | Determine pass-through obligations, written-offer/source-delivery method, and whether the downstream product must provide its own relinking/replacement path |

## Proposed notice and source-delivery package

The following layout is a proposal for review. It does not claim that every item is
already cleared for distribution.

```text
THIRD_PARTY_NOTICES.md
licenses/
  morsetranslators-MIT.txt          # project LICENSE
  mpg123-decoder-MIT.txt            # needs an authoritative MIT text/source
  libmpg123-LGPL-2.1.txt            # mpg123 COPYING + AUTHORS
  puff-zlib-notice.txt              # Mark Adler notice from puff.h
  web-worker-Apache-2.0.txt         # from @eshaz/web-worker
  simple-yenc-MIT.txt               # from simple-yenc
SOURCE_OFFER.md
```

`SOURCE_OFFER.md` should identify:

- `mpg123-decoder` npm version, integrity, tarball SHA-256, and `gitHead`.
- Upstream repository commit and `libmpg123` submodule commit.
- Emscripten version and autotools/pkgconf requirements.
- The exact `make mpg123-configure` and focused build commands.
- The published and rebuilt WASM SHA-256 values.
- Where the corresponding source is offered and how a recipient can obtain it.
- How a browser-bundle recipient can replace the embedded WASM and rebuild the
  JavaScript wrapper, or an alternative compliant relinking/replacement method.

The existing `third-party/mpg123-COPYING.txt` is the license text. The upstream
`modules/mpg123/AUTHORS` file should also be included in the notice package because
it identifies the contributors covered by the copyright statement.

## Open-question and risk register

| Item | Status | Owner / next action |
| --- | --- | --- |
| WASM binary reproducibility | Resolved: byte-identical rebuild | None for engineering evidence |
| JS glue/minification reproducibility | Not independently re-run | Optional engineering follow-up if a reviewer requires it |
| `puff` WASM reproducibility | Not independently rebuilt | Optional engineering follow-up; source and build script are present |
| Decoder MIT license text | No standalone license file in `mpg123-decoder` npm tarball or upstream root | Reviewer must determine the authoritative notice text and whether package metadata plus README is sufficient |
| Common package MIT license text | No standalone license file in `@wasm-audio-decoders/common` tarball | Reviewer must determine notice treatment |
| LGPL 2.1 notice/source delivery | Proposed layout above; not approved | Qualified reviewer must accept the delivery method |
| Browser relinking/replacement | Embedded WASM is compressed inside JavaScript; replacement requires rebuild | Reviewer must accept a documented replacement path or require a distribution change |
| Downstream pass-through | Not documented by this project for third-party products | Reviewer must define downstream obligations |
| Peer range `^1.0.3` | Only `1.0.3` audited | Re-audit any later resolved version before release |
| Qualified written review | **Not obtained** | Maintainer/legal reviewer must complete the decision record below |

## Qualified review decision record

No qualified review determination has been recorded as of 2026-12-13. The release
gate remains closed.

When review is available, record:

- Reviewer name, role, and date.
- Intended distribution models accepted or rejected.
- Required notice, license-text, corresponding-source, and source-offer materials.
- Accepted relinking/replacement method for browser bundles.
- Accepted limitations, including the untested compression/minification layer and
  the unaudited `^1.0.3` range.
- Conditions that must be satisfied before npm publication.
- Explicit written approval or rejection.

## Release gate

The Phase 6.5 release checklist remains authoritative. Phase 6.6 changes one item:

- WASM reproducibility is now evidenced and can be checked off.

The licensing gate is still open. Do not publish `morsetranslators@2.0.0`, create a
version tag, or create a GitHub Release before the qualified review decision is
recorded and the release checklist is complete.

## Reproduction appendix

Published WASM extraction:

```sh
npm run audit:mpg123-wasm
```

Comparison against a rebuilt upstream target:

```sh
npm run audit:mpg123-wasm -- --rebuilt /path/to/EmscriptenWasm.tmp.js
```

Upstream identity checks:

```sh
git -C wasm-audio-decoders rev-parse HEAD
git -C wasm-audio-decoders/modules/mpg123 rev-parse HEAD
LC_ALL=C shasum -a 256 mpg123-decoder-1.0.3.tgz
LC_ALL=C shasum -a 256 wasm-audio-decoders-common-9.0.7.tgz
```

The checked-in audit script is intentionally network-free. It reads the installed
`mpg123-decoder@1.0.3` dev dependency and, when requested, a local rebuilt upstream
target.
