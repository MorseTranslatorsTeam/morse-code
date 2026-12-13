# Phase 7.1 Runbook: Stage-Only npm Trusted Publishing (`morsetranslators@2.0.0`)

> **Notice: Publishing Mechanism & Operator Runbook — Not Publication Authorization**
>
> This runbook documents the stage-only GitHub Actions workflow ([`.github/workflows/stage-release.yml`](../.github/workflows/stage-release.yml)) and the maintainer's manual steps for configuring npm Trusted Publishing and approving a staged release with 2FA.
>
> - Adding or merging this workflow does **not** publish `morsetranslators@2.0.0`, does **not** create a `v2.0.0` Git tag, and does **not** create a GitHub Release.
> - The workflow can **only** execute `npm stage publish`. A staged package is **not** publicly installable until the maintainer downloads and verifies it locally and explicitly approves publication on npmjs.com with 2FA.
> - This workflow enforces the confirmed **Model A** release boundary ([`docs/phase-6-10-maintainer-release-decision.md`](phase-6-10-maintainer-release-decision.md)). Models **B2, C, and D** remain outside this release scope.

---

## 1. Security & Two-Job OIDC Isolation Overview

To prevent untrusted dependency install scripts, tests, or repository build scripts from requesting an npm Trusted Publisher OIDC token, [`.github/workflows/stage-release.yml`](../.github/workflows/stage-release.yml) splits verification and staging into **two isolated jobs**:

| Control | `verify` Job (Unprivileged) | `stage` Job (OIDC Only) |
| --- | --- | --- |
| Trigger & guard | `workflow_dispatch` only; `MorseTranslatorsTeam/morse-code` + `refs/heads/main` only | `needs: verify`; same `workflow_dispatch` + `main` guards |
| Runner image | Pinned `ubuntu-24.04` | Pinned `ubuntu-24.04` |
| Permissions | `contents: read` only (**no `id-token: write`**) | `id-token: write` only (**no `contents: read`**) |
| Repository checkout | `actions/checkout@v7` with `persist-credentials: false` | **None** (no repository checkout) |
| Project / dependency scripts | Runs `npm ci`, full test suite, build, typecheck, WASM audit, package/compat checks, fail-closed `browser:smoke`, `npm pack`, and SHA-256 gate | **None** (no `npm ci`, tests, build, or project scripts) |
| npm cache | Disabled | Disabled |
| Toolchain | Node.js `22.20.0`, npm `11.21.3` (verified fail-closed) | Node.js `22.20.0`, npm `11.21.3` (verified fail-closed) |
| Artifact handoff | Uploads verified `morsetranslators-2.0.0.tgz` via `actions/upload-artifact@v4` (`retention-days: 1`) | Downloads artifact, **re-verifies** exact filename, `81` entries, `76,107` bytes, zero forbidden files, and SHA-256 `c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc` |
| Registry action | None | `npm stage publish <tarball> --registry=https://registry.npmjs.org/ --access=public` only (no `npm publish`, no `npm dist-tag`, no Git tag, no GitHub Release) |

Concurrency is serialized across the workflow (`group: stage-release-morsetranslators`, `cancel-in-progress: false`). Top-level permissions are `permissions: {}`.

---

## 2. Maintainer Step 1: Configure npm Trusted Publisher (After PR Merge Only)

> **Timing note**: npm requires a newly created Trusted Publisher configuration to complete its first successful publish/stage verification within **2 days** of creation. Do **not** create the Trusted Publisher until the Phase 7.1 PR is reviewed, merged into `main`, and you are ready to trigger the staging run.

1. Sign in to **npmjs.com** with the `morsetranslators` owner account (`support@morsetranslators.com`).
2. Open **Package Settings** for `morsetranslators`.
3. Confirm **Publishing Access** remains on the strictest setting:
   - **`Require two-factor authentication and disallow bypass 2fa tokens`** (do **not** weaken this setting and do **not** create any npm Access Token).
4. Under **Trusted Publisher**, select **GitHub Actions** and enter the exact values below:

| Field | Exact Value |
| --- | --- |
| **Provider** | `GitHub Actions` |
| **Organization or user** | `MorseTranslatorsTeam` |
| **Repository** | `morse-code` |
| **Workflow filename** | `stage-release.yml` *(filename only; must match `.github/workflows/stage-release.yml`)* |
| **Environment name** | *(leave blank)* |
| **Allowed actions** | **Stage publish only** — do **not** allow Direct publish (`npm publish`) or Dist-tag (`npm dist-tag`) |

5. Save the Trusted Publisher configuration.

---

## 3. Maintainer Step 2: Run the Stage-Only Workflow

1. Open the GitHub repository **Actions** tab and select **Stage npm Release (OIDC)** (`stage-release.yml`).
2. Click **Run workflow** with **Use workflow from** set to **`main`**.
3. Wait for both jobs to succeed:
   - **`verify` (No OIDC)**: confirms package identity & Model A invariants, runs all 676 tests, build, example typecheck, WASM audit, package/compatibility verification, non-skipped `browser:smoke`, and verifies the exact tarball (`81` files, `76,107` bytes, SHA-256 `c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc`), then uploads it as a 1-day artifact.
   - **`stage` (OIDC Only)**: downloads the artifact without checking out the repository, re-verifies the tarball entry count, byte size, Model A forbidden-file list, and SHA-256, and executes `npm stage publish` via OIDC.

If any assertion or SHA-256 check fails, the workflow **fails closed** before contacting npm. Do not bypass or silently update the expected hash.

---

## 4. Maintainer Step 3: Download, Locally Verify, and Approve the Staged Package with 2FA

Until you explicitly approve the staged package on npmjs.com, **`morsetranslators@2.0.0` is not publicly available** and `npm install morsetranslators` continues resolving `1.0.0`.

Note that the npm **Staged Packages** web UI displays package metadata (such as package name, version, dist-tags, publisher, and SHASUMs) and does **not** guarantee displaying the tarball's SHA-256 hash. Perform cryptographic and file-list verification locally on the downloaded staged tarball before approving:

1. Open **npmjs.com** -> `morsetranslators` -> **Staged Packages**, review the staged metadata (package name `morsetranslators`, version `2.0.0`, publisher, dist-tag, SHASUMs), and note the `<stage-id>`.
2. Download the staged tarball into a clean temporary directory using npm CLI (requires npm CLI with staged-publishing support):
   ```sh
   mkdir -p /tmp/morsetranslators-stage-review && cd /tmp/morsetranslators-stage-review
   npm stage download <stage-id> --registry=https://registry.npmjs.org/
   ```
3. Compute the local **SHA-256** on macOS (or `sha256sum` on Linux) and confirm an exact match against the frozen baseline:
   ```sh
   shasum -a 256 morsetranslators-2.0.0.tgz
   ```
   Expected SHA-256:
   ```text
   c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc  morsetranslators-2.0.0.tgz
   ```
4. Inspect the tarball file list and count to confirm the **Model A** boundary (`81` files; zero `mpg123-decoder`, `@wasm-audio-decoders/common`, `simple-yenc`, `.wasm`, `src/`, `tests/`, or `review-draft/` files):
   ```sh
   tar -tzf morsetranslators-2.0.0.tgz | wc -l
   tar -tzf morsetranslators-2.0.0.tgz
   ```
5. **Final manual approval (2FA)**: Only after the UI metadata, local SHA-256, and tarball file list all match, return to npmjs.com **Staged Packages** and approve/promote `morsetranslators@2.0.0` using your **npm 2FA Security Key / authenticator**.
6. If anything does not match, **reject/discard** the staged package instead of approving, and clean up `/tmp/morsetranslators-stage-review`.

---

## 5. Post-Approval Verification & Subsequent Release Actions (Separate Maintainer Steps)

Only **after** the maintainer approves the staged package on npmjs.com with 2FA:

1. Verify public registry availability:
   ```sh
   npm view morsetranslators@2.0.0 version dist.tarball dist.integrity --json --registry=https://registry.npmjs.org/
   ```
2. Install `morsetranslators@2.0.0` from the public registry in a clean temporary consumer directory and repeat the core smoke checks.
3. Separately authorize and create the `v2.0.0` Git tag and GitHub Release using the reviewed draft release notes in [`docs/phase-7-0-release-preflight.md`](phase-7-0-release-preflight.md) (Section 7).
4. Record completion in Section 6 of [`docs/phase-6-5-release-checklist.md`](phase-6-5-release-checklist.md).
