import { encode } from '../encoder.js';
import { resolveProfile } from '../profiles.js';
import { resolveTiming } from './timing/farnsworth-timing.js';
import type { MorseTimingOptions, MorseTimingResult, MorseTimingSegment } from './types.js';

/**
 * Convert text to Morse tone and silence durations, without leading or trailing
 * silence. The PARIS reference uses 50 units per word, including its word gap.
 * Unsupported text and speeds that cannot produce finite durations throw RangeError.
 */
export function createMorseTiming(text: string, options: MorseTimingOptions = {}): MorseTimingResult {
  resolveProfile(options.profile);
  const wpm = options.wpm === undefined ? 20 : options.wpm;
  if (typeof wpm !== 'number' || !Number.isFinite(wpm) || wpm <= 0) {
    throw new RangeError('WPM must be a finite number greater than zero');
  }

  const unitDurationMs = 1200 / wpm;
  if (!Number.isFinite(unitDurationMs) || unitDurationMs === 0) {
    throw new RangeError('WPM cannot be represented as a finite positive unit duration');
  }

  const profile = resolveTiming(wpm, options.effectiveWpm, options.timingMode);
  const morse = encode(text, { profile: options.profile });
  const segments: MorseTimingSegment[] = [];
  let totalDurationMs = 0;

  function add(type: MorseTimingSegment['type'], units: number, extended = false): void {
    const durationMs = units * (extended ? profile.gapUnitMs : unitDurationMs);
    const nextTotal = totalDurationMs + durationMs;
    if (!Number.isFinite(durationMs) || !Number.isFinite(nextTotal)) {
      throw new RangeError('Morse timing duration exceeds the supported numeric range');
    }
    segments.push({ type, units, durationMs });
    totalDurationMs = nextTotal;
  }

  if (morse) {
    const words = morse.split(' / ');
    words.forEach((word, wordIndex) => {
      if (wordIndex > 0) add('silence', 7, true);
      word.split(' ').forEach((character, characterIndex) => {
        if (characterIndex > 0) add('silence', 3, true);
        Array.from(character).forEach((symbol, symbolIndex) => {
          if (symbolIndex > 0) add('silence', 1);
          add('tone', symbol === '.' ? 1 : 3);
        });
      });
    });
  }

  return { wpm, unitDurationMs, totalDurationMs, segments };
}
