import { describe, expect, it } from 'vitest';
import { analyzeMorseSignal, decode, detectMorseCode, generateWav, parseWav, type MorseSignalSegment } from '../src/index.js';

function fixture(entries: readonly (readonly ['tone' | 'silence', number])[], unitMs = 60): MorseSignalSegment[] {
  let time = 0;
  let frame = 0;
  return entries.map(([type, units]) => {
    const durationMs = units * unitMs;
    const startMs = time;
    const startSample = frame;
    time += durationMs;
    frame += Math.round(durationMs * 1000);
    return { type, startSample, endSample: frame, startMs, endMs: time, durationMs };
  });
}
const detect = (entries: readonly (readonly ['tone' | 'silence', number])[], tolerance?: number) =>
  detectMorseCode(fixture(entries), { wpm: 20, tolerance }).morse;

describe('detectMorseCode', () => {
  it('classifies a dot, dash and character A', () => {
    expect(detect([['tone', 1]])).toBe('.');
    expect(detect([['tone', 3]])).toBe('-');
    expect(detect([['tone', 1], ['silence', 1], ['tone', 3]])).toBe('.-');
  });
  it('classifies character and word gaps in canonical form', () => {
    expect(detect([['tone', 1], ['silence', 3], ['tone', 3], ['silence', 7], ['tone', 1]])).toBe('. - / .');
    expect(detect([['tone', 1], ['silence', 1], ['tone', 1], ['silence', 1], ['tone', 1],
      ['silence', 3], ['tone', 3], ['silence', 1], ['tone', 3], ['silence', 1], ['tone', 3],
      ['silence', 3], ['tone', 1], ['silence', 1], ['tone', 1], ['silence', 1], ['tone', 1]])).toBe('... --- ...');
  });
  it('ignores validated leading and trailing silence and handles empty input', () => {
    expect(detect([['silence', 20], ['tone', 1], ['silence', 0.01]])).toBe('.');
    expect(detect([])).toBe('');
    expect(detect([['silence', 100]])).toBe('');
  });
  it('supports fractional WPM and leaves input unchanged', () => {
    const source = fixture([['tone', 1], ['silence', 1], ['tone', 3]], 96);
    const before = structuredClone(source);
    expect(detectMorseCode(source, { wpm: 12.5 })).toEqual({ morse: '.-', wpm: 12.5, unitDurationMs: 96 });
    expect(source).toEqual(before);
  });
  it('accepts exact tolerance boundaries, rejects values outside and supports zero tolerance', () => {
    expect(detect([['tone', 0.5]])).toBe('.');
    expect(detect([['tone', 1.5]])).toBe('.');
    expect(detect([['tone', 1], ['silence', 2.5], ['tone', 3]])).toBe('. -');
    expect(() => detect([['tone', 1.501]])).toThrow(RangeError);
    expect(detect([['tone', 1.25]], 0.25)).toBe('.');
    expect(() => detect([['tone', 1.251]], 0.25)).toThrow(RangeError);
    expect(detect([['tone', 1]], 0)).toBe('.');
    expect(() => detect([['tone', 1.01]], 0)).toThrow(RangeError);
    expect(detect([['tone', 1], ['silence', 7.5], ['tone', 1]])).toBe('. / .');
    expect(() => detect([['tone', 1], ['silence', 7.501], ['tone', 1]])).toThrow(RangeError);
    expect(() => detect([['tone', 1], ['silence', 5], ['tone', 1]])).toThrow(RangeError);
  });
  it('accepts decimal tolerance boundaries despite floating-point roundoff', () => {
    for (const units of [0.9, 1.1]) expect(detect([['tone', units]], 0.1)).toBe('.');
    for (const units of [2.9, 3.1]) expect(detect([['tone', units]], 0.1)).toBe('-');
    for (const units of [2.9, 3.1]) expect(detect([['tone', 1], ['silence', units], ['tone', 1]], 0.1)).toBe('. .');
    for (const units of [6.9, 7.1]) expect(detect([['tone', 1], ['silence', units], ['tone', 1]], 0.1)).toBe('. / .');
    expect(() => detect([['tone', 1.100001]], 0.1)).toThrow(RangeError);
    expect(() => detect([['tone', 0.899999]], 0.1)).toThrow(RangeError);
    expect(() => detect([['tone', 1], ['silence', 7.100001], ['tone', 1]], 0.1)).toThrow(RangeError);
  });
  it('accepts fractional-WPM and zero-tolerance boundaries without widening the tolerance', () => {
    const unit = 1200 / 5.1;
    expect(detectMorseCode(fixture([['tone', 1.5]], unit), { wpm: 5.1 }).morse).toBe('.');
    expect(detectMorseCode(fixture([['tone', 3]], unit), { wpm: 5.1, tolerance: 0 }).morse).toBe('-');
    expect(() => detectMorseCode(fixture([['tone', 3.0000000001]], unit), { wpm: 5.1, tolerance: 0 })).toThrow(RangeError);
    expect(() => detectMorseCode(fixture([['tone', 1000]]), { wpm: Number.MAX_VALUE })).toThrow(RangeError);
  });
  it.each([0, -1, NaN, Infinity, -Infinity, Number.MIN_VALUE])('rejects invalid WPM %s', wpm => {
    expect(() => detectMorseCode([], { wpm })).toThrow(RangeError);
  });
  it.each([-0.1, 0.51, NaN, Infinity])('rejects invalid tolerance %s', tolerance => {
    expect(() => detectMorseCode([], { wpm: 20, tolerance })).toThrow(RangeError);
  });
  it('rejects malformed segments and options without mutation', () => {
    expect(() => detectMorseCode([] as MorseSignalSegment[], undefined as never)).toThrow(TypeError);
    expect(() => detectMorseCode(null as never, { wpm: 20 })).toThrow(TypeError);
    const original = fixture([['tone', 1], ['silence', 1], ['tone', 3]]);
    const cases: MorseSignalSegment[][] = [
      original.map((s, i) => i === 0 ? { ...s, type: 'noise' as never } : s),
      original.map((s, i) => i === 0 ? { ...s, durationMs: NaN } : s),
      original.map((s, i) => i === 0 ? { ...s, durationMs: 0 } : s),
      original.map((s, i) => i === 0 ? { ...s, endSample: -1 } : s),
      original.map((s, i) => i === 1 ? { ...s, startSample: s.startSample + 1 } : s),
      original.map((s, i) => i === 1 ? { ...s, startSample: s.startSample - 1 } : s),
      original.map((s, i) => i === 1 ? { ...s, type: 'tone' } : s),
      original.map((s, i) => i === 1 ? { ...s, startMs: s.startMs + 1 } : s),
      original.map((s, i) => i === 0 ? { ...s, durationMs: s.durationMs + 1 } : s)
    ];
    for (const input of cases) expect(() => detectMorseCode(input, { wpm: 20 })).toThrow(RangeError);
  });
  it('does not assume a syntactically timed code is a supported character', () => {
    const code = detect(fixtureEntries());
    expect(code).toBe('........');
    expect(() => decode(code)).toThrow(RangeError);
  });

  const messages = [
    ['E', '.'], ['T', '-'], ['A', '.-'], ['SOS', '... --- ...'],
    ['HELLO WORLD', '.... . .-.. .-.. --- / .-- --- .-. .-.. -..'],
    ['PARIS', '.--. .- .-. .. ...'], ['123 É × /', '.---- ..--- ...-- / ..-.. / -..- / -..-.'],
    ['OK?', '--- -.- ..--..']
  ] as const;
  it.each(messages.flatMap(([text, morse]) => [8000, 44100].flatMap(sampleRate =>
    [10, 20, 30].map(wpm => ({ text, morse, sampleRate, wpm })))))('detects $text at $sampleRate Hz and $wpm WPM', ({ text, morse, sampleRate, wpm }) => {
      const wav = generateWav(text, { sampleRate, wpm });
      const signal = analyzeMorseSignal(parseWav(wav));
      const detected = detectMorseCode(signal.segments, { wpm });
      expect(detected.morse).toBe(morse);
      expect(decode(detected.morse)).toBe(text.replace('×', 'X'));
    });
});

function fixtureEntries(): Array<readonly ['tone' | 'silence', number]> {
  return Array.from({ length: 15 }, (_, i) => [i % 2 ? 'silence' : 'tone', 1] as const);
}
