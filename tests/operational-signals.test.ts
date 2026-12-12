import { describe, expect, it } from 'vitest';
import {
  decode,
  encode,
  encodeOperationalSignal,
  getMorseCode,
  getOperationalSignal,
  getOperationalSignals
} from '../src/index.js';

// ITU-R M.1677-1, Annex 1, section 1.1.3, page 3.
const expected: Record<string, string> = {
  Understood: '...-.',
  Error: '........',
  'Invitation to transmit': '-.-',
  Wait: '.-...',
  'End of work': '...-.-',
  'Starting signal': '-.-.-',
  'Cross or addition': '.-.-.',
  'Double hyphen': '-...-'
};

describe('ITU operational signals', () => {
  it.each(Object.entries(expected))('looks up and encodes %s', (name, code) => {
    expect(getOperationalSignal(name)?.code).toBe(code);
    expect(encodeOperationalSignal(name)).toBe(code);
  });

  it('is case-insensitive and supports documented aliases', () => {
    expect(getOperationalSignal('  invitation   TO transmit ')?.code).toBe('-.-');
    expect(getOperationalSignal('cross')?.name).toBe('Cross or addition');
    expect(getOperationalSignal('cross/addition')?.code).toBe('.-.-.');
    expect(getOperationalSignal('addition')?.code).toBe('.-.-.');
    expect(getOperationalSignal('wait signal')?.code).toBe('.-...');
  });

  it('returns independent definitions', () => {
    const signals = getOperationalSignals();
    expect(signals).toHaveLength(Object.keys(expected).length);
    signals[0]!.code = 'changed';
    expect(getOperationalSignal('Understood')?.code).toBe('...-.');
  });

  it('returns undefined or RangeError for unknown names', () => {
    expect(getOperationalSignal('not a signal')).toBeUndefined();
    expect(getOperationalSignal('end of transmission')).toBeUndefined();
    expect(() => encodeOperationalSignal('not a signal')).toThrow(RangeError);
    expect(() => encodeOperationalSignal('end of transmission')).toThrow(RangeError);
  });

  it('keeps ordinary decoding context-free for collisions', () => {
    expect(encodeOperationalSignal('Invitation to transmit')).toBe(getMorseCode('K'));
    expect(decode('-.-')).toBe('K');
    expect(encodeOperationalSignal('Cross or addition')).toBe(getMorseCode('+'));
    expect(decode('.-.-.')).toBe('+');
    expect(encodeOperationalSignal('Double hyphen')).toBe(getMorseCode('='));
    expect(decode('-...-')).toBe('=');
    expect(() => decode('...-.')).toThrow(RangeError);
    expect(() => decode('........')).toThrow(RangeError);
    expect(() => decode('-.-.-')).toThrow(RangeError);
  });

  it('does not turn operational signals into ordinary encoded text', () => {
    expect(() => encode('Understood')).not.toThrow();
    expect(encode('Understood')).not.toBe('...-.');
  });
});
