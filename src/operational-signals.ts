/**
 * ITU-R M.1677-1 operational signals. These are transmitted signals with
 * procedural meaning and are separate from ordinary character decoding.
 */
export interface MorseOperationalSignal {
  readonly name: string;
  readonly code: string;
  readonly meaning: string;
  readonly ordinaryCharacter?: string;
  readonly prosign?: string;
}

const signals: readonly MorseOperationalSignal[] = Object.freeze([
  {
    name: 'Understood',
    code: '...-.',
    meaning: 'Acknowledges that a transmission was received correctly.'
  },
  {
    name: 'Error',
    code: '........',
    meaning: 'Indicates an error; eight dots.',
    prosign: 'HH'
  },
  {
    name: 'Invitation to transmit',
    code: '-.-',
    meaning: 'Invites the other station to transmit.',
    ordinaryCharacter: 'K'
  },
  {
    name: 'Wait',
    code: '.-...',
    meaning: 'Requests the other station to wait.',
    prosign: 'AS'
  },
  {
    name: 'End of work',
    code: '...-.-',
    meaning: 'Indicates that the station has finished working.',
    prosign: 'SK'
  },
  {
    name: 'Starting signal',
    code: '-.-.-',
    meaning: 'Precedes every transmission.'
  },
  {
    name: 'Cross or addition',
    code: '.-.-.',
    meaning: 'Marks the end of a telegram or represents a cross/addition sign.',
    ordinaryCharacter: '+',
    prosign: 'AR'
  },
  {
    name: 'Double hyphen',
    code: '-...-',
    meaning: 'Separates procedural parts of a message.',
    ordinaryCharacter: '=',
    prosign: 'BT'
  }
]);

const aliases: Readonly<Record<string, string>> = Object.freeze({
  CROSS: 'CROSS OR ADDITION',
  ADDITION: 'CROSS OR ADDITION',
  'CROSS/ADDITION': 'CROSS OR ADDITION',
  'WAIT SIGNAL': 'WAIT',
  TRANSMIT: 'INVITATION TO TRANSMIT',
  'END OF TRANSMISSION': 'END OF WORK'
});

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/gu, ' ').toUpperCase();
}

function copy(signal: MorseOperationalSignal): MorseOperationalSignal {
  return { ...signal };
}

/** Return independent copies of the ITU operational-signal definitions. */
export function getOperationalSignals(): MorseOperationalSignal[] {
  return signals.map(copy);
}

/** Look up an operational signal by name, aliases included. */
export function getOperationalSignal(name: string): MorseOperationalSignal | undefined {
  const key = normalizeName(name);
  const canonicalName = aliases[key] ?? key;
  const signal = signals.find(candidate => normalizeName(candidate.name) === canonicalName);
  return signal === undefined ? undefined : copy(signal);
}

/** Encode a named ITU operational signal. Unknown names throw RangeError. */
export function encodeOperationalSignal(name: string): string {
  const signal = getOperationalSignal(name);
  if (signal === undefined) throw new RangeError(`Unknown operational signal: ${JSON.stringify(name)}`);
  return signal.code;
}
