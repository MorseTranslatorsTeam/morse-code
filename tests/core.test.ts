import { describe, expect, it } from 'vitest';
import { decode, encode, getAlphabet, getMorseCode, isValidMorse, normalizeMorse, normalizeText } from '../src/index.js';

// ITU-R M.1677-1, Annex 1, Part I: sections 1.1.1 (letters), 1.1.2
// (figures), and 1.1.3 (punctuation and miscellaneous signs).
const expected: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', É: '..-..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', ':': '---...', '?': '..--..', "'": '.----.',
  '-': '-....-', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '"': '.-..-.',
  '=': '-...-', '+': '.-.-.', '@': '.--.-.'
};

describe('alphabet', () => {
  it.each(Object.entries(expected))('maps and decodes %s', (character, code) => {
    expect(getMorseCode(character)).toBe(code);
    expect(encode(character)).toBe(code);
    expect(decode(code)).toBe(character);
  });
  it('supports lowercase without Unicode case folding or inherited keys', () => {
    expect(getMorseCode('a')).toBe('.-');
    expect(getMorseCode('é')).toBe('..-..');
    for (const input of ['ß', 'è', 'toString', '', 'AA']) expect(getMorseCode(input)).toBeUndefined();
  });
  it('encodes and decodes accented E without transliteration', () => {
    expect(encode('Café É')).toBe('-.-. .- ..-. ..-.. / ..-..');
    expect(encode('Cafe\u0301')).toBe('-.-. .- ..-. ..-..');
    expect(getMorseCode('e\u0301')).toBe('..-..');
    expect(decode('..-..')).toBe('É');
    expect(decode(encode('éÉ'))).toBe('ÉÉ');
    expect(isValidMorse('..-..')).toBe(true);
  });
  it('encodes the multiplication sign as X without adding a canonical character', () => {
    // ITU-R M.1677-1, section 3.2.1: × is transmitted as X, not preserved on decoding.
    expect(getMorseCode('×')).toBe('-..-');
    expect(encode('×')).toBe('-..-');
    expect(decode('-..-')).toBe('X');
    expect(decode(encode('2 × 3'))).toBe('2 X 3');
    expect(Object.hasOwn(getAlphabet(), '×')).toBe(false);
  });
  it('returns an independent mapping', () => {
    const copy = getAlphabet();
    expect(copy).toEqual(expected);
    expect(Object.getPrototypeOf(copy)).toBeNull();
    expect(copy['toString']).toBeUndefined();
    expect(copy['unsupported']).toBeUndefined();
    copy.A = 'changed';
    delete copy.B;
    expect(getMorseCode('A')).toBe('.-');
    expect(getMorseCode('B')).toBe('-...');
  });
});

describe('encoding and decoding', () => {
  it('handles case, whitespace, words and punctuation', () => {
    expect(encode('  Hello\t\n world  ')).toBe('.... . .-.. .-.. --- / .-- --- .-. .-.. -..');
    expect(decode('  .... . .-.. .-.. ---  /\n .-- --- .-. .-.. -.. ')).toBe('HELLO WORLD');
    expect(decode(encode('Test 123, ok?'))).toBe('TEST 123, OK?');
  });
  it('preserves every supported character in a round trip', () => {
    const text = Object.keys(expected).join('');
    expect(decode(encode(text))).toBe(text);
  });
  it('handles empty input', () => {
    expect(encode(' \n ')).toBe('');
    expect(decode(' \n ')).toBe('');
    expect(isValidMorse('')).toBe(true);
  });
  it.each(['è', 'e\u0300', 'ß', '😀', 'a_b', '!'])('rejects unsupported input %s', value => {
    expect(() => encode(value)).toThrow(RangeError);
  });
  it.each(['........', '. x', '/ .', '. /', '. // -', '/', '. / / -', '.-.-.-.-'])('rejects malformed Morse %s', value => {
    expect(() => decode(value)).toThrow(RangeError);
    expect(isValidMorse(value)).toBe(false);
  });
  it('accepts compact word separators and does not guess boundaries', () => {
    expect(decode('.../---/...')).toBe('S O S');
    expect(decode('...')).toBe('S');
  });
  it('distinguishes a slash in text from a word separator', () => {
    expect(encode('A/B C')).toBe('.- -..-. -... / -.-.');
    expect(decode('.- -..-. -... / -.-.')).toBe('A/B C');
  });
  it.each(['//', '///', '/./', './//-', '. /  / -'])('rejects separator edge case %s', value => {
    expect(isValidMorse(value)).toBe(false);
    expect(() => decode(value)).toThrow(RangeError);
  });
});

describe('normalization and validation', () => {
  it('normalizes whitespace and alternative symbols', () => {
    expect(normalizeText('  a\t\n b  ')).toBe('a b');
    expect(normalizeMorse('  ·•−–—\t/  · ')).toBe('..--- / .');
    expect(decode('··· / −−− / •••')).toBe('S O S');
    expect(isValidMorse('··· / −−− / •••')).toBe(true);
  });
  it('accepts all supported tokens', () => {
    for (const code of Object.values(expected)) expect(isValidMorse(code)).toBe(true);
  });
  it('normalizes Morse idempotently without concealing malformed separators', () => {
    for (const input of ['', ' / ', '·//−', '  ·  /  — ', '.\n-']) {
      const normalized = normalizeMorse(input);
      expect(normalizeMorse(normalized)).toBe(normalized);
      expect(isValidMorse(normalized)).toBe(isValidMorse(input));
    }
  });
});
