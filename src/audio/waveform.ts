/** Render one tone into a WAV DataView using signed 16-bit little-endian PCM. */
export function renderTone(
  view: DataView,
  start: number,
  end: number,
  sampleRate: number,
  frequency: number,
  volume: number
): void {
  const length = end - start;
  // Five milliseconds per edge, capped to prevent overlapping ramps.
  const ramp = Math.min(Math.max(1, Math.round(sampleRate * 0.005)), Math.floor((length - 1) / 2));
  for (let i = 0; i < length; i++) {
    const envelope = Math.min(1, i / ramp, (length - 1 - i) / ramp);
    const sample = Math.round(Math.sin(2 * Math.PI * (frequency / sampleRate) * i) * volume * envelope * 32767);
    view.setInt16(44 + (start + i) * 2, sample, true);
  }
}
