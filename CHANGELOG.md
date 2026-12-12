# Changelog

## Unreleased

- Add NFC normalization for canonical-equivalent text and character lookup.
- Add ITU operational-signal and verified amateur-radio prosign APIs without changing ordinary decoding.
- Add Unicode code point and UTF-16 offset details to unsupported-character errors.
- Accept typographic apostrophe, dash, minus, and quotation-mark aliases for their canonical ASCII characters.
- Add a Phase 6.1 standards audit, prosign collision analysis, special-telegraph design, and multilingual profile proposal.
- Add repeatable tarball and clean-consumer verification to the package and CI.

## 1.0.0

Initial public release.

- International Morse code text encoding and decoding, including supported punctuation and the `×` alias.
- Text and Morse normalization, validation, and character lookup.
- Morse timing generation and explicit Farnsworth timing.
- PCM WAV generation and parsing.
- Signal analysis, manual audio decoding, and automatic standard-timing decoding with ambiguity reporting.
- WPM and frequency estimation and standalone band-pass filtering.
- Optional MP3 decoding adapters for Node.js and browsers.
- TypeScript declarations, input validation, and configurable resource limits.
- Browser WASM and Worker CSP error handling.
