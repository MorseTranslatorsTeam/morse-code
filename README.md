# Morse Code Toolkit

A lightweight TypeScript toolkit with zero runtime dependencies for International Morse code text conversion, WAV audio generation, and clean WAV audio decoding at a known speed. It also provides character lookup, normalization, validation, and timing utilities for JavaScript and TypeScript projects.

**Official website:** [morsetranslators.com](https://morsetranslators.com/)

The character mappings follow [ITU-R M.1677-1](https://www.itu.int/rec/R-REC-M.1677-1-200910-I/). The core uses standard JavaScript APIs and is suitable for Node.js and browser environments.

## Features

- Encode text into Morse code and decode Morse code into uppercase text.
- Support the ITU character set, extended punctuation, and opt-in Latin profile extensions.
- Normalize NFC-equivalent text, whitespace, and common alternative dot and dash symbols.
- Validate Morse syntax and look up character mappings.
- Select immutable text profiles without changing the default international behavior.
- Query and encode ITU operational signals and verified amateur-radio prosigns without changing ordinary decoding.
- Generate tone and silence timing segments from text at a configurable speed, including explicitly configured Farnsworth spacing.
- Generate mono, 16-bit PCM WAV audio without runtime dependencies.
- Parse mono or stereo integer PCM WAV into normalized, interleaved samples.
- Optionally decode MP3 into PCM and Morse in Node.js or browsers using a separate adapter.
- Analyze PCM energy to identify tone and silence intervals.
- Detect Morse timing from signal intervals when the WPM is known.
- Decode clean PCM WAV audio to Morse and text when the WPM is known.
- Estimate possible Morse speeds from signal intervals, reporting ambiguity.
- Automatically decode clean WAV audio when its timing interpretation is unambiguous.
- Estimate prominent audio frequencies with a separate spectral-analysis API.
- Filter PCM around a caller-selected carrier frequency with a standalone band-pass filter.
- Report unsupported text and malformed Morse rather than silently dropping data.
- Use the core without runtime dependencies.

## Supported characters

- Letters: `A–Z`, `a–z`, `É`, and `é`.
- Digits: `0–9`.
- Punctuation: `. , : ? ' - / ( ) " = + @`.
- Typographic aliases: `’` is accepted for `'`; `–` and `−` are accepted for `-`; `“` and `”` are accepted for `"`. Decoded output uses the canonical ASCII characters.
- Multiplication sign: `×` is an input alias for `X`, so both encode as `-..-`. Decoding that code returns `X`; the original `×` cannot be recovered. The alias is not a separate entry in the canonical alphabet.

Text is normalized to Unicode NFC before encoding, so `Café` and `Cafe\u0301` encode identically. The default `international` profile is exactly the ITU character set above. Other accents, emoji, and non-Latin scripts remain unsupported there and throw `RangeError`.

Opt-in profiles are available through the optional `profile` option:

| Profile id | Additional characters | Evidence and scope |
| --- | --- | --- |
| `international` | None; default | ITU-R M.1677-1 |
| `extended-punctuation` | `! ; & _ $` | Non-ITU punctuation with common usage |
| `spanish` | `Á Ñ Ü` | Historical ITU 1949 §262 extensions |
| `german` | `Ä Ö Ü` | Historical ITU 1949 §262 extensions |
| `french` | `À Ç È` | Limited community-documented subset; not an official national alphabet |
| `portuguese` | `À Ç` | Limited community-documented subset; not an official national alphabet |

The selected profile is also used by timing, WAV generation, WAV decoding, automatic WAV decoding, and the optional MP3 adapters. Omitting `profile` keeps every audio API on `international`; unknown profile ids throw `RangeError` before expensive decoding or allocation. Audio decoding never guesses a language or falls back across profiles. The `CH` digraph and German `ß` are deliberately deferred because they cannot be added without an explicit tokenization policy or stronger provenance. See [the Phase 6.2 profile report](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/phase-6-2-profiles.md) for per-character sources, collision analysis, and deferred coverage, and [the Phase 6.3 audio report](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/phase-6-3-audio-profiles.md) for the audio data flow and ambiguity contract. The earlier [Phase 6.1 standards audit](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/phase-6-1-standards.md) remains the reference for the ITU baseline and prosign design.

## Try Morse Code Online

Visit [MorseTranslators](https://morsetranslators.com/) to explore browser-based Morse code tools.

## Getting started

Install the package from npm:

```sh
npm install morsetranslators
```

Upgrading from 1.x? Read the [2.0 migration guide](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/migration-2.0.md)
for the two TypeScript source-compatibility changes and forward-compatible result handling.

```ts
import { encode, decode } from 'morsetranslators';

const morse = encode('SOS');
console.log(morse);         // ... --- ...
console.log(decode(morse)); // SOS
```

To develop from source, clone the repository and build it:

```bash
git clone https://github.com/MorseTranslatorsTeam/morse-code.git
cd morse-code
npm ci
npm run build
```

The package declares Node.js `>=22` as its runtime requirement. For development and testing, the locked Vitest 5.1.2 dependency requires Node.js `^22.12.0 || ^24.0.0 || >=26.0.0`; npm is also required. CI uses Node.js 22.20.0, and the project has been developed with npm 11.19.0. The build produces ESM JavaScript and TypeScript declarations in `dist/`.

From a JavaScript ESM file in the repository root, import the built entry point:

```js
import { encode, decode, isValidMorse, getMorseCode, getAlphabet } from './dist/index.js';

const message = encode('Hello world');
console.log(message);              // .... . .-.. .-.. --- / .-- --- .-. .-.. -..
console.log(decode(message));      // HELLO WORLD
console.log(isValidMorse(message)); // true
```

For a TypeScript example using the source entry point, see [`examples/basic-usage.ts`](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/examples/basic-usage.ts).

## Encoding and decoding conventions

- Encoded character codes are separated by one space; words are separated by ` / `.
- Leading and trailing whitespace is removed, and consecutive whitespace in input text becomes one word boundary.
- Decoding accepts `/` with or without surrounding spaces as a word separator. Individual Morse characters **must** be separated by whitespace: `...` means `S`, not `EEE`. The decoder does not infer character boundaries.
- A slash in plain text is a supported character encoded as `-..-.`; a bare `/` in Morse input separates words.
- Decoded letters are uppercase. Consequently, a round trip does not preserve letter case or the `×` alias.
- Empty or whitespace-only input encodes and decodes to an empty string.

```js
encode('  Café\tworld  ');       // -.-. .- ..-. ..-.. / .-- --- .-. .-.. -..
decode('.../---/...');            // S O S
encode('A/B');                    // .- -..-. -...
decode('.- -..-. -...');          // A/B
```

## Normalization

`normalizeText()` applies Unicode NFC, trims leading and trailing whitespace, and collapses each run of whitespace to a single space. It does not change case, strip diacritics, or transliterate characters.

`normalizeMorse()` replaces `·` and `•` with `.`, replaces `−`, `–`, and `—` with `-`, collapses whitespace, and formats word separators with surrounding spaces. It does not validate Morse; malformed or unsupported input remains invalid.

```js
import { normalizeText, normalizeMorse, decode } from './dist/index.js';

normalizeText('  hello\t\nworld  '); // hello world
normalizeMorse('  ··· / −−−  ');   // ... / ---
decode('··· / −−− / •••');         // S O S
```

## API

All functions and public types are exported from the public entry point.

### `encode(text: string, options?: MorseProfileOptions): string`

Converts supported text to Morse. Text is normalized to NFC first. The optional `profile` selects an opt-in character set. Throws `RangeError` on the first unsupported character; the message includes the normalized character, its Unicode code point, its zero-based UTF-16 offset in the normalized text, and the active profile.

```js
encode('SOS'); // ... --- ...
encode('é');   // ..-..
encode('×');   // -..-
encode('Mañana', { profile: 'spanish' }); // -- .- --.-- .- -. .-
encode('grün', { profile: 'german' });    // --. .-. ..-- -.
```

### `decode(morse: string, options?: MorseProfileOptions): string`

Converts space-separated Morse character codes to uppercase text. Accepts the alternative symbols described above. The optional `profile` selects an opt-in character set. Throws `RangeError` for malformed word separators, unknown codes, invalid characters, or a genuinely ambiguous code. It never guesses an operational-signal or prosign meaning.

```js
decode('.... .. / .----'); // HI 1
decode('..-..');           // É
decode('-..-');            // X
decode('--.--', { profile: 'spanish' }); // Ñ
```

### `isValidMorse(input: string, options?: MorseProfileOptions): boolean`

Checks whether the normalized input can be decoded under the selected profile, including its word separators and character codes. Ambiguous codes are invalid for the ordinary `decode()` contract. Empty or whitespace-only input is valid.

```js
isValidMorse('... / --- / ...'); // true
isValidMorse('--.--', { profile: 'spanish' }); // true
isValidMorse('--.--');           // false
isValidMorse('........');        // false
isValidMorse('');                // true
```

### `getMorseCode(character: string, options?: MorseProfileOptions): string | undefined`

Looks up one supported character in the selected profile after NFC normalization. If the NFC result is exactly one supported character, its Morse code is returned; if it remains unsupported or contains more than one character, the function returns `undefined`. ASCII letters and profile-specific accented letters are case-insensitive through explicit aliases. The `×` alias returns the code for `X`; typographic punctuation aliases return their ASCII canonical code.

```js
getMorseCode('a'); // .-
getMorseCode('e\u0301'); // ..-.. (NFC composes it to é)
getMorseCode('a\u0301', { profile: 'spanish' }); // .--.-
getMorseCode('A\u0300', { profile: 'french' });  // .--.-
getMorseCode('×'); // -..-
getMorseCode('!'); // undefined
getMorseCode('!', { profile: 'extended-punctuation' }); // -.-.--
```

### `getAlphabet(options?: MorseProfileOptions): MorseAlphabet`

Returns an independent, mutable copy of the selected profile's canonical character-to-code mapping. Its prototype is `null`, so use `Object.hasOwn(alphabet, key)` to check for an entry. Changing the copy does not affect the toolkit. The exported `MorseAlphabet` type represents values as `string | undefined` for arbitrary keys.

```js
const alphabet = getAlphabet();
alphabet.A;                     // .-
Object.hasOwn(alphabet, '×');   // false: × is an input alias
getAlphabet({ profile: 'spanish' }).Ñ; // --.--
```

### `listProfiles(): MorseProfile[]`

Returns independent copies of the built-in profile descriptors. Each descriptor includes its stable `id`, display name, normalization and case policy, canonical alphabet, aliases, ambiguous reverse codes, and source metadata.

### `getProfile(id: string): MorseProfile | undefined`

Returns an independent copy of one profile descriptor. Profile ids are matched case-insensitively; an unknown id returns `undefined`. Encoding, decoding, lookup, and validation functions throw `RangeError` for an unknown `profile` option rather than falling back to another profile.

### `decodeCandidates(morse: string, options?: MorseProfileOptions): MorseDecodeCandidate[]`

Returns token-level candidate characters for each Morse code without expanding whole-message combinations. Each entry contains `wordIndex`, `code`, and `characters`. Unknown codes and malformed separators throw `RangeError`. Ordinary `decode()` still requires exactly one candidate per token.

### `getOperationalSignals(): MorseOperationalSignal[]`

Returns independent copies of the ITU-R M.1677-1 operational signals: Understood, Error, Invitation to transmit, Wait, End of work, Starting signal, Cross or addition, and Double hyphen. Each entry contains `name`, `code`, `meaning`, and any related ordinary character or prosign.

### `getOperationalSignal(name: string): MorseOperationalSignal | undefined`

Looks up an operational signal by case-insensitive name. Aliases such as `cross`, `addition`, and `wait signal` are accepted. `end of transmission` is not an alias for End of work: ITU transmission rules describe it as Cross followed by Invitation to transmit. Returns `undefined` for an unknown name.

### `encodeOperationalSignal(name: string): string`

Returns the code for a named operational signal or throws `RangeError` for an unknown name. This is separate from `encode()`: decoding is contextual, so `-.-` still decodes as `K` and `.-.-.` still decodes as `+`.

### `getProsigns(): MorseProsign[]`

Returns independent copies of the verified run-together amateur-radio prosigns `AR`, `AS`, `BT`, `SK`, and `HH`, with their meanings, sources, and shared ITU tokens.

### `getProsign(name: string): MorseProsign | undefined`

Looks up a run-together prosign by case-insensitive name. `KN` and `BK` are deliberately absent. IARU fourth-edition guidance (2026) notes that both may be heard run together, while also stating that `KN` is not standardized by regulators and `BK` is standardized only as a two-letter abbreviation, not as a formal prosign.

### `encodeProsign(name: string): string`

Returns the run-together code for a supported prosign or throws `RangeError`. Use `encode('KN')` for the spaced letter sequence `-.- -.`. The run-together K+N token is `-.--.`, which collides with `(`; it is not the ITU Starting signal `-.-.-`.

### `normalizeText(input: string): string`

Applies NFC, trims, and collapses whitespace in plain text. It does not check whether the text can be encoded.

### `normalizeMorse(input: string): string`

Normalizes alternative Morse symbols, whitespace, and `/` spacing as described above. Use `isValidMorse()` separately to check the result.

### `createMorseTiming(text: string, options?: MorseTimingOptions): MorseTimingResult`

Converts ordinary text to a sequence of tone and silence segments using the existing encoder. The optional `wpm` defaults to 20 and must be a finite number greater than zero; fractional values are supported. A timing unit lasts `1200 / wpm` milliseconds, using the conventional PARIS reference.

| Element | Units |
| --- | ---: |
| Dot | 1 |
| Dash | 3 |
| Gap between elements in a character | 1 |
| Gap between characters | 3 |
| Gap between words | 7 |

The sequence has no leading or trailing silence. Empty or whitespace-only input returns an empty `segments` array and a total duration of zero. Unsupported text, invalid WPM, and values whose durations exceed JavaScript's numeric range throw `RangeError`. Durations use floating-point arithmetic and are not rounded.

The PARIS speed reference counts 50 units, including the seven-unit gap after the word. Since this function omits trailing silence, `PARIS` alone produces 43 nominal units. Under Farnsworth timing, 31 use the character unit and 12 use the longer gap unit.

```ts
import { createMorseTiming, type MorseTimingResult } from './dist/index.js';

const timing: MorseTimingResult = createMorseTiming('A', { wpm: 20 });
console.log(timing.unitDurationMs);  // 60
console.log(timing.totalDurationMs); // 300
console.log(timing.segments);
// [
//   { type: 'tone', units: 1, durationMs: 60 },
//   { type: 'silence', units: 1, durationMs: 60 },
//   { type: 'tone', units: 3, durationMs: 180 }
// ]
```

The exported timing types are:

- `MorseTimingOptions`: optional character speed `wpm`, overall speed `effectiveWpm`, `timingMode` (`'standard'` or `'farnsworth'`), and profile `profile` (default `international`); see Farnsworth spacing below.
- `MorseTimingSegment`: `type` (`'tone'` or `'silence'`), `units`, and `durationMs`.
- `MorseTimingResult`: `wpm`, `unitDurationMs`, `totalDurationMs`, and an array of `segments`.

For a longer example, see [`examples/audio-timing.ts`](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/examples/audio-timing.ts). Timing data does not itself contain audio samples.

### Farnsworth spacing

Farnsworth timing sends each character at the character speed `wpm`, while lengthening the gaps between characters and words to achieve a slower `effectiveWpm`. The same optional settings are accepted by `createMorseTiming()`, `generateWav()`, `detectMorseCode()`, and `decodeWav()`:

```ts
import { generateWav, decodeWav } from './dist/index.js';

const wav = generateWav('HELLO WORLD', {
  wpm: 20, effectiveWpm: 10, timingMode: 'farnsworth'
});
const decoded = decodeWav(wav, {
  wpm: 20, effectiveWpm: 10, timingMode: 'farnsworth'
});
console.log(decoded.text); // HELLO WORLD
```

Both speeds must be finite and positive, and `effectiveWpm` must not exceed `wpm`. When omitted, `effectiveWpm` equals `wpm`; equal speeds produce standard timing. `timingMode` is optional: an explicitly slower effective speed selects extended spacing; `'farnsworth'` requires `effectiveWpm`, while `'standard'` requires equal speeds. Invalid settings throw `RangeError`. Decoding requires `wpm` and `effectiveWpm` to be supplied explicitly for Farnsworth; `decodeWavAuto()` does not infer Farnsworth timing.

Using the [ARRL PARIS reference](https://www.arrl.org/files/file/Technology/x9004008.pdf), the dot unit is `1200 / wpm` milliseconds. Of the 50 reference units including the following word gap, 31 are character/intra-character units and 19 are character/word gap units. The gap multiplier is `(50 * wpm / effectiveWpm - 31) / 19`. Dots, dashes, and intra-character gaps use the dot unit; character and word gaps use 3 and 7 multiplied gap units. Effective speed is calibrated against PARIS, not the average speed of every message. As with standard timing, generated audio has no trailing word gap.

`MorseTimingSegment.units` retains its nominal 1/3/7 value; for extended character and word gaps, `durationMs` uses the longer gap unit. WAV generation rounds cumulative time to the nearest sample frame, keeping boundary error within half a frame apart from floating-point accumulation. The detector's `tolerance` remains an absolute deviation in character dot units. A mismatched timing profile can sometimes match a different valid Morse sequence; it cannot always be detected without extra information.

### `generateWav(text: string, options?: MorseWavOptions): Uint8Array`

Generates a mono, 16-bit little-endian PCM WAV file using the timing engine. The optional `MorseWavOptions` fields are character speed `wpm` (default 20), overall speed `effectiveWpm`, `timingMode` (`'standard'` or `'farnsworth'`), `frequency` in Hz (default 600), `volume` (default 0.5), `sampleRate` in Hz (default 44100), and `profile` (default `international`). `effectiveWpm` defaults to `wpm`; see Farnsworth spacing above for explicit slower spacing. Volume must be finite and between 0 and 1 inclusive; sample rate must be a positive integer that fits the WAV header, and frequency must be finite, positive, and below half the sample rate. The timing engine resolves the profile, validates WPM, and encodes text with the selected character set before allocating WAV samples.

Tone edges use a short fade. Sample boundaries are rounded from cumulative timing, avoiding independent per-segment rounding drift. Empty text produces a valid WAV header with no audio data. Invalid options, output larger than the RIFF size limit, or segments too short to render at the selected sample rate throw `RangeError`. Very large files can also exceed available memory.

```ts
import { generateWav } from './dist/index.js';

const wav: Uint8Array = generateWav('HELLO WORLD', {
  wpm: 20,
  frequency: 600,
  volume: 0.5,
  sampleRate: 44100
});
// In Node.js, write wav to a file; in a browser, wrap it in a Blob.
```

Profile-aware generation uses the same byte layout:

```ts
import { decodeWav, generateWav } from './dist/index.js';

const wav = generateWav('Mañana', { profile: 'spanish', wpm: 20 });
const decoded = decodeWav(wav, { profile: 'spanish', wpm: 20 });
console.log(decoded.text); // MAÑANA
```

### `parseWav(input: Uint8Array): WavAudioData`

Parses RIFF/WAVE files containing uncompressed 8-, 16-, 24-, or 32-bit integer PCM with one or two channels. The returned `WavAudioData` has `sampleRate`, `channels`, `bitsPerSample`, `frameCount`, and a `Float32Array` named `samples`. Samples are normalized to approximately `[-1, 1]` and remain interleaved by frame: stereo data is left, right, left, right. Float32 rounding may round the largest positive 32-bit PCM values to `1`.

The parser supports extra RIFF chunks and odd-length chunk padding; it requires exactly one `fmt ` chunk and one `data` chunk. It validates the declared container and PCM frame sizes, and ignores bytes beyond the declared RIFF container. Invalid input throws `TypeError` or `RangeError`.

```ts
import { generateWav, parseWav } from './dist/index.js';

const audio = parseWav(generateWav('SOS'));
console.log(audio.sampleRate, audio.channels, audio.frameCount);
console.log(audio.samples[0]);
```

### `analyzeMorseSignal(audio: WavAudioData, options?: MorseSignalOptions): MorseSignalResult`

Classifies non-overlapping windows of normalized PCM into tone and silence intervals. `audio.samples` must be a `Float32Array` of finite values in `[-1, 1]`, interleaved by frame for stereo. The sample rate must be a positive integer, channels must be 1 or 2, and `samples.length` must equal `frameCount * channels` for a nonnegative integer frame count.

`MorseSignalOptions` provides `windowMs` (default 5, finite and positive) and `thresholdRatio` (default 0.2, finite and in `(0, 1]`). Window length is rounded to the nearest frame, with a minimum of one. The analyzer computes RMS across all channel samples per window, including the actual length of the final partial window. It classifies nonzero RMS values at or above `peakRms * thresholdRatio` as tone; an all-zero input is silence. Stereo energy is calculated before combining channels, so opposite phases do not cancel.

`MorseSignalResult` contains `sampleRate`, `totalDurationMs`, `peakRms`, `threshold`, and `segments`. Each `MorseSignalSegment` provides `type`, `startSample`, `endSample`, `startMs`, `endMs`, and `durationMs`. Sample positions are frame indices with an inclusive start and exclusive end. Adjacent windows of the same type are merged; leading and trailing silence are preserved. Empty input returns no segments and zero duration. Invalid inputs or options throw `TypeError` or `RangeError`.

```ts
import { generateWav, parseWav, analyzeMorseSignal } from './dist/index.js';

const analysis = analyzeMorseSignal(parseWav(generateWav('A')), { windowMs: 5 });
console.log(analysis.segments); // tone, silence, tone intervals, in frame positions and milliseconds
```

This is an energy-based analyzer for clean signals, not a Morse decoder. Boundaries have window-level resolution and can be affected by tone fades. Noise and speech may also be classified as tone; it does not automatically filter noise or identify frequency. Use the timing detector below when the WPM is known, or the separate WPM estimator to explore possible speeds.

### `detectMorseCode(segments: readonly MorseSignalSegment[], options: MorseDetectionOptions): MorseDetectionResult`

Detects Morse code from tone and silence segments at an explicitly supplied `wpm`. `MorseDetectionOptions` requires a finite positive character speed `wpm` and optionally accepts overall speed `effectiveWpm`, `timingMode` (`'standard'` or `'farnsworth'`), and `tolerance`, a finite absolute deviation in character dot units from 0 to 0.5 inclusive (default 0.5). `effectiveWpm` defaults to `wpm`; supply it explicitly to detect Farnsworth spacing. The detector uses `1200 / wpm` milliseconds per unit. It chooses the nearest valid duration: tones of 1 or 3 units represent dots or dashes; silence represents an element, character, or word gap; character and word gaps use the extended spacing when configured. Durations outside the tolerance throw `RangeError` rather than being guessed.

Timing comparisons account for normal floating-point roundoff at tolerance boundaries. `MorseDetectionResult` contains `morse`, `wpm`, and `unitDurationMs`. Character codes are separated by spaces, and words by ` / `. Valid leading and trailing silence is ignored; an empty list or a single all-silent segment produces an empty code. Segment frame boundaries and time metadata must be valid and contiguous, and adjacent segments must alternate. The input is not mutated. The detector classifies timing only; `decode()` may reject an unsupported Morse character.

```ts
import { generateWav, parseWav, analyzeMorseSignal, detectMorseCode, decode } from './dist/index.js';

const audio = parseWav(generateWav('HELLO WORLD', { wpm: 20 }));
const signal = analyzeMorseSignal(audio);
const result = detectMorseCode(signal.segments, { wpm: 20 });
console.log(result.morse);        // .... . .-.. .-.. --- / .-- --- .-. .-.. -..
console.log(decode(result.morse)); // HELLO WORLD
```

This pipeline is intended for clean signals with known timing parameters. It does not automatically estimate speed; automatic frequency recognition and automatic filtering are not implemented in this pipeline. Explicit Farnsworth spacing is supported as described below.

### `decodeWav(input: Uint8Array, options: MorseAudioDecodeOptions): MorseAudioDecodeResult`

Decodes a clean integer PCM WAV by combining `parseWav()`, `analyzeMorseSignal()`, `detectMorseCode()`, and `decode()`. `MorseAudioDecodeOptions` extends the analysis and detection options: character speed `wpm` is required; overall speed `effectiveWpm`, `timingMode` (`'standard'` or `'farnsworth'`), and `profile` (default `international`) are optional, while `windowMs` defaults to 5, `thresholdRatio` to 0.2, and `tolerance` to 0.5 character dot units. Supply `effectiveWpm` explicitly for Farnsworth decoding; it defaults to `wpm` for standard timing. The selected profile decodes the detected Morse directly; it does not decode as international and then substitute characters. The input bytes are not modified.

The result contains `text`, `morse`, `wpm`, `unitDurationMs`, `durationMs`, `sampleRate`, and `channels`. Empty or silent WAV audio returns empty text and Morse with accurate metadata. Invalid WAV data, unsupported formats, invalid options, unrecognizable timing, and unsupported Morse characters propagate the underlying errors, including for empty or silent input. The parser supports mono and stereo integer PCM WAV at 8, 16, 24, or 32 bits.

```ts
import { generateWav, decodeWav } from './dist/index.js';

const wav = generateWav('HELLO WORLD', { wpm: 20 });
const result = decodeWav(wav, { wpm: 20, profile: 'international' });
console.log(result.text);       // HELLO WORLD
console.log(result.morse);      // .... . .-.. .-.. --- / .-- --- .-. .-.. -..
console.log(result.durationMs); // 6660
```

After building, decode a local file in Node.js:

```bash
node examples/node-decode-wav.mjs input.wav 20
```

The positional arguments are the file path, required WPM, optional window duration in milliseconds, optional threshold ratio, and optional timing tolerance. To try the browser example, start the local HTTP server described above and open [http://127.0.0.1:8000/examples/browser-decode-wav.html](http://127.0.0.1:8000/examples/browser-decode-wav.html). The file is read locally; this example limits files to 20 MiB, but that limit is not imposed by the core API.

Decoding requires known timing and clean signals. `decodeWav()` does not automatically estimate speed or Farnsworth spacing. Automatic frequency detection or filtering in this pipeline, speech recognition, and microphone input are not supported. For MP3 input, use the optional adapter described below.

### `estimateMorseWpm(segments: readonly MorseSignalSegment[], options?: MorseWpmEstimateOptions): MorseWpmEstimateResult`

Estimates possible speeds independently of `decodeWav()`, which still requires an explicit WPM. Options are `minWpm` (default 5), `maxWpm` (default 60), and `tolerance` (default 0.5 dot units, from 0 to 0.5 inclusive). The speed bounds are configurable search choices, not limits set by the Morse standard. Input segments must meet the same metadata and continuity rules as `detectMorseCode()`; invalid inputs or options throw an error.

For each tone or internal silence, the estimator intersects the feasible dot-duration intervals implied by its duration and the allowed 1/3 or 1/3/7 unit interpretations. It fits each surviving interpretation by constrained least squares, validates the fitted WPM with the existing detector, and deduplicates by canonical Morse string. Candidates are ordered by estimated WPM, then Morse string. Each `MorseWpmCandidate` has `wpm`, `unitDurationMs`, inclusive feasible `minWpm` and `maxWpm`, and `morse`.

`MorseWpmEstimateResult` reports `estimated` with one candidate, `ambiguous` with multiple candidates, `no-signal` for empty or all-silent input, or `no-match` when no timing interpretation fits. The candidate code is a timing interpretation and may not be a supported text character. A single 180ms tone, for example, could be a dot near 6.67 WPM or a dash at 20 WPM. Even clean multi-tone signals can have multiple interpretations at the inclusive default tolerance; narrower bounds or tolerance can resolve some cases, but their result depends on those choices.

```ts
import { generateWav, parseWav, analyzeMorseSignal, estimateMorseWpm } from './dist/index.js';

const signal = analyzeMorseSignal(parseWav(generateWav('HELLO WORLD', { wpm: 20 })));
const estimate = estimateMorseWpm(signal.segments, { tolerance: 0.25 });
if (estimate.status === 'estimated') console.log(estimate.candidate.wpm, estimate.candidate.morse);
else if (estimate.status === 'ambiguous') console.log(estimate.candidates);
```

An estimate is not proof that the input is Morse or that the speed is exact. This energy-based pipeline is intended for clean, standard-timing signals and does not filter noise or detect frequency automatically.

### `decodeWavAuto(input: Uint8Array, options?: MorseAutoDecodeOptions): MorseAutoDecodeResult`

Parses and analyzes the audio once, then estimates timing and decodes text only when there is one supported interpretation. `MorseAutoDecodeOptions` combines `MorseSignalOptions` and `MorseWpmEstimateOptions`: defaults are `minWpm: 5`, `maxWpm: 60`, `windowMs: 5`, `thresholdRatio: 0.2`, and **`tolerance: 0.25`** dot units. This tolerance is specific to automatic decoding; the standalone estimator and manual detector retain their 0.5 defaults.

Every `MorseAutoDecodeResult` includes `durationMs`, `sampleRate`, and `channels`. Its `status` distinguishes:

- `decoded`: `text`, `morse`, `wpm`, `unitDurationMs`, `minWpm`, and `maxWpm`.
- `ambiguous`: all feasible timing candidates, each retaining its `MorseWpmCandidate` fields and a discriminated result: decoded text, `reason: 'unsupported-morse'`, or `reason: 'ambiguous-morse'` with token-level `ambiguous` candidates.
- `ambiguous-morse`: one unique timing candidate whose Morse token maps to multiple characters in the selected profile. The result includes the timing `candidate` and token-level `ambiguous` candidates.
- `unsupported-morse`: a unique timing `candidate` whose Morse is unsupported by the text decoder.
- `no-signal` or `no-match`: no sound was detected, or no interpretation matched the bounds and tolerance.

No candidates are discarded because of unsupported characters, and ambiguity is not resolved with a dictionary. Invalid WAV files or options throw the underlying errors; empty or silent valid audio returns `no-signal` after options are validated. Input bytes are not modified.

```ts
import { generateWav, decodeWavAuto } from './dist/index.js';

const result = decodeWavAuto(generateWav('HELLO WORLD', { wpm: 20 }), {
  profile: 'international'
});
if (result.status === 'decoded') console.log(result.text, result.wpm);
else if (result.status === 'ambiguous') console.log(result.candidates);
else console.log(result.status);
```

The Node.js example supports both `node examples/node-decode-wav.mjs input.wav 20` (manual) and `node examples/node-decode-wav.mjs input.wav auto` (automatic). Automatic mode optionally accepts minimum WPM, maximum WPM, window duration, threshold ratio, tolerance, and profile in that order. Exit code 0 means decoded (or successful manual decoding), 2 means a valid automatic result needing attention (`ambiguous`, `ambiguous-morse`, `no-signal`, `no-match`, or `unsupported-morse`), and 1 means invalid usage or an error. The browser example defaults to automatic mode and lets you retry an ambiguous candidate manually.

Automatic decoding is intended for clean, standard-timing signals and may remain ambiguous. Speed ambiguity (`ambiguous`) and character ambiguity (`ambiguous-morse`) are separate states; neither is resolved by guessing. It does not detect frequency, filter noise, support MP3 or Farnsworth timing, or establish that a signal is Morse.

### `estimateMorseFrequency(audio: WavAudioData, options?: MorseFrequencyOptions): MorseFrequencyResult`

Estimates prominent frequencies from normalized mono or stereo PCM; it is independent of `decodeWavAuto()` and does not identify Morse signals. `MorseFrequencyOptions` provides `minFrequency` (default 200 Hz), `maxFrequency` (default 2000 Hz), and `windowMs` (default 80 ms). These are implementation choices, not Morse standards. At low sample rates the default maximum is reduced to `0.475 * sampleRate` when lower than 2000 Hz; if the resulting range is empty, choose explicit valid bounds. Explicit bounds must be finite, positive, ordered, and at or below Nyquist. The rounded window must contain 16–65536 frames; invalid inputs or options throw `TypeError` or `RangeError`.

The estimator removes each window's DC component, applies a Hann window, computes a bounded radix-2 FFT with at least 4× zero padding, and aggregates normalized power across windows and channels. Stereo channel powers are combined independently so opposite phases do not cancel. Partial windows need at least 16 frames and two cycles at the minimum search frequency to contribute; insufficient but nonconstant input returns `no-match`. Zero padding refines interpolation but does not improve the fundamental resolution of a short recording.

Local peaks are refined by a quadratic fit to three log-power bins. A peak must reach 1% of the strongest peak across the spectrum; the strongest peak must also comprise at least 1.5% of total spectral-bin power. Search-boundary interpolation has an allowance of `0.001 * sampleRate / windowFrames` Hz and reported frequencies are clamped to the requested bounds. Peaks closer than `2 * sampleRate / windowFrames` Hz are treated as one; weaker harmonics below 25% of the strongest in-range peak are suppressed when a stronger fundamental is already selected.

For recordings longer than 40 ms, a 0.5 ms block-energy scan compares mean-removed channel power with 0.25% of the highest block power within each FFT window. It identifies short active regions separately from surrounding silence. If every active region is at most 40 ms, each is analyzed on its own rather than treating the whole FFT window as sustained audio; regions shorter than the existing minimum frame/cycle requirement are ignored. At most 8192 active regions are retained; exceeding this limit returns `no-match`.

For short windows or separately analyzed short bursts, zero-padded FFT bins alone are not treated as sufficient tonal evidence. The estimator fits the original samples to a sinusoid plus DC independently per channel and requires at least 98% of the combined AC energy to be explained. If two competing peaks each have at least 50% relative power, a two-sinusoid fit explaining at least 99.5% may instead support an ambiguous result. For windows longer than 10 ms, the fit can exclude up to 5 ms at each end while retaining at least 16 frames, reducing sensitivity to tone fades. These thresholds are heuristics, not probabilities or noise filtering.

Each `MorseFrequencyCandidate` contains `frequencyHz` and `relativePower`, a peak score divided by the strongest candidate's score; it is not a probability. For ordinary FFT windows the score is bin power; for separately analyzed short bursts, it is the sum of each burst's relative peak power weighted by its mean-removed sample energy. Candidates below 10% relative power are omitted. `MorseFrequencyResult` is `estimated` when one peak dominates, `ambiguous` when multiple peaks have at least 50% relative power, `no-signal` for empty, constant, silent, or effectively silent input (AC RMS at most `1e-8`), or `no-match` when usable AC has insufficient tonal evidence or no in-range peak. Candidates are sorted by decreasing score, then increasing frequency.

```ts
import { generateWav, parseWav, estimateMorseFrequency } from './dist/index.js';

const audio = parseWav(generateWav('HELLO WORLD', { frequency: 700 }));
const result = estimateMorseFrequency(audio);
if (result.status === 'estimated') console.log(result.frequencyHz); // approximately 700
else if (result.status === 'ambiguous') console.log(result.candidates);
```

The analysis uses bounded memory per FFT window, but CPU time grows with the number of windows and FFT size; short-window fitting adds computation. The spectral and fit thresholds are heuristics: short or faded tones, closely spaced tones, harmonics, noise, and speech can be rejected or produce inaccurate or ambiguous results. Short observations cannot reliably distinguish every noise realization from a tone. This is not noise filtering, frequency tracking, or a guarantee of real-world decoding accuracy.

### WAV examples

Build the project first with `npm ci` and `npm run build`. To generate a file with Node.js, run from the repository root:

```bash
node examples/node-wav.mjs output.wav "HELLO WORLD" 20 600 0.5
```

The optional positional arguments are output path, text, WPM, frequency in Hz, and volume. The example refuses to overwrite an existing file.

To try the browser example, serve the repository root over HTTP (Python 3 is one option):

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/examples/browser-wav.html](http://127.0.0.1:8000/examples/browser-wav.html), generate a WAV, then use the player or download link. Stop the server with Ctrl+C. The example uses an ES module, so open it over HTTP instead of directly with `file://`.

## Error handling

`encode()` and `decode()` throw `RangeError` for unsupported or malformed content. Unsupported-character diagnostics report the normalized character, its Unicode code point, and a zero-based UTF-16 offset in the normalized text. `createMorseTiming()` throws `RangeError` for unsupported text or invalid or unrepresentable timing. `getMorseCode()` returns `undefined` for an unsupported lookup, while `isValidMorse()` returns `false` for invalid Morse.

```js
try {
  encode('Hello!'); // ! is not in the supported alphabet
} catch (error) {
  if (error instanceof RangeError) {
    console.error(error.message);
  } else {
    throw error;
  }
}
```

## Development commands

```bash
npm ci                       # Install the locked development dependencies
npm test                     # Run the Vitest suite
npm run clean                # Remove the generated dist directory
npm run build                # Clean, then build JavaScript and TypeScript declarations
npm run typecheck:examples   # Type-check example code without emitting files
npm run audit:mpg123-wasm    # Extract and hash the installed decoder WASM
npm run verify:package       # Build, pack, install, and test a clean consumer
npm run verify:compatibility # Compare the candidate tarball with the published 1.0.0 API
npm run browser:smoke        # Optional real-Chrome MP3/WAV/CSP smoke test
```

`npm pack` runs the build first via the `prepack` script. This does not publish the package.

`npm run audit:mpg123-wasm` extracts and hashes the WASM embedded in the installed `mpg123-decoder@1.0.3` package. Pass `-- --rebuilt /path/to/EmscriptenWasm.tmp.js` to compare a local upstream rebuild. It does not download or modify dependencies.

`npm run verify:package` installs the actual tarball in clean temporary consumers with and without the optional MP3 peer. It checks the root and MP3 subpath exports, Node and browser condition resolution, strict TypeScript declarations, the missing-peer error contract, and real Spanish `Ñ` MP3 decoding. `npm run verify:compatibility` installs the published `morsetranslators@1.0.0` and compares runtime exports for every public entry point, default Node MP3 behavior, representative error contracts, and legacy automatic-decode statuses with the current candidate tarball. `npm run browser:smoke` serves the repository locally and drives installed Chrome through the DevTools protocol; it checks browser MP3 and WAV decoding, CSP rejection, and example-page result invalidation. The smoke test reports a skip when Chrome is unavailable, and a skip is not a pass. The [Phase 6.4 release-readiness report](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/phase-6-4-release-readiness.md) records the compatibility evidence and browser coverage, and the [Phase 6.5 release checklist](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/phase-6-5-release-checklist.md) defines the publication gate.

### `filterMorseAudio(audio, options)`

`filterMorseAudio()` applies an independent frequency-selective FIR filter to normalized interleaved PCM. Supply `centerFrequencyHz`; `bandwidthHz` is the full nominal passband width (default `max(80, centerFrequencyHz * 0.2)`), and `order` is an integer from 2 to 8 (default 4) controlling impulse length: `2 * ceil(order * sampleRate / (2 * bandwidthHz)) + 1` taps. The passband edges must lie strictly between zero and Nyquist; configurations requiring more than 4097 taps are rejected. Only 8-, 16-, 24-, and 32-bit PCM metadata are accepted; invalid audio or options throw. Mono and stereo channels are filtered independently, metadata is preserved, and new sample storage is returned.

The centered Blackman-windowed sinc FIR is normalized to unity gain at the carrier. Centering compensates its `(taps - 1) / 2` sample group delay, while implicit zero padding at the recording edges can attenuate or alter short signals. The symmetric impulse response can cause pre-ringing and smear tone boundaries or create false pulses, particularly with narrow bandwidths and fast Morse; timing accuracy is not guaranteed. Output is clipped to [-1, 1], which can distort high-level signals. For at most 1,000,000 frame–tap products the filter uses direct convolution, O(N × M). Larger workloads use FFT overlap-save with a power-of-two transform length L at least twice the tap count M; the hop is L − M + 1, and work is O((N / hop) × L log L) per channel. The filter spectrum is reused across blocks and channels. Temporary FFT buffers are bounded by 16,384 points each, in addition to the new output buffer. Both paths apply the same coefficients, zero extension, delay compensation, and clipping; floating-point roundoff may cause small differences. The crossover is a practical heuristic, not a real-time guarantee. This reduces out-of-band energy, not in-band noise or arbitrary interference.

```ts
import { estimateMorseFrequency, filterMorseAudio, analyzeMorseSignal, detectMorseCode, decode, parseWav } from './dist/index.js';

// bytes is a Uint8Array containing a supported WAV file.
const audio = parseWav(bytes);
const frequency = estimateMorseFrequency(audio);
if (frequency.status === 'estimated') {
  const filtered = filterMorseAudio(audio, { centerFrequencyHz: frequency.frequencyHz, bandwidthHz: 200 });
  const signal = analyzeMorseSignal(filtered);
  const result = detectMorseCode(signal.segments, { wpm: 20 });
  console.log(decode(result.morse));
}
```

Choose a known appropriate WPM; ambiguous or unsuccessful frequency estimates require caller handling. Filtering is not automatically applied by `decodeWavAuto()`.

### Optional MP3 adapter

MP3 input is available through the separate `morsetranslators/mp3`, `/mp3/node`, and `/mp3/browser` entry points. The Node entry uses the synchronous WASM decoder behind an asynchronous API; the browser entry runs decoding in a Web Worker. The generic entry selects the browser entry when the bundler enables the `browser` condition and otherwise selects Node. The core entry point does not import the optional decoder. Install the separately maintained [`mpg123-decoder`](https://www.npmjs.com/package/mpg123-decoder) dependency; the reviewed version is `npm install mpg123-decoder@1.0.3`. It is a WASM-based MPEG decoder; no native executable is required. The optional peer range is `^1.0.3`; future decoder versions should be reviewed again for compatibility and licensing.

```ts
import { decodeMp3, decodeMp3Morse, decodeMp3Auto } from 'morsetranslators/mp3/node';

// bytes is a Uint8Array containing an MP3 file.
const pcm = await decodeMp3(bytes);
const manual = await decodeMp3Morse(bytes, { wpm: 20, effectiveWpm: 10, profile: 'international' });
const automatic = await decodeMp3Auto(bytes, { profile: 'international' }); // standard timing only
console.log(pcm.sampleRate, manual.text, automatic.status);
```

For a browser bundle, use the browser-specific entry instead:

```ts
import { decodeMp3 } from 'morsetranslators/mp3/browser';
```

`decodeMp3()` returns interleaved normalized `Float32Array` samples in the existing `WavAudioData` shape. The decoder returns **two channels even for mono input**; `bitsPerSample: 32` describes the resulting float representation, not the original lossy MP3's bit depth. Out-of-range PCM peaks are clipped to [-1, 1]. `decodeMp3Morse()` reuses the manual PCM pipeline and accepts the same known WPM, optional Farnsworth settings, and `profile` as `decodeWav()`. `decodeMp3Auto()` reuses the standard-timing automatic pipeline and returns the same speed-versus-character ambiguity distinction; it does not infer Farnsworth timing or apply filtering automatically. An unknown profile is rejected before MP3 frame validation, WASM initialization, or browser Worker creation.

Optional `Mp3Limits` arguments set `maxInputBytes` (default 16 MiB) and `maxFrames` (default 4,000,000); empty input, invalid limits, invalid headers, reported decoding errors, and exceeded limits throw. The adapter requires an MPEG Layer III header directly after an optional ID3v2 tag, and rejects free-format bitrates. Damaged files can sometimes yield partial audio without a decoder-reported error. MP3 coding artifacts and noise may affect Morse segmentation; correct text is not guaranteed. The complete compressed input and decoded PCM remain in memory. The Node adapter performs synchronous WASM decoding on the calling thread after initialization. The browser adapter decodes in a Web Worker and yields during PCM interleaving; subsequent Morse analysis runs on the main thread and can still cause delays. The browser Worker uses a blob URL; restrictive Content Security Policy or missing Web Worker/WebAssembly support can prevent initialization. The browser adapter checks WebAssembly compilation and instantiation before creating the decoder Worker and reports recognizable CSP failures immediately; this preflight does not cover every CSP policy or browser configuration. Worker operations have a 30-second timeout. Sample-rate changes inside a stream are not reliably supported.

The optional `mpg123-decoder@1.0.3` package is a mixed-license distribution whose upstream `package.json` declares MIT for its wrapper code while embedding a `libmpg123` WebAssembly binary under [LGPL 2.1](https://www.mpg123.de/) (plus transitive Apache-2.0, zlib-style, and MIT components); see [Distribution and Licensing Boundaries](#distribution-and-licensing-boundaries) and [third-party notices](THIRD_PARTY_NOTICES.md) before bundling or redistributing it. See [Node.js example](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/examples/node-mp3.mjs) (`node examples/node-mp3.mjs input.mp3 20`) and [browser example](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/examples/browser-mp3.html). Build first; serve the repository over HTTP for the browser example so its local import map can load the installed package. Bundled applications should resolve the optional dependency with their bundler.

### Input limits and MP3 integrity

`parseWav`, `decodeWav`, and `decodeWavAuto` accept `maxInputBytes` (default 64 MiB) and `maxFrames` (default 16,000,000), checked before PCM allocation. Use smaller limits for untrusted files. MP3 limits also accept `maxConcurrent` (default 2 concurrent calls per module instance); applications should additionally control concurrency across workers and processes.

MP3 results expose `integrity`: `declared-length-verified` means the MPEG frame count matches a Xing/Info declaration; `unverifiable` means no such count was available. These checks cannot prove the audio is complete or undamaged. Detectable incomplete frames and declared-length mismatches throw `RangeError`. Decoding accuracy is not guaranteed.

### Analysis and MP3 adapter limits

`maxAnalysisWindows` limits RMS windows (default 1,000,000); exceeding it throws `RangeError`. MP3 manual and automatic decode accept `maxInputBytes` and `maxFrames` in their options or third-argument limits; if both specify a limit, the smaller value applies. For overlapping MP3 decodes in one module instance, the smallest `maxConcurrent` among active calls and the new call applies until those calls finish. Separate module instances, workers and processes have independent limits.

The MP3 frame scanner accepts an initial ID3v2 tag and a trailing ID3v1 tag. Trailing APEv2 and other non-ID3v1 metadata are not supported and are rejected. Xing/Info frame count is checked when available; VBRI counts are not checked.

## Current limitations

- The core library does not provide a dedicated browser playback API. The browser example uses native HTML audio controls to play generated WAV files.
- `decodeWav()` requires known WPM. `decodeWavAuto()` estimates speed but can return WPM ambiguity (`ambiguous`) or profile character ambiguity (`ambiguous-morse`); both work best with clean signals and do not automatically apply the standalone filter. Farnsworth decoding requires explicit speeds and uses `decodeWav()`, not `decodeWavAuto()`.
- WAV parsing does not support compressed WAV, IEEE float PCM, WAVE_FORMAT_EXTENSIBLE, or MP3; MP3 input is handled by the optional adapter. MP3 encoding, OGG, FLAC, and AAC adapters are not implemented.
- Only the character set listed above is supported; unsupported characters cause an error.
- Character boundaries must be explicit in Morse input. Decoding does not preserve case or the multiplication-sign alias.
- The package currently provides an ESM entry point, not a CommonJS entry point.
- Node.js versions below 22 are not currently declared or tested as supported.
- There is no public cancellation API for an in-progress decode.
- Automatic Farnsworth recognition and general adaptive or irregular timing recognition are not supported.
- Real-world noise and imperfect recordings can prevent accurate decoding. Optional MP3 decoding requires WebAssembly and, in browsers, appropriate Worker and CSP support.

## Roadmap

Possible future improvements include broader audio-format adapters, more robust decoding of real-world recordings, and evaluation of adaptive timing recognition. These are areas for exploration, not guaranteed features or release commitments.

## License

The project's own code is licensed under the [MIT License](LICENSE). Optional MP3 decoding uses a separately installed third-party decoder (`mpg123-decoder`), which is not bundled in the core package. See [Distribution and Licensing Boundaries](#distribution-and-licensing-boundaries), [third-party notices](THIRD_PARTY_NOTICES.md), the included [mpg123 COPYING file](third-party/mpg123-COPYING.txt), the [Phase 6.5 licensing evidence report](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/phase-6-5-licensing-evidence.md), the [Phase 6.6 WASM audit](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/phase-6-6-lgpl-wasm-audit.md), and the [Phase 6.7 internal license review](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/phase-6-7-internal-license-review.md). These documents are internal engineering evidence and AI-assisted risk assessments—not legal advice or legal clearance—and `2.0.0` publication remains gated on an explicit maintainer decision for the target distribution boundary.

## Distribution and Licensing Boundaries

Because `morsetranslators` does not bundle the optional MP3 decoder, licensing obligations depend on which artifacts are actually delivered and in which distribution model:

- **Model A — Core `morsetranslators` npm tarball**: Contains MIT-licensed project code, TypeScript declarations, documentation, and [third-party/mpg123-COPYING.txt](third-party/mpg123-COPYING.txt) (the LGPL 2.1 license text included solely as license reference material). It does **not** include any `libmpg123` implementation code, `mpg123-decoder`, `@wasm-audio-decoders/common`, or WASM payload. `mpg123-decoder` is declared strictly as an optional peer dependency (`peerDependenciesMeta.mpg123-decoder.optional: true`) and is not installed automatically by `npm install morsetranslators`. Installing the core package alone does not mean this project distributes the decoder.
- **Model B1 — Local or server-side Node.js execution only**: Applies **only** when a user separately installs `mpg123-decoder` (distributed by its upstream publisher via the npm registry) and executes it locally or inside a Node.js backend **without transmitting the decoder itself to end users** (for example, a backend service that decodes audio server-side and returns decoded text or JSON).
- **Model B2 — Packaged Node.js / Electron applications**: Applications that bundle or redistribute `node_modules` or `mpg123-decoder` (such as Electron apps, container images, or single-executable binaries) convey those third-party components themselves. The actual distributor must assess applicable licenses, copyright/license notices, corresponding source obligations, and unresolved upstream provenance questions.
- **Model C — Browser applications serving JS/WASM**: Any browser application that bundles `mpg123-decoder`/WASM into a JS bundle or split chunk, or serves decoder JS/WASM assets from a server to users' browsers, falls under **Model C**. **Hosting on a private server does not change this classification** if the browser receives the decoder JS/WASM.
- **Model D — Downstream commercial or third-party browser redistribution**: Downstream products that redistribute a browser bundle containing `mpg123-decoder` are **not** pre-cleared by depending on `morsetranslators` from npm and carry their own LGPL 2.1, MIT, Apache-2.0, zlib, and provenance obligations.

Important caveats:

- Engineering mechanisms such as `package.json` `overrides` or bundler aliases are configuration techniques only; they do **not** by themselves prove compliance with LGPL 2.1 Section 6(a) or substitute for complete corresponding source, relinkable materials, and notices.
- This project does **not** provide a turnkey compliance package or legal clearance for Models B2, C, or D.
- For component-level evidence, unresolved gaps, and full risk analysis, read [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [docs/phase-6-7-internal-license-review.md](https://github.com/MorseTranslatorsTeam/morse-code/blob/main/docs/phase-6-7-internal-license-review.md).
