import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { decodeMp3, decodeMp3Morse, decodeMp3Auto } from '../src/adapters/mp3/index.js';
import type { MorseAudioDecodeOptions, MorseAutoDecodeOptions } from '../src/audio/types.js';
import type { MorseProfileId } from '../src/profiles.js';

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
  it('passes the Spanish profile through manual and automatic MP3 decoding', async () => {
    const bytes = read('spanish-enye-128.mp3');
    expect((await decodeMp3Morse(bytes, { wpm: 20, profile: 'spanish' })).text).toBe('Ñ');
    const automatic = await decodeMp3Auto(bytes, { profile: 'spanish', minWpm: 19, maxWpm: 21 });
    expect(automatic.status).toBe('decoded');
    if (automatic.status === 'decoded') expect(automatic.text).toBe('Ñ');
    await expect(decodeMp3Morse(bytes, { wpm: 20 })).rejects.toThrow(
      /Invalid Morse code: "--.--" for profile "international"/
    );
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
  it('rejects incomplete MP3 frames and declared-length truncation', async () => {
    const bytes = read('hello-stereo-128.mp3');
    await expect(decodeMp3Morse(bytes.subarray(0, Math.floor(bytes.length * .65)), { wpm: 20 })).rejects.toThrow(RangeError);
    await expect(decodeMp3Auto(bytes.subarray(0, Math.floor(bytes.length * .5)))).rejects.toThrow(RangeError);
    // Remove one complete frame; the Xing declaration still exposes the truncation.
    let offset = bytes[0] === 0x49 ? 10 + bytes[6]! * 0x200000 + bytes[7]! * 0x4000 + bytes[8]! * 0x80 + bytes[9]! : 0;
    const positions: number[] = [];
    while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
      positions.push(offset);
      const b = bytes[offset + 1]!, c = bytes[offset + 2]!;
      const rates = [44100, 48000, 32000], ratesKbps = [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320];
      if (((b >> 3) & 3) !== 3) break;
      offset += Math.floor(144000 * ratesKbps[c >> 4]! / rates[(c >> 2) & 3]!) + ((c >> 1) & 1);
    }
    expect(positions.length).toBeGreaterThan(2);
    await expect(decodeMp3(bytes.subarray(0, positions.at(-1)))).rejects.toThrow('declared length');
  });
  it('reports when frame-count metadata cannot verify integrity', async () => {
    const bytes = read('hello-stereo-128.mp3').slice();
    const tag = new TextEncoder().encode('Info');
    const position = bytes.findIndex((_, index) => tag.every((value, j) => bytes[index + j] === value));
    expect(position).toBeGreaterThan(0);
    bytes.set(new TextEncoder().encode('None'), position);
    expect((await decodeMp3(bytes)).integrity).toBe('unverifiable');
  });

  it('enforces both option and explicit MP3 limits, choosing the stricter value', async () => {
    const bytes = read('short-e.mp3');
    await expect(decodeMp3Morse(bytes, { wpm: 15, maxInputBytes: 1 })).rejects.toThrow(RangeError);
    await expect(decodeMp3Auto(bytes, { maxFrames: 1 })).rejects.toThrow(RangeError);
    await expect(decodeMp3Morse(bytes, { wpm: 15, maxInputBytes: 1 }, { maxInputBytes: bytes.length })).rejects.toThrow(RangeError);
    await expect(decodeMp3Auto(bytes, { maxFrames: 1000000 }, { maxFrames: 1 })).rejects.toThrow(RangeError);
  });
  it('accepts valid profiles and rejects unknown profiles before MP3 input validation or decoding', async () => {
    await expect(decodeMp3Morse(new Uint8Array(), { wpm: 20, profile: 'spanish' })).rejects.toThrow(
      /MP3 input is empty/
    );
    await expect(decodeMp3Auto(new Uint8Array(), { profile: 'spanish' })).rejects.toThrow(
      /MP3 input is empty/
    );
    const profile = { wpm: 20, profile: 'missing' as MorseProfileId } as MorseAudioDecodeOptions;
    const autoProfile = { profile: 'missing' as MorseProfileId } as MorseAutoDecodeOptions;
    await expect(decodeMp3Morse(new Uint8Array(), profile)).rejects.toThrow(/Unknown Morse profile/);
    await expect(decodeMp3Auto(new Uint8Array(), autoProfile)).rejects.toThrow(/Unknown Morse profile/);
    expect((await decodeMp3Morse(read('short-e.mp3'), { wpm: 15, profile: 'spanish' })).text).toBe('E');
  });
  it('accepts ID3v1 and rejects unsupported APEv2 trailers', async () => {
    const bytes = read('short-e.mp3');
    const tagged = new Uint8Array(bytes.length + 128); tagged.set(bytes); tagged.set([84, 65, 71], bytes.length);
    expect((await decodeMp3Morse(tagged, { wpm: 15 })).text).toBe('E');
    const ape = new Uint8Array(bytes.length + 32); ape.set(bytes); ape.set(new TextEncoder().encode('APETAGEX'), bytes.length);
    await expect(decodeMp3(ape)).rejects.toThrow(RangeError);
  });

  it('decodes independently encoded LAME VBR audio', async () => {
    const result = await decodeMp3Morse(read('hello-lame-vbr.mp3'), { wpm: 20 });
    expect(result.text).toBe('HELLO WORLD');
    expect(result.integrity).toBe('declared-length-verified');
  });

  it('decodes audio following an ID3v2.4 tag with a footer', async () => {
    const input = read('short-e.mp3');
    const start = input[0] === 0x49 && input[1] === 0x44 && input[2] === 0x33
      ? 10 + input[6]! * 0x200000 + input[7]! * 0x4000 + input[8]! * 0x80 + input[9]! + ((input[5]! & 0x10) ? 10 : 0) : 0;
    // One TIT2 text frame, without padding; footer mirrors the header.
    const header = Uint8Array.of(0x49,0x44,0x33,4,0,0x10,0,0,0,12);
    const frame = Uint8Array.of(0x54,0x49,0x54,0x32,0,0,0,2,0,0,0,0x45);
    const footer = Uint8Array.of(0x33,0x44,0x49,4,0,0x10,0,0,0,12);
    const tagged = new Uint8Array(header.length + frame.length + footer.length + input.length - start);
    tagged.set(header); tagged.set(frame, 10); tagged.set(footer, 22); tagged.set(input.subarray(start), 32);
    expect((await decodeMp3Morse(tagged, { wpm: 15 })).text).toBe('E');
    await expect(decodeMp3(tagged.subarray(0, 29))).rejects.toThrow(RangeError);
  });

});
