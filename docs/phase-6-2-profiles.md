# Phase 6.2 Profile Research and Implementation Report

This report records the research and implementation boundary for Issue #3:
opt-in multilingual text profiles and extended Latin character support. The
default `international` profile remains the Phase 6.1 ITU character set and
normalization contract.

## Sources and Evidence Levels

Every source key used by the per-character table is expanded here with its
title, URL, edition or page information, and evidence scope.

| Key | Source | Edition / page | Scope |
| --- | --- | --- | --- |
| S1 | ITU-R M.1677-1, *International Morse code*: <https://www.itu.int/rec/R-REC-M.1677-1-200910-I/en> | 10/2009 | Normative ITU baseline for `international`. |
| S2 | ITU *Telegraph Regulations* (Paris, 1949), Article 34, section 262: <https://search.itu.int/history/HistoryDigitalCollectionDocLibrary/1.36.48.en.100.pdf> | 1949, page 44 | Historical international table. It lists `ä .-.-`, `á or å .--.-`, `ch ----`, `ñ --.--`, `ö ---.`, and `ü ..--` for countries that accepted them; it is not a current mandatory alphabet. |
| S3 | Morse Code World, *International Morse Code* character chart: <https://morsecode.world/international/morse2.html> | No edition or page; accessed 2026-12-12 | Secondary discovery chart. It separates non-standard punctuation from the ITU table and groups several extended characters that share a code. |
| S4 | French Wikipedia, *Code Morse international*, encoding tables: <https://fr.wikipedia.org/wiki/Code_Morse_international> | No edition or page; accessed 2026-12-12 | Community documentation. The extension section carries a citation request, so it is corroboration only. |
| S5 | Tooleem, *Convertisseur de code Morse*, French character table: <https://tooleem.com/fr/tools/morse-code-converter> | No edition or page; accessed 2026-12-12 | Secondary community language table. It independently lists the French `À`, `Ç`, and `È` extensions but is not a national standard. |
| S6 | Portuguese Wikipedia, *Código Morse*, "Outros caracteres": <https://pt.wikipedia.org/wiki/C%C3%B3digo_Morse> | No edition or page; accessed 2026-12-12 | Community documentation. It is corroboration only. |
| S7 | Tooleem, *Conversor de código Morse*, Portuguese character table: <https://tooleem.com/pt-br/tools/morse-code-converter> | No edition or page; accessed 2026-12-12 | Secondary community language table. It independently lists Portuguese `À`, `Ç`, and `Ü`, but it is not a national standard. |
| S8 | Portuguese Decree-Law No. 43367, *Regulamento Telegráfico*, Article 16(6): <https://diariodarepublica.pt/dr/detalhe/decreto/43367-1960-513038> | 1960 | Historical national regulation. It lists extensions that could be used by mutual agreement but does not establish current national mappings for the `portuguese` profile. |
| S9 | Portuguese Orthographic Agreement (1990), Base XIV: <https://www.apcrsi.pt/dossiers_old/acordo_ortografico/acordo_ortografico_da_lingua_pt.pdf> | 1990 | Orthographic evidence only. It suppresses the diaeresis in Portuguese and adapted words, retaining it only in derivatives of foreign proper names. |
| S10 | Unicode Standard Annex #15, *Unicode Normalization Forms*: <https://www.unicode.org/reports/tr15/> | Current online edition; accessed 2026-12-12 | Normative definition of NFC and NFD used by all text and character lookup. |

No third-party source code, data file, or generated dataset was copied. The
implementation contains only the factual character-to-code assignments listed
below. French and Portuguese are intentionally presented as community
extension subsets, not as official national alphabets.

## Per-Character Evidence Table

This table is the authoritative record for every accepted extension. The code
is stored in canonical uppercase form. Lowercase and canonically equivalent
input forms are accepted through explicit aliases; decoding always returns the
canonical character in the selected profile. For punctuation, uppercase,
lowercase, NFC, and NFD forms are identical.

| Profile | Character (canonical / lowercase) | Unicode code point (canonical / lowercase) | NFC | NFD | Morse | Source keys and evidence scope | Collision / acceptance decision |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `extended-punctuation` | `!` / `!` | U+0021 / U+0021 | `!` | `!` | `-.-.--` | S3; secondary chart. No primary ITU punctuation source. | No ordinary-code collision. Accepted as an opt-in, non-ITU character. |
| `extended-punctuation` | `;` / `;` | U+003B / U+003B | `;` | `;` | `-.-.-.` | S3; secondary chart. No primary ITU punctuation source. | No ordinary-code collision. Accepted as an opt-in, non-ITU character. |
| `extended-punctuation` | `&` / `&` | U+0026 / U+0026 | `&` | `&` | `.-...` | S3; secondary chart. No primary ITU punctuation source. | Shares `.-...` with the ITU Wait signal and the `AS` prosign. Accepted only as an ordinary character in this opt-in profile; `decode()` does not infer Wait or AS. |
| `extended-punctuation` | `_` / `_` | U+005F / U+005F | `_` | `_` | `..--.-` | S3; secondary chart. No primary ITU punctuation source. | No ordinary-code collision. Accepted as an opt-in, non-ITU character. |
| `extended-punctuation` | `$` / `$` | U+0024 / U+0024 | `$` | `$` | `...-..-` | S3; secondary chart. No primary ITU punctuation source. | No ordinary-code collision. Accepted as an opt-in, non-ITU character. |
| `spanish` | `Á` / `á` | U+00C1 / U+00E1 | `Á` / `á` | `A` + U+0301 / `a` + U+0301 | `.--.-` | S2, historical international table (`á`); S3, secondary chart. | `À` in French and `Å` in Nordic tables share `.--.-`; only `Á` is canonical in `spanish`. Accepted from the historical ITU extension table. |
| `spanish` | `Ñ` / `ñ` | U+00D1 / U+00F1 | `Ñ` / `ñ` | `N` + U+0303 / `n` + U+0303 | `--.--` | S2, historical international table; S3, secondary chart. | `Ń` shares `--.--` in some secondary tables; only `Ñ` is canonical in `spanish`. Accepted from the historical ITU extension table. |
| `spanish` | `Ü` / `ü` | U+00DC / U+00FC | `Ü` / `ü` | `U` + U+0308 / `u` + U+0308 | `..--` | S2, historical international table; S3, secondary chart. | `Ŭ` shares `..--` in some tables; only `Ü` is canonical in `spanish`. Accepted from the historical ITU extension table. |
| `german` | `Ä` / `ä` | U+00C4 / U+00E4 | `Ä` / `ä` | `A` + U+0308 / `a` + U+0308 | `.-.-` | S2, historical international table; S3, secondary chart. | `Ą` and `Æ` share `.-.-`; only `Ä` is canonical in `german`. Accepted from the historical ITU extension table. |
| `german` | `Ö` / `ö` | U+00D6 / U+00F6 | `Ö` / `ö` | `O` + U+0308 / `o` + U+0308 | `---.` | S2, historical international table; S3, secondary chart. | `Ó` and `Ø` share `---.`; only `Ö` is canonical in `german`. Accepted from the historical ITU extension table. |
| `german` | `Ü` / `ü` | U+00DC / U+00FC | `Ü` / `ü` | `U` + U+0308 / `u` + U+0308 | `..--` | S2, historical international table; S3, secondary chart. | `Ŭ` shares `..--`; only `Ü` is canonical in `german`. Accepted from the historical ITU extension table. |
| `french` | `À` / `à` | U+00C0 / U+00E0 | `À` / `à` | `A` + U+0300 / `a` + U+0300 | `.--.-` | S3; S4 and S5, community/secondary French tables. No national-standard source found. | `Á` and `Å` share `.--.-`; only `À` is canonical in `french`. Accepted as a limited community extension, not official national coverage. |
| `french` | `Ç` / `ç` | U+00C7 / U+00E7 | `Ç` / `ç` | `C` + U+0327 / `c` + U+0327 | `-.-..` | S3; S4 and S5, community/secondary French tables. No national-standard source found. | `Ć` and `Ĉ` share `-.-..`; only `Ç` is canonical in `french`. Accepted as a limited community extension, not official national coverage. |
| `french` | `È` / `è` | U+00C8 / U+00E8 | `È` / `è` | `E` + U+0300 / `e` + U+0300 | `.-..-` | S3; S4 and S5, community/secondary French tables. No national-standard source found. | `Ł` shares `.-..-`; only `È` is canonical in `french`. Accepted as a limited community extension, not official national coverage. |
| `portuguese` | `À` / `à` | U+00C0 / U+00E0 | `À` / `à` | `A` + U+0300 / `a` + U+0300 | `.--.-` | S3; S6 and S7, community/secondary Portuguese tables; S8 is contextual historical evidence only. No current national-standard mapping found. | `Á` and `Å` share `.--.-`; only `À` is canonical in `portuguese`. Accepted as a limited community extension, not official national coverage. |
| `portuguese` | `Ç` / `ç` | U+00C7 / U+00E7 | `Ç` / `ç` | `C` + U+0327 / `c` + U+0327 | `-.-..` | S3; S6 and S7, community/secondary Portuguese tables; S8 is contextual historical evidence only. No current national-standard mapping found. | `Ć` and `Ĉ` share `-.-..`; only `Ç` is canonical in `portuguese`. Accepted as a limited community extension, not official national coverage. |

`É`/`é` is already part of the ITU baseline and remains canonical in every
profile. The international typographic aliases (`’`, `–`, `−`, `“`, `”`) are
also retained in every profile. They are aliases, not additional entries in
`getAlphabet()`. The `× → X` alias is also exposed in `aliases`, while both
`×` and `X` continue to encode as `-..-`.

The Portuguese profile deliberately does not include `Ü`. S7 is only a
secondary community table that still lists it, while S9 shows that modern
Portuguese orthography suppresses the diaeresis except in foreign-name
derivatives. S8 lists historical negotiated extensions but provides no current
national Morse mapping for `À` or `Ç`; it is therefore not used as positive
evidence for those characters.

The em dash (`—`, U+2014) is not added as a text alias in this phase. It is
still normalized to a dash only in Morse input for compatibility with existing
audio/text normalization, so `encode('—')` remains unsupported rather than
silently changing the default text behavior.

## Per-Language Coverage Matrix

This matrix records every language group requested by Issue #3. "Supported"
means available through the named profile; it does not claim complete
orthographic coverage. A character absent from the supported column is
unsupported even if a secondary chart shows a possible pattern.

| Language | Investigated characters | Supported in this release | Unsupported or deferred | Evidence and source | Collision / next verification |
| --- | --- | --- | --- | --- | --- |
| Spanish | `á é í ó ú ü ñ ¿ ¡ ch ll` | `É` (ITU); `Á Ñ Ü` (`spanish`) | `Í Ó Ú ¿ ¡ CH LL` | ITU 1949 §262; Morse Code World | `Ó` shares `---.` with `Ö`/`Ø`; inverted punctuation has no verified ordinary code. Verify national usage. |
| German | `ä ö ü ß ch` | `Ä Ö Ü` (`german`) | `ß CH` | ITU 1949 §262; Morse Code World | `CH` is a digraph and `ß` has no verified code in the reviewed primary source. Further verification needed. |
| French | `à â æ ç é è ê ë î ï ô œ ù û ü ÿ` | `É` (ITU); `À Ç È` (`french`, community subset) | `Â Æ Ê Ë Î Ï Ô Œ Ù Û Ü Ÿ` | S3; S4 and S5 community/secondary French tables | `À` shares `.--.-` with `Á`/`Å`; `Ç` shares `-.-..` with `Ć`/`Ĉ`; `Œ`/`Æ` have no verified code. Limited community evidence, not a national standard. |
| Portuguese | `á â ã à ç é ê í ó ô õ ú ü` | `É` (ITU); `À Ç` (`portuguese`, community subset) | `Á Â Ã Ê Í Ó Ô Õ Ú Ü` | S3; S6 and S7 community/secondary Portuguese tables; S8 historical context; S9 orthography | `Ã`/`Õ` lack verified distinct Morse mappings; `Ü` was removed because modern Portuguese suppresses the diaeresis except foreign-name derivatives. No current national Morse mapping found; further national verification needed. |
| Italian | `à è é ì ò ù` | `É` (ITU) only | `À È Ì Ò Ù` | Morse Code World only | No verified Italian national/profile source; do not reuse French codes as Italian coverage. |
| Swedish | `å ä ö` | None beyond international Latin | `Å Ä Ö` | Morse Code World; historical ITU 1949 pattern | `Ä` shares `.-.-` with `Æ`/`Ą`; `Ö` shares `---.` with `Ø`/`Ó`; no Swedish profile. |
| Norwegian | `å æ ø` | None beyond international Latin | `Å Æ Ø` | Morse Code World; historical ITU 1949 pattern | `Æ`/`Ø` collide with German/Spanish candidates; no Norwegian profile. |
| Danish | `æ ø å` | None beyond international Latin | `Æ Ø Å` | Morse Code World; historical ITU 1949 pattern | Same collision group as Norwegian; no Danish profile. |
| Finnish | `ä ö å` | None beyond international Latin | `Ä Ö Å` | Morse Code World; historical ITU 1949 pattern | No Finnish-specific source selected; same collision group. |
| Icelandic | `á ð é í ó ú ý þ æ ö` | `É` (ITU) only | `Á Ð Í Ó Ú Ý Þ Æ Ö` | Morse Code World; historical ITU 1949 pattern | `Ð` `..--.`, `Þ` `.--..`, `Æ` `.-.-`, and `Ö` `---.` are secondary only; no Icelandic profile. |
| Turkish | `ç ğ ı ö ş ü` | None beyond international Latin | `Ç Ğ İ Ö Ş Ü` | Morse Code World only | `Ç`, `Ö`, and `Ü` have common candidate codes but no verified Turkish profile; `İ` case handling needs explicit review. |
| Polish | `ą ć ę ł ń ó ś ź ż` | None beyond international Latin | `Ą Ć Ę Ł Ń Ó Ś Ź Ż` | Morse Code World; historical ITU 1949 pattern | Many candidates collide (`Ą/Ä`, `Ć/Ç`, `Ę/É`, `Ł/È`, `Ń/Ñ`, `Ó/Ö`); no Polish profile. |
| Czech | `á č ď é ě í ň ó ř š ť ú ů ý ž` | `É` (ITU) only | `Á Č Ď Ě Í Ň Ó Ř Š Ť Ú Ů Ý Ž` | Morse Code World; partial historical table | `Š` is grouped with the `CH` pattern; most Czech letters lack verified mappings. |
| Slovak | `á ä č ď é í ĺ ľ ň ó ô ŕ š ť ú ý ž` | `É` (ITU) only | `Á Ä Č Ď Í Ĺ Ľ Ň Ó Ô Ŕ Š Ť Ú Ý Ž` | Morse Code World; partial historical table | Same unresolved groups as Czech; no Slovak profile. |
| Hungarian | `á é í ó ö ő ú ü ű` | `É` (ITU) only | `Á Í Ó Ö Ő Ú Ü Ű` | Morse Code World; historical ITU 1949 pattern | `Ó/Ö/Ü` are collision-prone; `Ő`/`Ű` have no verified mappings. |
| Romanian | `ă â î ș ț` | None beyond international Latin | `Ă Â Î Ș Ț` | No verified Morse expansion found in reviewed sources | Requires a Romanian telegraph/amateur source before any mapping. |
| Dutch | `A-Z`, `IJ` | International Latin `A-Z` | No dedicated accented extension; `IJ` remains ordinary `I` + `J` | ITU baseline; no dedicated Dutch Morse source | No current extension claim; explicit tokenization would be required for `IJ` as a unit. |
| Vietnamese | `a à á ả ã ạ ă â đ ê ô ơ ư` and tone combinations | International Latin letters and `É` only | Vietnamese diacritics and `Đ`, `Ơ`, `Ư` | Morse Code World secondary only | No Vietnamese Morse profile; do not transliterate or strip tone marks implicitly. |
| Indonesian | `A-Z`; loanword `é` | International Latin `A-Z` | No dedicated Indonesian extension | ITU baseline; no dedicated Indonesian Morse source | Standard Indonesian uses the Latin alphabet; no profile is needed for ordinary text. |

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
| `Ü` in Portuguese | `..--` | Defer for `portuguese` | Modern Portuguese suppresses the diaeresis except in foreign-name derivatives; it remains supported in `spanish` and `german` from their historical tables. |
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

The public `casePolicy` value is `explicit-case-aliases`. It means that ASCII
lowercase forms and generated lowercase accented forms are accepted only when
an explicit one-code-point alias can be derived safely. No general Unicode
uppercase or lowercase conversion is applied, so unsupported scripts and
characters such as `ß` are not folded or expanded.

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
not silently ignore it. The Node and browser MP3 wrappers reject the option
before `decodeMp3()` starts input validation, Worker creation, or WASM decoding;
the shared PCM pipeline still retains the same guard as defence in depth.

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
