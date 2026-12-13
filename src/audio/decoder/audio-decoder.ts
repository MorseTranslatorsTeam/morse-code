import { decodeWithProfile } from '../../decoder.js';
import { resolveProfile, type InternalProfile } from '../../profiles.js';
import { analyzeMorseSignal } from '../analyzer/index.js';
import { detectMorseCode } from '../detector/index.js';
import { parseWav } from '../parser/index.js';
import type { MorseAudioDecodeOptions, MorseAudioDecodeResult, WavAudioData } from '../types.js';

/** Decode clean integer PCM WAV with an explicitly supplied WPM. */
export function decodeWav(input: Uint8Array, options: MorseAudioDecodeOptions): MorseAudioDecodeResult {
  const profile = resolveProfile(options?.profile);
  const audio = parseWav(input, options);
  return decodePcmWithProfile(audio, options, profile);
}

/** Internal PCM pipeline shared by audio adapters. */
export function decodePcm(audio: WavAudioData, options: MorseAudioDecodeOptions): MorseAudioDecodeResult {
  return decodePcmWithProfile(audio, options, resolveProfile(options.profile));
}

/** @internal PCM pipeline with an already resolved profile. */
export function decodePcmWithProfile(
  audio: WavAudioData,
  options: MorseAudioDecodeOptions,
  profile: InternalProfile
): MorseAudioDecodeResult {
  const signal = analyzeMorseSignal(audio, options);
  const detected = detectMorseCode(signal.segments, options);
  return {
    text: decodeWithProfile(detected.morse, profile),
    morse: detected.morse,
    wpm: detected.wpm,
    unitDurationMs: detected.unitDurationMs,
    durationMs: signal.totalDurationMs,
    sampleRate: audio.sampleRate,
    channels: audio.channels
  };
}
