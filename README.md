# Morse Code Toolkit

A lightweight TypeScript toolkit with zero runtime dependencies for encoding and decoding text as International Morse code. It also provides character lookup, normalization, and validation utilities for JavaScript and TypeScript projects.

**Official website:** [morsetranslators.com](https://morsetranslators.com/)

The character mappings follow [ITU-R M.1677-1](https://www.itu.int/rec/R-REC-M.1677-1-200910-I/). The core uses standard JavaScript APIs and is suitable for Node.js and browser environments.

## Features

- Encode text into Morse code and decode Morse code into uppercase text.
- Support letters, digits, É, and common punctuation.
- Normalize whitespace and common alternative dot and dash symbols.
- Validate Morse syntax and look up character mappings.
- Report unsupported text and malformed Morse rather than silently dropping data.
- Use the core without runtime dependencies.

## Supported characters

- Letters: `A–Z`, `a–z`, `É`, and `é`.
- Digits: `0–9`.
- Punctuation: `. , : ? ' - / ( ) " = + @`.
- Multiplication sign: `×` is an input alias for `X`, so both encode as `-..-`. Decoding that code returns `X`; the original `×` cannot be recovered. The alias is not a separate entry in the canonical alphabet.

Other characters, including other accented letters and a decomposed `e` followed by a combining accent, are not supported.

## Try Morse Code Online

Visit [MorseTranslators](https://morsetranslators.com/) to explore browser-based Morse code tools.

## Getting started

The package is **not published to npm** and is currently marked private. To work with it locally, clone the repository and build it:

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

For a TypeScript example using the source entry point, see [`examples/basic-usage.ts`](examples/basic-usage.ts).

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

`normalizeText()` trims leading and trailing whitespace and collapses each run of whitespace to a single space. It does not change case or transliterate characters.

`normalizeMorse()` replaces `·` and `•` with `.`, replaces `−`, `–`, and `—` with `-`, collapses whitespace, and formats word separators with surrounding spaces. It does not validate Morse; malformed or unsupported input remains invalid.

```js
import { normalizeText, normalizeMorse, decode } from './dist/index.js';

normalizeText('  hello\t\nworld  '); // hello world
normalizeMorse('  ··· / −−−  ');   // ... / ---
decode('··· / −−− / •••');         // S O S
```

## API

All functions and the `MorseAlphabet` type are exported from the public entry point.

### `encode(text: string): string`

Converts supported text to Morse. Throws `RangeError` on the first unsupported character.

```js
encode('SOS'); // ... --- ...
encode('é');   // ..-..
encode('×');   // -..-
```

### `decode(morse: string): string`

Converts space-separated Morse character codes to uppercase text. Accepts the alternative symbols described above. Throws `RangeError` for malformed word separators, unknown codes, or invalid characters.

```js
decode('.... .. / .----'); // HI 1
decode('..-..');           // É
decode('-..-');            // X
```

### `isValidMorse(input: string): boolean`

Checks whether the normalized input can be decoded, including its word separators and character codes. Empty or whitespace-only input is valid.

```js
isValidMorse('... / --- / ...'); // true
isValidMorse('........');        // false
isValidMorse('');                // true
```

### `getMorseCode(character: string): string | undefined`

Looks up one supported character. ASCII letters and É/é are case-insensitive; unsupported characters and multi-character strings return `undefined`. The `×` alias returns the code for `X`.

```js
getMorseCode('a'); // .-
getMorseCode('×'); // -..-
getMorseCode('!'); // undefined
```

### `getAlphabet(): MorseAlphabet`

Returns an independent, mutable copy of the canonical character-to-code mapping. Its prototype is `null`, so use `Object.hasOwn(alphabet, key)` to check for an entry. Changing the copy does not affect the toolkit. The exported `MorseAlphabet` type represents values as `string | undefined` for arbitrary keys.

```js
const alphabet = getAlphabet();
alphabet.A;                     // .-
Object.hasOwn(alphabet, '×');   // false: × is an input alias
```

### `normalizeText(input: string): string`

Trims and collapses whitespace in plain text. It does not check whether the text can be encoded.

### `normalizeMorse(input: string): string`

Normalizes alternative Morse symbols, whitespace, and `/` spacing as described above. Use `isValidMorse()` separately to check the result.

## Error handling

`encode()` and `decode()` throw `RangeError` for unsupported or malformed content. `getMorseCode()` returns `undefined` for an unsupported lookup, while `isValidMorse()` returns `false` for invalid Morse.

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
npm run build                # Build JavaScript and TypeScript declarations
npm run typecheck:examples   # Type-check example code without emitting files
```

`npm pack` runs the build first via the `prepack` script. This does not publish the package.

## Current limitations

- Audio generation and audio decoding are not implemented.
- Only the character set listed above is supported; unsupported characters cause an error.
- Character boundaries must be explicit in Morse input. Decoding does not preserve case or the multiplication-sign alias.
- The package currently provides an ESM entry point, not a CommonJS entry point.
- Node.js versions below 22 are not currently declared or tested as supported.
- The package is private and has not been published to npm.

## Roadmap

Potential future work includes audio generation, audio decoding, expanded compatibility testing, and preparation for an npm release. These features are not part of the current implementation.

## License

[MIT](LICENSE)
