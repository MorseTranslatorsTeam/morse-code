import { decode } from './decoder.js';

/** Empty or whitespace-only input is valid and decodes to an empty string. */
export function isValidMorse(input: string): boolean {
  try {
    decode(input);
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}
