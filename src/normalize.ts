/** Collapse whitespace in plain text and remove whitespace at either end. */
export function normalizeText(input: string): string {
  return input.trim().replace(/\s+/gu, ' ');
}

/** Normalize common Morse symbols and whitespace; slash separators remain intact. */
export function normalizeMorse(input: string): string {
  return input.replace(/[·•]/gu, '.').replace(/[−–—]/gu, '-')
    .replace(/\s+/gu, ' ').trim().replace(/\s*\/\s*/gu, ' / ');
}
