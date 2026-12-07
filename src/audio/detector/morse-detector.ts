import { resolveTiming } from '../timing/farnsworth-timing.js';
import { validateMorseSegments } from '../validate-segments.js';
import type { MorseDetectionOptions, MorseDetectionResult, MorseSignalSegment } from '../types.js';

/** Detect Morse timing with a known WPM; this does not validate character codes. */
export function detectMorseCode(
  segments: readonly MorseSignalSegment[], options: MorseDetectionOptions
): MorseDetectionResult {
  if (!Array.isArray(segments)) throw new TypeError('Segments must be an array');
  if (!options || typeof options !== 'object') throw new TypeError('Detection options with WPM are required');
  const { wpm, tolerance = 0.5 } = options;
  if (!Number.isFinite(wpm) || wpm <= 0) throw new RangeError('WPM must be finite and positive');
  if (!Number.isFinite(tolerance) || tolerance < 0 || tolerance > 0.5) {
    throw new RangeError('Tolerance must be finite and between 0 and 0.5 dot units');
  }
  const unitDurationMs = 1200 / wpm;
  if (!Number.isFinite(unitDurationMs) || unitDurationMs <= 0) throw new RangeError('WPM produces an invalid unit duration');

  const profile = resolveTiming(wpm, options.effectiveWpm, options.timingMode);
  validateMorseSegments(segments);

  const firstTone = segments.findIndex(segment => segment.type === 'tone');
  if (firstTone < 0) return { morse: '', wpm, unitDurationMs };
  let lastTone = segments.length - 1;
  while (segments[lastTone]!.type !== 'tone') lastTone--;
  let morse = '';
  for (let i = firstTone; i <= lastTone; i++) {
    const segment = segments[i]!;
    const units = segment.durationMs / unitDurationMs;
    if (!Number.isFinite(units)) throw new RangeError(`Unrecognized ${segment.type} duration at segment ${i}`);
    const candidates = segment.type === 'tone' ? [1, 3] : [1, 3 * profile.spacingMultiplier, 7 * profile.spacingMultiplier];
    let closest = candidates[0]!;
    for (const candidate of candidates) {
      if (Math.abs(units - candidate) < Math.abs(units - closest)) closest = candidate;
    }
    // Compensate only for floating-point roundoff at the inclusive boundary.
    const roundoff = 4 * Number.EPSILON * Math.max(1, Math.abs(units), closest, tolerance);
    if (Math.abs(units - closest) > tolerance + roundoff) {
      throw new RangeError(`Unrecognized ${segment.type} duration at segment ${i}`);
    }
    if (segment.type === 'tone') morse += closest === 1 ? '.' : '-';
    else if (closest === candidates[1]) morse += ' ';
    else if (closest === candidates[2]) morse += ' / ';
  }
  return { morse, wpm, unitDurationMs };
}
