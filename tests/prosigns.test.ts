import { describe, expect, it } from 'vitest';
import {
  decode,
  encode,
  encodeProsign,
  getMorseCode,
  getProsign,
  getProsigns
} from '../src/index.js';

// IARU Region 1 operating guidance, II.9.3 and II.9.14; ARRL ARES manual, p. 63.
const expected: Record<string, string> = {
  AR: '.-.-.',
  AS: '.-...',
  BT: '-...-',
  SK: '...-.-',
  HH: '........'
};

describe('amateur-radio prosigns', () => {
  it.each(Object.entries(expected))('looks up and encodes %s', (name, code) => {
    expect(getProsign(name)?.code).toBe(code);
    expect(encodeProsign(name)).toBe(code);
  });

  it('is case-insensitive and returns independent definitions', () => {
    expect(getProsign(' ar ')?.code).toBe('.-.-.');
    const prosigns = getProsigns();
    expect(prosigns).toHaveLength(Object.keys(expected).length);
    prosigns[0]!.code = 'changed';
    expect(getProsign('AR')?.code).toBe('.-.-.');
  });

  it('derives supported run-together codes from their component letters', () => {
    for (const name of ['AR', 'AS', 'BT', 'SK', 'HH']) {
      const characters = Array.from(name, character => getMorseCode(character)!);
      expect(encodeProsign(name)).toBe(characters.join(''));
    }
  });

  it('does not guess prosign meanings in ordinary decode', () => {
    expect(decode('.-.-.')).toBe('+');
    expect(() => decode('.-...')).toThrow(RangeError);
    expect(decode('-...-')).toBe('=');
    expect(() => decode('...-.-')).toThrow(RangeError);
    expect(() => decode('........')).toThrow(RangeError);
  });

  it('keeps KN and BK as spaced letter sequences', () => {
    expect(getProsign('KN')).toBeUndefined();
    expect(getProsign('BK')).toBeUndefined();
    expect(() => encodeProsign('KN')).toThrow(RangeError);
    expect(encode('KN')).toBe('-.- -.');
    expect(decode(encode('KN'))).toBe('KN');
    expect(decode('-.--.')).toBe('(');
  });

  it('rejects unknown prosigns with RangeError', () => {
    expect(() => encodeProsign('XX')).toThrow(RangeError);
  });
});
