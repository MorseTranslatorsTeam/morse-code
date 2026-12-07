import { describe, expect, it } from 'vitest';
import { analyzeMorseSignal, createMorseTiming, decode, detectMorseCode, filterMorseAudio, generateWav, parseWav, type WavAudioData } from '../src/index.js';

function signal(frequency: number, amplitude = 0.3, sampleRate = 8000, channels = 1): WavAudioData {
  const frameCount = sampleRate;
  const samples = new Float32Array(frameCount * channels);
  for (let i = 0; i < frameCount; i++) for (let c = 0; c < channels; c++) samples[i * channels + c] = amplitude * Math.sin(2 * Math.PI * frequency * i / sampleRate) * (c ? -1 : 1);
  return { sampleRate, channels, frameCount, bitsPerSample: 16, samples };
}
function rms(samples: Float32Array): number { return Math.sqrt(samples.reduce((s, x) => s + x * x, 0) / samples.length); }

describe('filterMorseAudio', () => {
  it.each([400, 600, 1000])('preserves %i Hz carrier and independent anti-phase channels', f => {
    const input = signal(f, .3, 8000, 2), copy = input.samples.slice();
    const output = filterMorseAudio(input, { centerFrequencyHz: f, bandwidthHz: 200 });
    expect(output.samples).not.toBe(input.samples);
    expect(input.samples).toEqual(copy);
    expect(output).toMatchObject({ sampleRate: 8000, channels: 2, bitsPerSample: 16, frameCount: 8000 });
    expect(rms(output.samples) / rms(input.samples)).toBeGreaterThan(.98);
    for (let i = 0; i < output.samples.length; i += 2) expect(output.samples[i]).toBeCloseTo(-output.samples[i + 1]!, 6);
  });
  it('suppresses out-of-band interference by at least 15 dB', () => {
    const input = signal(1500);
    const output = filterMorseAudio(input, { centerFrequencyHz: 600, bandwidthHz: 200 });
    expect(20 * Math.log10(rms(output.samples) / rms(input.samples))).toBeLessThan(-15);
  });
  it('handles empty and silent audio', () => {
    const input = signal(600); input.samples.fill(0);
    expect(rms(filterMorseAudio(input, { centerFrequencyHz: 600 }).samples)).toBe(0);
    const empty = { ...input, frameCount: 0, samples: new Float32Array() };
    expect(filterMorseAudio(empty, { centerFrequencyHz: 600 }).samples.length).toBe(0);
  });
  it('rejects invalid parameters and PCM', () => {
    const input = signal(600);
    for (const centerFrequencyHz of [0, NaN, Infinity, 4000, -1]) expect(() => filterMorseAudio(input, { centerFrequencyHz })).toThrow();
    for (const bandwidthHz of [0, -1, NaN, Infinity, 1200]) expect(() => filterMorseAudio(input, { centerFrequencyHz: 600, bandwidthHz })).toThrow();
    for (const order of [0, 1, 9, 1.5, NaN]) expect(() => filterMorseAudio(input, { centerFrequencyHz: 600, order })).toThrow();
    input.samples[1] = NaN;
    expect(() => filterMorseAudio(input, { centerFrequencyHz: 600 })).toThrow();
  });
  it.each(['E', 'T', 'SOS', 'HELLO WORLD', 'PARIS', '123?'])('decodes generated %s after filtering', text => {
    const input = parseWav(generateWav(text, { sampleRate: 8000, frequency: 600, wpm: 20 }));
    const output = filterMorseAudio(input, { centerFrequencyHz: 600, bandwidthHz: 200 });
    const segments = analyzeMorseSignal(output).segments;
    expect(decode(detectMorseCode(segments, { wpm: 20 }).morse)).toBe(text);
    const expected = createMorseTiming(text, { wpm: 20 }).segments;
    expect(segments.map(x => x.type)).toEqual(expected.map(x => x.type));
    for (let i = 0; i < segments.length; i++) expect(Math.abs(segments[i]!.durationMs - expected[i]!.durationMs)).toBeLessThanOrEqual(10);
  });
});

describe('noisy Morse fixtures', () => {
  it.each(['E', 'T', 'SOS', 'HELLO WORLD', 'PARIS', '123?'])('decodes noisy %s with fixed interference', text => {
    const input = parseWav(generateWav(text, { sampleRate: 8000, frequency: 600, wpm: 20, volume: 0.35 }));
    let seed = 12345;
    for (let i = 0; i < input.samples.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      input.samples[i] = input.samples[i]! + 0.12 * (seed / 0x100000000 * 2 - 1) + 0.2 * Math.sin(2 * Math.PI * 1500 * i / 8000);
    }
    const output = filterMorseAudio(input, { centerFrequencyHz: 600, bandwidthHz: 200 });
    expect(decode(detectMorseCode(analyzeMorseSignal(output).segments, { wpm: 20 }).morse)).toBe(text);
  });
});

it.each([[10, 400, 8000], [30, 800, 16000]] as const)('decodes SOS at %i WPM, %i Hz and %i samples/s with pink noise', (wpm, frequency, sampleRate) => {
  const input = parseWav(generateWav('SOS', { wpm, frequency, sampleRate, volume: .35 }));
  let seed = 42, pink = 0;
  for (let i = 0; i < input.samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pink = .94 * pink + .06 * (seed / 0x100000000 * 2 - 1);
    input.samples[i] = input.samples[i]! + .18 * pink + .16 * Math.sin(2 * Math.PI * (frequency + 900) * i / sampleRate) + .1;
  }
  const filtered = filterMorseAudio(input, { centerFrequencyHz: frequency, bandwidthHz: 200 });
  expect(decode(detectMorseCode(analyzeMorseSignal(filtered).segments, { wpm }).morse)).toBe('SOS');
  for (const sample of filtered.samples) expect(Number.isFinite(sample)).toBe(true);
});

it('handles a very short input and bounds filter length', () => {
  const short: WavAudioData = { sampleRate: 8000, channels: 1, bitsPerSample: 16, frameCount: 1, samples: Float32Array.of(.5) };
  const result = filterMorseAudio(short, { centerFrequencyHz: 600, bandwidthHz: 200 });
  expect(result.samples.length).toBe(1);
  expect(Number.isFinite(result.samples[0])).toBe(true);
  expect(() => filterMorseAudio(short, { centerFrequencyHz: 600, bandwidthHz: .1 })).toThrow(RangeError);
});

it('preserves SOS in a recording with leading and trailing out-of-band bursts', () => {
  const input = parseWav(generateWav('SOS', { sampleRate: 8000, frequency: 600, wpm: 20, volume: .3 }));
  const padding = 4000, samples = new Float32Array(input.frameCount + padding * 2);
  samples.set(input.samples, padding);
  for (let i = 0; i < samples.length; i++) {
    const burst = i < padding || i >= samples.length - padding ? .22 : .08;
    samples[i] = samples[i]! + burst * Math.sin(2 * Math.PI * 1700 * i / 8000) + .08 * Math.sin(2 * Math.PI * 2200 * i / 8000);
  }
  const output = filterMorseAudio({ ...input, frameCount: samples.length, samples }, { centerFrequencyHz: 600, bandwidthHz: 200 });
  expect(decode(detectMorseCode(analyzeMorseSignal(output).segments, { wpm: 20 }).morse)).toBe('SOS');
});

// Independent centered convolution reference, including gain normalization and clipping.
function referenceFilter(input: WavAudioData, center: number, bandwidth: number, order: number): Float32Array {
  const half = Math.ceil(order * input.sampleRate / bandwidth / 2);
  const coefficients: number[] = [];
  for (let i = -half; i <= half; i++) {
    const h = i === 0 ? 2 * bandwidth / input.sampleRate :
      (Math.sin(2 * Math.PI * (center + bandwidth / 2) * i / input.sampleRate) -
       Math.sin(2 * Math.PI * (center - bandwidth / 2) * i / input.sampleRate)) / (Math.PI * i);
    coefficients.push(h * (0.42 + 0.5 * Math.cos(Math.PI * i / half) + 0.08 * Math.cos(2 * Math.PI * i / half)));
  }
  const gain = coefficients.reduce((v, h, i) => v + h * Math.cos(2 * Math.PI * center * (i - half) / input.sampleRate), 0);
  const out = new Float32Array(input.samples.length);
  for (let f = 0; f < input.frameCount; f++) for (let c = 0; c < input.channels; c++) {
    let sum = 0;
    for (let k = -half; k <= half; k++) if (f + k >= 0 && f + k < input.frameCount) sum += input.samples[(f + k) * input.channels + c]! * coefficients[k + half]! / gain;
    out[f * input.channels + c] = Math.max(-1, Math.min(1, sum));
  }
  return out;
}

describe('hybrid convolution', () => {
  it.each([
    [8000, 600, 200, 2, 1, 100],
    [8000, 600, 200, 4, 1, 3001],
    [16000, 900, 120, 4, 2, 8193],
    [44100, 1200, 200, 2, 1, 6001],
    [48000, 600, 120, 4, 2, 5003],
    [8000, 600, 200, 4, 2, 13000],
  ])('matches direct reference at %i Hz, %i Hz carrier, %i Hz bandwidth, order %i, %i channels, %i frames', (sampleRate, center, bandwidth, order, channels, frameCount) => {
    let seed = 73;
    const samples = new Float32Array(frameCount * channels);
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      samples[i] = i < 50 || i >= samples.length - 50 ? (i % 2 ? -.65 : .65) : (seed / 0x100000000 - .5) * .9;
    }
    const input = { sampleRate, channels, bitsPerSample: 16, frameCount, samples };
    const copy = samples.slice();
    const actual = filterMorseAudio(input, { centerFrequencyHz: center, bandwidthHz: bandwidth, order }).samples;
    const expected = referenceFilter(input, center, bandwidth, order);
    let maxError = 0;
    for (let i = 0; i < samples.length; i++) maxError = Math.max(maxError, Math.abs(actual[i]! - expected[i]!));
    expect(maxError).toBeLessThan(1e-6);
    expect(samples).toEqual(copy);
  });
  it.each([8, 16, 24, 32])('accepts %i-bit PCM metadata', bitsPerSample => {
    expect(filterMorseAudio({ ...signal(600), bitsPerSample }, { centerFrequencyHz: 600 }).bitsPerSample).toBe(bitsPerSample);
  });
  it.each([0, 7, 12, 64, -1, NaN, Infinity])('rejects invalid bit depth %s', bitsPerSample => {
    expect(() => filterMorseAudio({ ...signal(600), bitsPerSample }, { centerFrequencyHz: 600 })).toThrow(RangeError);
  });
});

it('preserves tone and silence segmentation versus direct reference across FFT blocks', () => {
  const input = parseWav(generateWav('HELLO WORLD', { sampleRate: 8000, frequency: 600, wpm: 20, volume: .35 }));
  const filtered = filterMorseAudio(input, { centerFrequencyHz: 600, bandwidthHz: 200 });
  const reference = { ...input, samples: referenceFilter(input, 600, 200, 4) };
  const optimizedSegments = analyzeMorseSignal(filtered).segments;
  const expectedSegments = analyzeMorseSignal(reference).segments;
  expect(optimizedSegments.map(s => [s.type, s.startSample, s.endSample])).toEqual(expectedSegments.map(s => [s.type, s.startSample, s.endSample]));
  expect(decode(detectMorseCode(optimizedSegments, { wpm: 20 }).morse)).toBe('HELLO WORLD');
});

it('matches the reference with leading and trailing silence and tones across FFT blocks', () => {
  const frames = 22000, samples = new Float32Array(frames);
  for (let i = 2500; i < 19000; i++) if ((i % 3200) < 1100) samples[i] = .6 * Math.sin(2 * Math.PI * 700 * i / 8000);
  const input = { sampleRate: 8000, channels: 1, bitsPerSample: 16, frameCount: frames, samples };
  const expected = referenceFilter(input, 700, 160, 4);
  const actual = filterMorseAudio(input, { centerFrequencyHz: 700, bandwidthHz: 160 }).samples;
  for (let i = 0; i < frames; i++) expect(Math.abs(actual[i]! - expected[i]!)).toBeLessThan(1e-6);
  expect(analyzeMorseSignal({ ...input, samples: actual }).segments.map(s => [s.type, s.startSample, s.endSample]))
    .toEqual(analyzeMorseSignal({ ...input, samples: expected }).segments.map(s => [s.type, s.startSample, s.endSample]));
});
