import { describe, expect, it } from 'vitest';
import { analyzeMorseSignal, createMorseTiming, generateWav, parseWav, type WavAudioData } from '../src/index.js';

function audio(values: number[], sampleRate = 1000, channels = 1): WavAudioData {
  return { sampleRate, channels, bitsPerSample: 16, frameCount: values.length / channels, samples: Float32Array.from(values) };
}
const types = (values: number[]) => analyzeMorseSignal(audio(values), { windowMs: 2 }).segments.map(x => [x.type, x.startSample, x.endSample]);

describe('analyzeMorseSignal', () => {
  it('returns no segments for empty audio and one for silence', () => {
    expect(analyzeMorseSignal(audio([]))).toEqual({ sampleRate: 1000, totalDurationMs: 0, peakRms: 0, threshold: 0, segments: [] });
    expect(analyzeMorseSignal(audio([0, 0, 0])).segments).toEqual([
      { type: 'silence', startSample: 0, endSample: 3, startMs: 0, endMs: 3, durationMs: 3 }
    ]);
  });
  it('segments tone and silence including both boundaries', () => {
    expect(types([0, 0, 0.5, 0.5, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0])).toEqual([
      ['silence', 0, 2], ['tone', 2, 6], ['silence', 6, 8], ['tone', 8, 10], ['silence', 10, 12]
    ]);
    expect(types([1, 1, 0, 0])).toEqual([['tone', 0, 2], ['silence', 2, 4]]);
    expect(types([0, 0, 1, 1])).toEqual([['silence', 0, 2], ['tone', 2, 4]]);
  });
  it('uses RMS rather than signed average for opposite-phase stereo', () => {
    const result = analyzeMorseSignal(audio([0.5, -0.5, 0.5, -0.5, 0, 0], 1000, 2), { windowMs: 2 });
    expect(result.peakRms).toBe(0.5);
    expect(result.segments.map(s => [s.type, s.startSample, s.endSample])).toEqual([['tone', 0, 2], ['silence', 2, 3]]);
  });
  it('uses actual partial-window length and supports threshold equality', () => {
    const result = analyzeMorseSignal(audio([0.5, 0.5, 0.5]), { windowMs: 2, thresholdRatio: 1 });
    expect(result.peakRms).toBe(0.5);
    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]).toMatchObject({ type: 'tone', startSample: 0, endSample: 3 });
  });
  it('uses configurable thresholds and windows and preserves tiny silence', () => {
    const input = audio([1, 1, 0.25, 0.25, 0, 0]);
    expect(analyzeMorseSignal(input, { windowMs: 2, thresholdRatio: 0.2 }).segments.map(s => s.type)).toEqual(['tone', 'silence']);
    expect(analyzeMorseSignal(input, { windowMs: 2, thresholdRatio: 0.5 }).segments.map(s => s.type)).toEqual(['tone', 'silence']);
    expect(analyzeMorseSignal(input, { windowMs: 2, thresholdRatio: 0.5 }).segments[0]?.endSample).toBe(2);
    expect(analyzeMorseSignal(input, { windowMs: 2, thresholdRatio: Number.MIN_VALUE }).segments.at(-1)?.type).toBe('silence');
    expect(analyzeMorseSignal(audio([0, 1, 0]), { windowMs: 0.01 }).segments).toHaveLength(3);
  });
  it('detects low amplitude and calculates frame-based times at different rates', () => {
    const result = analyzeMorseSignal(audio([0, 0, 0.000001, 0.000001], 2000), { windowMs: 1 });
    expect(result.peakRms).toBeGreaterThan(0);
    expect(result.totalDurationMs).toBe(2);
    expect(result.segments[1]).toMatchObject({ type: 'tone', startSample: 2, endSample: 4, startMs: 1, endMs: 2, durationMs: 1 });
  });
  it.each([0, -1, NaN, Infinity, 1.2, Number.MAX_SAFE_INTEGER + 1])('rejects invalid sample rate %s', sampleRate => {
    expect(() => analyzeMorseSignal({ ...audio([]), sampleRate })).toThrow(RangeError);
  });
  it.each([0, 3, -1])('rejects invalid channel count %s', channels => {
    expect(() => analyzeMorseSignal({ ...audio([]), channels })).toThrow(RangeError);
  });
  it.each([-1, 0.5, Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects invalid frame count %s', frameCount => {
    expect(() => analyzeMorseSignal({ ...audio([]), frameCount })).toThrow(RangeError);
  });
  it('rejects invalid arrays, lengths and sample values', () => {
    expect(() => analyzeMorseSignal(null as unknown as WavAudioData)).toThrow(TypeError);
    expect(() => analyzeMorseSignal({ ...audio([]), samples: [] as unknown as Float32Array })).toThrow(TypeError);
    expect(() => analyzeMorseSignal({ ...audio([0]), frameCount: 2 })).toThrow(RangeError);
    for (const value of [NaN, Infinity, -Infinity, 1.1, -1.1]) expect(() => analyzeMorseSignal(audio([value]))).toThrow(RangeError);
  });
  it.each([0, -1, NaN, Infinity, Number.MAX_VALUE])('rejects invalid window %s', windowMs => {
    expect(() => analyzeMorseSignal(audio([], 44100), { windowMs })).toThrow(RangeError);
  });
  it.each([0, -1, 1.01, NaN, Infinity])('rejects invalid threshold %s', thresholdRatio => {
    expect(() => analyzeMorseSignal(audio([]), { thresholdRatio })).toThrow(RangeError);
  });
  it.each(['E', 'T', 'A', 'SOS', 'HELLO WORLD'].flatMap(text => [10, 20, 30].map(wpm => [text, wpm] as const)))(
    'analyzes generated %s at %i WPM within window resolution', (text, wpm) => {
      const input = parseWav(generateWav(text, { wpm }));
      const result = analyzeMorseSignal(input);
      const expected = createMorseTiming(text, { wpm });
      const detected = result.segments.slice();
      if (detected[0]?.type === 'silence') expect(detected.shift()!.durationMs).toBeLessThanOrEqual(10);
      if (detected.at(-1)?.type === 'silence') expect(detected.pop()!.durationMs).toBeLessThanOrEqual(10);
      expect(detected.map(s => s.type)).toEqual(expected.segments.map(s => s.type));
      expect(result.segments[0]?.startSample).toBe(0);
      expect(result.segments.at(-1)?.endSample).toBe(input.frameCount);
      expect(result.totalDurationMs).toBe(input.frameCount / input.sampleRate * 1000);
      let elapsed = 0;
      expected.segments.forEach((segment, index) => {
        elapsed += segment.durationMs;
        const actual = detected[index]!;
        if (index > 0) expect(actual.startSample).toBe(detected[index - 1]!.endSample);
        expect(actual.endSample).toBeGreaterThan(actual.startSample);
        expect(Math.abs(actual.endMs - elapsed)).toBeLessThanOrEqual(10);
      });
    }
  );
});

describe('analysis window limits', () => {
  it('checks the limit before allocating windows', () => {
    const audio = { sampleRate: 1000, channels: 1, frameCount: 10, bitsPerSample: 16, samples: new Float32Array(10) };
    expect(() => analyzeMorseSignal(audio, { windowMs: 0.001, maxAnalysisWindows: 9 })).toThrow(RangeError);
    expect(analyzeMorseSignal(audio, { windowMs: 0.001, maxAnalysisWindows: 10 }).segments).toHaveLength(1);
    expect(() => analyzeMorseSignal(audio, { maxAnalysisWindows: 0 })).toThrow(RangeError);
  });
});
