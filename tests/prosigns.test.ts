import { describe, expect, it } from 'vitest';
import {
  decode,
  encode,
  encodeOperationalSignal,
  encodeProsign,
  getMorseCode,
  getProsign,
  getProsigns
} from '../src/index.js';

// IARU EOP 4th ed. (2026), 13.2.1, 13.3, and 13.7; 3rd ed. II.9.9, II.9.14, II.9.20; ARRL ARES manual, p. 63.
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

  it('describes HH as repeating the word containing the error', () => {
    expect(getProsign('HH')?.meaning).toBe(
      'Error in sending; repeat the word where the error occurred, then continue.'
    );
  });

  it('keeps KN and BK out of the run-together prosign API', () => {
    expect(getProsign('KN')).toBeUndefined();
    expect(getProsign('BK')).toBeUndefined();
    expect(() => encodeProsign('KN')).toThrow(RangeError);
    expect(encode('KN')).toBe('-.- -.');
    expect(decode(encode('KN'))).toBe('KN');
    expect(decode('-.--.')).toBe('(');
  });

  it('derives the KN run-together token and records its actual collision', () => {
    // K (-.-) + N (-.) = -.--., which collides with "(".
    // The ITU Starting signal (-.-.-) is a different token.
    const runTogetherKn = `${getMorseCode('K')}${getMorseCode('N')}`;
    expect(runTogetherKn).toBe('-.--.');
    expect(getMorseCode('(')).toBe(runTogetherKn);
    expect(encodeOperationalSignal('Starting signal')).toBe('-.-.-');
    expect(runTogetherKn).not.toBe(encodeOperationalSignal('Starting signal'));
  });

  it('rejects unknown prosigns with RangeError', () => {
    expect(() => encodeProsign('XX')).toThrow(RangeError);
  });
});
