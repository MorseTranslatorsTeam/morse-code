import type { MorseAlphabet } from './types.js';

// ITU-R M.1677-1, International Morse code, letters, figures and punctuation.
const alphabet: Readonly<Record<string, string>> = Object.freeze({
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.',
  H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.',
  O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-',
  V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', É: '..-..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', ':': '---...', '?': '..--..',
  "'": '.----.', '-': '-....-', '/': '-..-.', '(': '-.--.', ')': '-.--.-',
  '"': '.-..-.', '=': '-...-', '+': '.-.-.', '@': '.--.-.'
});

const reverse = new Map(Object.entries(alphabet).map(([character, code]) => [code, character]));

// ITU-R M.1677-1 uses typographic glyphs for several ASCII punctuation signs.
// Keep the canonical table ASCII-based, but accept these explicit input aliases.
const textAliases: Readonly<Record<string, string>> = Object.freeze({
  '’': "'",
  '–': '-',
  '−': '-',
  '“': '"',
  '”': '"'
});

/** Look up a supported character; × is encoded as X. Input is normalized to NFC. */
export function getMorseCode(character: string): string | undefined {
  // ITU-R M.1677-1, section 3.2.1: transmit the multiplication sign as X.
  if (character === '×') return alphabet.X;
  const normalized = character.normalize('NFC');
  if (normalized === '×') return alphabet.X;
  // Only fold ASCII and the explicitly supported accented letter.
  const key = normalized === 'é' ? 'É' : /^[a-z]$/.test(normalized) ? normalized.toUpperCase() : normalized;
  if (Object.hasOwn(textAliases, key)) return alphabet[textAliases[key]!];
  return Object.hasOwn(alphabet, key) ? alphabet[key] : undefined;
}

/** Return an independent, null-prototype copy of the character-to-code mapping. */
export function getAlphabet(): MorseAlphabet {
  return Object.assign(Object.create(null) as MorseAlphabet, alphabet);
}

/** @internal */
export function getCharacter(code: string): string | undefined {
  return reverse.get(code);
}
