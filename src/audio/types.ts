/** Timing settings using the conventional PARIS words-per-minute reference. */
export interface MorseTimingOptions {
  wpm?: number;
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
