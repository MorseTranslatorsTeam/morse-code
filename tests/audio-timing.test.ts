import { describe, expect, it } from 'vitest';
import { createMorseTiming } from '../src/index.js';

const sequence = (text: string) => createMorseTiming(text).segments.map(({ type, units }) => [type, units]);

describe('Morse timing', () => {
  it.each([
    ['E', 60], ['T', 180], ['A', 300], ['E E', 540]
  ])('times %s at 20 WPM', (text, total) => {
    const result = createMorseTiming(text);
    expect(result.wpm).toBe(20);
    expect(result.unitDurationMs).toBe(60);
    expect(result.totalDurationMs).toBe(total);
  });

  it('emits individual tones and the correct gaps', () => {
    expect(createMorseTiming('A').segments).toEqual([
      { type: 'tone', units: 1, durationMs: 60 },
      { type: 'silence', units: 1, durationMs: 60 },
      { type: 'tone', units: 3, durationMs: 180 }
    ]);
    expect(sequence('EE E')).toEqual([
      ['tone', 1], ['silence', 3], ['tone', 1], ['silence', 7], ['tone', 1]
    ]);
  });

  it('times SOS and PARIS using standard units without trailing silence', () => {
    expect(sequence('SOS')).toEqual([
      ['tone', 1], ['silence', 1], ['tone', 1], ['silence', 1], ['tone', 1],
      ['silence', 3], ['tone', 3], ['silence', 1], ['tone', 3], ['silence', 1], ['tone', 3],
      ['silence', 3], ['tone', 1], ['silence', 1], ['tone', 1], ['silence', 1], ['tone', 1]
    ]);
    expect(createMorseTiming('PARIS').segments.reduce((sum, segment) => sum + segment.units, 0)).toBe(43);
    expect(createMorseTiming('PARIS E').segments.reduce((sum, segment) => sum + segment.units, 0)).toBe(51);
  });

  it('handles multiple words and collapses whitespace without leading or trailing gaps', () => {
    const result = createMorseTiming('  HELLO \n\t WORLD  ');
    expect(result).toEqual(createMorseTiming('HELLO WORLD'));
    expect(result.segments.filter(s => s.type === 'silence' && s.units === 7)).toHaveLength(1);
    expect(result.segments[0]?.type).toBe('tone');
    expect(result.segments.at(-1)?.type).toBe('tone');
  });

  it('reuses the encoder for punctuation, digits, accented E and the multiplication alias', () => {
    expect(sequence('é')).toEqual(sequence('É'));
    expect(sequence('×')).toEqual(sequence('X'));
    expect(sequence('/')).toEqual([
      ['tone', 3], ['silence', 1], ['tone', 1], ['silence', 1], ['tone', 1],
      ['silence', 1], ['tone', 3], ['silence', 1], ['tone', 1]
    ]);
    expect(sequence('1').filter(([type]) => type === 'tone').map(([, units]) => units)).toEqual([1, 3, 3, 3, 3]);
    expect(() => createMorseTiming('A!')).toThrow(RangeError);
  });

  it.each(['', ' \t\n '])('returns empty timing for whitespace-only input', text => {
    expect(createMorseTiming(text)).toEqual({ wpm: 20, unitDurationMs: 60, totalDurationMs: 0, segments: [] });
  });

  it('supports custom and fractional speeds and sums actual segment durations', () => {
    expect(createMorseTiming('A', { wpm: 10 }).totalDurationMs).toBe(600);
    expect(createMorseTiming('A', { wpm: 12.5 }).totalDurationMs).toBe(480);
    const result = createMorseTiming('HELLO WORLD', { wpm: 17 });
    expect(result.unitDurationMs).toBe(1200 / 17);
    expect(result.totalDurationMs).toBe(result.segments.reduce((sum, segment) => sum + segment.durationMs, 0));
  });

  it.each([0, -1, NaN, Infinity, -Infinity, Number.MIN_VALUE])('rejects unusable WPM %s', wpm => {
    expect(() => createMorseTiming('E', { wpm })).toThrow(RangeError);
  });

  it('rejects duration overflow even when the unit is finite', () => {
    expect(() => createMorseTiming('T', { wpm: 1200 / (Number.MAX_VALUE / 2) })).toThrow(RangeError);
  });
});
