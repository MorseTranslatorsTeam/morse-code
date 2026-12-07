# Third-party notices

The MP3 adapter is optional. The core entry point does not contain or require an MP3 decoder. Users who enable MP3 support install `mpg123-decoder` separately; applications that bundle it may distribute additional third-party code.

## mpg123-decoder and libmpg123

- [`mpg123-decoder` 1.0.3](https://www.npmjs.com/package/mpg123-decoder), by Ethan Halsall: the npm package identifies its own code as MIT. Its [upstream repository](https://github.com/eshaz/wasm-audio-decoders) notes that bundled external components may have different licenses.
- The package embeds WebAssembly built from `libmpg123`. The upstream [mpg123 project](https://www.mpg123.de/) identifies LGPL 2.1. The upstream distribution's copyright and license text is included in [third-party/mpg123-COPYING.txt](third-party/mpg123-COPYING.txt), with trailing whitespace normalized. The [original text](https://raw.githubusercontent.com/madebr/mpg123/08247b317163175e62035893af3ff9e71a5dfefd/COPYING) retains its original bytes.
- npm records the decoder's source `gitHead` as [`8f2428c1cd96b54dab74836c8471ff75fe35cbee`](https://github.com/eshaz/wasm-audio-decoders/tree/8f2428c1cd96b54dab74836c8471ff75fe35cbee). That repository revision points to the [mpg123 source submodule `08247b317163175e62035893af3ff9e71a5dfefd`](https://github.com/madebr/mpg123/tree/08247b317163175e62035893af3ff9e71a5dfefd). This is a source reference, **not independent verification that the published WASM binary was built from exactly that revision**. Verify provenance and corresponding-source availability before distribution.
- The upstream decoder notes that `puff` from [zlib](https://github.com/madler/zlib) is used in its WebAssembly decompression machinery; review its upstream notices when distributing a bundle.

## Other optional dependency components

- [`@wasm-audio-decoders/common` 9.0.7](https://www.npmjs.com/package/@wasm-audio-decoders/common): npm metadata says MIT.
- [`@eshaz/web-worker` 1.2.2](https://www.npmjs.com/package/@eshaz/web-worker): Apache-2.0; upstream includes its license text.
- [`simple-yenc` 1.0.4](https://www.npmjs.com/package/simple-yenc): MIT; upstream includes its license text.

These notices are informational, not a legal determination. Check the exact versions, full notices, corresponding source, and terms applicable to your distribution, especially when bundling the optional WASM decoder into a browser application.
