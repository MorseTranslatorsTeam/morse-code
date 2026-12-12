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
| S11 | Unicode Character Database, *UnicodeData.txt*: <https://www.unicode.org/Public/UCD/latest/ucd/UnicodeData.txt> | Current UCD version; accessed 2026-12-12 | Source for code points and the uppercase/lowercase pairs shown in the evidence tables. |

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

## Deferred and Rejected Candidate Evidence

This table records every researched candidate that is not enabled in the named
profile. It includes characters that are supported in another profile but are
deliberately absent from the profile named in the context column. Every row is
NFC in the character column; the NFD column expands the lowercase form into
code points, with code points and case pairs cross-checked against S11.
`None` means that the cited sources did not provide a distinct
Morse pattern for that character. The absence of a code is not permission to
strip a diacritic, transliterate, or reuse a code from another language.

For multi-character candidates, the Unicode column lists the component code
points rather than a single code point. Collision decisions always take
precedence over secondary-chart convenience.

| Language or context | Character (upper / lower) | Unicode (upper / lower) | NFD (lowercase) | Candidate Morse | Source and evidence | Collision / decision |
| --- | --- | --- | --- | --- | --- | --- |
| Spanish | `Í` / `í` | U+00CD / U+00ED | U+0069 U+0301 | None | S3; no distinct Spanish code recorded | Defer; no verified mapping; do not strip the acute accent. |
| Spanish | `Ó` / `ó` | U+00D3 / U+00F3 | U+006F U+0301 | `---.` | S3; secondary group `Ó/Ö/Ø` | Collides with `Ö` and `Ø`; no Spanish-specific source; defer. |
| Spanish | `Ú` / `ú` | U+00DA / U+00FA | U+0075 U+0301 | None | S3; no distinct Spanish code recorded | Defer; no verified mapping; do not strip the acute accent. |
| Spanish | `¿` / `¿` | U+00BF / U+00BF | U+00BF | None | S3; no ordinary code recorded | Defer; inverted question mark has no verified ordinary Morse code. |
| Spanish | `¡` / `¡` | U+00A1 / U+00A1 | U+00A1 | None | S3; no ordinary code recorded | Defer; inverted exclamation mark has no verified ordinary Morse code. |
| Spanish, German | `CH` / `ch` | U+0043 U+0048 / U+0063 U+0068 | U+0063 U+0068 | `----` | S2 and S3 historical/multi-character convention | Defer; multi-character sign. Greedy lookup would change ordinary `C` + `H` tokenization. |
| Spanish | `LL` / `ll` | U+004C U+004C / U+006C U+006C | U+006C U+006C | None | S3; no distinct Spanish code recorded | Defer; multi-character sign with no verified ordinary mapping. |
| German | `ß` / `ß` | U+00DF / U+00DF | U+00DF | None | S2 and S3; no distinct code recorded | Defer; uppercase is `SS`, so no general case folding or multi-character expansion is applied. |
| French, Portuguese, Romanian, Vietnamese | `Â` / `â` | U+00C2 / U+00E2 | U+0061 U+0302 | None | S3; S4/S5 or S6/S7; no distinct code recorded | Defer; no verified mapping; do not strip the circumflex. |
| French, Nordic | `Æ` / `æ` | U+00C6 / U+00E6 | U+00E6 | `.-.-` | S3; secondary group `Ä/Ą/Æ` | Collides with `Ä` and `Ą`; no Nordic or French national source; defer. |
| French, Portuguese, Vietnamese | `Ê` / `ê` | U+00CA / U+00EA | U+0065 U+0302 | None | S3; no distinct code recorded | Defer; no verified mapping; do not strip the circumflex. |
| French | `Ë` / `ë` | U+00CB / U+00EB | U+0065 U+0308 | None | S3; S4/S5; no distinct code recorded | Defer; no verified mapping. |
| French | `Î` / `î` | U+00CE / U+00EE | U+0069 U+0302 | None | S3; S4/S5; no distinct code recorded | Defer; no verified mapping. |
| French | `Ï` / `ï` | U+00CF / U+00EF | U+0069 U+0308 | None | S3; S4/S5; no distinct code recorded | Defer; no verified mapping. |
| French, Portuguese, Slovak, Vietnamese | `Ô` / `ô` | U+00D4 / U+00F4 | U+006F U+0302 | None | S3; no distinct code recorded | Defer; no verified mapping. |
| French | `Œ` / `œ` | U+0152 / U+0153 | U+0153 | None | S3; S4/S5; no distinct code recorded | Defer; do not manufacture a code or expand to `OE`. |
| French | `Ù` / `ù` | U+00D9 / U+00F9 | U+0075 U+0300 | None | S3; S4/S5; no distinct code recorded | Defer; no verified mapping. |
| French | `Û` / `û` | U+00DB / U+00FB | U+0075 U+0302 | None | S3; S4/S5; no distinct code recorded | Defer; no verified mapping. |
| French, Portuguese, Turkish, Hungarian | `Ü` / `ü` | U+00DC / U+00FC | U+0075 U+0308 | `..--` | S2; S3; community language tables | Supported only in `spanish` and `german`. Collides with `Ŭ`; deferred in these profiles because no profile-specific national source establishes the subset. In Portuguese, S9 also removes the modern orthographic need. |
| French | `Ÿ` / `ÿ` | U+0178 / U+00FF | U+0079 U+0308 | None | S3; S4/S5; no distinct code recorded | Defer; no verified mapping. |
| Portuguese, Icelandic, Czech, Slovak, Hungarian | `Á` / `á` | U+00C1 / U+00E1 | U+0061 U+0301 | `.--.-` | S2 historical `á`; S3 secondary group `Á/À/Å` | Supported only in `spanish`. Collides with `À` and `Å`; no profile-specific national source for the other profiles; defer. |
| Portuguese | `Ã` / `ã` | U+00C3 / U+00E3 | U+0061 U+0303 | None | S3; S6/S7 community tables; no distinct code recorded | Defer; no verified distinct Portuguese mapping. |
| Portuguese | `Õ` / `õ` | U+00D5 / U+00F5 | U+006F U+0303 | None | S3; S6/S7 community tables; no distinct code recorded | Defer; no verified distinct Portuguese mapping. |
| Italian | `À` / `à` | U+00C0 / U+00E0 | U+0061 U+0300 | `.--.-` | S3; generic extended-Latin group `À/Á/Å`; no Italian source | Defer; do not reuse the French or Portuguese community mapping as Italian coverage. |
| Italian | `È` / `è` | U+00C8 / U+00E8 | U+0065 U+0300 | `.-..-` | S3; generic extended-Latin group `È/Ł`; no Italian source | Defer; do not reuse the French community mapping as Italian coverage. |
| Italian | `Ì` / `ì` | U+00CC / U+00EC | U+0069 U+0300 | None | S3; no distinct Italian code recorded | Defer; no verified mapping. |
| Italian | `Ò` / `ò` | U+00D2 / U+00F2 | U+006F U+0300 | None | S3; no distinct Italian code recorded | Defer; no verified mapping; do not infer from the `Ó/Ö/Ø` group. |
| Italian | `Ù` / `ù` | U+00D9 / U+00F9 | U+0075 U+0300 | None | S3; no distinct Italian code recorded | Defer; no verified mapping. |
| Nordic: Swedish, Norwegian, Danish, Finnish | `Å` / `å` | U+00C5 / U+00E5 | U+0061 U+030A | `.--.-` | S2 historical `å`; S3 secondary group `Á/À/Å` | Collides with `Á` and `À`; no Nordic profile in this phase; defer. |
| Nordic: Swedish, Finnish; Slovak | `Ä` / `ä` | U+00C4 / U+00E4 | U+0061 U+0308 | `.-.-` | S2 historical `ä`; S3 secondary group `Ä/Ą/Æ` | Supported only in `german`; collides with `Ą` and `Æ`; defer for these profiles. |
| Nordic, Turkish, Czech, Slovak, Hungarian, Icelandic | `Ö` / `ö` | U+00D6 / U+00F6 | U+006F U+0308 | `---.` | S2 historical `ö`; S3 secondary group `Ó/Ö/Ø` | Supported only in `german`; collides with `Ó` and `Ø`; defer for these profiles. |
| Nordic: Norwegian, Danish | `Æ` / `æ` | U+00C6 / U+00E6 | U+00E6 | `.-.-` | S3; secondary group `Ä/Ą/Æ` | Collides with `Ä` and `Ą`; defer. |
| Nordic: Norwegian, Danish | `Ø` / `ø` | U+00D8 / U+00F8 | U+00F8 | `---.` | S3; secondary group `Ó/Ö/Ø` | Collides with `Ö` and `Ó`; defer. |
| Icelandic | `Ð` / `ð` | U+00D0 / U+00F0 | U+00F0 | `..--.` | S3 secondary chart; no Icelandic national source | Secondary evidence only; defer. |
| Icelandic | `Þ` / `þ` | U+00DE / U+00FE | U+00FE | `.--..` | S3 secondary chart; no Icelandic national source | Secondary evidence only; defer. |
| Icelandic, Czech, Slovak, Vietnamese | `Ý` / `ý` | U+00DD / U+00FD | U+0079 U+0301 | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Portuguese, Icelandic, Czech, Slovak, Hungarian, Vietnamese | `Í` / `í` | U+00CD / U+00ED | U+0069 U+0301 | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Portuguese, Icelandic, Czech, Slovak, Hungarian, Vietnamese | `Ú` / `ú` | U+00DA / U+00FA | U+0075 U+0301 | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Icelandic, Polish, Czech, Slovak, Hungarian, Vietnamese | `Ó` / `ó` | U+00D3 / U+00F3 | U+006F U+0301 | `---.` | S3; secondary group `Ó/Ö/Ø` | Collides with `Ö` and `Ø`; no profile-specific national source; defer. |
| Turkish | `Ç` / `ç` | U+00C7 / U+00E7 | U+0063 U+0327 | `-.-..` | S3; secondary group `Ç/Ć/Ĉ`; no Turkish source | Supported in French and Portuguese; no Turkish profile; defer. |
| Turkish | `Ğ` / `ğ` | U+011E / U+011F | U+0067 U+0306 | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Turkish | `İ` / `i̇` | U+0130 / U+0069 U+0307 | U+0069 U+0307 | None | S3; no distinct code recorded | Defer; lowercase mapping is multi-codepoint and needs explicit Turkish case policy. |
| Turkish | `Ş` / `ş` | U+015E / U+015F | U+0073 U+0327 | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Polish | `Ą` / `ą` | U+0104 / U+0105 | U+0061 U+0328 | `.-.-` | S2/S3 historical extended-Latin group `Ä/Ą/Æ` | Collides with `Ä` and `Æ`; no Polish profile; defer. |
| Polish | `Ć` / `ć` | U+0106 / U+0107 | U+0063 U+0301 | `-.-..` | S3; secondary group `Ç/Ć/Ĉ` | Collides with `Ç` and `Ĉ`; defer. |
| Polish | `Ę` / `ę` | U+0118 / U+0119 | U+0065 U+0328 | `..-..` | S3 secondary chart | The secondary chart conflicts with the ITU `É` code; do not change the baseline; defer. |
| Polish | `Ł` / `ł` | U+0141 / U+0142 | U+0142 | `.-..-` | S3; secondary group `È/Ł` | Collides with `È`; defer. |
| Polish | `Ń` / `ń` | U+0143 / U+0144 | U+006E U+0301 | `--.--` | S3; secondary group `Ñ/Ń` | Collides with `Ñ`; defer. |
| Polish | `Ś` / `ś` | U+015A / U+015B | U+0073 U+0301 | `...-...` | S3 secondary chart; no national source found | Secondary evidence only; defer. |
| Polish | `Ź` / `ź` | U+0179 / U+017A | U+007A U+0301 | `--..-.` | S3 secondary chart; no national source found | Secondary evidence only; defer. |
| Polish | `Ż` / `ż` | U+017B / U+017C | U+007A U+0307 | `--..-` | S3 secondary chart; no national source found | Secondary evidence only; defer. |
| Czech, Slovak | `Č` / `č` | U+010C / U+010D | U+0063 U+030C | None | S3; no distinct code recorded | Defer; most Czech and Slovak letters have no verified mappings in the reviewed sources. |
| Czech, Slovak | `Ď` / `ď` | U+010E / U+010F | U+0064 U+030C | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Czech | `Ě` / `ě` | U+011A / U+011B | U+0065 U+030C | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Czech, Slovak | `Ň` / `ň` | U+0147 / U+0148 | U+006E U+030C | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Czech | `Ř` / `ř` | U+0158 / U+0159 | U+0072 U+030C | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Czech, Slovak | `Š` / `š` | U+0160 / U+0161 | U+0073 U+030C | `----` | S3; grouped with the multi-character `CH` convention | Multi-character convention; defer. |
| Czech, Slovak | `Ť` / `ť` | U+0164 / U+0165 | U+0074 U+030C | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Czech | `Ů` / `ů` | U+016E / U+016F | U+0075 U+030A | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Czech, Slovak | `Ž` / `ž` | U+017D / U+017E | U+007A U+030C | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Slovak | `Ĺ` / `ĺ` | U+0139 / U+013A | U+006C U+0301 | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Slovak | `Ľ` / `ľ` | U+013D / U+013E | U+006C U+030C | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Slovak | `Ŕ` / `ŕ` | U+0154 / U+0155 | U+0072 U+0301 | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Hungarian | `Ő` / `ő` | U+0150 / U+0151 | U+006F U+030B | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Hungarian | `Ű` / `ű` | U+0170 / U+0171 | U+0075 U+030B | None | S3; no distinct code recorded | Defer; no verified mapping. |
| Romanian | `Ă` / `ă` | U+0102 / U+0103 | U+0061 U+0306 | None | S3; no Romanian Morse source found | Defer; no verified mapping. |
| Romanian | `Ș` / `ș` | U+0218 / U+0219 | U+0073 U+0326 | None | S3; no Romanian Morse source found | Defer; no verified mapping. |
| Romanian | `Ț` / `ț` | U+021A / U+021B | U+0074 U+0326 | None | S3; no Romanian Morse source found | Defer; no verified mapping. |
| Dutch | `Ĳ` / `ĳ` | U+0132 / U+0133 | U+0133 | None | S1/S3; no dedicated Dutch Morse source | Defer; do not treat the ligature as a distinct code point mapping. |
| Dutch | `IJ` / `ij` | U+0049 U+004A / U+0069 U+006A | U+0069 U+006A | None | S1/S3; ordinary `I` + `J` | Defer; multi-character digraph requires an explicit tokenizer. |
| Other Latin candidate | `Ĉ` / `ĉ` | U+0108 / U+0109 | U+0063 U+0302 | `-.-..` | S3; secondary group `Ç/Ć/Ĉ` | Collides with `Ç`; no first-set language profile; defer. |
| Other Latin candidate | `Ĥ` / `ĥ` | U+0124 / U+0125 | U+0068 U+0302 | `----` | S3; grouped with the multi-character `CH` convention | Multi-character convention; no first-set language profile; defer. |
| Other Latin candidate | `Ĝ` / `ĝ` | U+011C / U+011D | U+0067 U+0302 | `--.-.` | S3 secondary chart | No first-set language profile has sufficient evidence; defer. |
| Other Latin candidate | `Ĵ` / `ĵ` | U+0134 / U+0135 | U+006A U+0302 | `.---.` | S3 secondary chart | No first-set language profile has sufficient evidence; defer. |
| Other Latin candidate | `Ŝ` / `ŝ` | U+015C / U+015D | U+0073 U+0302 | `...-.` | S3 secondary chart | No first-set language profile has sufficient evidence; defer. |
| Other Latin candidate | `Ŭ` / `ŭ` | U+016C / U+016D | U+0075 U+0306 | `..--` | S3; secondary group `Ü/Ŭ` | Collides with `Ü`; no first-set language profile; defer. |
| Vietnamese | `À` / `à` | U+00C0 / U+00E0 | U+0061 U+0300 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Á` / `á` | U+00C1 / U+00E1 | U+0061 U+0301 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ả` / `ả` | U+1EA2 / U+1EA3 | U+0061 U+0309 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ã` / `ã` | U+00C3 / U+00E3 | U+0061 U+0303 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ạ` / `ạ` | U+1EA0 / U+1EA1 | U+0061 U+0323 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ă` / `ă` | U+0102 / U+0103 | U+0061 U+0306 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Â` / `â` | U+00C2 / U+00E2 | U+0061 U+0302 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Đ` / `đ` | U+0110 / U+0111 | U+0111 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ê` / `ê` | U+00CA / U+00EA | U+0065 U+0302 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ô` / `ô` | U+00D4 / U+00F4 | U+006F U+0302 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ơ` / `ơ` | U+01A0 / U+01A1 | U+006F U+031B | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ư` / `ư` | U+01AF / U+01B0 | U+0075 U+031B | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ắ` / `ắ` | U+1EAE / U+1EAF | U+0061 U+0306 U+0301 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ằ` / `ằ` | U+1EB0 / U+1EB1 | U+0061 U+0306 U+0300 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ẳ` / `ẳ` | U+1EB2 / U+1EB3 | U+0061 U+0306 U+0309 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ẵ` / `ẵ` | U+1EB4 / U+1EB5 | U+0061 U+0306 U+0303 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ặ` / `ặ` | U+1EB6 / U+1EB7 | U+0061 U+0323 U+0306 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ấ` / `ấ` | U+1EA4 / U+1EA5 | U+0061 U+0302 U+0301 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ầ` / `ầ` | U+1EA6 / U+1EA7 | U+0061 U+0302 U+0300 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ẩ` / `ẩ` | U+1EA8 / U+1EA9 | U+0061 U+0302 U+0309 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ẫ` / `ẫ` | U+1EAA / U+1EAB | U+0061 U+0302 U+0303 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ậ` / `ậ` | U+1EAC / U+1EAD | U+0061 U+0323 U+0302 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ế` / `ế` | U+1EBE / U+1EBF | U+0065 U+0302 U+0301 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ề` / `ề` | U+1EC0 / U+1EC1 | U+0065 U+0302 U+0300 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ể` / `ể` | U+1EC2 / U+1EC3 | U+0065 U+0302 U+0309 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ễ` / `ễ` | U+1EC4 / U+1EC5 | U+0065 U+0302 U+0303 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ệ` / `ệ` | U+1EC6 / U+1EC7 | U+0065 U+0323 U+0302 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Í` / `í` | U+00CD / U+00ED | U+0069 U+0301 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ì` / `ì` | U+00CC / U+00EC | U+0069 U+0300 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ỉ` / `ỉ` | U+1EC8 / U+1EC9 | U+0069 U+0309 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ĩ` / `ĩ` | U+0128 / U+0129 | U+0069 U+0303 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ị` / `ị` | U+1ECA / U+1ECB | U+0069 U+0323 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ó` / `ó` | U+00D3 / U+00F3 | U+006F U+0301 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ò` / `ò` | U+00D2 / U+00F2 | U+006F U+0300 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ỏ` / `ỏ` | U+1ECE / U+1ECF | U+006F U+0309 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Õ` / `õ` | U+00D5 / U+00F5 | U+006F U+0303 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ọ` / `ọ` | U+1ECC / U+1ECD | U+006F U+0323 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ố` / `ố` | U+1ED0 / U+1ED1 | U+006F U+0302 U+0301 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ồ` / `ồ` | U+1ED2 / U+1ED3 | U+006F U+0302 U+0300 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ổ` / `ổ` | U+1ED4 / U+1ED5 | U+006F U+0302 U+0309 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ỗ` / `ỗ` | U+1ED6 / U+1ED7 | U+006F U+0302 U+0303 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ộ` / `ộ` | U+1ED8 / U+1ED9 | U+006F U+0323 U+0302 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ớ` / `ớ` | U+1EDA / U+1EDB | U+006F U+031B U+0301 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ờ` / `ờ` | U+1EDC / U+1EDD | U+006F U+031B U+0300 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ở` / `ở` | U+1EDE / U+1EDF | U+006F U+031B U+0309 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ỡ` / `ỡ` | U+1EE0 / U+1EE1 | U+006F U+031B U+0303 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ợ` / `ợ` | U+1EE2 / U+1EE3 | U+006F U+031B U+0323 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ú` / `ú` | U+00DA / U+00FA | U+0075 U+0301 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ù` / `ù` | U+00D9 / U+00F9 | U+0075 U+0300 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ủ` / `ủ` | U+1EE6 / U+1EE7 | U+0075 U+0309 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ũ` / `ũ` | U+0168 / U+0169 | U+0075 U+0303 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ụ` / `ụ` | U+1EE4 / U+1EE5 | U+0075 U+0323 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ứ` / `ứ` | U+1EE8 / U+1EE9 | U+0075 U+031B U+0301 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ừ` / `ừ` | U+1EEA / U+1EEB | U+0075 U+031B U+0300 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ử` / `ử` | U+1EEC / U+1EED | U+0075 U+031B U+0309 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ữ` / `ữ` | U+1EEE / U+1EEF | U+0075 U+031B U+0303 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ự` / `ự` | U+1EF0 / U+1EF1 | U+0075 U+031B U+0323 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ý` / `ý` | U+00DD / U+00FD | U+0079 U+0301 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ỳ` / `ỳ` | U+1EF2 / U+1EF3 | U+0079 U+0300 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ỷ` / `ỷ` | U+1EF6 / U+1EF7 | U+0079 U+0309 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ỹ` / `ỹ` | U+1EF8 / U+1EF9 | U+0079 U+0303 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |
| Vietnamese | `Ỵ` / `ỵ` | U+1EF4 / U+1EF5 | U+0079 U+0323 | None | S3 only; no distinct Vietnamese code recorded | Defer; no verified mapping; do not strip tone marks or transliterate. |

The consolidated matrix below summarizes the same decisions by language. It is
not a substitute for the per-character rows above.

## Per-Language Coverage Matrix

This matrix summarizes every language group requested by Issue #3. The
per-character evidence table above is the authoritative record. "Supported"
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

Every deferred character is enumerated individually in the per-character
evidence table above. The main categories are:

- multi-character signs such as `CH`, `LL`, and `IJ`, which require an
  explicit tokenizer and must not be inferred greedily;
- characters whose only candidate pattern collides with an accepted character,
  such as `Å`, `Æ`, `Ø`, `Ń`, `Ó`, `Ŭ`, `Ą`, `Ć`, `Ĉ`, `Ę`, `Ł`, `Ð`, `Þ`,
  `Ĥ`, `Š`, `Ĝ`, `Ĵ`, `Ŝ`, `Ź`, and `Ż`;
- characters with no distinct code in the reviewed sources, including `ß`,
  Italian accented vowels, Vietnamese diacritics, Indonesian extensions,
  Romanian letters, and most Czech, Slovak, and Hungarian accented letters;
- characters whose case mapping needs a dedicated policy, such as Turkish
  `İ`, whose lowercase form is multi-codepoint.

None of these categories justifies transliterating or stripping diacritics.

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
