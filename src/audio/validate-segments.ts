import type { MorseSignalSegment } from './types.js';

/** Validate frame and time metadata shared by timing consumers. */
export function validateMorseSegments(segments: readonly MorseSignalSegment[]): void {
  if (!Array.isArray(segments)) throw new TypeError('Segments must be an array');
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

}
