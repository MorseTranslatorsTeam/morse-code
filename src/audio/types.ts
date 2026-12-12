import type { MorseDecodeCandidate, MorseProfileOptions } from '../profiles.js';

/** Timing settings using the conventional PARIS words-per-minute reference. */
export interface MorseTimingOptions extends MorseProfileOptions {
  wpm?: number;
  /** Overall PARIS-reference WPM; defaults to character WPM. */
  effectiveWpm?: number;
  /** Defaults to standard, unless effectiveWpm specifies slower spacing. */
  timingMode?: 'standard' | 'farnsworth';
}

/** A tone or silence, measured in dot units and milliseconds. */
export interface MorseTimingSegment {
  type: 'tone' | 'silence';
  units: number;
  durationMs: number;
}

export interface MorseTimingResult {
  wpm: number;
  unitDurationMs: number;
  totalDurationMs: number;
  segments: MorseTimingSegment[];
}

/** Options for mono 16-bit PCM WAV generation. */
export interface MorseWavOptions extends MorseTimingOptions {
  /** Tone frequency in Hz; must be greater than zero and below the Nyquist frequency. */
  frequency?: number;
  /** Linear amplitude from 0 to 1 inclusive. */
  volume?: number;
  /** Positive integer sample rate in Hz. */
  sampleRate?: number;
}

/** Limits applied before WAV PCM allocation. */
export interface WavParseOptions {
  maxInputBytes?: number;
  maxFrames?: number;
}

/** Integer PCM converted to normalized Float32 samples, interleaved by frame.
 * For stereo the layout is left, right, left, right, and so on. Float32
 * rounding can make the largest positive 32-bit PCM values equal to 1.
 */
export interface WavAudioData {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  frameCount: number;
  samples: Float32Array;
}

/** Non-overlapping RMS window duration and relative peak threshold. */
export interface MorseSignalOptions {
  windowMs?: number;
  thresholdRatio?: number;
  /** Maximum RMS windows, defaults to 1,000,000. */
  maxAnalysisWindows?: number;
}

/** Frame indices use an inclusive start and exclusive end. */
export interface MorseSignalSegment {
  type: 'tone' | 'silence';
  startSample: number;
  endSample: number;
  startMs: number;
  endMs: number;
  durationMs: number;
}

export interface MorseSignalResult {
  sampleRate: number;
  totalDurationMs: number;
  peakRms: number;
  threshold: number;
  segments: MorseSignalSegment[];
}

/** WPM is required; tolerance is an absolute deviation in dot units. */
export interface MorseDetectionOptions {
  wpm: number;
  tolerance?: number;
  /** Overall PARIS-reference WPM for explicitly configured Farnsworth timing. */
  effectiveWpm?: number;
  timingMode?: 'standard' | 'farnsworth';
}

export interface MorseDetectionResult {
  morse: string;
  wpm: number;
  unitDurationMs: number;
}

/** Options for decoding a clean PCM WAV with a known Morse speed. */
export interface MorseAudioDecodeOptions
  extends MorseSignalOptions, MorseDetectionOptions, WavParseOptions, MorseProfileOptions {}

export interface MorseAudioDecodeResult {
  text: string;
  morse: string;
  wpm: number;
  unitDurationMs: number;
  durationMs: number;
  sampleRate: number;
  channels: number;
}

/** Configurable speed search bounds and absolute dot-unit tolerance. */
export interface MorseWpmEstimateOptions {
  minWpm?: number;
  maxWpm?: number;
  tolerance?: number;
}

/** One timing interpretation and its inclusive feasible speed range. */
export interface MorseWpmCandidate {
  wpm: number;
  unitDurationMs: number;
  minWpm: number;
  maxWpm: number;
  morse: string;
}

export type MorseWpmEstimateResult =
  | { status: 'estimated'; candidate: MorseWpmCandidate }
  | { status: 'ambiguous'; candidates: MorseWpmCandidate[] }
  | { status: 'no-signal' | 'no-match' };

/** Automatic decoding options; unlike the standalone estimator, tolerance defaults to 0.25. */
export interface MorseAutoDecodeOptions
  extends MorseSignalOptions, MorseWpmEstimateOptions, WavParseOptions, MorseProfileOptions {}

export type MorseAutoDecodeCandidate = MorseWpmCandidate & (
  | { supported: true; text: string }
  | { supported: false; reason: 'unsupported-morse' }
  | { supported: false; reason: 'ambiguous-morse'; ambiguous: MorseDecodeCandidate[] }
);

export interface MorseAutoDecodeMetadata {
  durationMs: number;
  sampleRate: number;
  channels: number;
}

export type MorseAutoDecodeResult = MorseAutoDecodeMetadata & (
  | ({ status: 'decoded'; text: string } & MorseWpmCandidate)
  | { status: 'ambiguous'; candidates: MorseAutoDecodeCandidate[] }
  | { status: 'ambiguous-morse'; candidate: MorseWpmCandidate; ambiguous: MorseDecodeCandidate[] }
  | { status: 'unsupported-morse'; candidate: MorseWpmCandidate }
  | { status: 'no-signal' | 'no-match' }
);

/** Frequency search options in Hz and analysis window duration in milliseconds. */
export interface MorseFrequencyOptions {
  minFrequency?: number;
  maxFrequency?: number;
  windowMs?: number;
}

/** Relative power is a normalized peak score compared with the strongest candidate. */
export interface MorseFrequencyCandidate {
  frequencyHz: number;
  relativePower: number;
}

export type MorseFrequencyResult =
  | { status: 'estimated'; frequencyHz: number; candidates: MorseFrequencyCandidate[] }
  | { status: 'ambiguous'; candidates: MorseFrequencyCandidate[] }
  | { status: 'no-signal' | 'no-match' };

/** Center frequency and full nominal passband width in Hz; order controls FIR length. */
export interface MorseNoiseFilterOptions {
  centerFrequencyHz: number;
  bandwidthHz?: number;
  order?: number;
}
