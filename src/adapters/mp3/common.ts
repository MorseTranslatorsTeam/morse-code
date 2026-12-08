import type { WavAudioData } from '../../audio/types.js';

export interface Mp3Limits {
  /** Maximum compressed bytes, defaults to 16 MiB. */
  maxInputBytes?: number;
  /** Maximum decoded frames, defaults to 4,000,000. */
  maxFrames?: number;
  /** Maximum concurrent decodes per adapter module, defaults to 2. */
  maxConcurrent?: number;
}
const DEFAULT_INPUT = 16 * 1024 * 1024;
const DEFAULT_FRAMES = 4_000_000;

/** Skip an optional ID3v2 tag and require an MPEG Layer III frame header. */
function requireMp3Header(input: Uint8Array): number {
  let start = 0;
  if (input.length >= 3 && input[0] === 0x49 && input[1] === 0x44 && input[2] === 0x33) {
    if (input.length < 10 || (input[6]! | input[7]! | input[8]! | input[9]!) & 0x80) throw new RangeError('Invalid ID3 header');
    const size = input[6]! * 0x200000 + input[7]! * 0x4000 + input[8]! * 0x80 + input[9]!;
    start = 10 + size + ((input[5]! & 0x10) ? 10 : 0);
    if (start > input.length) throw new RangeError('Truncated ID3 tag');
  }
  // Do not scan arbitrary files for MPEG-looking byte patterns.
  if (start + 4 > input.length) throw new RangeError('Missing MP3 frame');
  const a = input[start]!, b = input[start + 1]!, c = input[start + 2]!;
  if (a !== 0xff || (b & 0xe0) !== 0xe0 || (b & 0x18) === 0x08 || (b & 0x06) !== 0x02 ||
      (c & 0xf0) === 0 || (c & 0xf0) === 0xf0 || (c & 0x0c) === 0x0c) throw new RangeError('Input is not a supported MP3 stream');
  return start;
}

/** Validate MPEG frame boundaries and any Xing/Info declared frame count.
 * A matching count establishes consistency with metadata, not authenticity.
 */
function inspectFrames(input: Uint8Array, start: number): 'declared-length-verified' | 'unverifiable' {
  let pos = start, count = 0, declared: number | undefined;
  const v = new DataView(input.buffer, input.byteOffset, input.byteLength);
  while (pos < input.length) {
    // ID3v1 is a common optional trailer, not MPEG audio.
    if (input.length - pos === 128 && input[pos] === 0x54 && input[pos + 1] === 0x41 && input[pos + 2] === 0x47) break;
    if (input.length - pos < 4) throw new RangeError('Truncated MP3 frame header');
    const a = input[pos]!, b = input[pos + 1]!, c = input[pos + 2]!, d = input[pos + 3]!;
    const version = (b >> 3) & 3, layer = (b >> 1) & 3, bitrateIndex = c >> 4, rateIndex = (c >> 2) & 3;
    if (a !== 255 || (b & 0xe0) !== 0xe0 || version === 1 || layer !== 1 || bitrateIndex === 0 || bitrateIndex === 15 || rateIndex === 3)
      throw new RangeError('Invalid MP3 frame header or unsupported trailer');
    const rates = [44100, 48000, 32000];
    const rate = rates[rateIndex]! / (version === 3 ? 1 : version === 2 ? 2 : 4);
    const bitrates = version === 3 ? [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320] : [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
    const size = Math.floor((version === 3 ? 144000 : 72000) * bitrates[bitrateIndex]! / rate) + ((c >> 1) & 1);
    if (size < 4 || pos + size > input.length) throw new RangeError('Truncated MP3 frame');
    if (count === 0) {
      const mono = (d >> 6) === 3;
      const offset = pos + 4 + ((b & 1) === 0 ? 2 : 0) + (version === 3 ? (mono ? 17 : 32) : (mono ? 9 : 17));
      if (offset + 8 <= pos + size) {
        const tag = String.fromCharCode(...input.subarray(offset, offset + 4));
        if (tag === 'Xing' || tag === 'Info') {
          const flags = v.getUint32(offset + 4);
          if (flags & 1) {
            if (offset + 12 > pos + size) throw new RangeError('Truncated Xing frame count');
            declared = v.getUint32(offset + 8);
          }
        }
      }
    }
    count++; pos += size;
  }
  // Xing/Info's count excludes its own metadata frame.
  if (declared !== undefined && declared !== count - 1) throw new RangeError('MP3 frame count does not match declared length');
  return declared === undefined ? 'unverifiable' : 'declared-length-verified';
}

export type Mp3Integrity = 'declared-length-verified' | 'unverifiable';
export type Mp3AudioData = WavAudioData & { integrity: Mp3Integrity };
const activeLimits = new Set<{ limit: number }>();

/** Apply the more restrictive limit when both argument locations specify one. */
export function mergeMp3Limits(options: { maxInputBytes?: number; maxFrames?: number }, limits: Mp3Limits = {}): Mp3Limits {
  if (!limits || typeof limits !== 'object') throw new TypeError('MP3 limits must be an object');
  const min = (a: number | undefined, b: number | undefined) => a === undefined ? b : b === undefined ? a : Math.min(a, b);
  return { ...limits, maxInputBytes: min(options.maxInputBytes, limits.maxInputBytes), maxFrames: min(options.maxFrames, limits.maxFrames) };
}

/** Decode MP3 to normalized interleaved Float32 PCM; optional mpg123-decoder required. */
interface DecodedAudio { channelData: Float32Array[]; samplesDecoded: number; sampleRate: number; errors: unknown[]; }
export interface DecoderEngine {
  ready: Promise<void>;
  decode(data: Uint8Array): Promise<DecodedAudio> | DecodedAudio;
  close(): Promise<void> | void;
  abort(): void;
}

export async function decodeMp3WithEngine(input: Uint8Array, limits: Mp3Limits, create: () => Promise<DecoderEngine>, yieldUi = false): Promise<Mp3AudioData> {
  if (!(input instanceof Uint8Array)) throw new TypeError('MP3 input must be a Uint8Array');
  if (!limits || typeof limits !== 'object') throw new TypeError('MP3 limits must be an object');
  const maxInputBytes = limits.maxInputBytes ?? DEFAULT_INPUT, maxFrames = limits.maxFrames ?? DEFAULT_FRAMES;
  if (!Number.isSafeInteger(maxInputBytes) || maxInputBytes < 1 || !Number.isSafeInteger(maxFrames) || maxFrames < 1) throw new RangeError('MP3 limits must be positive safe integers');
  if (input.length === 0 || input.length > maxInputBytes) throw new RangeError('MP3 input is empty or exceeds the input limit');
  const maxConcurrent = limits.maxConcurrent ?? 2;
  if (!Number.isSafeInteger(maxConcurrent) || maxConcurrent < 1) throw new RangeError('MP3 concurrency limit must be a positive safe integer');
  const integrity = inspectFrames(input, requireMp3Header(input));
  const cap = Math.min(maxConcurrent, ...Array.from(activeLimits, active => active.limit));
  if (activeLimits.size >= cap) throw new RangeError('MP3 concurrency limit exceeded');
  const reservation = { limit: maxConcurrent };
  activeLimits.add(reservation);
  let decoder: DecoderEngine;
  try { decoder = await create(); } catch (error) { activeLimits.delete(reservation); throw error; }
  let completed = false;
  const chunks: Float32Array[][] = [];
  let frameCount = 0, sampleRate = 0;
  try {
    await decoder.ready;
    // Bounded compressed chunks reduce temporary decoded allocations before the frame limit is checked.
    for (let offset = 0; offset < input.length; offset += 4096) {
      const result = await decoder.decode(input.subarray(offset, offset + 4096));
      if (result.errors.length) throw new RangeError('MP3 decoding failed');
      if (!result.samplesDecoded) continue;
      if (result.channelData.length !== 2 || result.channelData.some(channel => channel.length !== result.samplesDecoded) || !Number.isSafeInteger(result.sampleRate) || result.sampleRate <= 0) throw new RangeError('Invalid decoded MP3 format');
      if (sampleRate && sampleRate !== result.sampleRate) throw new RangeError('MP3 sample rate changes are not supported');
      sampleRate = result.sampleRate;
      frameCount += result.samplesDecoded;
      if (!Number.isSafeInteger(frameCount) || frameCount > maxFrames) throw new RangeError('Decoded MP3 exceeds the frame limit');
      chunks.push(result.channelData);
    }
    if (!frameCount) throw new RangeError('Input contains no decodable MPEG audio');
    const samples = new Float32Array(frameCount * 2);
    let pos = 0;
    for (const [left, right] of chunks) {
      if (!left || !right || left.length !== right.length) throw new RangeError('Invalid decoded MP3 samples');
      for (let i = 0; i < left.length; i++) {
        const l = left[i]!, r = right[i]!;
        if (!Number.isFinite(l) || !Number.isFinite(r)) throw new RangeError('Invalid decoded MP3 samples');
        samples[pos++] = Math.max(-1, Math.min(1, l));
        samples[pos++] = Math.max(-1, Math.min(1, r));
        if (yieldUi && pos % 131072 === 0) await new Promise<void>(resolve => setTimeout(resolve, 0));
      }
    }
    completed = true;
    return { sampleRate, channels: 2, frameCount, bitsPerSample: 32, samples, integrity };
  } finally {
    try {
      if (completed) { try { await decoder.close(); } catch (error) { decoder.abort(); throw error; } }
      else decoder.abort();
    } finally { activeLimits.delete(reservation); }
  }
}
