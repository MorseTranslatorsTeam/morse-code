# Phase 6.2 Profile Research and Implementation Report

This report records the research and implementation boundary for Issue #3:
opt-in multilingual text profiles and extended Latin character support. The
default `international` profile remains the Phase 6.1 ITU character set and
normalization contract.

## Sources and Evidence Levels

- ITU-R M.1677-1 (10/2009), *International Morse code*:
  <https://www.itu.int/rec/R-REC-M.1677-1-200910-I/en>. This is the normative
  baseline for the default profile.
- ITU *Telegraph Regulations* (Paris, 1949), Article 34, section 262, page 44:
  <https://search.itu.int/history/HistoryDigitalCollectionDocLibrary/1.36.48.en.100.pdf>.
  The scanned table lists `ä .-.-`, `á or å .--.-`, `ch ----`, `ñ --.--`,
  `ö ---.`, and `ü ..--` as letters that could be used between countries that
  accepted them. This is historical international evidence, not a current
  mandatory alphabet.
- Morse Code World, *International Morse Code* character chart:
  <https://morsecode.world/international/morse2.html>. This is a secondary
  discovery chart. It separates non-standard punctuation from the ITU table and
  groups several extended characters that share a code.
- French Wikipedia, *Code Morse international*, encoding tables:
  <https://fr.wikipedia.org/wiki/Code_Morse_international>. The extension
  section is community documentation and has a citation request. It is used
  only as limited secondary corroboration for the French and Portuguese accent
  codes.
- Portuguese Wikipedia, *Código Morse*, "Outros caracteres":
  <https://pt.wikipedia.org/wiki/C%C3%B3digo_Morse>. This is community
  documentation with the same limitation and is used only for the Portuguese
  profile.
- Unicode Standard Annex #15, *Unicode Normalization Forms*:
  <https://www.unicode.org/reports/tr15/>. All text and character lookup still
  use NFC only.

No third-party source code, data file, or generated dataset was copied. The
implementation contains the factual character-to-code assignments selected
from the reviewed sources, with the classifications below.

## Accepted Mappings

The code is stored in canonical uppercase form. Lowercase and canonically
equivalent input forms are accepted through explicit aliases; decoding always
returns the canonical character in the selected profile.

| Profile | Unicode | Character | Morse | Source and scope | Collision / decision |
| --- | --- | --- | --- | --- | --- |
| `extended-punctuation` | U+0021 | `!` | `-.-.--` | Morse Code World; community punctuation table | No ordinary-code collision. Opt-in only. |
| `extended-punctuation` | U+003B | `;` | `-.-.-.` | Morse Code World; community punctuation table | No ordinary-code collision. Opt-in only. |
| `extended-punctuation` | U+0026 | `&` | `.-...` | Morse Code World; community punctuation table | Collides with ITU Wait and AS proword. Ordinary `decode()` under this profile returns `&`; it does not infer a prosign. |
| `extended-punctuation` | U+005F | `_` | `..--.-` | Morse Code World; community punctuation table | No ordinary-code collision. Opt-in only. |
| `extended-punctuation` | U+0024 | `$` | `...-..-` | Morse Code World; community punctuation table | No ordinary-code collision. Opt-in only. |
| `spanish` | U+00C1 / U+00E1 | `Á` / `á` | `.--.-` | ITU 1949 §262 (`á`); Morse Code World | The same code is used for `À`/`Å` in other profiles. Only `Á` is canonical in `spanish`. |
| `spanish` | U+00D1 / U+00F1 | `Ñ` / `ñ` | `--.--` | ITU 1949 §262; Morse Code World | `Ń` shares this code in some secondary tables. Only `Ñ` is canonical in `spanish`. |
| `spanish` | U+00DC / U+00FC | `Ü` / `ü` | `..--` | ITU 1949 §262; Morse Code World | `Ŭ` shares this code in some tables. Only `Ü` is canonical in `spanish`. |
| `german` | U+00C4 / U+00E4 | `Ä` / `ä` | `.-.-` | ITU 1949 §262; Morse Code World | `Ą`/`Æ` share this code. Only `Ä` is canonical in `german`. |
| `german` | U+00D6 / U+00F6 | `Ö` / `ö` | `---.` | ITU 1949 §262; Morse Code World | `Ó`/`Ø` share this code. Only `Ö` is canonical in `german`. |
| `german` | U+00DC / U+00FC | `Ü` / `ü` | `..--` | ITU 1949 §262; Morse Code World | `Ŭ` shares this code. Only `Ü` is canonical in `german`. |
| `french` | U+00C0 / U+00E0 | `À` / `à` | `.--.-` | Morse Code World; French community table | Limited secondary evidence. `Á`/`Å` share the code; only `À` is canonical in `french`. |
| `french` | U+00C7 / U+00E7 | `Ç` / `ç` | `-.-..` | Morse Code World; French community table | Limited secondary evidence. `Ć`/`Ĉ` share the code; only `Ç` is canonical in `french`. |
| `french` | U+00C8 / U+00E8 | `È` / `è` | `.-..-` | Morse Code World; French community table | Limited secondary evidence. `Ł` shares the code; only `È` is canonical in `french`. |
| `portuguese` | U+00C0 / U+00E0 | `À` / `à` | `.--.-` | Morse Code World; Portuguese community table | Limited secondary evidence. `Á`/`Å` share the code; only `À` is canonical in `portuguese`. |
| `portuguese` | U+00C7 / U+00E7 | `Ç` / `ç` | `-.-..` | Morse Code World; Portuguese community table | Limited secondary evidence. `Ć`/`Ĉ` share the code; only `Ç` is canonical in `portuguese`. |
| `portuguese` | U+00DC / U+00FC | `Ü` / `ü` | `..--` | ITU 1949 §262; Portuguese community table | `Ŭ` shares this code. Only `Ü` is canonical in `portuguese`. |

`É`/`é` is already part of the ITU baseline and remains canonical in every
profile. The international typographic aliases (`’`, `–`, `−`, `“`, `”`) are
also retained in every profile. They are aliases, not additional entries in
`getAlphabet()`.

The em dash (`—`, U+2014) is not added as a text alias in this phase. It is
still normalized to a dash only in Morse input for compatibility with existing
audio/text normalization, so `encode('—')` remains unsupported rather than
silently changing the default text behavior.

## Deferred and Rejected Candidates

The following candidates are not enabled. A grouping below means that the
secondary chart gives the group one code; it does not mean that every member
is an interchangeable canonical character.

| Candidate or group | Secondary pattern | Decision | Reason |
| --- | --- | --- | --- |
| `CH` | `----` | Defer | It is a multi-character sign. Greedily recognizing `C` followed by `H` would change ordinary text tokenization. No explicit tokenizer is in this phase. |
| `ß` | No primary-supported code in the reviewed sources | Defer | No reliable mapping was established for this phase. |
| `Å` | `.--.-` | Defer | It is a national/contextual variant that shares the `Á`/`À` code. Do not silently add a second canonical character. |
| `Æ` | `.-.-` | Defer | It collides with `Ä`. |
| `Ø` | `---.` | Defer | It collides with `Ö` and `Ó`. |
| `Ń` | `--.--` | Defer | It collides with `Ñ`. |
| `Ó` | `---.` | Defer | It collides with `Ö` and `Ø`. |
| `Ŭ` | `..--` | Defer | It collides with `Ü`. |
| `Ą` | `.-.-` | Defer | It collides with `Ä`/`Æ`. |
| `Ć`, `Ĉ` | `-.-..` | Defer | They collide with `Ç`. |
| `Ĥ`, `Š` | `----` | Defer | They collide with the multi-character `CH` convention and are not in the first verified set. |
| `Ę` | `..-..` in the secondary chart | Defer | The reviewed chart conflicts with the ITU `É` code; do not change the baseline. |
| `Ð` | `..--.` | Defer | Secondary evidence only; not part of the first selected language set. |
| `Þ` | `.--..` | Defer | Secondary evidence only; not part of the first selected language set. |
| `Ł` | `.-..-` | Defer | It collides with `È`. |
| `Ĝ` | `--.-.` | Defer | No first-set language profile has sufficient evidence. |
| `Ĵ` | `.---.` | Defer | No first-set language profile has sufficient evidence. |
| `Ś` | `...-...` | Defer | No first-set language profile has sufficient evidence. |
| `Ŝ` | `...-.` | Defer | No first-set language profile has sufficient evidence. |
| `Ź` | `--..-.` | Defer | No first-set language profile has sufficient evidence. |
| `Ż` | `--..-` | Defer | No first-set language profile has sufficient evidence. |
| `Œ`/`œ`, `Ĳ`/`ĳ` | No verified distinct code in the reviewed sources | Defer | Do not manufacture a code or transliterate silently. |
| Italian accented vowels, Vietnamese diacritics, Indonesian extensions | No verified distinct codes in the reviewed first-set sources | Defer | UI/localization language support is not evidence of an extended Morse alphabet. |

The Spanish `CH` and German `CH` conventions are therefore not part of
`spanish` or `german`. `encode('CH', { profile: 'german' })` remains the
ordinary `C` plus `H` sequence. The Spanish and German profiles also do not
claim full coverage of every accented vowel; only the listed mappings are
supported.

## Profile Architecture

The public profile APIs are additive:

- `listProfiles(): MorseProfile[]`
- `getProfile(id: string): MorseProfile | undefined`
- `getAlphabet({ profile })`
- `getMorseCode(character, { profile })`
- `encode(text, { profile })`
- `decode(morse, { profile })`
- `isValidMorse(input, { profile })`
- `decodeCandidates(morse, { profile })`

The default profile is `international`. Passing an unknown profile id throws
`RangeError`; there is no implicit language detection or cross-profile fallback.
The optional argument preserves every one-argument/zero-argument call from
Phase 6.1.

Internally, each profile is built from canonical entries and validated for:

- single-code-point keys;
- NFC-normalized keys;
- dot/dash-only patterns;
- duplicate canonical keys;
- alias collisions and missing alias targets;
- reverse-code collisions.

The reverse index is stored as frozen data. `decode()` refuses an ambiguous
ordinary token instead of choosing the first inserted character.
`decodeCandidates()` exposes the token-level candidates for a future explicit
ambiguity policy without expanding every whole-message combination. None of the
shipped profiles currently contains a reverse collision because the colliding
variants are deliberately assigned to different profiles or deferred.

Public `getProfile()` and `listProfiles()` results contain independent copies
of the alphabet, aliases, source metadata, and collision arrays. Mutating a
returned object does not mutate the internal profile.

## Encoding, Decoding, and Error Contract

- Normalization remains NFC-only. NFKC is not used.
- Diacritics are not stripped and text is not transliterated.
- Unsupported text throws `RangeError` and reports the normalized character,
  code point, UTF-16 offset, and active profile id.
- `isValidMorse()` is true only when `decode()` can produce one canonical
  character for every token. A structurally valid but ambiguous token is
  invalid under that contract; `decodeCandidates()` exposes its candidates.
- `/` remains a word separator in Morse input and a normal character in text
  input. The profile system does not change that distinction.
- Case folding is explicit: ASCII lowercase and generated lowercase accented
  aliases are accepted, but no general Unicode uppercase operation is applied.
  This avoids turning `ß` into `SS` or changing unsupported scripts.

## Audio Integration Boundary

The profile layer is text-only in Phase 6.2. The existing timing and audio APIs
continue to use the default international encoder. They do not accept a
`profile` option and throw `RangeError` if one is supplied at runtime; they do
not silently ignore it. The MP3 adapters inherit the same boundary through the
shared PCM decoding pipeline.

A later audio phase can add a shared `MorseTextOptions`/profile resolver to
`createMorseTiming()`, `generateWav()`, WAV decoding, automatic WAV decoding,
and the optional MP3 adapters. That work must also define how a decoded audio
token chooses among profile candidates and how ambiguity is surfaced in the
audio result. No audio algorithm changed in this phase.

## Compatibility Summary

- The default canonical alphabet, aliases, whitespace handling, ordinary
  decoding, NFC behavior, and `RangeError` type are unchanged.
- Existing `encode(text)` and `decode(morse)` calls are source- and
  runtime-compatible.
- The new mappings are opt-in and do not appear in `getAlphabet()` without a
  profile option.
- `&` is an ordinary character only in `extended-punctuation`; the separate
  operational-signal and prosign APIs remain the place for Wait/AS semantics.
- No version, package distribution, WASM, MP3, or audio behavior changed.
