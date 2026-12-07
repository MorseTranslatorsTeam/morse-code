import { getCharacter } from './alphabet.js';
import { normalizeMorse } from './normalize.js';

/**
 * Decode Morse text. Individual character codes must be separated by spaces;
 * character boundaries in a continuous signal cannot be inferred.
 * Output letters are uppercase. `/` separates words, and common alternative
 * dot and dash symbols are accepted. Malformed separators and unsupported
 * codes cause a RangeError.
 */
export function decode(morse: string): string {
  const normalized = normalizeMorse(morse);
  if (!normalized) return '';
  const words = normalized.split(' / ');
  if (words.some(word => !word)) throw new RangeError('Malformed Morse word separator');
  return words.map(word => word.split(' ').map(code => {
    const character = getCharacter(code);
    if (character === undefined) throw new RangeError(`Invalid Morse code: ${JSON.stringify(code)}`);
    return character;
  }).join('')).join(' ');
}
