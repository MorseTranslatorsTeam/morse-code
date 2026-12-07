import { getMorseCode } from './alphabet.js';
import { normalizeText } from './normalize.js';

/** Encode text using spaces between characters and ` / ` between words.
 * Whitespace is collapsed; unsupported characters cause a RangeError.
 */
export function encode(text: string): string {
  const normalized = normalizeText(text);
  if (!normalized) return '';
  return normalized.split(' ').map(word => Array.from(word, character => {
    const code = getMorseCode(character);
    if (code === undefined) throw new RangeError(`Unsupported character: ${JSON.stringify(character)}`);
    return code;
  }).join(' ')).join(' / ');
}
