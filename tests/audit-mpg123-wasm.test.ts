import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  EXPECTED_AUDIT,
  extractPublishedWasm,
  runAudit,
  verifyPublishedWasm
} from '../scripts/audit-mpg123-wasm.mjs';

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const auditScriptPath = join(repoRoot, 'scripts', 'audit-mpg123-wasm.mjs');

describe('audit-mpg123-wasm', () => {
  it('passes against the installed mpg123-decoder@1.0.3 package', async () => {
    const { ok, report } = await runAudit();

    expect(ok).toBe(true);
    expect(report.verified).toBe(true);
    expect(report.failures).toBeUndefined();
    expect(report.published).toEqual({
      version: EXPECTED_AUDIT.version,
      bytes: EXPECTED_AUDIT.bytes,
      sha256: EXPECTED_AUDIT.sha256,
      wasmHeaderHex: EXPECTED_AUDIT.wasmHeaderHex
    });
  });

  it('fails when the extracted WASM has an unexpected SHA-256 hash', async () => {
    const published = await extractPublishedWasm();
    const tampered = Buffer.from(published.wasm);
    tampered[tampered.length - 1] ^= 0xff;

    const { ok, report } = await runAudit({
      published: {
        version: published.version,
        wasm: tampered
      }
    });

    expect(ok).toBe(false);
    expect(report.verified).toBe(false);
    expect(report.published.bytes).toBe(EXPECTED_AUDIT.bytes);
    expect(report.published.wasmHeaderHex).toBe(EXPECTED_AUDIT.wasmHeaderHex);
    expect(report.published.sha256).not.toBe(EXPECTED_AUDIT.sha256);
    expect(report.failures).toContainEqual(
      expect.stringContaining(`Expected WASM SHA-256 ${EXPECTED_AUDIT.sha256}`)
    );
  });

  it('fails on unexpected version, byte length, or WASM magic/version header', async () => {
    const published = await extractPublishedWasm();

    const wrongVersion = verifyPublishedWasm({
      version: '1.0.4',
      wasm: published.wasm
    });
    expect(wrongVersion.ok).toBe(false);
    expect(wrongVersion.failures).toContainEqual(
      expect.stringContaining('Expected mpg123-decoder version 1.0.3, got 1.0.4')
    );

    const truncated = verifyPublishedWasm({
      version: published.version,
      wasm: published.wasm.subarray(0, published.wasm.length - 1)
    });
    expect(truncated.ok).toBe(false);
    expect(truncated.failures).toContainEqual(
      expect.stringContaining(`Expected WASM size ${EXPECTED_AUDIT.bytes} bytes`)
    );

    const badHeaderBytes = Buffer.from(published.wasm);
    badHeaderBytes[0] = 0x7f;
    const badHeader = verifyPublishedWasm({
      version: published.version,
      wasm: badHeaderBytes
    });
    expect(badHeader.ok).toBe(false);
    expect(badHeader.failures).toContainEqual(
      expect.stringContaining(`Invalid WASM magic/version header: expected ${EXPECTED_AUDIT.wasmHeaderHex}`)
    );
  });

  it('exits 0 in normal CLI mode and preserves --rebuilt pass/fail exit codes', async () => {
    const normalRun = spawnSync(process.execPath, [auditScriptPath], {
      cwd: repoRoot,
      encoding: 'utf8'
    });
    expect(normalRun.status).toBe(0);
    expect(normalRun.stdout).toContain(EXPECTED_AUDIT.sha256);

    const published = await extractPublishedWasm();
    const tempDir = mkdtempSync(join(tmpdir(), 'audit-mpg123-wasm-'));

    try {
      const matchingPath = join(tempDir, 'matching-EmscriptenWasm.tmp.js');
      writeFileSync(
        matchingPath,
        `Module["wasm"] = base64Decode("${published.wasm.toString('base64')}");\n`,
        'latin1'
      );

      const matchingRun = spawnSync(process.execPath, [auditScriptPath, '--rebuilt', matchingPath], {
        cwd: repoRoot,
        encoding: 'utf8'
      });
      expect(matchingRun.status).toBe(0);
      expect(matchingRun.stdout).toContain('"identical": true');

      const mismatchedWasm = Buffer.from(published.wasm);
      mismatchedWasm[mismatchedWasm.length - 1] ^= 0x01;
      const mismatchedPath = join(tempDir, 'mismatched-EmscriptenWasm.tmp.js');
      writeFileSync(
        mismatchedPath,
        `Module["wasm"] = base64Decode("${mismatchedWasm.toString('base64')}");\n`,
        'latin1'
      );

      const mismatchedRun = spawnSync(
        process.execPath,
        [auditScriptPath, '--rebuilt', mismatchedPath],
        {
          cwd: repoRoot,
          encoding: 'utf8'
        }
      );
      expect(mismatchedRun.status).toBe(1);
      expect(mismatchedRun.stdout).toContain('"identical": false');
      expect(mismatchedRun.stderr).toContain('FAIL: Rebuilt WASM');
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
