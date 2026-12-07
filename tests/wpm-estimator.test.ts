import { describe, expect, it } from 'vitest';
import { analyzeMorseSignal, createMorseTiming, decode, detectMorseCode, estimateMorseWpm, generateWav, parseWav, type MorseSignalSegment } from '../src/index.js';

function fixture(entries: ReadonlyArray<readonly ['tone' | 'silence', number]>): MorseSignalSegment[] {
  let time = 0;
  return entries.map(([type, durationMs], i) => {
    const startMs = time;
    time += durationMs;
    return { type, startSample: i, endSample: i + 1, startMs, endMs: time, durationMs };
  });
}
function message(text: string, wpm: number): MorseSignalSegment[] {
  return fixture(createMorseTiming(text, { wpm }).segments.map(s => [s.type, s.durationMs] as const));
}

describe('estimateMorseWpm', () => {
  it('returns both interpretations for a single 180ms tone', () => {
    const input = fixture([['tone', 180]]);
    const original = structuredClone(input);
    const result = estimateMorseWpm(input);
    expect(result.status).toBe('ambiguous');
    if (result.status !== 'ambiguous') throw new Error('expected ambiguity');
    expect(result.candidates.map(c => c.morse)).toEqual(['.', '-']);
    expect(result.candidates[0]!.wpm).toBeCloseTo(1200 / 180);
    expect(result.candidates[1]!.wpm).toBeCloseTo(20);
    expect(result.candidates[0]!.minWpm).toBe(5);
    expect(result.candidates[0]!.maxWpm).toBeCloseTo(10);
    expect(input).toEqual(original);
  });
  it('can resolve a single interpretation with explicit bounds', () => {
    const result = estimateMorseWpm(fixture([['tone', 180]]), { minWpm: 15, maxWpm: 25 });
    expect(result.status).toBe('estimated');
    if (result.status === 'estimated') { expect(result.candidate.morse).toBe('-'); expect(result.candidate.wpm).toBeCloseTo(20); }
  });
  it('reports ambiguous multiple tones rather than guessing', () => {
    const result = estimateMorseWpm(fixture([['tone', 180], ['silence', 180], ['tone', 180]]));
    expect(result.status).toBe('ambiguous');
    if (result.status === 'ambiguous') {
      expect(new Set(result.candidates.map(c => c.morse))).toEqual(new Set(['..', '- -']));
      expect(result.candidates[0]!.wpm).toBeLessThan(result.candidates[1]!.wpm);
    }
  });
  it('distinguishes all-dot and ambiguous all-dash patterns using the gaps', () => {
    const dots = estimateMorseWpm(message('EEE', 20), { tolerance: 0 });
    expect(dots.status).toBe('estimated');
    if (dots.status === 'estimated') expect(dots.candidate.morse).toBe('. . .');
    const dashes = estimateMorseWpm(message('TTT', 20), { tolerance: 0 });
    expect(dashes.status).toBe('ambiguous');
    if (dashes.status === 'ambiguous') expect(dashes.candidates.map(c => c.morse)).toEqual(['...', '- - -']);
  });
  it.each([10, 15, 20, 25, 30, 40, 12.5])('fits clean mixed signals at %s WPM', wpm => {
    const result = estimateMorseWpm(message('PARIS', wpm), { tolerance: 0.25 });
    expect(result.status).toBe('estimated');
    if (result.status !== 'estimated') return;
    expect(result.candidate.morse).toBe('.--. .- .-. .. ...');
    expect(result.candidate.wpm).toBeCloseTo(wpm, 8);
    expect(result.candidate.minWpm).toBeLessThanOrEqual(wpm);
    expect(result.candidate.maxWpm).toBeGreaterThanOrEqual(wpm);
  });
  it('retains the genuine half-speed interpretation at the default inclusive boundary', () => {
    const result = estimateMorseWpm(message('PARIS', 20));
    expect(result.status).toBe('ambiguous');
    if (result.status !== 'ambiguous') return;
    expect(result.candidates.map(c => c.morse)).toEqual(['..............', '.--. .- .-. .. ...']);
    expect(result.candidates.map(c => c.wpm)).toEqual([10, 20]);
  });
  it('uses element, character and word gaps to constrain timing', () => {
    const result = estimateMorseWpm(message('A E T', 20), { minWpm: 15, maxWpm: 25 });
    expect(result.status).toBe('estimated');
    if (result.status === 'estimated') expect(result.candidate.morse).toBe('.- / . / -');
  });
  it('ignores valid exterior silence but validates all metadata', () => {
    const input = fixture([['silence', 5000], ['tone', 60], ['silence', 60], ['tone', 180], ['silence', 4000]]);
    const result = estimateMorseWpm(input, { minWpm: 15, maxWpm: 25 });
    expect(result.status).toBe('estimated');
    if (result.status === 'estimated') expect(result.candidate.morse).toBe('.-');
    expect(estimateMorseWpm([])).toEqual({ status: 'no-signal' });
    expect(estimateMorseWpm(fixture([['silence', 100]]))).toEqual({ status: 'no-signal' });
    expect(() => estimateMorseWpm([{ ...input[0]!, durationMs: -1 }])).toThrow(RangeError);
  });
  it('returns no-match for infeasible durations or bounds', () => {
    expect(estimateMorseWpm(fixture([['tone', 1]]))).toEqual({ status: 'no-match' });
    expect(estimateMorseWpm(fixture([['tone', 60], ['silence', 2000], ['tone', 60]]))).toEqual({ status: 'no-match' });
    expect(estimateMorseWpm(message('PARIS', 20), { minWpm: 30, maxWpm: 40, tolerance: 0 })).toEqual({ status: 'no-match' });
  });
  it('respects zero tolerance, inclusive decimal boundaries, and rejects beyond boundaries', () => {
    const exact = estimateMorseWpm(message('A', 20), { minWpm: 20, maxWpm: 20, tolerance: 0 });
    expect(exact.status).toBe('estimated');
    const edge = estimateMorseWpm(fixture([['tone', 66]]), { minWpm: 20, maxWpm: 20, tolerance: 0.1 });
    expect(edge.status).toBe('estimated');
    expect(estimateMorseWpm(fixture([['tone', 66.00006]]), { minWpm: 20, maxWpm: 20, tolerance: 0.1 })).toEqual({ status: 'no-match' });
    const fractional = estimateMorseWpm(message('PARIS', 5.1), { minWpm: 5.1, maxWpm: 5.1, tolerance: 0 });
    expect(fractional.status).toBe('estimated');
    if (fractional.status === 'estimated') expect(fractional.candidate.morse).toBe('.--. .- .-. .. ...');
  });
  it.each([1, 3])('keeps fixed 19.7 WPM bounds ordered for %i-unit lower and upper edges', units => {
    const wpm = 19.7;
    const tolerance = 0.1;
    for (const sign of [-1, 1]) {
      const segments = fixture([['tone', (1200 / wpm) * (units + sign * tolerance)]]);
      const result = estimateMorseWpm(segments, { minWpm: wpm, maxWpm: wpm, tolerance });
      expect(result.status).toBe('estimated');
      if (result.status !== 'estimated') continue;
      expect(result.candidate).toMatchObject({ wpm, minWpm: wpm, maxWpm: wpm, morse: units === 1 ? '.' : '-' });
      expect(detectMorseCode(segments, { wpm: result.candidate.wpm, tolerance }).morse).toBe(result.candidate.morse);
    }
  });
  it('returns finite ordered candidate ranges containing the validated WPM within search bounds', () => {
    for (const wpm of [5.1, 12.5, 19.7, 20, 40]) for (const tolerance of [0, 0.1, 0.5]) {
      for (const entries of [[['tone', 180]], [['tone', 60], ['silence', 60], ['tone', 180]]] as const) {
        const segments = fixture(entries);
        for (const bounds of [{ minWpm: wpm, maxWpm: wpm }, { minWpm: 5, maxWpm: 60 }]) {
          const result = estimateMorseWpm(segments, { ...bounds, tolerance });
          const candidates = result.status === 'estimated' ? [result.candidate] : result.status === 'ambiguous' ? result.candidates : [];
          for (const candidate of candidates) {
            for (const value of [candidate.wpm, candidate.unitDurationMs, candidate.minWpm, candidate.maxWpm]) {
              expect(Number.isFinite(value) && value > 0).toBe(true);
            }
            expect(candidate.minWpm).toBeGreaterThanOrEqual(bounds.minWpm);
            expect(candidate.maxWpm).toBeLessThanOrEqual(bounds.maxWpm);
            expect(candidate.minWpm).toBeLessThanOrEqual(candidate.wpm);
            expect(candidate.wpm).toBeLessThanOrEqual(candidate.maxWpm);
            expect(detectMorseCode(segments, { wpm: candidate.wpm, tolerance }).morse).toBe(candidate.morse);
          }
        }
      }
    }
  });
  it('keeps genuinely infeasible and extreme calculations from producing invalid candidates', () => {
    const wpm = 19.7;
    const duration = (1200 / wpm) * 0.899999;
    expect(estimateMorseWpm(fixture([['tone', duration]]), { minWpm: wpm, maxWpm: wpm, tolerance: 0.1 })).toEqual({ status: 'no-match' });
    const huge = fixture([['tone', Number.MAX_VALUE / 4]]);
    expect(estimateMorseWpm(huge)).toEqual({ status: 'no-match' });
  });
  it.each([
    { minWpm: 0 }, { minWpm: -1 }, { maxWpm: Infinity }, { minWpm: NaN },
    { minWpm: 30, maxWpm: 20 }, { minWpm: Number.MIN_VALUE }, { tolerance: -1 }, { tolerance: 0.51 }, { tolerance: NaN }
  ])('rejects invalid options even for empty audio: %s', options => {
    expect(() => estimateMorseWpm([], options)).toThrow(RangeError);
  });
  it('rejects invalid segment inputs including gaps and repeated types', () => {
    expect(() => estimateMorseWpm(null as never)).toThrow(TypeError);
    const input = fixture([['tone', 60], ['silence', 60], ['tone', 180]]);
    expect(() => estimateMorseWpm(input.map((s, i) => i === 1 ? { ...s, startSample: 4 } : s))).toThrow(RangeError);
    expect(() => estimateMorseWpm(input.map((s, i) => i === 1 ? { ...s, type: 'tone' } : s))).toThrow(RangeError);
    expect(() => estimateMorseWpm(input.map((s, i) => i === 1 ? { ...s, durationMs: NaN } : s))).toThrow(RangeError);
  });
  it.each([8000, 16000, 44100, 48000].flatMap(sampleRate => [10, 20, 30, 40].map(wpm => ({ sampleRate, wpm }))))(
    'estimates HELLO WORLD from $sampleRate Hz WAV at $wpm WPM', ({ sampleRate, wpm }) => {
      const signal = analyzeMorseSignal(parseWav(generateWav('HELLO WORLD', { sampleRate, wpm })));
      const result = estimateMorseWpm(signal.segments, { tolerance: 0.25 });
      expect(result.status).toBe('estimated');
      if (result.status !== 'estimated') return;
      const candidate = result.candidate;
      expect(Math.abs(candidate.wpm - wpm)).toBeLessThan(0.5);
      expect(candidate.morse).toBe('.... . .-.. .-.. --- / .-- --- .-. .-.. -..');
      expect(decode(detectMorseCode(signal.segments, { wpm: candidate.wpm, tolerance: 0.25 }).morse)).toBe('HELLO WORLD');
      expect(wpm).toBeGreaterThanOrEqual(candidate.minWpm);
      expect(wpm).toBeLessThanOrEqual(candidate.maxWpm);
    }
  );
  it.each([
    ['SOS', '... --- ...'], ['PARIS', '.--. .- .-. .. ...'],
    ['123 É × /', '.---- ..--- ...-- / ..-.. / -..- / -..-.']
  ])('estimates generated %s with fixed Morse output', (text, expected) => {
    const signal = analyzeMorseSignal(parseWav(generateWav(text, { wpm: 20, sampleRate: 8000 })));
    const result = estimateMorseWpm(signal.segments, { tolerance: 0.25 });
    expect(result.status).toBe('estimated');
    if (result.status !== 'estimated') return;
    expect(result.candidate.morse).toBe(expected);
    expect(Math.abs(result.candidate.wpm - 20)).toBeLessThan(0.5);
  });
});
