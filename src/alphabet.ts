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

/** Look up a supported character; × is encoded as X. */
export function getMorseCode(character: string): string | undefined {
  // ITU-R M.1677-1, section 3.2.1: transmit the multiplication sign as X.
  if (character === '×') return alphabet.X;
  // Only fold ASCII and the explicitly supported accented letter.
  const key = character === 'é' ? 'É' : /^[a-z]$/.test(character) ? character.toUpperCase() : character;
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
