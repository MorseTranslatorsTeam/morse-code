import type { WavAudioData, WavParseOptions } from '../types.js';

/**
 * Parse RIFF/WAVE integer PCM. Stereo samples remain interleaved left, right.
 * Extra bytes outside the declared RIFF container are ignored. Invalid or
 * unsupported input throws TypeError or RangeError.
 */
export function parseWav(input: Uint8Array, options: WavParseOptions = {}): WavAudioData {
  if (!(input instanceof Uint8Array)) throw new TypeError('WAV input must be a Uint8Array');
  if (!options || typeof options !== 'object') throw new TypeError('WAV options must be an object');
  const maxInputBytes = options.maxInputBytes ?? 64 * 1024 * 1024;
  const maxFrames = options.maxFrames ?? 16_000_000;
  if (!Number.isSafeInteger(maxInputBytes) || maxInputBytes < 1 || !Number.isSafeInteger(maxFrames) || maxFrames < 1) throw new RangeError('WAV limits must be positive safe integers');
  if (input.byteLength > maxInputBytes) throw new RangeError('WAV input exceeds the input limit');
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  if (input.byteLength < 12) throw new RangeError('Truncated RIFF/WAVE header');
  const tag = (offset: number): string => String.fromCharCode(
    view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3)
  );
  if (tag(0) !== 'RIFF') throw new RangeError('Invalid RIFF signature');
  if (tag(8) !== 'WAVE') throw new RangeError('Invalid WAVE signature');
  const riffEnd = 8 + view.getUint32(4, true);
  if (riffEnd < 12 || riffEnd > input.byteLength) throw new RangeError('Invalid or truncated RIFF size');

  let formatOffset: number | undefined;
  let dataOffset: number | undefined;
  let dataSize = 0;
  for (let pos = 12; pos < riffEnd;) {
    if (riffEnd - pos < 8) throw new RangeError('Truncated RIFF chunk header');
    const id = tag(pos);
    const size = view.getUint32(pos + 4, true);
    const start = pos + 8;
    const next = start + size + (size % 2);
    if (next > riffEnd) throw new RangeError('Truncated RIFF chunk or padding');
    if (id === 'fmt ') {
      if (formatOffset !== undefined) throw new RangeError('Duplicate fmt chunk');
      if (size < 16) throw new RangeError('Truncated fmt chunk');
      formatOffset = start;
    } else if (id === 'data') {
      if (dataOffset !== undefined) throw new RangeError('Duplicate data chunk');
      dataOffset = start;
      dataSize = size;
    }
    pos = next;
  }
  if (formatOffset === undefined) throw new RangeError('Missing fmt chunk');
  if (dataOffset === undefined) throw new RangeError('Missing data chunk');

  const encoding = view.getUint16(formatOffset, true);
  const channels = view.getUint16(formatOffset + 2, true);
  const sampleRate = view.getUint32(formatOffset + 4, true);
  const byteRate = view.getUint32(formatOffset + 8, true);
  const blockAlign = view.getUint16(formatOffset + 12, true);
  const bitsPerSample = view.getUint16(formatOffset + 14, true);
  if (encoding !== 1) throw new RangeError(`Unsupported WAV format: ${encoding}; only integer PCM is supported`);
  if (channels !== 1 && channels !== 2) throw new RangeError('Unsupported channel count; expected mono or stereo');
  if (sampleRate === 0) throw new RangeError('Invalid sample rate');
  if (![8, 16, 24, 32].includes(bitsPerSample)) throw new RangeError('Unsupported PCM bit depth');
  const bytesPerSample = bitsPerSample / 8;
  if (blockAlign !== channels * bytesPerSample) throw new RangeError('Invalid PCM block alignment');
  if (sampleRate * blockAlign !== byteRate) throw new RangeError('Invalid PCM byte rate');
  if (dataSize % blockAlign !== 0) throw new RangeError('Incomplete PCM sample frame');

  if (dataSize / blockAlign > maxFrames) throw new RangeError('WAV input exceeds the frame limit');
  const sampleCount = dataSize / bytesPerSample;
  const samples = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    const offset = dataOffset + i * bytesPerSample;
    switch (bitsPerSample) {
      case 8: samples[i] = (view.getUint8(offset) - 128) / 128; break;
      case 16: samples[i] = view.getInt16(offset, true) / 32768; break;
      case 24: {
        const raw = view.getUint8(offset) | (view.getUint8(offset + 1) << 8) | (view.getUint8(offset + 2) << 16);
        samples[i] = ((raw << 8) >> 8) / 8388608;
        break;
      }
      case 32: samples[i] = view.getInt32(offset, true) / 2147483648; break;
    }
  }
  return { sampleRate, channels, bitsPerSample, frameCount: dataSize / blockAlign, samples };
}
