/** Internal Farnsworth profile; PARIS uses 31 character and 19 gap units. */
export interface FarnsworthProfile {
  dotDurationMs: number;
  gapUnitMs: number;
  dashDurationMs: number;
  intraCharacterGapMs: number;
  interCharacterGapMs: number;
  interWordGapMs: number;
  spacingMultiplier: number;
}

export function farnsworthTiming(wpm: number, effectiveWpm: number): FarnsworthProfile {
  if (!Number.isFinite(wpm) || wpm <= 0 || !Number.isFinite(effectiveWpm) || effectiveWpm <= 0 || effectiveWpm > wpm) {
    throw new RangeError('Effective WPM must be finite, positive, and no greater than character WPM');
  }
  const dotDurationMs = 1200 / wpm;
  if (!Number.isFinite(dotDurationMs) || dotDurationMs <= 0) throw new RangeError('Character WPM produces an invalid unit duration');
  if (effectiveWpm === wpm) return { dotDurationMs, gapUnitMs: dotDurationMs, dashDurationMs: 3 * dotDurationMs, intraCharacterGapMs: dotDurationMs, interCharacterGapMs: 3 * dotDurationMs, interWordGapMs: 7 * dotDurationMs, spacingMultiplier: 1 };
  const spacingMultiplier = (50 * (wpm / effectiveWpm) - 31) / 19;
  const gapUnitMs = dotDurationMs * spacingMultiplier;
  if (!Number.isFinite(spacingMultiplier) || !Number.isFinite(gapUnitMs) || gapUnitMs <= 0 || !Number.isFinite(7 * gapUnitMs) || !Number.isFinite(3 * dotDurationMs)) {
    throw new RangeError('Farnsworth spacing exceeds the supported numeric range');
  }
  return { dotDurationMs, gapUnitMs, dashDurationMs: 3 * dotDurationMs, intraCharacterGapMs: dotDurationMs, interCharacterGapMs: 3 * gapUnitMs, interWordGapMs: 7 * gapUnitMs, spacingMultiplier };
}

export function resolveTiming(wpm: number, effectiveWpm?: number, timingMode?: 'standard' | 'farnsworth'): FarnsworthProfile {
  if (timingMode !== undefined && timingMode !== 'standard' && timingMode !== 'farnsworth') throw new RangeError('Invalid timing mode');
  if (timingMode === 'farnsworth' && effectiveWpm === undefined) throw new RangeError('Farnsworth timing requires effectiveWpm');
  if (timingMode === 'standard' && effectiveWpm !== undefined && effectiveWpm !== wpm) throw new RangeError('Standard timing requires equal WPM values');
  return farnsworthTiming(wpm, effectiveWpm === undefined ? wpm : effectiveWpm);
}
