import {
  getCodeCandidates,
  resolveProfile,
  type InternalProfile,
  type MorseProfileOptions
} from './profiles.js';
import { normalizeMorse } from './normalize.js';

/**
 * Decode Morse text. Individual character codes must be separated by spaces;
 * character boundaries in a continuous signal cannot be inferred.
 * Output letters are uppercase. `/` separates words, and common alternative
 * dot and dash symbols are accepted. Malformed separators and unsupported
 * codes cause a RangeError.
 */
export function decode(morse: string, options: MorseProfileOptions = {}): string {
  return decodeWithProfile(morse, resolveProfile(options.profile));
}

/** @internal */
export function decodeWithProfile(morse: string, profile: InternalProfile): string {
  const normalized = normalizeMorse(morse);
  if (!normalized) return '';
  const words = normalized.split(' / ');
  if (words.some(word => !word)) throw new RangeError('Malformed Morse word separator');
  return words.map(word => word.split(' ').map(code => {
    const candidates = getCodeCandidates(profile, code);
    if (candidates.length === 0) {
      throw new RangeError(`Invalid Morse code: ${JSON.stringify(code)} for profile "${profile.id}"`);
    }
    if (candidates.length > 1) {
      throw new RangeError(
        `Ambiguous Morse code: ${JSON.stringify(code)} for profile "${profile.id}"; ` +
        `candidates: ${candidates.join(', ')}`
      );
    }
    return candidates[0]!;
  }).join('')).join(' ');
}
