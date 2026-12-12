import { decode } from '../../decoder.js';
import { isValidMorse } from '../../validate.js';
import { analyzeMorseSignal } from '../analyzer/index.js';
import { estimateMorseWpm } from '../estimator/index.js';
import { parseWav } from '../parser/index.js';
import { rejectTextProfileOption } from '../profile-boundary.js';
import type { MorseAutoDecodeCandidate, MorseAutoDecodeOptions, MorseAutoDecodeResult, MorseWpmCandidate, WavAudioData } from '../types.js';

/** Decode clean integer PCM WAV without guessing between feasible speeds. */
export function decodeWavAuto(input: Uint8Array, options: MorseAutoDecodeOptions = {}): MorseAutoDecodeResult {
  if (!options || typeof options !== 'object') throw new TypeError('Automatic decoding options must be an object');
  rejectTextProfileOption(options);
  const audio = parseWav(input, options);
  return decodePcmAuto(audio, options);
}

/** Internal PCM pipeline shared by audio adapters. */
export function decodePcmAuto(audio: WavAudioData, options: MorseAutoDecodeOptions = {}): MorseAutoDecodeResult {
  if (!options || typeof options !== 'object') throw new TypeError('Automatic decoding options must be an object');
  rejectTextProfileOption(options);
  const signal = analyzeMorseSignal(audio, options);
  const estimate = estimateMorseWpm(signal.segments, { ...options, tolerance: options.tolerance === undefined ? 0.25 : options.tolerance });
  const metadata = { durationMs: signal.totalDurationMs, sampleRate: audio.sampleRate, channels: audio.channels };
  const annotate = (candidate: MorseWpmCandidate): MorseAutoDecodeCandidate =>
    isValidMorse(candidate.morse) ? { ...candidate, supported: true, text: decode(candidate.morse) } : { ...candidate, supported: false };
  if (estimate.status === 'estimated') {
    const candidate = estimate.candidate;
    if (!isValidMorse(candidate.morse)) return { ...metadata, status: 'unsupported-morse', candidate };
    return { ...metadata, ...candidate, status: 'decoded', text: decode(candidate.morse) };
  }
  if (estimate.status === 'ambiguous') return { ...metadata, status: 'ambiguous', candidates: estimate.candidates.map(annotate) };
  return { ...metadata, status: estimate.status };
}
