import type { MorseNoiseFilterOptions, WavAudioData } from '../types.js';
import { fft } from '../frequency/fft.js';

// Direct convolution avoids FFT setup overhead for small workloads.
const DIRECT_WORK_LIMIT = 1_000_000;


/** Offline, centered windowed-sinc band-pass filter. */
export function filterMorseAudio(audio: WavAudioData, options: MorseNoiseFilterOptions): WavAudioData {
  if (!audio || typeof audio !== 'object') throw new TypeError('Audio must be a WavAudioData object');
  if (!options || typeof options !== 'object') throw new TypeError('Filter options must be an object');
  const { sampleRate, channels, frameCount, samples } = audio;
  if (!Number.isSafeInteger(sampleRate) || sampleRate <= 0) throw new RangeError('Invalid sample rate');
  if (channels !== 1 && channels !== 2) throw new RangeError('Channels must be 1 or 2');
  if (!Number.isSafeInteger(frameCount) || frameCount < 0 || !Number.isSafeInteger(frameCount * channels)) throw new RangeError('Invalid frame count');
  if (![8, 16, 24, 32].includes(audio.bitsPerSample)) throw new RangeError('Bits per sample must be 8, 16, 24, or 32');
  if (!(samples instanceof Float32Array)) throw new TypeError('Samples must be a Float32Array');
  if (samples.length !== frameCount * channels) throw new RangeError('Invalid sample length');
  for (const sample of samples) if (!Number.isFinite(sample) || sample < -1 || sample > 1) throw new RangeError('Samples must be finite and between -1 and 1');
  const center = options.centerFrequencyHz;
  const bandwidth = options.bandwidthHz ?? Math.max(80, center * 0.2);
  const order = options.order ?? 4;
  if (!Number.isFinite(center) || !Number.isFinite(bandwidth) || bandwidth <= 0 || center - bandwidth / 2 <= 0 || center + bandwidth / 2 >= sampleRate / 2) throw new RangeError('Passband must lie strictly between DC and Nyquist');
  if (!Number.isInteger(order) || order < 2 || order > 8) throw new RangeError('Order must be an integer between 2 and 8');
  // An order unit corresponds to one bandwidth period of total impulse length.
  const half = Math.ceil(order * sampleRate / bandwidth / 2);
  if (!Number.isSafeInteger(half) || half > 2048) throw new RangeError('Filter would require more than 4097 taps');
  const taps = new Float64Array(half * 2 + 1);
  const low = (center - bandwidth / 2) / sampleRate;
  const high = (center + bandwidth / 2) / sampleRate;
  let gain = 0;
  for (let k = -half; k <= half; k++) {
    const ideal = k === 0 ? 2 * (high - low) : (Math.sin(2 * Math.PI * high * k) - Math.sin(2 * Math.PI * low * k)) / (Math.PI * k);
    const window = 0.42 + 0.5 * Math.cos(Math.PI * k / half) + 0.08 * Math.cos(2 * Math.PI * k / half);
    const value = ideal * window;
    taps[k + half] = value;
    gain += value * Math.cos(2 * Math.PI * center * k / sampleRate);
  }
  if (!Number.isFinite(gain) || Math.abs(gain) < 1e-12) throw new RangeError('Invalid filter gain');
  for (let i = 0; i < taps.length; i++) taps[i] = taps[i]! / gain;
  const output = new Float32Array(samples.length);
  if (frameCount * taps.length > DIRECT_WORK_LIMIT) {
    fftFilter(samples, output, channels, frameCount, taps, half);
    return { ...audio, samples: output };
  }
  for (let frame = 0; frame < frameCount; frame++) {
    const first = Math.max(-half, -frame);
    const last = Math.min(half, frameCount - frame - 1);
    for (let channel = 0; channel < channels; channel++) {
      let sum = 0;
      for (let k = first; k <= last; k++) sum += samples[(frame + k) * channels + channel]! * taps[k + half]!;
      // Downstream PCM analyzers require normalized samples.
      output[frame * channels + channel] = Math.max(-1, Math.min(1, sum));
    }
  }
  return { ...audio, samples: output };
}

/** Overlap-save: discard contaminated prefix; output indices include FIR delay compensation. */
function fftFilter(samples: Float32Array, output: Float32Array, channels: number, frames: number, taps: Float64Array, half: number): void {
  let size = 2;
  while (size < taps.length * 2) size *= 2;
  const hop = size - taps.length + 1;
  const filterReal = new Float64Array(size), filterImag = new Float64Array(size);
  filterReal.set(taps);
  fft(filterReal, filterImag);
  const real = new Float64Array(size), imag = new Float64Array(size);
  for (let channel = 0; channel < channels; channel++) {
    for (let first = 0; first < frames; first += hop) {
      real.fill(0); imag.fill(0);
      const sourceStart = first + half - (taps.length - 1);
      const lo = Math.max(0, -sourceStart), hi = Math.min(size, frames - sourceStart);
      for (let i = lo; i < hi; i++) real[i] = samples[(sourceStart + i) * channels + channel]!;
      fft(real, imag);
      for (let i = 0; i < size; i++) {
        const a = real[i]!, b = imag[i]!, c = filterReal[i]!, d = filterImag[i]!;
        real[i] = a * c - b * d;
        imag[i] = -(a * d + b * c);
      }
      // Inverse FFT via conjugation, reusing the forward radix-2 implementation.
      fft(real, imag);
      const count = Math.min(hop, frames - first);
      for (let i = 0; i < count; i++) {
        const value = real[taps.length - 1 + i]! / size;
        output[(first + i) * channels + channel] = Math.max(-1, Math.min(1, value));
      }
    }
  }
}
