import type { WavAudioData } from '../../audio/types.js';

export interface Mp3Limits {
  /** Maximum compressed bytes, defaults to 16 MiB. */
  maxInputBytes?: number;
  /** Maximum decoded frames, defaults to 4,000,000. */
  maxFrames?: number;
}
const DEFAULT_INPUT = 16 * 1024 * 1024;
const DEFAULT_FRAMES = 4_000_000;

/** Skip an optional ID3v2 tag and require an MPEG Layer III frame header. */
function requireMp3Header(input: Uint8Array): void {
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
}

/** Decode MP3 to normalized interleaved Float32 PCM; optional mpg123-decoder required. */
export interface DecoderEngine {
  ready: Promise<void>;
  decode(data: Uint8Array): Promise<import('mpg123-decoder').MPEGDecodedAudio> | import('mpg123-decoder').MPEGDecodedAudio;
  close(): Promise<void> | void;
  abort(): void;
}

export async function decodeMp3WithEngine(input: Uint8Array, limits: Mp3Limits, create: () => Promise<DecoderEngine>, yieldUi = false): Promise<WavAudioData> {
  if (!(input instanceof Uint8Array)) throw new TypeError('MP3 input must be a Uint8Array');
  if (!limits || typeof limits !== 'object') throw new TypeError('MP3 limits must be an object');
  const maxInputBytes = limits.maxInputBytes ?? DEFAULT_INPUT, maxFrames = limits.maxFrames ?? DEFAULT_FRAMES;
  if (!Number.isSafeInteger(maxInputBytes) || maxInputBytes < 1 || !Number.isSafeInteger(maxFrames) || maxFrames < 1) throw new RangeError('MP3 limits must be positive safe integers');
  if (input.length === 0 || input.length > maxInputBytes) throw new RangeError('MP3 input is empty or exceeds the input limit');
  requireMp3Header(input);
  const decoder = await create();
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
    return { sampleRate, channels: 2, frameCount, bitsPerSample: 32, samples };
  } finally {
    if (completed) { try { await decoder.close(); } catch (error) { decoder.abort(); throw error; } }
    else decoder.abort();
  }
}
