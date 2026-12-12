# Phase 6.3 Audio Profile Integration

This report records the Phase 6.3 implementation boundary: built-in text
profiles now flow through timing, WAV generation, WAV decoding, automatic
decoding, and the optional Node and browser MP3 adapters. The default remains
`international`, and no signal-analysis, waveform, MP3, or WASM algorithm was
redesigned.

## API Additions

The existing `MorseProfileOptions` type is reused; no second profile-id type
was introduced.

- `createMorseTiming(text, { profile })`
- `generateWav(text, { profile })`
- `decodeWav(input, { profile, wpm, ... })`
- `decodeWavAuto(input, { profile, ... })`
- Node and browser `decodeMp3Morse(input, { profile, wpm, ... })`
- Node and browser `decodeMp3Auto(input, { profile, ... })`

`MorseTimingOptions`, `MorseWavOptions`, `MorseAudioDecodeOptions`, and
`MorseAutoDecodeOptions` extend the same profile option. Omitting it resolves
to `international`. Unknown ids throw `RangeError`; there is no implicit
language detection, transliteration, or cross-profile fallback.

## Encoding Data Flow

`createMorseTiming()` resolves the profile before timing work and passes it to
the text encoder. `generateWav()` resolves the profile before WAV allocation,
then reuses the same timing result. The selected profile therefore determines
the actual tones and gaps, not only a display label.

The WAV header, sample rate, channel layout, 16-bit PCM encoding, amplitude,
frequency, Farnsworth spacing, and cumulative sample-rounding behavior remain
unchanged. A profile-aware WAV for an ASCII-only message is byte-identical to
the default output.

## Decoding Data Flow

`decodeWav()` and `decodeWavAuto()` resolve the profile before WAV parsing or
PCM analysis. After signal analysis and timing detection, the detected Morse
token string is decoded directly with the selected profile. The implementation
does not decode with `international` and then replace characters.

Manual decoding keeps the strict text contract:

- an unknown Morse token throws `RangeError`;
- a token with multiple canonical characters throws `RangeError` containing
  the token, profile id, and candidates;
- successful decoding returns the profile's canonical characters.

`isValidMorse()` keeps its existing meaning for the selected profile: it is
true only when `decode()` would succeed, so an ambiguous token is invalid for
the ordinary manual text contract.

The internal `decodePcmWithProfile()` and `decodePcmAutoWithProfile()` helpers
accept an already resolved internal profile. They are used by tests with a
test-only synthetic collision profile and are not exported from the package
root.

## Automatic Decode Statuses

Automatic decoding distinguishes timing ambiguity from character ambiguity:

- `ambiguous`: multiple feasible WPM/timing interpretations. This retains its
  Phase 6.2 meaning. Each candidate is annotated as decoded text,
  `reason: 'unsupported-morse'`, or `reason: 'ambiguous-morse'` with token-level
  candidates.
- `ambiguous-morse`: exactly one feasible timing interpretation, but one or
  more Morse tokens map to multiple characters in the selected profile. The
  result includes the timing `candidate` and token-level `ambiguous` entries.
- `unsupported-morse`: exactly one timing interpretation, but at least one
  token is unknown in the selected profile.
- `decoded`: exactly one timing interpretation and exactly one canonical
  character for every token.

The token-level candidates reuse `decodeCandidates()` semantics. They include
`wordIndex`, `code`, and canonical `characters`; the implementation does not
expand whole-message combinations or guess a single text result.

## Compatibility

- One-argument and zero-argument text APIs are unchanged.
- Audio APIs without `profile` behave as before and use `international`.
- Existing WAV parsing, signal analysis, WPM estimation, Morse detection,
  waveform, MP3 frame validation, WASM distribution, Worker lifecycle, and
  resource limits are unchanged.
- `MorseAutoDecodeResult.status: 'ambiguous'` still means WPM ambiguity only.
- Existing `MorseAutoDecodeCandidate` fields remain, with an explicit `reason`
  added to unsupported/ambiguous candidates.
- No runtime dependency, package version, Tag, Release, or custom profile
  registration was added.

## Test Matrix

The test suite covers:

- profile mappings in timing and WAV generation for every built-in profile;
- byte-identical default and explicit-`international` output;
- Spanish, German, French, Portuguese, and extended-punctuation WAV round trips;
- cross-profile rejection instead of silent recognition;
- unknown-profile rejection before WAV parsing/allocation;
- profile-aware automatic WAV decoding;
- synthetic reverse-collision decoding through a test-only internal profile;
- distinct `ambiguous` and `ambiguous-morse` automatic results;
- Node and browser MP3 profile forwarding and early unknown-profile rejection;
- existing MP3 limits, truncation, ID3, CSP, Worker timeout, and cleanup tests;
- ESM exports, TypeScript declarations, examples, and tarball consumer checks.

## Unsupported Boundary

Audio decoding does not infer language, strip accents, transliterate, register
custom profiles, or resolve profile collisions automatically. Farnsworth
automatic detection, frequency detection, filtering, and microphone input
remain outside this pipeline. MP3 encoding and non-MP3 compressed formats are
still unsupported.
