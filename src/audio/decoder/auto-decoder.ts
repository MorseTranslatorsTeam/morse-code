import { decodeWithProfile } from '../../decoder.js';
import {
  decodeCandidatesWithProfile,
  resolveProfile,
  type InternalProfile,
  type MorseDecodeCandidate
} from '../../profiles.js';
import { analyzeMorseSignal } from '../analyzer/index.js';
import { estimateMorseWpm } from '../estimator/index.js';
import { parseWav } from '../parser/index.js';
import type { MorseAutoDecodeCandidate, MorseAutoDecodeOptions, MorseAutoDecodeResult, MorseWpmCandidate, WavAudioData } from '../types.js';

type MorseTextOutcome =
  | { status: 'decoded'; text: string }
  | { status: 'unsupported-morse' }
  | { status: 'ambiguous-morse'; ambiguous: MorseDecodeCandidate[] };

function classifyMorse(morse: string, profile: InternalProfile): MorseTextOutcome {
  try {
    const candidates = decodeCandidatesWithProfile(morse, profile);
    if (candidates.some(candidate => candidate.characters.length > 1)) {
      return { status: 'ambiguous-morse', ambiguous: candidates };
    }
    return { status: 'decoded', text: decodeWithProfile(morse, profile) };
  } catch (error) {
    if (error instanceof RangeError) return { status: 'unsupported-morse' };
    throw error;
  }
}

/** Decode clean integer PCM WAV without guessing between feasible speeds. */
export function decodeWavAuto(input: Uint8Array, options: MorseAutoDecodeOptions = {}): MorseAutoDecodeResult {
  if (!options || typeof options !== 'object') throw new TypeError('Automatic decoding options must be an object');
  const profile = resolveProfile(options.profile);
  const audio = parseWav(input, options);
  return decodePcmAutoWithProfile(audio, options, profile);
}

/** Internal PCM pipeline shared by audio adapters. */
export function decodePcmAuto(audio: WavAudioData, options: MorseAutoDecodeOptions = {}): MorseAutoDecodeResult {
  if (!options || typeof options !== 'object') throw new TypeError('Automatic decoding options must be an object');
  return decodePcmAutoWithProfile(audio, options, resolveProfile(options.profile));
}

/** @internal Automatic PCM pipeline with an already resolved profile. */
export function decodePcmAutoWithProfile(
  audio: WavAudioData,
  options: MorseAutoDecodeOptions,
  profile: InternalProfile
): MorseAutoDecodeResult {
  const signal = analyzeMorseSignal(audio, options);
  const estimate = estimateMorseWpm(signal.segments, { ...options, tolerance: options.tolerance === undefined ? 0.25 : options.tolerance });
  const metadata = { durationMs: signal.totalDurationMs, sampleRate: audio.sampleRate, channels: audio.channels };
  const annotate = (candidate: MorseWpmCandidate): MorseAutoDecodeCandidate => {
    const outcome = classifyMorse(candidate.morse, profile);
    if (outcome.status === 'decoded') return { ...candidate, supported: true, text: outcome.text };
    if (outcome.status === 'ambiguous-morse') {
      return { ...candidate, supported: false, reason: 'ambiguous-morse', ambiguous: outcome.ambiguous };
    }
    return { ...candidate, supported: false, reason: 'unsupported-morse' };
  };
  if (estimate.status === 'estimated') {
    const candidate = estimate.candidate;
    const outcome = classifyMorse(candidate.morse, profile);
    if (outcome.status === 'unsupported-morse') return { ...metadata, status: 'unsupported-morse', candidate };
    if (outcome.status === 'ambiguous-morse') {
      return { ...metadata, status: 'ambiguous-morse', candidate, ambiguous: outcome.ambiguous };
    }
    return { ...metadata, ...candidate, status: 'decoded', text: outcome.text };
  }
  if (estimate.status === 'ambiguous') return { ...metadata, status: 'ambiguous', candidates: estimate.candidates.map(annotate) };
  return { ...metadata, status: estimate.status };
}
