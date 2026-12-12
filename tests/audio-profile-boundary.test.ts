import { describe, expect, it } from 'vitest';
import {
  createMorseTiming,
  decodeWav,
  decodeWavAuto,
  generateWav,
  getMorseCode,
  parseWav,
  type MorseAudioDecodeOptions,
  type MorseAutoDecodeOptions,
  type MorseProfileId,
  type MorseTimingOptions
} from '../src/index.js';
import { decodePcmAutoWithProfile } from '../src/audio/decoder/auto-decoder.js';
import { decodePcmWithProfile } from '../src/audio/decoder/audio-decoder.js';
import { createProfileForTesting } from '../src/profiles.js';

const profileCharacters: Record<Exclude<MorseProfileId, 'international'>, string[]> = {
  'extended-punctuation': ['!', ';', '&', '_', '$'],
  spanish: ['Á', 'Ñ', 'Ü'],
  german: ['Ä', 'Ö', 'Ü'],
  french: ['À', 'Ç', 'È'],
  portuguese: ['À', 'Ç']
};

function timingCode(text: string, options: MorseTimingOptions): string {
  return createMorseTiming(text, options).segments.map(segment => {
    if (segment.type === 'tone') return segment.units === 1 ? '.' : '-';
    if (segment.units === 7) return ' / ';
    if (segment.units === 3) return ' ';
    return '';
  }).join('');
}

describe('audio profiles', () => {
  it('uses each profile mapping for timing and preserves explicit international defaults', () => {
    expect(createMorseTiming('HELLO WORLD', { profile: 'international' })).toEqual(
      createMorseTiming('HELLO WORLD')
    );
    for (const [profile, characters] of Object.entries(profileCharacters)) {
      for (const character of characters) {
        expect(timingCode(character, { profile: profile as MorseProfileId })).toBe(
          getMorseCode(character, { profile: profile as MorseProfileId })
        );
      }
    }
  });

  it('keeps the WAV header and default output compatible', () => {
    expect(generateWav('A', { profile: 'international' })).toEqual(generateWav('A'));
    expect(generateWav('A', { profile: 'spanish' })).toEqual(generateWav('A'));
  });

  it.each([
    ['spanish', 'Mañana', 'MAÑANA'],
    ['german', 'ÄÖÜ', 'ÄÖÜ'],
    ['french', 'ÀÇÈ', 'ÀÇÈ'],
    ['portuguese', 'ÀÇ', 'ÀÇ'],
    ['extended-punctuation', '!;&_$', '!;&_$']
  ] as const)('generates and decodes %s audio without cross-profile lookup', (profile, text, expected) => {
    const wav = generateWav(text, { profile, wpm: 20 });
    expect(decodeWav(wav, { profile, wpm: 20 }).text).toBe(expected);
  });

  it('does not decode profile-specific Morse with the international profile', () => {
    const wav = generateWav('Ñ', { profile: 'spanish', wpm: 20 });
    expect(() => decodeWav(wav, { wpm: 20 })).toThrow(/Invalid Morse code: "--.--"/);
    expect(() => decodeWav(wav, { wpm: 20, profile: 'german' })).toThrow(RangeError);
  });

  it('validates unknown profiles before WAV parsing, timing, or allocation', () => {
    const missing = 'missing' as MorseProfileId;
    expect(() => createMorseTiming('A', { profile: missing })).toThrow(/Unknown Morse profile/);
    expect(() => generateWav('A', { profile: missing })).toThrow(/Unknown Morse profile/);
    expect(() => decodeWav(new Uint8Array(1), { wpm: 20, profile: missing } as MorseAudioDecodeOptions)).toThrow(
      /Unknown Morse profile/
    );
    expect(() => decodeWavAuto(new Uint8Array(1), { profile: missing } as MorseAutoDecodeOptions)).toThrow(
      /Unknown Morse profile/
    );
  });

  it('passes the selected profile through automatic WAV decoding', () => {
    const wav = generateWav('Ñ', { profile: 'spanish', wpm: 20, sampleRate: 8000 });
    const result = decodeWavAuto(wav, { profile: 'spanish', minWpm: 19, maxWpm: 21 });
    expect(result.status).toBe('decoded');
    if (result.status === 'decoded') expect(result.text).toBe('Ñ');
  });

  it('returns ambiguous-morse for a unique WPM candidate with colliding characters', () => {
    const profile = createProfileForTesting([['Ȧ', '.-']]);
    const audio = parseWav(generateWav('A', { wpm: 20, sampleRate: 8000 }));
    expect(() => decodePcmWithProfile(audio, { wpm: 20 }, profile)).toThrow(
      /Ambiguous Morse code: "\.-" for profile "international"; candidates: A, Ȧ/
    );
    const result = decodePcmAutoWithProfile(audio, { minWpm: 20, maxWpm: 20 }, profile);
    expect(result.status).toBe('ambiguous-morse');
    if (result.status !== 'ambiguous-morse') return;
    expect(result.candidate.morse).toBe('.-');
    expect(result.ambiguous).toEqual([
      { wordIndex: 0, code: '.-', characters: ['A', 'Ȧ'] }
    ]);
  });

  it('keeps WPM ambiguity distinct from Morse-character ambiguity', () => {
    const wav = generateWav('HELLO WORLD', { sampleRate: 8000, wpm: 20 });
    const result = decodeWavAuto(wav, { tolerance: 0.5 });
    expect(result.status).toBe('ambiguous');
    if (result.status !== 'ambiguous') return;
    expect(result.candidates.some(candidate =>
      candidate.supported === false && candidate.reason === 'unsupported-morse'
    )).toBe(true);
    expect(result.candidates.some(candidate =>
      candidate.supported && candidate.text === 'HELLO WORLD'
    )).toBe(true);
  });

  it('distinguishes character collisions inside an ambiguous WPM candidate list', () => {
    const profile = createProfileForTesting([
      ['Ȧ', '................'],
      ['Ḃ', '................']
    ]);
    const audio = parseWav(generateWav('HELLO WORLD', { sampleRate: 8000, wpm: 20 }));
    const result = decodePcmAutoWithProfile(audio, { tolerance: 0.5 }, profile);
    expect(result.status).toBe('ambiguous');
    if (result.status !== 'ambiguous') return;
    const characters = result.candidates.find(candidate =>
      candidate.supported === false && candidate.reason === 'ambiguous-morse'
    );
    expect(characters).toMatchObject({
      morse: '................ ................',
      supported: false,
      reason: 'ambiguous-morse',
      ambiguous: [
        { wordIndex: 0, code: '................', characters: ['Ȧ', 'Ḃ'] },
        { wordIndex: 0, code: '................', characters: ['Ȧ', 'Ḃ'] }
      ]
    });
    expect(result.candidates.some(candidate =>
      candidate.supported && candidate.text === 'HELLO WORLD'
    )).toBe(true);
  });
});
