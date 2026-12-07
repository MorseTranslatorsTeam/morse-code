import { describe, expect, it } from 'vitest';
import { decodeWav, decodeWavAuto, generateWav, parseWav, analyzeMorseSignal, estimateMorseWpm } from '../src/index.js';

/** Independent PCM fixture: mono/stereo, constant signal runs, 8/16-bit. */
function pcm(runs: Array<[number, number]>, bits: 8 | 16 = 16, channels: 1 | 2 = 1): Uint8Array {
  const frames = runs.reduce((n, [length]) => n + length, 0), width = bits / 8;
  const dataSize = frames * channels * width;
  const bytes = new Uint8Array(44 + dataSize + dataSize % 2), v = new DataView(bytes.buffer);
  const tag = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  tag(0, 'RIFF'); v.setUint32(4, bytes.length - 8, true); tag(8, 'WAVE'); tag(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, channels, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000 * channels * width, true);
  v.setUint16(32, channels * width, true); v.setUint16(34, bits, true); tag(36, 'data'); v.setUint32(40, dataSize, true);
  let p = 44;
  for (const [count, value] of runs) for (let i = 0; i < count * channels; i++) {
    if (bits === 8) v.setUint8(p, value ? 192 : 128);
    else v.setInt16(p, value ? 16384 : 0, true);
    p += width;
  }
  return bytes;
}

describe('decodeWavAuto', () => {
  it.each([8000, 16000, 44100, 48000].flatMap(sampleRate => [10, 12.5, 20, 30, 40].map(wpm => ({ sampleRate, wpm }))))(
    'decodes HELLO WORLD at $sampleRate Hz and $wpm WPM', ({ sampleRate, wpm }) => {
      const bytes = generateWav('HELLO WORLD', { wpm, sampleRate });
      const original = bytes.slice();
      const result = decodeWavAuto(bytes);
      expect(result.status).toBe('decoded');
      if (result.status !== 'decoded') return;
      expect(result.text).toBe('HELLO WORLD');
      expect(result.morse).toBe('.... . .-.. .-.. --- / .-- --- .-. .-.. -..');
      expect(Math.abs(result.wpm - wpm)).toBeLessThan(0.5);
      expect(result.durationMs).toBe((bytes.length - 44) / 2 / sampleRate * 1000);
      expect(result.sampleRate).toBe(sampleRate);
      expect(result.channels).toBe(1);
      expect(result.minWpm).toBeLessThanOrEqual(result.wpm);
      expect(result.maxWpm).toBeGreaterThanOrEqual(result.wpm);
      expect(bytes).toEqual(original);
    }
  );
  it('returns all single-tone interpretations without guessing', () => {
    const result = decodeWavAuto(pcm([[1440, 1]], 8, 2));
    expect(result.status).toBe('ambiguous');
    if (result.status !== 'ambiguous') return;
    expect(result.durationMs).toBe(180); expect(result.sampleRate).toBe(8000); expect(result.channels).toBe(2);
    expect(result.candidates.map(c => [c.morse, c.supported])).toEqual([['.', true], ['-', true]]);
    expect(result.candidates.map(c => c.supported && c.text)).toEqual(['E', 'T']);
  });
  it('keeps unsupported candidates when interpretation is ambiguous', () => {
    const wav = generateWav('HELLO WORLD', { sampleRate: 8000, wpm: 20 });
    const result = decodeWavAuto(wav, { tolerance: 0.5 });
    expect(result.status).toBe('ambiguous');
    if (result.status !== 'ambiguous') return;
    expect(result.candidates.some(c => c.supported === false)).toBe(true);
    expect(result.candidates.some(c => c.supported && c.text === 'HELLO WORLD')).toBe(true);
  });
  it('returns unsupported-morse for a unique unsupported pattern', () => {
    const runs: Array<[number, number]> = [];
    for (let i = 0; i < 8; i++) { if (i) runs.push([480, 0]); runs.push([480, 1]); }
    const result = decodeWavAuto(pcm(runs), { minWpm: 19, maxWpm: 21 });
    expect(result.status).toBe('unsupported-morse');
    if (result.status === 'unsupported-morse') expect(result.candidate.morse).toBe('........');
    expect(result).toMatchObject({ durationMs: 900, sampleRate: 8000, channels: 1 });
  });
  it('returns no-signal and no-match with metadata', () => {
    expect(decodeWavAuto(generateWav(''))).toEqual({ status: 'no-signal', durationMs: 0, sampleRate: 44100, channels: 1 });
    expect(decodeWavAuto(pcm([[800, 0]], 8, 2))).toEqual({ status: 'no-signal', durationMs: 100, sampleRate: 8000, channels: 2 });
    expect(decodeWavAuto(pcm([[960, 1]]), { minWpm: 20, maxWpm: 20 })).toEqual({ status: 'no-match', durationMs: 120, sampleRate: 8000, channels: 1 });
  });
  it('uses default 0.25 only for auto, forwards options and preserves manual behavior', () => {
    const wav = generateWav('HELLO WORLD', { wpm: 20, sampleRate: 8000 });
    expect(decodeWavAuto(wav).status).toBe('decoded');
    expect(decodeWavAuto(wav, { tolerance: 0.5 }).status).toBe('ambiguous');
    expect(decodeWavAuto(wav, { minWpm: 19, maxWpm: 21, windowMs: 2, thresholdRatio: 0.3, tolerance: 0.25 }).status).toBe('decoded');
    expect(decodeWav(wav, { wpm: 20 }).text).toBe('HELLO WORLD');
    const estimator = estimateMorseWpm(analyzeMorseSignal(parseWav(wav)).segments);
    expect(estimator.status).toBe('ambiguous');
  });
  it.each([{ minWpm: 0 }, { maxWpm: Infinity }, { minWpm: 30, maxWpm: 20 }, { tolerance: -1 }, { tolerance: null }, { windowMs: 0 }, { thresholdRatio: 0 }])('rejects invalid options for empty audio: %s', options => {
    expect(() => decodeWavAuto(generateWav(''), options as never)).toThrow();
  });
  it('rejects invalid WAV and preserves the fixed-speed floating boundary', () => {
    expect(() => decodeWavAuto(new Uint8Array(1))).toThrow(RangeError);
    const wpm = 19.7;
    const tone = pcm([[Math.round((1200 / wpm) * 0.9 * 8), 1]]);
    const r = decodeWavAuto(tone, { minWpm: wpm, maxWpm: wpm, tolerance: 0.11, windowMs: 0.125 });
    expect(r.status).toBe('decoded');
    if (r.status === 'decoded') expect(r.minWpm).toBeLessThanOrEqual(r.maxWpm);
  });
});
