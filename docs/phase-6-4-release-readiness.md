# Phase 6.4 Release Readiness

## Scope

Phase 6.4 validates the Phase 6.1–6.3 work before any npm release. It does not add
language mappings, audio algorithms, or runtime dependencies. The phase includes three
narrowly scoped fixes:

- The browser MP3 example clears stale results and invalidates in-flight requests when the profile changes.
- `decodeWav()` preserves the 1.0.0 invalid-WAV `RangeError` behavior when JavaScript callers omit the required options argument.
- `npm run build` removes `dist/` first so stale generated files cannot enter a local tarball.

- Baseline: `main` at `13fc4b61a368aaec7d7c0dc3eb502352d25e4357`
- Branch: `feat/phase-6-4-release-readiness`
- Package version under test: `1.0.0` (unchanged)
- Published comparison package: `morsetranslators@1.0.0`

## Environment

| Item | Value |
| --- | --- |
| OS | macOS, arm64 |
| Node.js | `v22.20.0` |
| npm | `11.19.0` |
| Chrome | `159.0.8154.58` |
| Firefox | Not installed; not verified |
| Safari | Installed; no automated WebDriver run; not verified |
| WebKit build | Not used; no result is claimed for Safari or WebKit |
| ffmpeg / lame | Available, but no audio fixture was regenerated in this phase |

## Local validation results

Commands were run from the repository root after `npm ci`.

| Command | Actual result |
| --- | --- |
| `npm ci` | Passed; 0 vulnerabilities |
| `npm test` | 19 files passed, 672 tests passed |
| `npm run build` | Passed |
| `npm run typecheck:examples` | Passed |
| `npm run verify:package` | Passed; 78-file tarball |
| `npm run verify:compatibility` | Passed; breaking TypeScript source differences confirmed |
| `npm run browser:smoke` | Passed in Chrome 159 |
| `git diff --check` | Passed |

The CI workflow now runs `verify:compatibility` after `verify:package`. Browser smoke
testing stays a local, optional command because the CI runner does not guarantee an
installed Chrome binary.

## Tarball and clean-consumer matrix

`scripts/verify-package.mjs` installs the packed tarball into temporary consumers. It
does not import `src/` or `dist/` directly.

Verified inventory:

- `npm run build` removes `dist/` before compilation, so stale generated files cannot enter a local tarball. CI initially exposed a stale untracked `dist/audio/profile-boundary.*` pair from an earlier iteration; the build now cleans it.
- Root, `morsetranslators/mp3`, `/mp3/node`, and `/mp3/browser` declarations and runtime entries exist.
- Every published `dist/**/*.js` file has a matching `.d.ts` file.
- `README.md`, `LICENSE`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`, and `third-party/mpg123-COPYING.txt` are present.
- `tests/`, `docs/`, `src/`, `examples/`, `scripts/`, and `review-draft/` are absent.
- No `.wasm` file is bundled by this package; the optional peer supplies its own WASM.
- The package version remains `1.0.0`.

Consumer A installs only the tarball. npm does not install the optional peer
automatically. The root text/WAV API works, `import.meta.resolve()` selects the Node
MP3 entry by default and the browser entry under `--conditions=browser`, and MP3 calls
fail with `MP3 support requires the optional mpg123-decoder package`. The browser
subpath fails with `MP3 browser adapter requires Web Worker support` in Node.

Consumer B installs `mpg123-decoder@1.0.3` plus the tarball and decodes the real
`tests/fixtures/mp3/spanish-enye-128.mp3` fixture:

- `decodeMp3()` returns two channels at 44.1 kHz with `declared-length-verified` integrity.
- `decodeMp3Morse(..., { profile: 'spanish', wpm: 20 })` returns text `Ñ`, Morse `--.--`.
- `decodeMp3Auto(..., { profile: 'spanish' })` returns `status: 'decoded'` and text `Ñ`.
- Default `international` rejects the same file: manual decoding throws `RangeError`, automatic decoding returns `status: 'unsupported-morse'`.
- An unknown profile is rejected before decoding, including when the input is empty.
- `maxInputBytes` is enforced before decoding.

Both consumers pass strict TypeScript compilation with `skipLibCheck: false` under
NodeNext and Bundler resolution, including all three MP3 subpaths and narrowing of the
automatic-decode result.

## Browser integration results

`scripts/browser-smoke.mjs` starts a local static server and drives installed Chrome
through the DevTools protocol. It uses the built `dist/` output and the real Spanish
MP3 fixture.

| Check | Chrome 159 result |
| --- | --- |
| Browser MP3 manual Spanish `Ñ` | Passed: text `Ñ`, Morse `--.--` |
| Browser MP3 automatic Spanish `Ñ` | Passed: `decoded`, text `Ñ` |
| Default International manual rejection | Passed: `RangeError` for `--.--` |
| Default International automatic rejection | Passed: `unsupported-morse` |
| Profile-aware WAV generation and manual decode | Passed: `MAÑANA` |
| Profile-aware automatic WAV decode | Passed: `decoded`, `MAÑANA` |
| Default International WAV decode | Passed: `SOS`; accented `Ñ` rejected with `RangeError` |
| Unknown profile before Worker creation | Passed: `Unknown Morse profile` |
| Input limit before Worker creation | Passed: `exceeds the input limit` |
| CSP without `wasm-unsafe-eval` | Passed: reported `MP3 decoding was blocked by Content Security Policy` |
| Profile change clears stale MP3 result | Passed after the example fix below |
| Profile change during an in-flight MP3 request | Passed: the superseded result is discarded |

Firefox was not installed, so it is not verified. Safari was not driven by an automated
test, so it is not verified; no WebKit result is substituted for a real Safari result.

## Example regression fix

The browser MP3 example attached invalidation handlers only to `<input>` elements.
Changing the `<select id="profile">` did not clear the displayed result or invalidate an
in-flight request. The browser smoke test reproduced this deterministically: setting
the result to `stale result`, changing the profile, and dispatching `input`/`change`
left the stale text in place.

`examples/browser-mp3.html` now attaches invalidation to both `input` and `select`
elements for `input` and `change`. The same browser check now returns an empty result.
The existing request counter still discards results from superseded asynchronous
decodes.

## Public API compatibility

`scripts/verify-compatibility.mjs` installs the published `morsetranslators@1.0.0` and
the current tarball in separate clean consumers, including the same reviewed optional
peer, `mpg123-decoder@1.0.3`.

### Entry-point export comparison

Runtime export names are read from both packages for every public entry point.

| Entry point | Removed exports | Added exports |
| --- | --- | --- |
| `morsetranslators` | None | `decodeCandidates`, `encodeOperationalSignal`, `encodeProsign`, `getOperationalSignal`, `getOperationalSignals`, `getProfile`, `getProsign`, `getProsigns`, `listProfiles` |
| `morsetranslators/mp3` | None | None |
| `morsetranslators/mp3/node` | None | None |
| `morsetranslators/mp3/browser` | None | None |

The subpath comparison covers runtime export names for the published 1.0.0 baseline and
the candidate tarball. The baseline browser adapter was not executed in a browser during
this comparison; browser execution is verified separately for the candidate package in
Chrome. This matrix is a representative compatibility check, not a proof of complete
behavioral equivalence for every option combination.

### Default Node MP3 behavior

Both packages decode the 1.0.0-supported `hello-mono-64.mp3` fixture without any new
profile option:

- `decodeMp3Morse(bytes, { wpm: 20 })` returns `HELLO WORLD` and the same Morse, timing, metadata, and integrity fields.
- `decodeMp3Auto(bytes)` returns `status: 'decoded'` with the same text, timing, metadata, and integrity fields.
- `decodeMp3(bytes)` returns the same channel count, sample rate, bit depth, frame count, and integrity.

These normalized results are identical between 1.0.0 and the candidate tarball.

### Error contracts

| Scenario | Published 1.0.0 | Candidate |
| --- | --- | --- |
| `encode('😀')` | `RangeError`: `Unsupported character: "😀"` | `RangeError`: `Unsupported character "😀" (U+1F600) at UTF-16 offset 0 ...` |
| `decode('........')` | `RangeError`: `Invalid Morse code: "........"` | `RangeError`: same prefix plus `for profile "international"` |
| `decodeWav(new Uint8Array([1, 2, 3]))` without options | `RangeError`: `Truncated RIFF/WAVE header` | `RangeError`: `Truncated RIFF/WAVE header` |

The error type is preserved. The invalid-Morse and invalid-WAV messages preserve their
legacy prefixes; the unsupported-character message intentionally adds code point, offset,
and profile diagnostics. The comparison initially found a real regression: the candidate
read `options.profile` before validating input, so `decodeWav(invalidInput)` without an
options object threw `TypeError` instead of `RangeError`. `decodeWav` now uses optional
profile access, restoring the 1.0.0 missing-options contract; a regression test covers
both invalid input (`RangeError`) and valid input without WPM (`TypeError`).

### Legacy automatic-decode statuses

The following `decodeWavAuto()` cases are constructed identically for both packages and
normalized to the pre-6.3 fields before comparison:

| Status | Construction | Result |
| --- | --- | --- |
| `decoded` | `SOS` WAV, 19–21 WPM bounds | Identical text, Morse, WPM, range, and metadata |
| `ambiguous` | Single 180 ms tone | Identical candidate timing fields, `supported`, and decoded text |
| `unsupported-morse` | Eight 60 ms dots, 20–20 WPM bounds | Identical timing candidate |
| `no-signal` | 500 ms silence | Identical metadata |
| `no-match` | 100 ms tone, 20–20 WPM, zero tolerance | Identical metadata |

None of these default-International cases uses the new `ambiguous-morse` state, and the
existing status meanings are unchanged.

Two genuine TypeScript source-compatibility differences were reproduced.

### MP3 subpath TypeScript compatibility

The baseline/candidate comparison now compiles representative consumers for
`morsetranslators/mp3`, `morsetranslators/mp3/node`, and `morsetranslators/mp3/browser`:

- Legacy consumers using `decodeMp3(bytes)`, `decodeMp3Morse(bytes, { wpm: 20 })`, and `decodeMp3Auto(bytes)` compile against both 1.0.0 and the candidate tarball.
- A candidate-only consumer passing `profile` through all three subpaths fails against 1.0.0 and compiles against the candidate.
- A candidate-only automatic-decode consumer that switches on `ambiguous-morse` and narrows `supported: false` candidate reasons fails against 1.0.0 and compiles against the candidate.

This confirms that legacy MP3 calls remain source-compatible while the new Profile and
automatic-decode result types are exposed through the public subpaths.

### 1. Exhaustive automatic-decode switches

```ts
import type { MorseAutoDecodeResult } from 'morsetranslators';

function assertNever(value: never): never {
  throw new Error(String(value));
}

function describe(result: MorseAutoDecodeResult): string {
  switch (result.status) {
    case 'decoded': return result.text;
    case 'ambiguous': return String(result.candidates.length);
    case 'unsupported-morse': return result.candidate.morse;
    case 'no-signal':
    case 'no-match': return result.status;
    default: return assertNever(result);
  }
}
```

This compiles against 1.0.0. Against the current tarball it fails with TypeScript
`not assignable to parameter of type 'never'` because `ambiguous-morse` is a new
discriminant. Consumers with a `default` branch, or that do not exhaustively narrow
`status`, continue to compile.

### 2. Constructing an unsupported candidate

```ts
import type { MorseAutoDecodeCandidate, MorseWpmCandidate } from 'morsetranslators';

declare const timing: MorseWpmCandidate;
const candidate: MorseAutoDecodeCandidate = { ...timing, supported: false };
```

This compiles against 1.0.0. Against the current tarball it fails with TypeScript
`missing the following properties ... reason` (and `ambiguous` for the ambiguous
variant). Consumers that only read decoded candidates are unaffected.

## Version recommendation

**Recommended next version: `2.0.0` under strict TypeScript source compatibility.**

The runtime behavior of the existing API is backward compatible, so `1.1.0` would be
appropriate if the project treats added union branches and required discriminator
fields as additive. However, this release publishes TypeScript declarations as part of
the public contract, and both examples above are real compile-time breaks for existing
consumers. A major version communicates that accurately. Maintainers make the final
decision; this phase does not change the version or publish anything.

## Release checklist

Completed:

- Clean tarball installation with and without the optional MP3 peer.
- Root and MP3 subpath export, declaration, and condition-resolution checks.
- Strict NodeNext and Bundler TypeScript consumer checks.
- Real Spanish `Ñ` MP3 fixture in Node and Chrome.
- Profile-aware WAV checks in Chrome.
- CSP, unknown-profile, and input-limit rejection checks.
- Published 1.0.0 compatibility comparison across all entry points, default MP3 calls, error contracts, and legacy automatic-decode statuses, with minimal TypeScript reproductions.
- README, CHANGELOG, and Phase 6.4 report consistency review.

Remaining before publishing:

- Maintainer approval of the next version number.
- Legal review of `mpg123-decoder` and its bundled `libmpg123` LGPL 2.1 obligations.
- Optional Firefox and real Safari verification in an environment that provides them.
- Final review of the release notes and npm publication credentials.

## Remaining risks

- The optional MP3 peer is not installed by default; users who forget it receive the documented error, but MP3 support is not available out of the box.
- Browser verification covers one Chrome version on macOS. Firefox, Safari, and mobile browsers remain unverified.
- The CSP preflight covers recognizable WebAssembly compilation failures, not every possible policy or browser configuration.
- MP3 fixtures are small and clean; real recordings, ID3 edge cases, and damaged streams can still fail or decode partially.
- Automatic decoding remains heuristic and can return speed ambiguity or profile character ambiguity. Neither is resolved by guessing.
- The LGPL/WASM distribution review cannot be replaced by automated tests.
