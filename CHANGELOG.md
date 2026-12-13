# Changelog

## 2.0.0 — 2026-12-13

- Add a Phase 6.6 LGPL 2.1 review package, distribution-model matrix, and notice/source-delivery proposal.
- Rebuild the published `mpg123-decoder@1.0.3` WASM from the recorded upstream source and confirm a byte-identical 99,479-byte module with SHA-256 `f0e9e884...`.
- Add `audit:mpg123-wasm` and run it in CI to extract and hash the published WASM, with optional comparison against a local rebuild.
- Mark WASM reproducibility resolved while keeping npm publication blocked pending qualified review of LGPL 2.1 notices, corresponding source, and browser-bundle relinking.
- Prepare the `morsetranslators@2.0.0` release candidate without publishing to npm.
- Add `docs/migration-2.0.md`, covering the `ambiguous-morse` status branch and the
  required `reason` discriminator on unsupported automatic-decode candidates.
- Add `docs/phase-6-5-licensing-evidence.md`, recording hashes, upstream correspondences,
  and unresolved LGPL 2.1 questions for the optional `mpg123-decoder` dependency.
- Add a reproducible release checklist and ship the migration guide and licensing
  evidence with the package tarball.
- Mark licensing clearance as unresolved; npm publication is blocked pending
  maintainer/legal review.
- Add a Phase 6.4 release-readiness report covering clean-consumer, browser, and public API compatibility evidence.
- Expand `verify:package` to install the actual tarball with and without the optional MP3 peer, check root and MP3 subpath exports, Node/browser condition resolution, strict TypeScript declarations, and real Spanish `Ñ` MP3 decoding.
- Add `verify:compatibility`, which compares the current tarball against the published `morsetranslators@1.0.0`, and `browser:smoke`, an optional Chrome DevTools protocol smoke test.
- Clean `dist/` before building so stale generated files cannot enter a local tarball.
- Compare runtime exports for the root and all three MP3 entry points, default Node MP3 manual/automatic decoding, representative error contracts, all legacy automatic-decode statuses, and MP3 subpath TypeScript compatibility against 1.0.0.
- Restore the 1.0.0 missing-options contract for `decodeWav()`: invalid WAV input without an options object throws `RangeError` again instead of `TypeError`.
- Fix the browser MP3 example so changing the profile clears stale results and invalidates in-flight requests.
- Recommend a major next version for strict TypeScript source compatibility: `ambiguous-morse` adds a result branch that breaks exhaustive switches, and `supported: false` candidates now require `reason`. The default International Profile mappings and results for valid input remain unchanged, while input normalization, accepted aliases, and error diagnostics changed earlier in the 2.0 line.
- Add opt-in text profiles for extended punctuation, historical Spanish and
  German extensions, and limited community-documented French and Portuguese
  subsets.
- Keep Portuguese `Ü` and unverified `Ã`/`Õ` mappings out of the opt-in
  Portuguese profile.
- Add `listProfiles()`, `getProfile()`, and token-level `decodeCandidates()`
  while preserving all default international APIs.
- Pass built-in text profiles through timing, WAV generation, WAV decoding,
  automatic WAV decoding, and the optional Node/browser MP3 adapters while
  preserving `international` as the default.
- Distinguish automatic WPM ambiguity from profile character ambiguity with
  the additive `ambiguous-morse` result and per-candidate reasons.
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
