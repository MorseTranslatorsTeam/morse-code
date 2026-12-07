import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { decodeMp3, decodeMp3Morse, decodeMp3Auto } from '../src/adapters/mp3/index.js';

const read = (name: string) => new Uint8Array(readFileSync(new URL(`./fixtures/mp3/${name}`, import.meta.url)));

describe('optional MP3 adapter', () => {
  it.each([['hello-mono-64.mp3',22050], ['hello-stereo-128.mp3',44100], ['hello-noisy-96.mp3',44100]] as const)(
    'decodes real MP3 %s at %i Hz', async (name, sampleRate) => {
      const bytes=read(name), original=bytes.slice();
      const audio=await decodeMp3(bytes);
      expect(audio.sampleRate).toBe(sampleRate); expect(audio.channels).toBe(2);
      expect(audio.bitsPerSample).toBe(32); expect(audio.samples.length).toBe(audio.frameCount*2);
      expect(audio.frameCount/sampleRate).toBeCloseTo(6.66,2);
      expect(bytes).toEqual(original);
      expect((await decodeMp3Morse(bytes,{wpm:20})).text).toBe('HELLO WORLD');
      const automatic=await decodeMp3Auto(bytes);
      expect(automatic.status).toBe('decoded');
      if (automatic.status==='decoded') expect(automatic.text).toBe('HELLO WORLD');
    });
  it('decodes MP3 with leading and trailing silence', async () => {
    expect((await decodeMp3Morse(read('hello-padded-96.mp3'),{wpm:20})).text).toBe('HELLO WORLD');
  });
  it('decodes Farnsworth timing with explicit speeds', async () => {
    expect((await decodeMp3Morse(read('sos-farnsworth-192.mp3'),{wpm:20,effectiveWpm:10})).text).toBe('SOS');
  });
  it('decodes short audio and does not guess auto speed', async () => {
    const bytes=read('short-e.mp3');expect((await decodeMp3Morse(bytes,{wpm:15})).text).toBe('E');
    expect((await decodeMp3Auto(bytes)).status).toBe('ambiguous');
  });
  it('handles longer silent MP3 as no-signal', async () => {
    const b=read('silence-30s.mp3'),audio=await decodeMp3(b);
    expect(audio.frameCount/audio.sampleRate).toBeCloseTo(30, 1);
    expect((await decodeMp3Auto(b)).status).toBe('no-signal');
  });
  it('rejects empty, malformed and over-limit inputs', async () => {
    await expect(decodeMp3(new Uint8Array())).rejects.toThrow(RangeError);
    await expect(decodeMp3(Uint8Array.of(1,2,3,4))).rejects.toThrow(RangeError);
    await expect(decodeMp3(Uint8Array.of(0xff,0xfd,0x90,0))).rejects.toThrow(RangeError);
    await expect(decodeMp3(Uint8Array.of(0x49,0x44,0x33))).rejects.toThrow(RangeError);
    await expect(decodeMp3(read('short-e.mp3'),{maxInputBytes:2})).rejects.toThrow(RangeError);
    await expect(decodeMp3(read('short-e.mp3'),{maxFrames:100})).rejects.toThrow(RangeError);
    await expect(decodeMp3(read('short-e.mp3'),{maxFrames:0})).rejects.toThrow(RangeError);
  });
});
