import { describe, expect, it } from 'vitest';
import {
  createMorseTiming,
  decodeWav,
  decodeWavAuto,
  generateWav,
  type MorseAudioDecodeOptions,
  type MorseAutoDecodeOptions,
  type MorseTimingOptions,
  type MorseWavOptions
} from '../src/index.js';

const profileOption = { profile: 'spanish' };
const profileMessage = /Audio APIs do not support text profiles/;

describe('audio profile boundary', () => {
  it('rejects a text profile on timing and WAV generation', () => {
    expect(() => createMorseTiming('A', profileOption as unknown as MorseTimingOptions)).toThrow(
      profileMessage
    );
    expect(() => generateWav('A', profileOption as unknown as MorseWavOptions)).toThrow(profileMessage);
  });

  it('rejects a text profile on WAV decoding and automatic decoding', () => {
    const wav = generateWav('A');
    expect(() => decodeWav(wav, { wpm: 20, ...profileOption } as unknown as MorseAudioDecodeOptions)).toThrow(
      profileMessage
    );
    expect(() => decodeWavAuto(wav, profileOption as unknown as MorseAutoDecodeOptions)).toThrow(
      profileMessage
    );
  });
});
