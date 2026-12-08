import { describe, expect, it } from 'vitest';
import { generateWav, parseWav } from '../src/index.js';

function chunk(id: string, data: number[]): number[] {
  const size = data.length;
  return [...Array.from(id, c => c.charCodeAt(0)), size & 255, (size >>> 8) & 255, (size >>> 16) & 255, (size >>> 24) & 255, ...data, ...(size % 2 ? [0] : [])];
}
function wav(bits: number, channels: number, data: number[], extra: number[][] = [], dataFirst = false): Uint8Array {
  const align = channels * bits / 8;
  const fmt = new Uint8Array(16);
  const v = new DataView(fmt.buffer);
  v.setUint16(0, 1, true); v.setUint16(2, channels, true); v.setUint32(4, 8000, true);
  v.setUint32(8, 8000 * align, true); v.setUint16(12, align, true); v.setUint16(14, bits, true);
  const f = chunk('fmt ', [...fmt]);
  const d = chunk('data', data);
  const body = [87, 65, 86, 69, ...extra.flat(), ...(dataFirst ? [...d, ...f] : [...f, ...d])];
  return Uint8Array.from([82, 73, 70, 70, body.length & 255, (body.length >>> 8) & 255, (body.length >>> 16) & 255, (body.length >>> 24) & 255, ...body]);
}

describe('WAV allocation limits', () => {
  it('rejects oversized input and frame counts before allocation', () => {
    const bytes = wav(8, 1, [128, 129, 130, 131]);
    expect(() => parseWav(bytes, { maxInputBytes: bytes.length - 1 })).toThrow(RangeError);
    expect(() => parseWav(bytes, { maxFrames: 3 })).toThrow(RangeError);
    expect(parseWav(bytes, { maxFrames: 4 }).frameCount).toBe(4);
    expect(() => parseWav(bytes, { maxFrames: 0 })).toThrow(RangeError);
  });
});

describe('parseWav', () => {
  it('parses generated audio and empty data', () => {
    const audio = parseWav(generateWav('E'));
    expect(audio).toMatchObject({ sampleRate: 44100, channels: 1, bitsPerSample: 16, frameCount: 2646 });
    expect(audio.samples[0]).toBe(0);
    expect(audio.samples.some(x => x !== 0)).toBe(true);
    expect(parseWav(generateWav('')).samples).toEqual(new Float32Array(0));
  });
  it.each([
    [8, [0, 128, 255], [-1, 0, 127 / 128]],
    [16, [0, 128, 0, 0, 255, 127], [-1, 0, 32767 / 32768]],
    [24, [0, 0, 128, 0, 0, 0, 255, 255, 127, 255, 255, 255], [-1, 0, 8388607 / 8388608, -1 / 8388608]],
    [32, [0, 0, 0, 128, 0, 0, 0, 0, 255, 255, 255, 127, 255, 255, 255, 255], [-1, 0, 1, -1 / 2147483648]]
  ])('normalizes %i-bit integer PCM samples', (bits, data, expected) => {
    const audio = parseWav(wav(bits, 1, data));
    expect(audio.bitsPerSample).toBe(bits);
    expect(audio.frameCount).toBe(expected.length);
    expect([...audio.samples]).toEqual(expected);
  });
  it('preserves stereo sample interleaving and frame count', () => {
    const audio = parseWav(wav(16, 2, [0, 128, 255, 127, 0, 64, 0, 192]));
    expect(audio.channels).toBe(2);
    expect(audio.frameCount).toBe(2);
    expect([...audio.samples]).toEqual([-1, 32767 / 32768, 0.5, -0.5]);
  });
  it('skips padded unknown chunks and accepts data before fmt', () => {
    expect([...parseWav(wav(8, 1, [0, 255], [chunk('JUNK', [1, 2, 3]), chunk('LIST', [4, 5])], true)).samples]).toEqual([-1, 127 / 128]);
  });
  it('honors byteOffset, byteLength and ignores bytes outside the RIFF container', () => {
    const file = wav(8, 1, [128, 255]);
    const storage = new Uint8Array(file.length + 20);
    storage.set(file, 7);
    expect([...parseWav(storage.subarray(7, 7 + file.length + 3)).samples]).toEqual([0, 127 / 128]);
    expect(() => parseWav(storage.subarray(7, 7 + file.length - 1))).toThrow(RangeError);
  });
  it('rejects non-byte input and invalid signatures', () => {
    expect(() => parseWav(null as unknown as Uint8Array)).toThrow(TypeError);
    for (const i of [0, 8]) {
      const input = wav(8, 1, []); input[i] = 0;
      expect(() => parseWav(input)).toThrow(RangeError);
    }
  });
  it('rejects truncated headers, chunks, padding and inconsistent RIFF sizes', () => {
    const input = wav(8, 1, [128]);
    for (let length = 0; length < input.length; length++) expect(() => parseWav(input.slice(0, length))).toThrow(RangeError);
    const badRiff = input.slice(); new DataView(badRiff.buffer).setUint32(4, 0xffffffff, true);
    expect(() => parseWav(badRiff)).toThrow(RangeError);
    const shortRiff = input.slice(); new DataView(shortRiff.buffer).setUint32(4, 5, true);
    expect(() => parseWav(shortRiff)).toThrow(RangeError);
    const badChunk = input.slice(); new DataView(badChunk.buffer).setUint32(16, 0xffffffff, true);
    expect(() => parseWav(badChunk)).toThrow(RangeError);
    const missingPad = input.slice(0, -1); new DataView(missingPad.buffer).setUint32(4, missingPad.length - 8, true);
    expect(() => parseWav(missingPad)).toThrow(RangeError);
  });
  it('rejects missing or duplicate required chunks', () => {
    const base = wav(8, 1, []);
    const missingFmt = base.slice(); missingFmt.set([74, 85, 78, 75], 12);
    const missingData = base.slice(); missingData.set([74, 85, 78, 75], 36);
    expect(() => parseWav(missingFmt)).toThrow(/Missing fmt/);
    expect(() => parseWav(missingData)).toThrow(/Missing data/);
    expect(() => parseWav(wav(8, 1, [], [chunk('fmt ', Array(16).fill(0))]))).toThrow(/Duplicate fmt/);
    expect(() => parseWav(wav(8, 1, [], [chunk('data', [])]))).toThrow(/Duplicate data/);
  });
  it.each([
    ['format', 20, 3], ['extensible', 20, 0xfffe], ['channels', 22, 3],
    ['sample rate', 24, 0], ['byte rate', 28, 1], ['alignment', 32, 2], ['depth', 34, 12]
  ])('rejects invalid %s', (name, offset, value) => {
    const bytes = wav(8, 1, []);
    const view = new DataView(bytes.buffer);
    if (name === 'sample rate' || name === 'byte rate') view.setUint32(offset, value, true);
    else view.setUint16(offset, value, true);
    expect(() => parseWav(bytes)).toThrow(RangeError);
  });
  it('rejects incomplete frames, truncated fmt and partial chunk headers', () => {
    expect(() => parseWav(wav(16, 2, [1, 2]))).toThrow(/frame/);
    const shortFmt = wav(8, 1, []); new DataView(shortFmt.buffer).setUint32(16, 14, true);
    expect(() => parseWav(shortFmt)).toThrow(/fmt/);
    const partial = Uint8Array.from([...wav(8, 1, []), 1, 2]);
    new DataView(partial.buffer).setUint32(4, partial.length - 8, true);
    expect(() => parseWav(partial)).toThrow(/chunk header/);
  });
});
