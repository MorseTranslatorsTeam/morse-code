import { describe, expect, it } from 'vitest';
import { createMorseTiming, generateWav } from '../src/index.js';

const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const tag = (bytes: Uint8Array, offset: number) => String.fromCharCode(...bytes.slice(offset, offset + 4));
const sample = (view: DataView, index: number) => view.getInt16(44 + index * 2, true);

describe('generateWav', () => {
  it('writes a complete mono PCM 16-bit little-endian WAV header and samples', () => {
    const bytes = generateWav('E');
    const view = viewOf(bytes);
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(tag(bytes, 0)).toBe('RIFF');
    expect(view.getUint32(4, true)).toBe(bytes.length - 8);
    expect(tag(bytes, 8)).toBe('WAVE');
    expect(tag(bytes, 12)).toBe('fmt ');
    expect(view.getUint32(16, true)).toBe(16);
    expect(view.getUint16(20, true)).toBe(1);
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(44100);
    expect(view.getUint32(28, true)).toBe(88200);
    expect(view.getUint16(32, true)).toBe(2);
    expect(view.getUint16(34, true)).toBe(16);
    expect(tag(bytes, 36)).toBe('data');
    expect(view.getUint32(40, true)).toBe(2646 * 2);
    expect(bytes.length).toBe(44 + 2646 * 2);
    expect(sample(view, 0)).toBe(0);
    expect(sample(view, 2645)).toBe(0);
    expect(sample(view, 400)).not.toBe(0);
    const value = sample(view, 400);
    expect(bytes[44 + 800]).toBe(value & 255);
    expect(bytes[44 + 801]).toBe((value >> 8) & 255);
  });

  it('creates a valid empty WAV', () => {
    const bytes = generateWav(' \n');
    const view = viewOf(bytes);
    expect(bytes.length).toBe(44);
    expect(view.getUint32(4, true)).toBe(36);
    expect(view.getUint32(40, true)).toBe(0);
    expect(tag(bytes, 8)).toBe('WAVE');
  });

  it('honors custom frequency, volume, sample rate, speed and exact silence', () => {
    const bytes = generateWav('E E', { sampleRate: 8000, frequency: 1000, volume: 1, wpm: 20 });
    const view = viewOf(bytes);
    expect(view.getUint32(24, true)).toBe(8000);
    expect(bytes.length).toBe(44 + 4320 * 2);
    // At 1 kHz and 8 kHz, an unfaded quarter-cycle is the positive peak.
    expect(sample(view, 82)).toBe(32767);
    expect(sample(view, 86)).toBe(-32767);
    for (let i = 480; i < 3840; i++) expect(sample(view, i)).toBe(0);
    expect(sample(view, 479)).toBe(0);
    expect(sample(view, 3840)).toBe(0);
    expect(sample(view, 4319)).toBe(0);
  });

  it('applies linear amplitude and fades both edges of each tone', () => {
    const full = viewOf(generateWav('E', { sampleRate: 8000, frequency: 1000, volume: 1 }));
    const half = viewOf(generateWav('E', { sampleRate: 8000, frequency: 1000, volume: 0.5 }));
    const muted = generateWav('E', { volume: 0 });
    expect(sample(half, 82)).toBe(16384);
    expect(sample(full, 10)).toBeLessThan(32767);
    expect(sample(full, 0)).toBe(0);
    expect(sample(full, 479)).toBe(0);
    expect(muted.slice(44).every(value => value === 0)).toBe(true);
  });

  it('rounds cumulative timing rather than rounding each segment independently', () => {
    const text = 'PARIS '.repeat(100) + 'E';
    const wpm = 23;
    const rate = 8000;
    const timing = createMorseTiming(text, { wpm });
    const units = timing.segments.reduce((sum, item) => sum + item.units, 0);
    const expected = Math.round(units * (1200 / wpm) / 1000 * rate);
    const independentlyRounded = timing.segments.reduce((sum, item) => sum + Math.round(item.durationMs / 1000 * rate), 0);
    expect(independentlyRounded).not.toBe(expected);
    expect((generateWav(text, { wpm, sampleRate: rate }).length - 44) / 2).toBe(expected);
  });

  it('handles fractional speed and preserves input validation and aliases', () => {
    expect(generateWav('A', { wpm: 12.5 }).length).toBe(44 + 21168 * 2);
    expect(generateWav('×')).toEqual(generateWav('X'));
    expect(generateWav('é')).toEqual(generateWav('É'));
    expect(() => generateWav('!')).toThrow(RangeError);
  });

  it.each([0, -1, NaN, Infinity, 1.5, 2147483648])('rejects invalid sample rate %s', sampleRate => {
    expect(() => generateWav('', { sampleRate })).toThrow(RangeError);
  });
  it.each([0, -1, NaN, Infinity, 4000, 5000])('rejects invalid frequency %s', frequency => {
    expect(() => generateWav('', { sampleRate: 8000, frequency })).toThrow(RangeError);
  });
  it.each([-0.1, 1.1, NaN, Infinity])('rejects invalid volume %s', volume => {
    expect(() => generateWav('', { volume })).toThrow(RangeError);
  });
  it.each([0, -1, NaN, Infinity])('rejects invalid WPM %s', wpm => {
    expect(() => generateWav('', { wpm })).toThrow(RangeError);
  });
  it('rejects timing too short for samples or too large for a RIFF file', () => {
    expect(() => generateWav('E', { wpm: 1e10 })).toThrow(RangeError);
    expect(() => generateWav('E', { wpm: 0.000001 })).toThrow(RangeError);
  });
});
