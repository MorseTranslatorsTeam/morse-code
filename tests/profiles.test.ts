import { describe, expect, it } from 'vitest';
import {
  decode,
  decodeCandidates,
  encode,
  getAlphabet,
  getMorseCode,
  getOperationalSignal,
  getProfile,
  getProsign,
  isValidMorse,
  listProfiles,
  type MorseProfileId
} from '../src/index.js';
import { decodeWithProfile } from '../src/decoder.js';
import {
  createProfileForTesting,
  decodeCandidatesWithProfile
} from '../src/profiles.js';

const extensionFixtures: Record<string, Record<string, string>> = {
  'extended-punctuation': {
    '!': '-.-.--',
    ';': '-.-.-.',
    '&': '.-...',
    _: '..--.-',
    $: '...-..-'
  },
  spanish: {
    Á: '.--.-',
    Ñ: '--.--',
    Ü: '..--'
  },
  german: {
    Ä: '.-.-',
    Ö: '---.',
    Ü: '..--'
  },
  french: {
    À: '.--.-',
    Ç: '-.-..',
    È: '.-..-'
  },
  portuguese: {
    À: '.--.-',
    Ç: '-.-..'
  }
};

const accentFixtures = [
  { profile: 'spanish' as const, upper: 'Á', lower: 'á', nfd: 'A\u0301', code: '.--.-' },
  { profile: 'spanish' as const, upper: 'Ñ', lower: 'ñ', nfd: 'N\u0303', code: '--.--' },
  { profile: 'spanish' as const, upper: 'Ü', lower: 'ü', nfd: 'U\u0308', code: '..--' },
  { profile: 'german' as const, upper: 'Ä', lower: 'ä', nfd: 'A\u0308', code: '.-.-' },
  { profile: 'german' as const, upper: 'Ö', lower: 'ö', nfd: 'O\u0308', code: '---.' },
  { profile: 'german' as const, upper: 'Ü', lower: 'ü', nfd: 'U\u0308', code: '..--' },
  { profile: 'french' as const, upper: 'À', lower: 'à', nfd: 'A\u0300', code: '.--.-' },
  { profile: 'french' as const, upper: 'Ç', lower: 'ç', nfd: 'C\u0327', code: '-.-..' },
  { profile: 'french' as const, upper: 'È', lower: 'è', nfd: 'E\u0300', code: '.-..-' },
  { profile: 'portuguese' as const, upper: 'À', lower: 'à', nfd: 'A\u0300', code: '.--.-' },
  { profile: 'portuguese' as const, upper: 'Ç', lower: 'ç', nfd: 'C\u0327', code: '-.-..' }
];

const internationalAliases = [
  ['’', "'", '.----.'],
  ['–', '-', '-....-'],
  ['−', '-', '-....-'],
  ['“', '"', '.-..-.'],
  ['”', '"', '.-..-.'],
  ['×', 'X', '-..-']
] as const;

describe('profile catalog', () => {
  it('lists every built-in profile with stable ids', () => {
    const profiles = listProfiles();
    expect(profiles.map(profile => profile.id)).toEqual([
      'international',
      'extended-punctuation',
      'spanish',
      'german',
      'french',
      'portuguese'
    ]);
    for (const profile of profiles) {
      expect(profile.normalization).toBe('NFC');
      expect(profile.casePolicy).toBe('explicit-case-aliases');
      expect(profile.alphabet.A).toBe('.-');
    }
  });

  it('looks up profiles case-insensitively and returns undefined for unknown ids', () => {
    expect(getProfile(' Spanish ')?.id).toBe('spanish');
    expect(getProfile('not-a-profile')).toBeUndefined();
  });

  it('returns independent profile data', () => {
    const profile = getProfile('spanish')!;
    expect(profile.ambiguousCodes).toEqual([]);
    expect(getProfile('international')!.aliases['×']).toBe('X');
    profile.alphabet.Ñ = 'changed';
    profile.aliases.ñ = 'A';
    profile.sources[0]!.title = 'changed';
    expect(getMorseCode('ñ', { profile: 'spanish' })).toBe('--.--');
    expect(getProfile('spanish')!.sources[0]!.title).not.toBe('changed');
  });
});

describe('profile mappings', () => {
  it('keeps the international profile equivalent to the default API', () => {
    const alphabet = getAlphabet();
    for (const [character, code] of Object.entries(alphabet)) {
      expect(getMorseCode(character, { profile: 'international' })).toBe(code);
      expect(encode(character, { profile: 'international' })).toBe(code);
      expect(decode(code, { profile: 'international' })).toBe(character);
    }
    expect(encode('  Hello\tworld  ', { profile: 'international' })).toBe(
      encode('  Hello\tworld  ')
    );
  });

  it.each(Object.entries(extensionFixtures))('maps %s extensions in both directions', (profile, fixtures) => {
    for (const [character, code] of Object.entries(fixtures)) {
      expect(getMorseCode(character, { profile: profile as MorseProfileId })).toBe(code);
      expect(decode(code, { profile: profile as MorseProfileId })).toBe(character);
      expect(isValidMorse(code, { profile: profile as MorseProfileId })).toBe(true);
    }
  });

  it.each(accentFixtures)(
    'handles $profile $upper as uppercase, lowercase, NFC, and NFD',
    ({ profile, upper, lower, nfd, code }) => {
      expect(getMorseCode(upper, { profile })).toBe(code);
      expect(getMorseCode(lower, { profile })).toBe(code);
      expect(getMorseCode(nfd, { profile })).toBe(code);
      expect(encode(upper, { profile })).toBe(code);
      expect(encode(lower, { profile })).toBe(code);
      expect(encode(nfd, { profile })).toBe(code);
      expect(decode(code, { profile })).toBe(upper);
    }
  );

  it('exposes every international alias and preserves its lookup behavior', () => {
    for (const [alias, canonical, code] of internationalAliases) {
      expect(getProfile('international')!.aliases[alias]).toBe(canonical);
      expect(getMorseCode(alias)).toBe(code);
      expect(encode(alias)).toBe(code);
    }
    expect(getAlphabet()['×']).toBeUndefined();
  });

  it('does not apply a national mapping in the default profile', () => {
    for (const character of ['!', '&', 'Á', 'Ä', 'À', 'Ç', 'È', 'Ñ', 'Ö', 'Ü']) {
      expect(getMorseCode(character)).toBeUndefined();
      expect(() => encode(character)).toThrow(RangeError);
    }
  });

  it('isolates profiles from each other', () => {
    expect(getMorseCode('Ñ', { profile: 'german' })).toBeUndefined();
    expect(getMorseCode('Ä', { profile: 'spanish' })).toBeUndefined();
    expect(getMorseCode('À', { profile: 'spanish' })).toBeUndefined();
    expect(getMorseCode('Ü', { profile: 'portuguese' })).toBeUndefined();
    expect(() => decode('--.--', { profile: 'german' })).toThrow(RangeError);
    expect(() => decode('.--.-', { profile: 'spanish' })).not.toThrow();
    expect(() => decode('.--.-', { profile: 'german' })).toThrow(RangeError);
  });

  it('supports the opt-in extended punctuation and documents the ampersand collision', () => {
    expect(encode('!', { profile: 'extended-punctuation' })).toBe('-.-.--');
    expect(encode('&', { profile: 'extended-punctuation' })).toBe('.-...');
    expect(decode('.-...', { profile: 'extended-punctuation' })).toBe('&');
    expect(getOperationalSignal('Wait')?.code).toBe('.-...');
    expect(getProsign('AS')?.code).toBe('.-...');
    expect(() => decode('.-...')).toThrow(RangeError);
    expect(() => encode('&')).toThrow(RangeError);
  });

  it('keeps the CH digraph and the German sharp s deferred', () => {
    expect(getMorseCode('CH', { profile: 'german' })).toBeUndefined();
    expect(encode('CH', { profile: 'german' })).toBe('-.-. ....');
    expect(() => encode('ß', { profile: 'german' })).toThrow(RangeError);
  });

  it('returns token-level decode candidates without message-wide expansion', () => {
    const candidates = decodeCandidates('--.-- / .-', { profile: 'spanish' });
    expect(candidates).toEqual([
      { wordIndex: 0, code: '--.--', characters: ['Ñ'] },
      { wordIndex: 1, code: '.-', characters: ['A'] }
    ]);
    expect(candidates[0]!.characters).not.toBe(candidates[1]!.characters);
    expect(decodeCandidates('  ', { profile: 'spanish' })).toEqual([]);
  });

  it('reports invalid profiles and unsupported characters explicitly', () => {
    expect(() => encode('A', { profile: 'missing' as MorseProfileId })).toThrow(
      /Unknown Morse profile: "missing"/
    );
    expect(() => getAlphabet({ profile: 'missing' as MorseProfileId })).toThrow(RangeError);
    expect(() => decode('.-', { profile: 'missing' as MorseProfileId })).toThrow(RangeError);
    expect(() => getMorseCode('A', { profile: 'missing' as MorseProfileId })).toThrow(RangeError);
    expect(() => decodeCandidates('.-', { profile: 'missing' as MorseProfileId })).toThrow(RangeError);
    expect(() => isValidMorse('.-', { profile: 'missing' as MorseProfileId })).toThrow(RangeError);
    expect(() => encode('Ñ', { profile: 'german' })).toThrow(
      /Unsupported character "Ñ" \(U\+00D1\) at UTF-16 offset 0 in normalized text for profile "german"/
    );
    expect(() => decode('........', { profile: 'spanish' })).toThrow(
      /Invalid Morse code: "........" for profile "spanish"/
    );
    expect(() => decodeCandidates('. // -', { profile: 'spanish' })).toThrow(
      /Malformed Morse word separator/
    );
    expect(isValidMorse('........', { profile: 'spanish' })).toBe(false);
  });

  it('keeps the international alphabet copy safe and null-prototyped', () => {
    const alphabet = getAlphabet({ profile: 'spanish' });
    expect(Object.getPrototypeOf(alphabet)).toBeNull();
    expect(alphabet.Ñ).toBe('--.--');
    expect(alphabet['toString']).toBeUndefined();
    alphabet.Ñ = 'changed';
    expect(getMorseCode('Ñ', { profile: 'spanish' })).toBe('--.--');
  });

  it('records synthetic reverse collisions and handles them deterministically', () => {
    const profile = createProfileForTesting([['Ȧ', '.-']]);
    expect(profile.ambiguousCodes).toEqual([
      { code: '.-', characters: ['A', 'Ȧ'] }
    ]);
    expect(() => decodeWithProfile('.-', profile)).toThrow(
      /Ambiguous Morse code: "\.-" for profile "international"; candidates: A, Ȧ/
    );
    expect(decodeCandidatesWithProfile('.-', profile)).toEqual([
      { wordIndex: 0, code: '.-', characters: ['A', 'Ȧ'] }
    ]);
  });

  it('rejects malformed profile and alias definitions in the internal builder', () => {
    const invalidDefinitions = [
      [() => createProfileForTesting([['AB', '.-']]), /multi-character key/],
      [() => createProfileForTesting([['e\u0301', '..-..']]), /non-NFC key/],
      [() => createProfileForTesting([['Ǎ', '...x']]), /invalid Morse code/],
      [() => createProfileForTesting([['A', '.-']]), /duplicate character/],
      [() => createProfileForTesting([], { aliases: { 'Ǎ': 'NOPE' } }), /unknown character/],
      [() => createProfileForTesting([], { aliases: { A: 'X' } }), /canonical character/],
      [() => createProfileForTesting([], { aliases: { ab: 'X' } }), /multi-character alias/],
      [() => createProfileForTesting([], { aliases: { 'e\u0301': 'É' } }), /non-NFC alias/]
    ] as const;
    for (const [build, message] of invalidDefinitions) {
      expect(build).toThrow(message);
    }
  });
});
