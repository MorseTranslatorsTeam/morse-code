# Changelog

## Unreleased

- Add opt-in text profiles for extended punctuation, historical Spanish and
  German extensions, and limited community-documented French and Portuguese
  subsets.
- Keep Portuguese `Ü` and unverified `Ã`/`Õ` mappings out of the opt-in
  Portuguese profile.
- Add `listProfiles()`, `getProfile()`, and token-level `decodeCandidates()`
  while preserving all default international APIs.
- Reject text-profile options on audio APIs explicitly; audio remains
  international-only in this release.
- Add a Phase 6.2 provenance, collision, and audio-boundary report.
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
