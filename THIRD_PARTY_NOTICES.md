# Third-party notices

The MP3 adapter is optional. The core entry point does not contain or require an MP3 decoder. Users who enable MP3 support install `mpg123-decoder` separately; applications that bundle it may distribute additional third-party code.

## mpg123-decoder and libmpg123

- [`mpg123-decoder` 1.0.3](https://www.npmjs.com/package/mpg123-decoder), by Ethan Halsall: the npm package identifies its own code as MIT. Its [upstream repository](https://github.com/eshaz/wasm-audio-decoders) notes that bundled external components may have different licenses.
- The optional `mpg123-decoder` distribution contains embedded WebAssembly that upstream build materials identify as being built from `libmpg123`. The [Phase 6.6 audit](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/phase-6-6-lgpl-wasm-audit.md) rebuilt the published 99,479-byte WASM from the recorded source revision with Emscripten 4.0.7 and obtained byte-identical SHA-256 `f0e9e8848367320ccb757e4092f0d6809668cfe38f43139d47b447151d7dff6b`. The upstream [mpg123 project](https://www.mpg123.de/) identifies LGPL 2.1. The upstream distribution's copyright and license text is included in [third-party/mpg123-COPYING.txt](third-party/mpg123-COPYING.txt), with trailing whitespace normalized. The [original text](https://raw.githubusercontent.com/madebr/mpg123/08247b317163175e62035893af3ff9e71a5dfefd/COPYING) retains its original bytes.
- npm records the decoder's source `gitHead` as [`8f2428c1cd96b54dab74836c8471ff75fe35cbee`](https://github.com/eshaz/wasm-audio-decoders/tree/8f2428c1cd96b54dab74836c8471ff75fe35cbee). That repository revision points to the [mpg123 source submodule `08247b317163175e62035893af3ff9e71a5dfefd`](https://github.com/madebr/mpg123/tree/08247b317163175e62035893af3ff9e71a5dfefd). The published generated `EmscriptenWasm.js` was independently checked against the recorded Git blob, and its embedded WASM was rebuilt byte-for-byte from that source revision. The later zopfli compression/minification wrapper was not independently regenerated. Licensing and distribution clearance remain separate questions.
- The decoder’s common dependency uses `puff` from [zlib](https://github.com/madler/zlib) in its WebAssembly decompression machinery. The [upstream Puff README](https://github.com/eshaz/wasm-audio-decoders/blob/e4f7eef8cda48719a884023582d8efc5b8d76f6c/src/common/src/puff/README) identifies this copy as modified. The original Mark Adler copyright and license notice is retained in [puff.h](https://github.com/eshaz/wasm-audio-decoders/blob/e4f7eef8cda48719a884023582d8efc5b8d76f6c/src/common/src/puff/puff.h); see also [puff.c](https://github.com/eshaz/wasm-audio-decoders/blob/e4f7eef8cda48719a884023582d8efc5b8d76f6c/src/common/src/puff/puff.c). Review the applicable notices when distributing a bundle.

## Other optional dependency components

- [`@wasm-audio-decoders/common` 9.0.7](https://www.npmjs.com/package/@wasm-audio-decoders/common): npm metadata says MIT.
- [`@eshaz/web-worker` 1.2.2](https://www.npmjs.com/package/@eshaz/web-worker): Apache-2.0; upstream includes its license text.
- [`simple-yenc` 1.0.4](https://www.npmjs.com/package/simple-yenc): MIT; upstream includes its license text.

These notices are informational, not a legal determination. Check the exact versions, full notices, corresponding source, and terms applicable to your distribution, especially when bundling the optional WASM decoder into a browser application.
