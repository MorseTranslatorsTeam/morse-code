/**
 * Amateur-radio prosigns whose run-together transmission is supported by the
 * cited operating guidance. Ordinary decode() never infers prosign meaning.
 */
export interface MorseProsign {
  readonly name: string;
  readonly code: string;
  readonly meaning: string;
  readonly source: string;
  readonly sharedWith?: string;
}

const prosigns: readonly MorseProsign[] = Object.freeze([
  {
    name: 'AR',
    code: '.-.-.',
    meaning: 'End of message or transmission.',
    source: 'IARU Region 1 Ethics and Operating Procedures, 4th ed., 13.2.1',
    sharedWith: 'ITU Cross or addition'
  },
  {
    name: 'AS',
    code: '.-...',
    meaning: 'Stand by; wait.',
    source: 'IARU Region 1 Ethics and Operating Procedures, II.9.3 and II.9.9; ARRL ARES Field Resources Manual, p. 63',
    sharedWith: 'ITU Wait'
  },
  {
    name: 'BT',
    code: '-...-',
    meaning: 'Separation between parts of a message or text.',
    source: 'IARU Region 1 Ethics and Operating Procedures, 4th ed., 13.3; 3rd ed., II.9.14; ARRL ARES Field Resources Manual, p. 63',
    sharedWith: 'ITU double hyphen / "="'
  },
  {
    name: 'SK',
    code: '...-.-',
    meaning: 'End of contact or end of work.',
    source: 'IARU Region 1 Ethics and Operating Procedures, 4th ed., 13.7; ARRL ARES Field Resources Manual, p. 63',
    sharedWith: 'ITU End of work'
  },
  {
    name: 'HH',
    code: '........',
    meaning: 'Error in sending; repeat the word where the error occurred, then continue.',
    source: 'IARU Region 1 Ethics and Operating Procedures, 3rd ed., II.9.20; ARRL ARES Field Resources Manual, p. 63',
    sharedWith: 'ITU Error'
  }
]);

function normalizeName(name: string): string {
  return name.trim().toUpperCase();
}

function copy(prosign: MorseProsign): MorseProsign {
  return { ...prosign };
}

/** Return independent copies of the supported run-together prosigns. */
export function getProsigns(): MorseProsign[] {
  return prosigns.map(copy);
}

/**
 * Look up a supported run-together prosign. KN and BK are intentionally
 * excluded because their run-together usage varies and is not formally
 * standardized as a prosign.
 */
export function getProsign(name: string): MorseProsign | undefined {
  const key = normalizeName(name);
  const prosign = prosigns.find(candidate => candidate.name === key);
  return prosign === undefined ? undefined : copy(prosign);
}

/** Encode a supported run-together prosign. Unknown names throw RangeError. */
export function encodeProsign(name: string): string {
  const prosign = getProsign(name);
  if (prosign === undefined) throw new RangeError(`Unknown prosign: ${JSON.stringify(name)}`);
  return prosign.code;
}
