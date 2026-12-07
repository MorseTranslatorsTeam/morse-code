import { fft } from './fft.js';
import type { MorseFrequencyCandidate, MorseFrequencyOptions, MorseFrequencyResult, WavAudioData } from '../types.js';

const MAX_WINDOW_FRAMES = 65536;
const MIN_AC_RMS = 1e-8;
const SHORT_WINDOW_SECONDS = 0.04;
const MIN_SHORT_TONE_FIT = 0.98;
const MIN_SHORT_TWO_TONE_FIT = 0.995;
const MAX_ACTIVE_REGIONS = 8192;

type ActiveRegion = { start: number; end: number };

/** Locate active blocks separately from surrounding silence, bounded per FFT window. */
function findShortRegions(audio: WavAudioData, windowFrames: number): ActiveRegion[] | null | undefined {
  const { sampleRate, channels, frameCount, samples } = audio;
  const blockFrames = Math.max(1, Math.round(sampleRate * 0.0005));
  const regions: ActiveRegion[] = [];
  for (let windowStart = 0; windowStart < frameCount; windowStart += windowFrames) {
    const count = Math.min(windowFrames, frameCount - windowStart);
    const means = new Float64Array(channels);
    for (let i = 0; i < count; i++) for (let c = 0; c < channels; c++) means[c] = means[c]! + samples[(windowStart + i) * channels + c]! / count;
    const powers = new Float64Array(Math.ceil(count / blockFrames));
    let peak = 0;
    for (let block = 0; block < powers.length; block++) {
      const first = block * blockFrames, last = Math.min(count, first + blockFrames);
      let power = 0;
      for (let i = first; i < last; i++) for (let c = 0; c < channels; c++) {
        const x = samples[(windowStart + i) * channels + c]! - means[c]!;
        power += x * x;
      }
      powers[block] = power / ((last - first) * channels);
      peak = Math.max(peak, powers[block]!);
    }
    if (peak <= MIN_AC_RMS * MIN_AC_RMS) continue;
    const threshold = peak * 0.0025;
    for (let block = 0; block < powers.length;) {
      if (powers[block]! < threshold) { block++; continue; }
      const first = block;
      while (block < powers.length && powers[block]! >= threshold) block++;
      let start = windowStart + first * blockFrames;
      let end = windowStart + Math.min(count, block * blockFrames);
      const active = (frame: number) => {
        let power = 0;
        for (let c = 0; c < channels; c++) { const x = samples[frame * channels + c]! - means[c]!; power += x * x; }
        return power / channels >= threshold;
      };
      while (start < end - 1 && !active(start)) start++;
      while (end > start + 1 && !active(end - 1)) end--;
      const previous = regions.at(-1);
      if (previous && start <= previous.end + 1) previous.end = end;
      else regions.push({ start, end });
      if (regions.at(-1)!.end - regions.at(-1)!.start > MAX_WINDOW_FRAMES ||
          (regions.at(-1)!.end - regions.at(-1)!.start) / sampleRate > SHORT_WINDOW_SECONDS) return null;
      if (regions.length > MAX_ACTIVE_REGIONS) return undefined;
    }
  }
  return regions;
}

/** Fraction of AC energy explained by a fitted sinusoid, across channels and windows. */
function toneFit(audio: WavAudioData, frequency: number, windowFrames: number, minimumFrames: number): number {
  const { sampleRate, channels, frameCount, samples } = audio;
  let total = 0, explained = 0;
  for (let start = 0; start < frameCount; start += windowFrames) {
    const count = Math.min(windowFrames, frameCount - start);
    if (count < minimumFrames) continue;
    // Ignore up to 5 ms at each edge when enough samples remain. This keeps
    // generator fade envelopes from hiding an otherwise clean short tone.
    const trim = count / sampleRate > 0.01 ? Math.min(Math.round(sampleRate * 0.005), Math.floor((count - 16) / 2)) : 0;
    const fitCount = count - 2 * trim;
    for (let channel = 0; channel < channels; channel++) {
      let meanX = 0, meanSin = 0, meanCos = 0;
      for (let i = 0; i < fitCount; i++) {
        const angle = 2 * Math.PI * frequency / sampleRate * i;
        meanX += samples[(start + trim + i) * channels + channel]!;
        meanSin += Math.sin(angle); meanCos += Math.cos(angle);
      }
      meanX /= fitCount; meanSin /= fitCount; meanCos /= fitCount;
      let energy = 0, ss = 0, cc = 0, sc = 0, xs = 0, xc = 0;
      for (let i = 0; i < fitCount; i++) {
        const angle = 2 * Math.PI * frequency / sampleRate * i;
        const x = samples[(start + trim + i) * channels + channel]! - meanX;
        const s = Math.sin(angle) - meanSin, c = Math.cos(angle) - meanCos;
        energy += x * x; ss += s * s; cc += c * c; sc += s * c; xs += x * s; xc += x * c;
      }
      const determinant = ss * cc - sc * sc;
      let fitted = 0;
      if (determinant > 16 * Number.EPSILON * ss * cc) {
        fitted = (cc * xs * xs - 2 * sc * xs * xc + ss * xc * xc) / determinant;
      } else if (ss > cc && ss > 0) fitted = xs * xs / ss;
      else if (cc > 0) fitted = xc * xc / cc;
      total += energy;
      explained += Math.max(0, Math.min(energy, fitted));
    }
  }
  return total > 0 ? explained / total : 0;
}

/** Two-sinusoid least-squares fit for resolving strong short-window competitors. */
function twoToneFit(audio: WavAudioData, frequencies: readonly number[], windowFrames: number, minimumFrames: number): number {
  const { sampleRate, channels, frameCount, samples } = audio;
  let total = 0, explained = 0;
  for (let start = 0; start < frameCount; start += windowFrames) {
    const count = Math.min(windowFrames, frameCount - start);
    if (count < minimumFrames) continue;
    const trim = count / sampleRate > 0.01 ? Math.min(Math.round(sampleRate * 0.005), Math.floor((count - 16) / 2)) : 0;
    const n = count - 2 * trim;
    for (let channel = 0; channel < channels; channel++) {
      const means = [0, 0, 0, 0, 0];
      for (let i = 0; i < n; i++) {
        const a = 2 * Math.PI * frequencies[0]! / sampleRate * i;
        const b = 2 * Math.PI * frequencies[1]! / sampleRate * i;
        const values = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), samples[(start + trim + i) * channels + channel]!];
        for (let j = 0; j < 5; j++) means[j] = means[j]! + values[j]! / n;
      }
      const matrix = Array.from({ length: 4 }, () => new Float64Array(5));
      let energy = 0;
      for (let i = 0; i < n; i++) {
        const a = 2 * Math.PI * frequencies[0]! / sampleRate * i;
        const b = 2 * Math.PI * frequencies[1]! / sampleRate * i;
        const basis = [Math.sin(a) - means[0]!, Math.cos(a) - means[1]!, Math.sin(b) - means[2]!, Math.cos(b) - means[3]!];
        const x = samples[(start + trim + i) * channels + channel]! - means[4]!;
        energy += x * x;
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 4; col++) matrix[row]![col] = matrix[row]![col]! + basis[row]! * basis[col]!;
          matrix[row]![4] = matrix[row]![4]! + basis[row]! * x;
        }
      }
      const rhs = matrix.map(row => row[4]!);
      let invertible = true;
      for (let col = 0; col < 4; col++) {
        let pivot = col;
        for (let row = col + 1; row < 4; row++) if (Math.abs(matrix[row]![col]!) > Math.abs(matrix[pivot]![col]!)) pivot = row;
        if (Math.abs(matrix[pivot]![col]!) < n * 1e-12) { invertible = false; break; }
        [matrix[col], matrix[pivot]] = [matrix[pivot]!, matrix[col]!];
        const divisor = matrix[col]![col]!;
        for (let j = col; j <= 4; j++) matrix[col]![j] = matrix[col]![j]! / divisor;
        for (let row = 0; row < 4; row++) if (row !== col) {
          const factor = matrix[row]![col]!;
          for (let j = col; j <= 4; j++) matrix[row]![j] = matrix[row]![j]! - factor * matrix[col]![j]!;
        }
      }
      const fitted = invertible ? rhs.reduce((sum, value, i) => sum + value * matrix[i]![4]!, 0) : 0;
      total += energy;
      explained += Math.max(0, Math.min(energy, fitted));
    }
  }
  return total > 0 ? explained / total : 0;
}

/** Estimate prominent spectral tones, not Morse authenticity or a calibrated confidence. */
export function estimateMorseFrequency(audio: WavAudioData, options: MorseFrequencyOptions = {}): MorseFrequencyResult {
  return estimateFrequency(audio, options, true);
}

function estimateFrequency(audio: WavAudioData, options: MorseFrequencyOptions, locateBursts: boolean): MorseFrequencyResult {
  if (!audio || typeof audio !== 'object') throw new TypeError('Audio must be a WavAudioData object');
  if (!options || typeof options !== 'object') throw new TypeError('Frequency options must be an object');
  const { sampleRate, channels, frameCount, samples } = audio;
  if (!Number.isSafeInteger(sampleRate) || sampleRate <= 0) throw new RangeError('Sample rate must be a positive safe integer');
  if (channels !== 1 && channels !== 2) throw new RangeError('Channels must be 1 or 2');
  if (!Number.isSafeInteger(frameCount) || frameCount < 0) throw new RangeError('Frame count must be a nonnegative safe integer');
  if (!(samples instanceof Float32Array)) throw new TypeError('Samples must be a Float32Array');
  if (!Number.isSafeInteger(frameCount * channels) || samples.length !== frameCount * channels) throw new RangeError('Invalid sample length');
  for (const sample of samples) if (!Number.isFinite(sample) || sample < -1 || sample > 1) throw new RangeError('Samples must be finite and between -1 and 1');

  const minFrequency = options.minFrequency === undefined ? 200 : options.minFrequency;
  const maxFrequency = options.maxFrequency === undefined ? Math.min(2000, sampleRate * 0.475) : options.maxFrequency;
  const windowMs = options.windowMs === undefined ? 80 : options.windowMs;
  if (!Number.isFinite(minFrequency) || minFrequency <= 0 || !Number.isFinite(maxFrequency) || maxFrequency <= 0 ||
      minFrequency >= maxFrequency || maxFrequency > sampleRate / 2) throw new RangeError('Invalid frequency search bounds for sample rate');
  if (!Number.isFinite(windowMs) || windowMs <= 0) throw new RangeError('Window duration must be finite and positive');
  const windowFrames = Math.round(windowMs / 1000 * sampleRate);
  if (!Number.isSafeInteger(windowFrames) || windowFrames < 16 || windowFrames > MAX_WINDOW_FRAMES) {
    throw new RangeError('Analysis window must contain 16 to 65536 frames');
  }
  if (locateBursts && frameCount > sampleRate * SHORT_WINDOW_SECONDS) {
    const regions = findShortRegions(audio, windowFrames);
    if (regions === undefined) return { status: 'no-match' };
    if (regions && regions.length > 0) {
      const minimum = Math.max(16, Math.ceil(2 * sampleRate / minFrequency));
      const combined: Array<{ frequencyHz: number; weight: number; resolution: number }> = [];
      for (const region of regions) {
        const missing = minimum - (region.end - region.start);
        if (missing > 2) continue;
        // A zero crossing at a burst edge may be excluded by the envelope.
        // Try at most two adjacent samples on either side; the tonal fit still
        // decides whether the extended region contains usable evidence.
        const extensions = missing > 0
          ? [{ start: Math.max(0, region.start - missing), end: region.end },
            { start: region.start, end: Math.min(frameCount, region.end + missing) }]
          : [region];
        let selected: { slice: Float32Array; count: number; result: Extract<MorseFrequencyResult, { status: 'estimated' | 'ambiguous' }> } | undefined;
        for (const extension of extensions) {
          const count = extension.end - extension.start;
          if (count < minimum) continue;
          const slice = samples.subarray(extension.start * channels, extension.end * channels);
          const part: WavAudioData = { ...audio, frameCount: count, samples: slice };
          const result = estimateFrequency(part, { minFrequency, maxFrequency, windowMs: count / sampleRate * 1000 }, false);
          if (result.status === 'estimated' || result.status === 'ambiguous') { selected = { slice, count, result }; break; }
        }
        if (!selected) continue;
        const { slice, count, result } = selected;
        let weight = 0;
        for (let channel = 0; channel < channels; channel++) {
          let mean = 0;
          for (let i = 0; i < count; i++) mean += slice[i * channels + channel]! / count;
          for (let i = 0; i < count; i++) {
            const value = slice[i * channels + channel]! - mean;
            weight += value * value;
          }
        }
        const resolution = sampleRate / count / 2;
        for (const candidate of result.candidates) {
          const candidateWeight = weight * candidate.relativePower;
          const existing = combined.find(item => Math.abs(item.frequencyHz - candidate.frequencyHz) <= Math.max(item.resolution, resolution));
          if (existing) {
            const sum = existing.weight + candidateWeight;
            existing.frequencyHz += (candidate.frequencyHz - existing.frequencyHz) * candidateWeight / sum;
            existing.weight = sum;
            existing.resolution = Math.max(existing.resolution, resolution);
          } else combined.push({ frequencyHz: candidate.frequencyHz, weight: candidateWeight, resolution });
        }
      }
      combined.sort((a, b) => b.weight - a.weight || a.frequencyHz - b.frequencyHz);
      if (!combined.length) return { status: 'no-match' };
      const candidates = combined.filter(c => c.weight >= combined[0]!.weight * 0.1)
        .map(c => ({ frequencyHz: c.frequencyHz, relativePower: c.weight / combined[0]!.weight }));
      return candidates.filter(c => c.relativePower >= 0.5).length > 1
        ? { status: 'ambiguous', candidates }
        : { status: 'estimated', frequencyHz: candidates[0]!.frequencyHz, candidates };
    }
  }
  let fftSize = 1;
  while (fftSize < windowFrames * 4) fftSize *= 2;
  const power = new Float64Array(fftSize / 2 + 1);
  const real = new Float64Array(fftSize), imag = new Float64Array(fftSize);
  const minimumFrames = Math.max(16, Math.ceil(2 * sampleRate / minFrequency));
  let hasAc = false, windows = 0, longestWindow = 0;
  for (let start = 0; start < frameCount; start += windowFrames) {
    const count = Math.min(windowFrames, frameCount - start);
    if (count < 2) continue;
    for (let channel = 0; channel < channels; channel++) {
      let mean = 0;
      for (let i = 0; i < count; i++) mean += samples[(start + i) * channels + channel]!;
      mean /= count;
      let energy = 0;
      for (let i = 0; i < count; i++) { const x = samples[(start + i) * channels + channel]! - mean; energy += x * x; }
      if (Math.sqrt(energy / count) > MIN_AC_RMS) hasAc = true;
      if (count < minimumFrames) continue;
      longestWindow = Math.max(longestWindow, count);
      real.fill(0); imag.fill(0);
      let sumWindow = 0;
      for (let i = 0; i < count; i++) {
        const weight = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (count - 1));
        sumWindow += weight;
        real[i] = (samples[(start + i) * channels + channel]! - mean) * weight;
      }
      fft(real, imag);
      const scale = (count / windowFrames) / (sumWindow * sumWindow);
      for (let bin = 1; bin < power.length; bin++) power[bin] = power[bin]! + (real[bin]! ** 2 + imag[bin]! ** 2) * scale;
      windows++;
    }
  }
  if (!hasAc) return { status: 'no-signal' };
  if (!windows) return { status: 'no-match' };
  let globalPeak = 0, totalPower = 0;
  for (let i = 1; i < power.length; i++) { globalPeak = Math.max(globalPeak, power[i]!); totalPower += power[i]!; }
  if (globalPeak <= 0 || !Number.isFinite(globalPeak)) return { status: 'no-match' };
  // Reject spectra without enough concentration to support a tonal peak.
  if (globalPeak / totalPower < 0.015) return { status: 'no-match' };

  const peaks: Array<{ frequencyHz: number; power: number }> = [];
  const boundaryAllowance = 0.001 * sampleRate / windowFrames;
  for (let bin = 1; bin < power.length; bin++) {
    const center = power[bin]!;
    const isNyquist = bin === power.length - 1;
    if (center < power[bin - 1]! || (!isNyquist && center <= power[bin + 1]!) || center < globalPeak * 0.01) continue;
    const left = Math.log(Math.max(power[bin - 1]!, Number.MIN_VALUE));
    const mid = Math.log(center), right = isNyquist ? mid : Math.log(Math.max(power[bin + 1]!, Number.MIN_VALUE));
    const curvature = left - 2 * mid + right;
    const offset = isNyquist || curvature === 0 ? 0 : Math.max(-0.5, Math.min(0.5, 0.5 * (left - right) / curvature));
    const measured = (bin + offset) * sampleRate / fftSize;
    if (measured < minFrequency - boundaryAllowance || measured > maxFrequency + boundaryAllowance) continue;
    const frequencyHz = Math.max(minFrequency, Math.min(maxFrequency, measured));
    peaks.push({ frequencyHz, power: center });
  }
  peaks.sort((a, b) => b.power - a.power || a.frequencyHz - b.frequencyHz);
  if (!peaks.length) return { status: 'no-match' };
  const strongest = peaks[0]!;
  const separationHz = 2 * sampleRate / windowFrames;
  const candidates: MorseFrequencyCandidate[] = [];
  for (const peak of peaks) {
    const relativePower = peak.power / strongest.power;
    if (relativePower < 0.1) break;
    if (candidates.some(c => Math.abs(c.frequencyHz - peak.frequencyHz) < separationHz)) continue;
    // Suppress weaker harmonics of an already stronger fundamental, not equal-strength competing tones.
    if (relativePower < 0.25 && candidates.some(c => {
      const harmonic = Math.round(peak.frequencyHz / c.frequencyHz);
      return harmonic >= 2 && harmonic <= 5 && Math.abs(peak.frequencyHz - harmonic * c.frequencyHz) < separationHz;
    })) continue;
    candidates.push({ frequencyHz: peak.frequencyHz, relativePower });
  }
  // Zero padding correlates adjacent FFT bins and can make broadband noise look
  // concentrated in very short recordings. Require a strong fit in the original
  // time-domain samples, without treating the fit as a probability.
  if (longestWindow / sampleRate <= SHORT_WINDOW_SECONDS) {
    const hasSingleTone = candidates.slice(0, 2).some(c => toneFit(audio, c.frequencyHz, windowFrames, minimumFrames) >= MIN_SHORT_TONE_FIT);
    const hasTwoTones = !hasSingleTone && candidates.length >= 2 && candidates[1]!.relativePower >= 0.5 &&
      twoToneFit(audio, [candidates[0]!.frequencyHz, candidates[1]!.frequencyHz], windowFrames, minimumFrames) >= MIN_SHORT_TWO_TONE_FIT;
    if (!hasSingleTone && !hasTwoTones) return { status: 'no-match' };
  }
  return candidates.filter(c => c.relativePower >= 0.5).length > 1
    ? { status: 'ambiguous', candidates }
    : { status: 'estimated', frequencyHz: candidates[0]!.frequencyHz, candidates };
}
