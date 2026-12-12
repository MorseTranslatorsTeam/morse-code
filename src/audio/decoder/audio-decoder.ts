import { decode } from '../../decoder.js';
import { analyzeMorseSignal } from '../analyzer/index.js';
import { detectMorseCode } from '../detector/index.js';
import { parseWav } from '../parser/index.js';
import { rejectTextProfileOption } from '../profile-boundary.js';
import type { MorseAudioDecodeOptions, MorseAudioDecodeResult, WavAudioData } from '../types.js';

/** Decode clean integer PCM WAV with an explicitly supplied WPM. */
export function decodeWav(input: Uint8Array, options: MorseAudioDecodeOptions): MorseAudioDecodeResult {
  rejectTextProfileOption(options);
  const audio = parseWav(input, options);
  return decodePcm(audio, options);
}

/** Internal PCM pipeline shared by audio adapters. */
export function decodePcm(audio: WavAudioData, options: MorseAudioDecodeOptions): MorseAudioDecodeResult {
  rejectTextProfileOption(options);
  const signal = analyzeMorseSignal(audio, options);
  const detected = detectMorseCode(signal.segments, options);
  return {
    text: decode(detected.morse),
    morse: detected.morse,
    wpm: detected.wpm,
    unitDurationMs: detected.unitDurationMs,
    durationMs: signal.totalDurationMs,
    sampleRate: audio.sampleRate,
    channels: audio.channels
  };
}
