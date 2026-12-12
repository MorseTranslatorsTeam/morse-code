import { describe, expect, it } from 'vitest';
import {
  encode,
  getAlphabet,
  getMorseCode,
  normalizeText
} from '../src/index.js';

describe('Unicode NFC handling', () => {
  it('normalizes canonically equivalent text before encoding', () => {
    expect(normalizeText('  Cafe\u0301\tCafe\u0301  ')).toBe('Café Café');
    expect(encode('Cafe\u0301')).toBe('-.-. .- ..-. ..-..');
    expect(encode('Cafe\u0301')).toBe(encode('Café'));
    expect(getMorseCode('e\u0301')).toBe('..-..');
    expect(getMorseCode('E\u0301')).toBe('..-..');
  });

  it('does not strip diacritics or transliterate unsupported characters', () => {
    expect(getMorseCode('è')).toBeUndefined();
    expect(() => encode('cafè')).toThrow(RangeError);
    expect(getMorseCode('ß')).toBeUndefined();
    expect(getMorseCode('ø')).toBeUndefined();
  });

  it('does not apply compatibility normalization', () => {
    expect(normalizeText('Ａ')).toBe('Ａ');
    expect(getMorseCode('Ａ')).toBeUndefined();
    expect(() => encode('①')).toThrow(RangeError);
  });

  it('reports the unsupported character, code point, and UTF-16 offset', () => {
    expect(() => encode('Café!')).toThrow(
      /Unsupported character "!" \(U\+0021\) at UTF-16 offset 4 in normalized text for profile "international"/
    );
    expect(() => encode('Café!')).toThrow(RangeError);
  });

  it('iterates Unicode code points without splitting surrogate pairs', () => {
    expect(() => encode('A😀B')).toThrow(
      /Unsupported character "😀" \(U\+1F600\) at UTF-16 offset 1/
    );
  });

  it('reports unsupported combining sequences after NFC normalization', () => {
    expect(() => encode('e\u0300')).toThrow(
      /Unsupported character "è" \(U\+00E8\) at UTF-16 offset 0/
    );
  });

  it('accepts explicit ITU typographic punctuation aliases without changing the alphabet', () => {
    expect(encode('’')).toBe(getMorseCode("'"));
    expect(encode('–')).toBe(getMorseCode('-'));
    expect(encode('−')).toBe(getMorseCode('-'));
    expect(encode('“hi”')).toBe('.-..-. .... .. .-..-.');
    const alphabet = getAlphabet();
    for (const alias of ['’', '–', '−', '“', '”']) expect(Object.hasOwn(alphabet, alias)).toBe(false);
  });

  it('does not silently map whole-text or special telegraph conventions', () => {
    for (const value of ['%', '‰', '½', '′', '″']) {
      expect(getMorseCode(value)).toBeUndefined();
      expect(() => encode(value)).toThrow(RangeError);
    }
    expect(encode('@')).toBe('.--.-.');
  });
});
