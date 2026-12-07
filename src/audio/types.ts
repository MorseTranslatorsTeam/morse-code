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
