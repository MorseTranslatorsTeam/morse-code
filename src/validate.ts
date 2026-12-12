import { decode } from './decoder.js';
import { resolveProfile, type MorseProfileOptions } from './profiles.js';

/** Empty or whitespace-only input is valid and decodes to an empty string. */
export function isValidMorse(input: string, options: MorseProfileOptions = {}): boolean {
  resolveProfile(options.profile);
  try {
    decode(input, options);
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}
