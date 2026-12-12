# Phase 6.1 Standards Audit

This document records the standards review for Issue #1. It covers the ITU
character audit, operational signals, amateur-radio prosigns, Unicode NFC
behavior, special telegraph conventions, and the proposed multilingual profile
architecture.

## Sources

- ITU-R M.1677-1 (10/2009), *International Morse code*, Annex 1, Parts I and II.
  Official PDF:
  <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf>
- Unicode Standard Annex #15, *Unicode Normalization Forms*:
  <https://www.unicode.org/reports/tr15/>
- IARU Region 1, *Ethics and Operating Procedures for the Radio Amateur*,
  Fourth Edition v4.2.0 (June 2026), sections 10.3, 13.2.1, 13.3 (including
  footnote 55), and 13.7. This edition replaces the third edition:
  <https://www.iaru-r1.org/on-the-air/eop/>
- IARU Region 1, *Ethics and Operating Procedures for the Radio Amateur*,
  Third Edition (2010, amended 2021), sections II.9.3, II.9.6, II.9.9,
  II.9.14, and II.9.20. The third edition is retained only for conventions that
  the fourth edition does not restate, including HH and AS details.
- ARRL, *ARES Field Resources Manual*, "Abbreviations, Prosigns, Prowords",
  page 63.

The ITU Recommendation defines character codes and transmission conventions.
It does not define every amateur-radio operating convention in the other two
sources. The implementation keeps those categories separate.

## ITU-R M.1677-1 character audit

No missing ITU character code was found in `morsetranslators@1.0.0`. Existing
codes remain unchanged.

### Letters and figures

| Standard name | Symbol | ITU signal | Current implementation | Discrepancy | Action | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Latin letters | A-Z | Annex 1 table | A-Z implemented | None | Preserve | §1.1.1, p. 2 |
| Accented e | É/é | `..-..` | `É` canonical; `é` input accepted | NFD form was not accepted before NFC support | Accept NFC-equivalent sequences | §1.1.1, p. 2 |
| Figures | 0-9 | Annex 1 table | 0-9 implemented | None | Preserve | §1.1.2, p. 2 |

### Punctuation and miscellaneous signs

| Standard name | ITU symbol | ITU signal or rule | Current implementation | Discrepancy | Action | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Full stop | `.` | `.-.-.-` | Implemented | None | Preserve | §1.1.3, p. 3 |
| Comma | `,` | `--..--` | Implemented | None | Preserve | §1.1.3, p. 3 |
| Colon or division sign | `:` | `---...` | Implemented as `:` | The division-sign meaning is contextual | Document; do not create a second character | §1.1.3, p. 3 |
| Question mark | `?` | `..--..` | Implemented | None | Preserve | §1.1.3, p. 3 |
| Apostrophe | `’` | `.----.` | ASCII `'` canonical | The standard shows a typographic apostrophe | Accept `’` as an input alias | §1.1.3, p. 3 |
| Hyphen, dash, or subtraction | `–` | `-....-` | ASCII `-` canonical | The standard shows an en dash | Accept `–` and `−` as input aliases | §1.1.3, p. 3 |
| Fraction bar or division sign | `/` | `-..-.` | Implemented as a character token; bare `/` is a word separator in Morse | Context is represented by token position | Preserve existing disambiguation | §1.1.3, p. 3 |
| Left parenthesis | `(` | `-.--.` | Implemented | None | Preserve | §1.1.3, p. 3 |
| Right parenthesis | `)` | `-.--.-` | Implemented | None | Preserve | §1.1.3, p. 3 |
| Inverted commas | `“ ”` | `.-..-.` | ASCII `"` canonical | The standard shows typographic quotation marks | Accept `“` and `”` as input aliases | §1.1.3, p. 3 |
| Double hyphen | `=` | `-...-` | Implemented as `=` | Also has a procedural separator role | Preserve character mapping; expose operational meaning separately | §1.1.3, p. 3 |
| Understood |  | `...-.` | Not an ordinary character | Procedural signal | Add operational-signal API only | §1.1.3, p. 3 |
| Error |  | `........` | Not an ordinary character | Procedural signal | Add operational-signal API only | §1.1.3, p. 3 |
| Cross or addition | `+` | `.-.-.` | `+` implemented | Collides with the AR prosign | Keep `+` as the ordinary token; expose Cross separately | §1.1.3, p. 3 |
| Invitation to transmit |  | `-.-` | Collides with letter `K` | Procedural/ordinary ambiguity | Operational API only; `decode()` returns `K` | §1.1.3, p. 3 |
| Wait |  | `.-...` | Not an ordinary character | Procedural signal | Add operational-signal API only | §1.1.3, p. 3 |
| End of work |  | `...-.-` | Not an ordinary character | Procedural signal | Add operational-signal API only | §1.1.3, p. 3 |
| Starting signal |  | `-.-.-` | Not an ordinary character | Procedural signal | Add operational-signal API only | §1.1.3, p. 3 |
| Multiplication sign | `×` | Transmit as `X` (`-..-`) | Input alias for `X`; not a canonical alphabet entry | Decoding cannot recover `×` | Preserve and document | §3.2.1, p. 4 |
| Commercial at | `@` | `.--.-.` | Implemented | None | Preserve | §1.1.3, p. 3 |

### Transmission conventions

| Standard rule | ITU examples | Current implementation | Decision | Source |
| --- | --- | --- | --- | --- |
| Character, letter, and word spacing | 1, 3, and 7 dot units | Text output uses one space and ` / `; the timing engine models the dot units | Preserve | §2.1-§2.4, p. 3 |
| Multiplication sign | Send `×` as `X` | `getMorseCode('×')` returns `-..-`; decode returns `X` | Implemented | §3.2.1, p. 4 |
| Percent and per-mille | `2%` -> `2-0/0`; `41/2‰` -> `4-1/2-0/00` | Not implemented as a whole-text transform | Deferred; see the API proposal below | §3.3.1-§3.3.2, p. 4 |
| Quotation marks around text | Special signal before and after the word(s); apostrophe workaround for converters | Each quote can be encoded independently, but text is not automatically wrapped | Deferred as a text transform | §3.4.1, p. 4 |
| Minute and second signs | `1′15″` uses the apostrophe signal once or twice | Prime signs are not ordinary characters | Deferred; do not overload apostrophe implicitly | §3.5.1, p. 4 |
| Figures and letters in one group | Transmit without spaces | `encode()` intentionally separates every character | Deferred to a separate telegraph-text mode | §4.1, p. 5 |
| Ordinal numbers | `30me` -> `30ME` | Case is handled by the encoder, but group compaction is not | Deferred | §4.2, p. 5 |
| Fractions with a whole number | `1 3/4` -> `1-3/4` | Not implemented as a text transform | Deferred | §4.3, p. 5 |

The default `encode()` must not change to satisfy these whole-text conventions.
They require tokenization and explicit boundaries that ordinary character
encoding does not have.

## Operational signals

The ITU operational-signal API is separate from `encode()` and `decode()`.
`decode()` does not guess a procedural meaning from a token that is also an
ordinary character.

| Name | Code | Collision or related token |
| --- | --- | --- |
| Understood | `...-.` | None |
| Error | `........` | HH prosign |
| Invitation to transmit | `-.-` | Letter `K` |
| Wait | `.-...` | AS prosign |
| End of work | `...-.-` | SK prosign |
| Starting signal | `-.-.-` | None |
| Cross or addition | `.-.-.` | `+` and AR prosign |
| Double hyphen | `-...-` | `=` and BT prosign |

Functions:

- `getOperationalSignals()` returns independent definitions.
- `getOperationalSignal(name)` performs a case-insensitive name lookup.
- `encodeOperationalSignal(name)` returns the code or throws `RangeError`.

`End of transmission` is not an alias for End of work. ITU-R M.1677-1, Part II,
section 6, specifies end of transmission as the Cross signal (`.-.-.`) followed
by the Invitation to transmit signal K (`-.-`). End of work remains the separate
`...-.-` signal in section 7.

## Amateur-radio prosigns

IARU fourth-edition guidance (v4.2.0, June 2026) continues to use run-together
prosigns such as `<AR>` and `<SK>`. The supported run-together prosigns are:

| Name | Code | Meaning | Current source | Historical or supplementary source | Collision or shared token |
| --- | --- | --- | --- | --- | --- |
| AR | `.-.-.` | End of message or transmission | IARU EOP 4th ed., 13.2.1 | IARU EOP 3rd ed., II.9.3 | ITU Cross or addition; `+` |
| AS | `.-...` | Stand by; wait | Not restated in 4th ed. | IARU EOP 3rd ed., II.9.3 and II.9.9; ARRL ARES manual, p. 63 | ITU Wait |
| BT | `-...-` | Separation between message parts | IARU EOP 4th ed., 13.3 | IARU EOP 3rd ed., II.9.14; ITU double hyphen | `=` |
| SK | `...-.-` | End of contact or work | IARU EOP 4th ed., 13.7 | IARU EOP 3rd ed., II.9.3 and II.9.6 | ITU End of work |
| HH | `........` | Error in sending; repeat the word where the error occurred, then continue | Not restated in 4th ed. | IARU EOP 3rd ed., II.9.20; ARRL ARES manual, p. 63 | ITU Error |

The fourth edition uses BT as a separator "like a comma in a sentence" in
section 13.3 and throughout the CW example in section 13.8.2. It does not
restate every detail of AS and HH; where the fourth edition is silent, the third
edition is retained as a supplementary source rather than presented as current
coverage.

### KN and BK

The fourth edition describes `KN` as usable with or without angle brackets.
It can be sent as the two letters K and N with the normal inter-character
space, while many operators also treat it as the run-together `<KN>` prosign.
Footnote 55 states that:

- `BK` has been standardized as an abbreviation consisting of two letters, but
  not as the run-together prosign `<BK>`;
- `KN` has not been standardized at all by regulators;
- ITU-R M.1172 still lists maritime BK and K usage, but not KN;
- the IARU guide prefers long-term standardized usage where possible and common
  on-air practice where no agreement exists.

These are usage observations, not a mandate to treat KN or BK as formally
standardized prosigns. Neither is added to the default prosign API.

The concatenated K+N token is `-.--.` (K `-.-` plus N `-.`), which collides with
the ordinary left-parenthesis character `(`. It does not collide with the ITU
Starting signal `-.-.-`; those are different Morse sequences. A review claim
that K+N concatenates to `-.-.-` was checked against the individual ITU codes
and rejected.

`encode('KN')` therefore remains the spaced sequence `-.- -.`, and `decode()`
does not infer a prosign meaning from `-.--.`.

### CL

The third edition listed CL as a prosign. The fourth edition reclassifies it in
Table 10-B as the operational abbreviation "Station is closing down" and uses
`CL` after `<SK>` when closing a session. CL remains deferred from the prosign
API because its current classification is not a run-together prosign and a
normative run-together code is not supplied by the reviewed table.

## Unicode NFC behavior

- `normalizeText()` applies NFC before trimming and collapsing whitespace.
- `getMorseCode()` applies NFC to its single lookup argument.
- `encode()` iterates Unicode code points after NFC normalization, so surrogate
  pairs are not split.
- NFKC is not used. Diacritics are not removed, and characters are not
  transliterated.
- Canonically equivalent forms such as `Café` and `Cafe\u0301` encode
  identically.
- Unsupported characters still throw `RangeError`; emoji and unknown scripts
  are never discarded silently.

Error positions are zero-based UTF-16 code-unit offsets in the normalized,
trimmed, whitespace-collapsed text. This is the same indexing unit exposed by
JavaScript string operations. The reported character is the normalized code
point. For example, a combining sequence that NFC normalizes to `è` is reported
as `è` and its code point, even if the caller supplied `e` plus a combining
grave accent.

The diagnostic includes the character, its `U+XXXX` code point, the UTF-16
offset, the normalized-text qualifier, and the active profile name. The error
remains a `RangeError`, so existing `instanceof RangeError` handling is
compatible.

## Special telegraph text API proposal

A future `encodeTelegraphText()` should be a separate API rather than a change
to `encode()`. It needs a tokenizer because these rules depend on surrounding
characters:

1. Parse numbers, fractions, percent/per-mille signs, quotes, and prime marks.
2. Apply percent/per-mille expansion (`0/0`, `0/00`) and insert required
   hyphens around a preceding number or fraction.
3. Decide whether adjacent letter/figure groups are compacted or kept in the
   caller's normal word structure.
4. Preserve a strict fallback: unsupported or ambiguous constructs throw rather
   than being guessed.

The API should accept explicit options for fraction grouping and quote
conversion. It should not reinterpret the existing `encode()` output. This
phase documents the rules and defers implementation because the grouping and
fraction boundaries cannot be inferred reliably from arbitrary text.

## Multilingual profile architecture

The default profile remains `international`. A profile is an immutable data
object with explicit normalization and collision policy:

The Phase 6.2 implementation and accepted character matrix are documented in
[`phase-6-2-profiles.md`](phase-6-2-profiles.md).

```ts
interface MorseProfile {
  id: string;
  displayName: string;
  normalization: 'NFC' | 'NFD' | 'none';
  mappings: ReadonlyMap<string, string>;
  aliases: ReadonlyMap<string, string>;
  reverseMappings: ReadonlyMap<string, string | readonly string[]>;
  casePolicy: 'preserve' | 'ascii-uppercase' | 'profile-specific';
  standards: readonly {
    name: string;
    version: string;
    url: string;
    scope: string;
  }[];
}
```

Profile construction should reject duplicate character mappings and detect
reverse collisions. A decoding collision should be represented explicitly,
either as an ambiguity result or as an error in an opt-in mode. It must never
silently choose a character. Prosign and operational-signal tables remain
separate context layers rather than ordinary profile characters.

An additive API can use an optional profile option while preserving the
one-argument default:

```ts
encode(text, { profile: profileId });
decode(morse, { profile: profileId, ambiguity: 'error' });
```

The default profile is exactly the current ITU table and behavior. Profiles
must declare their sources and normalization policy, and they must be tested
independently before being made available.

## Candidate multilingual systems

No unverified mappings are added in Phase 6.1. The following systems are
research candidates only.

| System | Applicable source status | Coverage or collision notes |
| --- | --- | --- |
| Extended Latin (German, Spanish, French, Portuguese, Italian, Swedish, Norwegian, Danish, Finnish, Turkish, Polish, Czech) | ITU-R M.1677-1 defines only accented E; national or regional sources need verification | Accents, digraphs, case rules, and historical variants vary by country |
| Cyrillic (Russian, Ukrainian, Bulgarian, Serbian, Belarusian) | Regional/national telegraph or amateur sources need verification | Cyrillic Morse tables may differ by language and historical period |
| Japanese Wabun | Current Wabun source needs verification; it is not in this ITU table | Separate code structure and ordering; do not map kana to Latin Morse |
| Korean Hangul | Korean Morse/SKATS sources need verification | Jamo composition and receiving conventions need a dedicated profile |
| Greek | Greek Morse sources need verification | National/amateur variants and collision policy need review |
| Arabic | Historical Arabic Morse sources need verification | Regional variants and directionality need explicit handling |
| Hebrew | Hebrew Morse sources need verification | Regional variants and directionality need explicit handling |
| Chinese Telegraph Code | Chinese Telegraph Code is a separate four-digit numeric system | It is not a Morse alphabet extension; implement only as a separate adapter after source/version verification |

## Compatibility and deferred work

- Existing ITU character encodings and `getAlphabet()` canonical entries are
  unchanged.
- `encode()` and `decode()` retain their existing signatures and `RangeError`
  behavior.
- New operational-signal and prosign APIs are additive.
- End of transmission remains a composite Cross-plus-K transmission rule and is
  not exposed as an alias for End of work.
- CL remains outside the prosign API after its fourth-edition reclassification
  as an operational abbreviation.
- NFC normalization adds canonical-equivalent input support without NFKC
  compatibility folding or transliteration.
- Percent/per-mille, quotes-around-text, prime signs, compact figure/letter
  groups, and fraction rewriting are deferred to a dedicated telegraph-text
  API.
- Multilingual profiles, Wabun, Hangul, Cyrillic, Greek, Arabic, Hebrew, and
  Chinese Telegraph Code are design-only in this phase.
