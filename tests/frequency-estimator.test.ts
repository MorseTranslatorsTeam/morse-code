import { describe, expect, it } from 'vitest';
import { fft } from '../src/audio/frequency/fft.js';
import { estimateMorseFrequency, generateWav, parseWav, type WavAudioData } from '../src/index.js';

function tones(rate: number, seconds: number, frequencies: number[], amplitudes: number[] = frequencies.map(() => 0.4), channels = 1, opposite = false, dc = 0): WavAudioData {
  const frames = Math.round(rate * seconds), samples = new Float32Array(frames * channels);
  for (let i = 0; i < frames; i++) {
    let value = 0;
    frequencies.forEach((f, j) => { value += amplitudes[j]! * Math.sin(2 * Math.PI * f * i / rate); });
    for (let c = 0; c < channels; c++) samples[i * channels + c] = dc + (opposite && c === 1 ? -value : value);
  }
  return { sampleRate: rate, channels, frameCount: frames, bitsPerSample: 16, samples };
}

describe('FFT', () => {
  it('matches an independently calculated complex DFT', () => {
    const input = [0.5, -0.4, 0.3, 0.7, -0.2, 0.9, 0.1, -0.6];
    const real = Float64Array.from(input), imag = new Float64Array(input.length);
    fft(real, imag);
    for (let k = 0; k < input.length; k++) {
      let r = 0, i = 0;
      input.forEach((x, n) => { r += x * Math.cos(-2 * Math.PI * k * n / input.length); i += x * Math.sin(-2 * Math.PI * k * n / input.length); });
      expect(real[k]).toBeCloseTo(r, 10); expect(imag[k]).toBeCloseTo(i, 10);
    }
  });
});

describe('estimateMorseFrequency', () => {
  it.each([8000, 16000, 44100, 48000].flatMap(rate => [250, 400, 600, 623.7, 700, 800, 1000, 1500].map(frequency => ({ rate, frequency }))))(
    'estimates $frequency Hz at $rate Hz within 5 Hz', ({ rate, frequency }) => {
      const input = tones(rate, 0.3, [frequency]);
      const original = input.samples.slice();
      const result = estimateMorseFrequency(input);
      expect(result.status).toBe('estimated');
      if (result.status !== 'estimated') return;
      expect(Math.abs(result.frequencyHz - frequency)).toBeLessThanOrEqual(5);
      expect(result.candidates[0]!.relativePower).toBe(1);
      expect(input.samples).toEqual(original);
    }
  );
  it('handles silence, DC and very short or empty audio', () => {
    expect(estimateMorseFrequency(tones(8000, 0, []))).toEqual({ status: 'no-signal' });
    expect(estimateMorseFrequency(tones(8000, 0.2, [], [], 2, false, 0.3))).toEqual({ status: 'no-signal' });
    expect(estimateMorseFrequency(tones(8000, 0.001, [600]))).toEqual({ status: 'no-match' });
    const short = estimateMorseFrequency(tones(8000, 0.02, [623.7]));
    expect(short.status).toBe('estimated');
    if (short.status === 'estimated') expect(Math.abs(short.frequencyHz - 623.7)).toBeLessThan(25);
  });
  it('handles opposite-phase stereo, one silent channel and DC offset', () => {
    const opposite = tones(16000, 0.2, [700], [0.2], 2, true, 0.3);
    const result = estimateMorseFrequency(opposite);
    expect(result.status).toBe('estimated');
    if (result.status === 'estimated') expect(Math.abs(result.frequencyHz - 700)).toBeLessThan(5);
    for (let i = 0; i < opposite.frameCount; i++) opposite.samples[2 * i + 1] = 0;
    const one = estimateMorseFrequency(opposite);
    expect(one.status).toBe('estimated');
    if (one.status === 'estimated') expect(Math.abs(one.frequencyHz - 700)).toBeLessThan(5);
  });
  it('handles intermittent tones with leading and trailing silence', () => {
    const signal = tones(8000, 0.4, [623.7]);
    signal.samples.fill(0, 0, 800);
    signal.samples.fill(0, 1600, 2000);
    signal.samples.fill(0, 2800);
    const result = estimateMorseFrequency(signal);
    expect(result.status).toBe('estimated');
    if (result.status === 'estimated') expect(Math.abs(result.frequencyHz - 623.7)).toBeLessThan(5);
    expect(estimateMorseFrequency(signal)).toEqual(result);
  });
  it('distinguishes competing tones from a dominant tone', () => {
    const equal = estimateMorseFrequency(tones(16000, 0.3, [400, 900], [0.3, 0.3]));
    expect(equal.status).toBe('ambiguous');
    if (equal.status === 'ambiguous') {
      expect(equal.candidates.slice(0, 2).map(c => c.frequencyHz).sort((a, b) => a - b)).toEqual([expect.closeTo(400, 0), expect.closeTo(900, 0)]);
      expect(equal.candidates[0]!.relativePower).toBe(1);
      expect(equal.candidates[1]!.relativePower).toBeGreaterThan(0.5);
    }
    const dominant = estimateMorseFrequency(tones(16000, 0.3, [400, 900], [0.5, 0.2]));
    expect(dominant.status).toBe('estimated');
    if (dominant.status === 'estimated') expect(Math.abs(dominant.frequencyHz - 400)).toBeLessThan(5);
  });
  it('does not promote a weaker harmonic of the dominant tone', () => {
    const result = estimateMorseFrequency(tones(16000, 0.3, [400, 800], [0.5, 0.2]));
    expect(result.status).toBe('estimated');
    if (result.status === 'estimated') {
      expect(Math.abs(result.frequencyHz - 400)).toBeLessThan(5);
      expect(result.candidates.some(c => Math.abs(c.frequencyHz - 800) < 5)).toBe(false);
    }
  });
  it('rejects broadband energy without a sufficiently concentrated tone', () => {
    let seed = 12345;
    const input = tones(8000, 0.4, []);
    for (let i = 0; i < input.samples.length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; input.samples[i] = ((seed / 0xffffffff) * 2 - 1) * 0.5; }
    expect(estimateMorseFrequency(input)).toEqual({ status: 'no-match' });
  });
  it.each([2, 4, 8, 16, 20, 32, 40])('rejects deterministic broadband noise over %i ms', ms => {
    for (const [rate, minFrequency, maxFrequency] of [[8000, 1000, 3000], [16000, 2000, 6000]] as const) {
      for (let initial = 1; initial <= 100; initial++) {
        let seed = initial;
        const input = tones(rate, ms / 1000, []);
        for (let i = 0; i < input.samples.length; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          input.samples[i] = (seed / 4294967296 * 2 - 1) * 0.5;
        }
        const result = estimateMorseFrequency(input, { minFrequency, maxFrequency, windowMs: ms });
        expect(result.status, `${ms}ms ${rate}Hz seed ${initial}`).toBe('no-match');
      }
    }
  });
  it.each([2, 4, 8, 16, 20])('retains clean short tones at %i ms', ms => {
    for (const frequency of [1300, 1800, 2500]) {
      const result = estimateMorseFrequency(tones(8000, ms / 1000, [frequency]), { minFrequency: 1000, maxFrequency: 3000, windowMs: ms });
      expect(result.status).toBe('estimated');
      if (result.status === 'estimated') expect(Math.abs(result.frequencyHz - frequency)).toBeLessThan(ms === 2 ? 100 : 25);
    }
  });
  it.each([2, 20, 40])('preserves competing clean tones at %i ms', ms => {
    const result = estimateMorseFrequency(tones(8000, ms / 1000, [1300, 2500], [0.3, 0.3]), {
      minFrequency: 1000, maxFrequency: 3000, windowMs: ms
    });
    expect(result.status).toBe('ambiguous');
  });
  it.each([30, 40, 60, 80])('retains short generated faded tones at %i WPM', wpm => {
    const result = estimateMorseFrequency(parseWav(generateWav('E', { wpm })));
    expect(result.status).toBe('estimated');
    if (result.status === 'estimated') expect(Math.abs(result.frequencyHz - 600)).toBeLessThan(5);
  });
  it.each([80, 160, 500, 1000])('rejects short broadband bursts in %i ms recordings', totalMs => {
    for (const [rate, low, high] of [[8000, 1000, 3000], [16000, 2000, 6000]] as const) {
      for (const burstMs of [2, 4, 8, 10, 16, 20, 40]) {
        const count = Math.round(rate * burstMs / 1000);
        const total = Math.round(rate * totalMs / 1000);
        for (const position of [0, Math.floor((total - count) / 2), total - count]) {
          for (const amplitude of [0.05, 0.5]) for (let initial = 1; initial <= 4; initial++) {
            const input = tones(rate, totalMs / 1000, []);
            let seed = initial;
            for (let i = 0; i < count; i++) {
              seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
              input.samples[position + i] = (seed / 4294967296 * 2 - 1) * amplitude;
            }
            const result = estimateMorseFrequency(input, { minFrequency: low, maxFrequency: high, windowMs: 80 });
            expect(result.status, `${totalMs}ms ${burstMs}ms ${rate}Hz position ${position} seed ${initial}`).toBe('no-match');
          }
        }
      }
    }
  });
  it.each([2, 4, 8, 10, 16, 20])('retains a %i ms clean tone burst at different positions', burstMs => {
    for (const start of [0, 201, 640 - burstMs * 8]) {
      const input = tones(8000, 0.08, []);
      for (let i = 0; i < burstMs * 8; i++) input.samples[start + i] = 0.5 * Math.sin(2 * Math.PI * 1800 * i / 8000 + 0.4);
      const result = estimateMorseFrequency(input, { minFrequency: 1000, maxFrequency: 3000, windowMs: 80 });
      expect(result.status).toBe('estimated');
      if (result.status === 'estimated') expect(Math.abs(result.frequencyHz - 1800)).toBeLessThan(burstMs === 2 ? 100 : 25);
    }
  });
  it('retains two-millisecond tones near recording edges and at zero-crossing phase', () => {
    for (const start of [0, 1, 2, 201, 623, 624]) for (const phase of [0, 0.4, 1.57]) {
      const input = tones(8000, 0.08, []);
      for (let i = 0; i < 16; i++) input.samples[start + i] = 0.5 * Math.sin(2 * Math.PI * 1800 * i / 8000 + phase);
      const result = estimateMorseFrequency(input, { minFrequency: 1000, maxFrequency: 3000, windowMs: 80 });
      expect(result.status, `start=${start}, phase=${phase}`).toBe('estimated');
      if (result.status === 'estimated') expect(Math.abs(result.frequencyHz - 1800)).toBeLessThan(100);
    }
  });
  it('retains multiple short bursts with DC offset and opposite-phase stereo', () => {
    const input = tones(8000, 0.16, [], [], 2, false, 0.2);
    for (const start of [100, 400, 900]) for (let i = 0; i < 80; i++) {
      const x = 0.3 * Math.sin(2 * Math.PI * 1800 * i / 8000 + 0.4);
      input.samples[(start + i) * 2] = 0.2 + x;
      input.samples[(start + i) * 2 + 1] = 0.2 - x;
    }
    const result = estimateMorseFrequency(input, { minFrequency: 1000, maxFrequency: 3000, windowMs: 80 });
    expect(result.status).toBe('estimated');
    if (result.status === 'estimated') expect(Math.abs(result.frequencyHz - 1800)).toBeLessThan(25);
  });
  it('recognizes bursts crossing FFT windows and competing frequencies inside longer silence', () => {
    const crossing = tones(8000, 0.16, []);
    for (let i = 0; i < 16; i++) crossing.samples[635 + i] = 0.4 * Math.sin(2 * Math.PI * 1800 * i / 8000 + 0.4);
    const single = estimateMorseFrequency(crossing, { minFrequency: 1000, maxFrequency: 3000, windowMs: 80 });
    expect(single.status).toBe('estimated');
    if (single.status === 'estimated') expect(Math.abs(single.frequencyHz - 1800)).toBeLessThan(100);
    const competing = tones(8000, 0.08, []);
    for (let i = 0; i < 160; i++) competing.samples[120 + i] = 0.3 * Math.sin(2 * Math.PI * 1300 * i / 8000) + 0.3 * Math.sin(2 * Math.PI * 2500 * i / 8000);
    expect(estimateMorseFrequency(competing, { minFrequency: 1000, maxFrequency: 3000, windowMs: 80 }).status).toBe('ambiguous');
  });
  it('does not treat an isolated impulse in a longer recording as a tone', () => {
    const input = tones(8000, 0.16, []);
    input.samples[237] = 0.8;
    expect(estimateMorseFrequency(input, { minFrequency: 1000, maxFrequency: 3000, windowMs: 80 })).toEqual({ status: 'no-match' });
  });
  it('rejects out-of-band tones and handles explicit and default bounds', () => {
    expect(estimateMorseFrequency(tones(8000, 0.3, [3000]))).toEqual({ status: 'no-match' });
    const bounded = estimateMorseFrequency(tones(8000, 0.3, [600]), { minFrequency: 500, maxFrequency: 700 });
    expect(bounded.status).toBe('estimated');
    const lowRate = estimateMorseFrequency(tones(1000, 0.3, [300]));
    expect(lowRate.status).toBe('estimated');
  });
  it.each([8000, 16000, 44100, 48000].flatMap(rate => [200, 2000].map(frequency => ({ rate, frequency }))))(
    'includes search-boundary tone $frequency Hz at $rate Hz', ({ rate, frequency }) => {
      const result = estimateMorseFrequency(tones(rate, 0.3, [frequency]));
      expect(result.status).toBe('estimated');
      if (result.status === 'estimated') expect(Math.abs(result.frequencyHz - frequency)).toBeLessThan(5);
    }
  );
  it('includes a Nyquist-boundary peak when explicitly requested', () => {
    const input = tones(8000, 0.1, []);
    for (let i = 0; i < input.samples.length; i++) input.samples[i] = i % 2 ? -0.5 : 0.5;
    const result = estimateMorseFrequency(input, { minFrequency: 3500, maxFrequency: 4000 });
    expect(result.status).toBe('estimated');
    if (result.status === 'estimated') expect(result.frequencyHz).toBe(4000);
  });
  it('retains a short Nyquist-boundary tone', () => {
    const input = tones(8000, 0.02, []);
    for (let i = 0; i < input.samples.length; i++) input.samples[i] = i % 2 ? -0.5 : 0.5;
    const result = estimateMorseFrequency(input, { minFrequency: 1000, maxFrequency: 4000, windowMs: 20 });
    expect(result.status).toBe('estimated');
    if (result.status === 'estimated') expect(result.frequencyHz).toBe(4000);
  });
  it.each([8000, 16000, 44100, 48000].flatMap(rate => [10, 20, 40].map(wpm => ({ rate, wpm }))))(
    'estimates generated Morse WAV at $rate Hz, $wpm WPM', ({ rate, wpm }) => {
      const result = estimateMorseFrequency(parseWav(generateWav('HELLO WORLD', { sampleRate: rate, wpm, frequency: 623.7, volume: 0.4 })));
      expect(result.status).toBe('estimated');
      if (result.status === 'estimated') expect(Math.abs(result.frequencyHz - 623.7)).toBeLessThanOrEqual(5);
    }
  );
  it('validates audio and options', () => {
    const input = tones(8000, 0.1, [600]);
    for (const options of [{ minFrequency: 0 }, { minFrequency: NaN }, { maxFrequency: Infinity }, { maxFrequency: 5000 }, { minFrequency: 700, maxFrequency: 600 }, { windowMs: 0 }, { windowMs: Infinity }, { windowMs: 1e10 }]) {
      expect(() => estimateMorseFrequency(input, options)).toThrow(RangeError);
    }
    for (const bad of [{ ...input, sampleRate: 0 }, { ...input, channels: 3 }, { ...input, frameCount: -1 }, { ...input, samples: new Float32Array(1) }]) {
      expect(() => estimateMorseFrequency(bad)).toThrow(RangeError);
    }
    const nonfinite = tones(8000, 0.1, [600]); nonfinite.samples[0] = NaN;
    expect(() => estimateMorseFrequency(nonfinite)).toThrow(RangeError);
    expect(() => estimateMorseFrequency({ ...input, samples: [] as unknown as Float32Array })).toThrow(TypeError);
  });
});
