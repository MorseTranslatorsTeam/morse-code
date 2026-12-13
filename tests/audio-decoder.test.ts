import { describe, expect, it } from 'vitest';
import { decodeWav, generateWav } from '../src/index.js';

/** Construct simple constant-amplitude integer PCM independently of the generator. */
function pcm(bits: 8 | 16 | 24 | 32, channels: 1 | 2, runs: Array<[number, number]>, rate = 8000): Uint8Array {
  const frames = runs.reduce((n, [count]) => n + count, 0);
  const width = bits / 8;
  const size = frames * channels * width;
  const bytes = new Uint8Array(44 + size + (size % 2));
  const view = new DataView(bytes.buffer);
  const tag = (offset: number, s: string) => Array.from(s).forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  tag(0, 'RIFF'); view.setUint32(4, bytes.length - 8, true); tag(8, 'WAVE'); tag(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * channels * width, true);
  view.setUint16(32, channels * width, true); view.setUint16(34, bits, true);
  tag(36, 'data'); view.setUint32(40, size, true);
  let pos = 44;
  for (const [count, amplitude] of runs) for (let i = 0; i < count * channels; i++) {
    const n = Math.round(amplitude * (2 ** (bits - 1) - 1));
    if (bits === 8) view.setUint8(pos, n + 128);
    else if (bits === 16) view.setInt16(pos, n, true);
    else if (bits === 24) { view.setUint8(pos, n & 255); view.setUint8(pos + 1, (n >> 8) & 255); view.setUint8(pos + 2, (n >> 16) & 255); }
    else view.setInt32(pos, n, true);
    pos += width;
  }
  return bytes;
}

describe('decodeWav', () => {
  const cases = [
    ['E', '.'], ['T', '-'], ['SOS', '... --- ...'], ['PARIS', '.--. .- .-. .. ...'],
    ['HELLO WORLD', '.... . .-.. .-.. --- / .-- --- .-. .-.. -..'],
    ['123 É × /', '.---- ..--- ...-- / ..-.. / -..- / -..-.'], ['OK?', '--- -.- ..--..']
  ] as const;
  it.each(cases.flatMap(([text, morse]) => [8000, 44100].flatMap(sampleRate => [12.5, 20].map(wpm => ({ text, morse, sampleRate, wpm })))))('decodes $text at $sampleRate Hz, $wpm WPM', ({ text, morse, sampleRate, wpm }) => {
    const wav = generateWav(text, { sampleRate, wpm });
    const copy = wav.slice();
    const result = decodeWav(wav, { wpm });
    expect(result.morse).toBe(morse);
    expect(result.text).toBe(text.replace('×', 'X'));
    expect(result.wpm).toBe(wpm);
    expect(result.unitDurationMs).toBe(1200 / wpm);
    expect(result.durationMs).toBe((wav.length - 44) / 2 / sampleRate * 1000);
    expect(result.sampleRate).toBe(sampleRate);
    expect(result.channels).toBe(1);
    expect(wav).toEqual(copy);
  });
  it.each([8, 16, 24, 32] as const)('decodes independent %i-bit mono and stereo PCM', bits => {
    for (const channels of [1, 2] as const) {
      const result = decodeWav(pcm(bits, channels, [[480, 0.5]]), { wpm: 20 });
      expect(result).toMatchObject({ text: 'E', morse: '.', channels, sampleRate: 8000, durationMs: 60 });
    }
  });
  it('supports custom analysis and detection options', () => {
    expect(decodeWav(pcm(16, 1, [[480, 0.5]]), { wpm: 20, windowMs: 2, thresholdRatio: 0.3, tolerance: 0.1 }).text).toBe('E');
  });
  it('returns accurate metadata for empty and silent audio', () => {
    expect(decodeWav(generateWav(''), { wpm: 20 })).toEqual({ text: '', morse: '', wpm: 20, unitDurationMs: 60, durationMs: 0, sampleRate: 44100, channels: 1 });
    expect(decodeWav(pcm(8, 2, [[800, 0]]), { wpm: 20 })).toMatchObject({ text: '', morse: '', durationMs: 100, channels: 2 });
  });
  it('rejects malformed and unsupported WAV input', () => {
    expect(() => decodeWav(new Uint8Array(4), { wpm: 20 })).toThrow(RangeError);
    const float = pcm(16, 1, []); new DataView(float.buffer).setUint16(20, 3, true);
    expect(() => decodeWav(float, { wpm: 20 })).toThrow(/Unsupported WAV format/);
  });
  it('preserves JavaScript missing-options error contracts', () => {
    const callWithoutOptions = decodeWav as unknown as (input: Uint8Array) => unknown;
    expect(() => callWithoutOptions(new Uint8Array(4))).toThrow(RangeError);
    expect(() => callWithoutOptions(generateWav('E'))).toThrow(TypeError);
  });
  it.each([undefined, 0, -1, NaN, Infinity])('rejects missing or invalid WPM for empty audio: %s', wpm => {
    expect(() => decodeWav(generateWav(''), { wpm } as never)).toThrow();
  });
  it.each([{ windowMs: 0 }, { thresholdRatio: 0 }, { tolerance: 1 }])('rejects invalid options for silent audio: %s', options => {
    expect(() => decodeWav(pcm(16, 1, [[800, 0]]), { wpm: 20, ...options })).toThrow(RangeError);
  });
  it('propagates unrecognizable timing and unsupported detected Morse', () => {
    expect(() => decodeWav(pcm(16, 1, [[960, 0.5]]), { wpm: 20 })).toThrow(/Unrecognized tone/);
    const runs: Array<[number, number]> = [];
    for (let i = 0; i < 8; i++) { if (i) runs.push([480, 0]); runs.push([480, 0.5]); }
    expect(() => decodeWav(pcm(16, 1, runs), { wpm: 20 })).toThrow(/Invalid Morse code/);
  });
});
