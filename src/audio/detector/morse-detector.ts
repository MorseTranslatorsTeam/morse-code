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

  let previous: MorseSignalSegment | undefined;
  for (const segment of segments) {
    if (!segment || (segment.type !== 'tone' && segment.type !== 'silence')) throw new RangeError('Invalid segment type');
    if (!Number.isSafeInteger(segment.startSample) || !Number.isSafeInteger(segment.endSample) ||
        segment.startSample < 0 || segment.endSample <= segment.startSample) {
      throw new RangeError('Invalid segment frame boundaries');
    }
    if (!Number.isFinite(segment.startMs) || !Number.isFinite(segment.endMs) || !Number.isFinite(segment.durationMs) ||
        segment.startMs < 0 || segment.endMs <= segment.startMs || segment.durationMs <= 0) {
      throw new RangeError('Invalid segment times or duration');
    }
    // Allow arithmetic roundoff while rejecting inconsistent time metadata.
    const error = Math.abs((segment.endMs - segment.startMs) - segment.durationMs);
    const epsilon = Number.EPSILON * 8 * Math.max(1, segment.endMs, segment.durationMs);
    if (error > epsilon) throw new RangeError('Segment duration does not match its time boundaries');
    if (previous) {
      if (segment.startSample !== previous.endSample || segment.startMs !== previous.endMs) {
        throw new RangeError('Segments must be ordered and contiguous');
      }
      if (segment.type === previous.type) throw new RangeError('Adjacent segments must alternate');
    }
    previous = segment;
  }

  const firstTone = segments.findIndex(segment => segment.type === 'tone');
  if (firstTone < 0) return { morse: '', wpm, unitDurationMs };
  let lastTone = segments.length - 1;
  while (segments[lastTone]!.type !== 'tone') lastTone--;
  let morse = '';
  for (let i = firstTone; i <= lastTone; i++) {
    const segment = segments[i]!;
    const units = segment.durationMs / unitDurationMs;
    if (!Number.isFinite(units)) throw new RangeError(`Unrecognized ${segment.type} duration at segment ${i}`);
    const candidates = segment.type === 'tone' ? [1, 3] : [1, 3, 7];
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
    else if (closest === 3) morse += ' ';
    else if (closest === 7) morse += ' / ';
  }
  return { morse, wpm, unitDurationMs };
}
