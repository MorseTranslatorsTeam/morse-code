import { detectMorseCode } from '../detector/index.js';
import { validateMorseSegments } from '../validate-segments.js';
import type { MorseSignalSegment, MorseWpmCandidate, MorseWpmEstimateOptions, MorseWpmEstimateResult } from '../types.js';

type Interval = { low: number; high: number; mean: number; weight: number; morse: string };

/** Estimate all feasible timing interpretations; this does not identify noise or language. */
export function estimateMorseWpm(
  segments: readonly MorseSignalSegment[], options: MorseWpmEstimateOptions = {}
): MorseWpmEstimateResult {
  if (!options || typeof options !== 'object') throw new TypeError('Estimator options must be an object');
  const { minWpm = 5, maxWpm = 60, tolerance = 0.5 } = options;
  if (!Number.isFinite(minWpm) || !Number.isFinite(maxWpm) || minWpm <= 0 || maxWpm <= 0 || minWpm > maxWpm) {
    throw new RangeError('WPM bounds must be finite, positive and ordered');
  }
  if (!Number.isFinite(tolerance) || tolerance < 0 || tolerance > 0.5) {
    throw new RangeError('Tolerance must be finite and between 0 and 0.5 dot units');
  }
  const minUnit = 1200 / maxWpm;
  const maxUnit = 1200 / minWpm;
  if (!Number.isFinite(minUnit) || !Number.isFinite(maxUnit) || minUnit <= 0 || maxUnit <= 0) {
    throw new RangeError('WPM bounds cannot be represented as finite positive durations');
  }
  validateMorseSegments(segments);
  const first = segments.findIndex(segment => segment.type === 'tone');
  if (first < 0) return { status: 'no-signal' };
  let last = segments.length - 1;
  while (segments[last]!.type !== 'tone') last--;

  let intervals: Interval[] = [{ low: minUnit, high: maxUnit, mean: 0, weight: 0, morse: '' }];
  for (let i = first; i <= last; i++) {
    const segment = segments[i]!;
    const alternatives = segment.type === 'tone' ? [1, 3] : [1, 3, 7];
    const next: Interval[] = [];
    for (const current of intervals) for (const units of alternatives) {
      let low = Math.max(current.low, segment.durationMs / (units + tolerance));
      let high = Math.min(current.high, segment.durationMs / (units - tolerance));
      if (low > high) {
        const epsilon = 8 * Number.EPSILON * Math.max(Math.abs(low), Math.abs(high), Number.MIN_VALUE);
        if (low - high > epsilon) continue;
        low = high = low / 2 + high / 2;
      }
      // Weighted mean of duration / units minimizes sum((duration - units * dot)^2).
      const weight = current.weight + units * units;
      const value = segment.durationMs / units;
      const mean = current.weight === 0 ? value : current.mean + (value - current.mean) * (units * units / weight);
      const symbol = segment.type === 'tone' ? (units === 1 ? '.' : '-') : units === 1 ? '' : units === 3 ? ' ' : ' / ';
      next.push({ low, high, mean, weight, morse: current.morse + symbol });
    }
    intervals = next;
    if (intervals.length === 0) return { status: 'no-match' };
  }

  const byMorse = new Map<string, MorseWpmCandidate>();
  for (const interval of intervals) {
    const dot = Math.max(interval.low, Math.min(interval.high, interval.mean));
    const wpm = Math.max(minWpm, Math.min(maxWpm, 1200 / dot));
    let detected;
    try {
      detected = detectMorseCode(segments, { wpm, tolerance });
    } catch (error) {
      if (error instanceof RangeError) continue;
      throw error;
    }
    if (detected.morse !== interval.morse) continue;
    // Reciprocal conversions can cross a bound by a few ULPs, especially for
    // a fixed-speed search. Clip both ends to the requested search interval.
    let lower = Math.max(minWpm, Math.min(maxWpm, 1200 / interval.high));
    let upper = Math.max(minWpm, Math.min(maxWpm, 1200 / interval.low));
    const rounding = 8 * Number.EPSILON * Math.max(Math.abs(lower), Math.abs(upper), Math.abs(wpm));
    if (lower > upper && lower - upper > rounding) continue;
    if (wpm < lower && lower - wpm > rounding) continue;
    if (wpm > upper && wpm - upper > rounding) continue;
    // Only expand by machine roundoff to include the already validated WPM.
    lower = Math.min(lower, wpm);
    upper = Math.max(upper, wpm);
    const candidate: MorseWpmCandidate = {
      wpm, unitDurationMs: detected.unitDurationMs,
      minWpm: lower,
      maxWpm: upper,
      morse: detected.morse
    };
    // Each timing interpretation has a single intersected interval; deduplicate by Morse.
    if (!byMorse.has(candidate.morse)) byMorse.set(candidate.morse, candidate);
  }
  const candidates = [...byMorse.values()].sort((a, b) => a.wpm - b.wpm || (a.morse < b.morse ? -1 : a.morse > b.morse ? 1 : 0));
  if (candidates.length === 0) return { status: 'no-match' };
  if (candidates.length === 1) return { status: 'estimated', candidate: candidates[0]! };
  return { status: 'ambiguous', candidates };
}
