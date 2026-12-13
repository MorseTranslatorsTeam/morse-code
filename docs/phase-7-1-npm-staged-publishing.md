# Phase 7.1 Runbook: Stage-Only npm Trusted Publishing (`morsetranslators@2.0.0`)

> **Notice: Publishing Mechanism & Operator Runbook — Not Publication Authorization**
>
> This runbook documents the stage-only GitHub Actions workflow ([`.github/workflows/stage-release.yml`](../.github/workflows/stage-release.yml)) and the maintainer's manual steps for configuring npm Trusted Publishing and approving a staged release with 2FA.
>
> - Adding or merging this workflow does **not** publish `morsetranslators@2.0.0`, does **not** create a `v2.0.0` Git tag, and does **not** create a GitHub Release.
> - The workflow can **only** execute `npm stage publish`. A staged package is **not** publicly installable until the maintainer reviews it on npmjs.com and explicitly approves publication with 2FA.
> - This workflow enforces the confirmed **Model A** release boundary ([`docs/phase-6-10-maintainer-release-decision.md`](phase-6-10-maintainer-release-decision.md)). Models **B2, C, and D** remain outside this release scope.

---

## 1. Security & Architecture Overview

| Control | Implementation |
| --- | --- |
| Trigger | Manual `workflow_dispatch` only |
| Allowed branch & repo | `MorseTranslatorsTeam/morse-code` and `refs/heads/main` only (enforced by job `if:` condition and an explicit shell guard) |
| Concurrency | Serialized (`group: stage-release-morsetranslators`, `cancel-in-progress: false`) |
| Permissions | Top-level `permissions: {}`; job-level `contents: read` and `id-token: write` only |
| Authentication | GitHub OIDC Trusted Publishing — **no npm Access Token and no GitHub npm Secret** |
| Pinned toolchain | Node.js `22.20.0`, npm CLI `11.21.3` (verified fail-closed before running) |
| Release verification | Full matrix (`npm ci`, `npm test`, `npm run build`, `npm run typecheck:examples`, `npm run audit:mpg123-wasm`, `npm run verify:package`, `npm run verify:compatibility`, and fail-closed `npm run browser:smoke`) |
| Artifact integrity gate | `npm pack` verified against frozen `morsetranslators-2.0.0.tgz` (`81` files, `76,107` bytes, SHA-256 `c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc`) and Model A forbidden-file assertions before staging |
| Registry action | `npm stage publish <verified-tarball> --registry=https://registry.npmjs.org/ --access=public` only (no direct `npm publish`, no `npm dist-tag`, no Git tag, no GitHub Release) |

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
2. Click **Run workflow**.
3. Ensure **Use workflow from** is set to **`main`**.
4. Start the run and wait for every step to pass:
   - Main-branch guard and pinned Node `22.20.0` / npm `11.21.3` verification.
   - Package identity & Model A invariants (`morsetranslators@2.0.0`, `private: false`, `dependencies: undefined`, optional peer `mpg123-decoder@^1.0.3`).
   - Full test suite (676 tests), build, example typecheck, WASM audit, package verification, compatibility matrix, and non-skipped `browser:smoke`.
   - Exact tarball verification (`morsetranslators-2.0.0.tgz`, `81` files, `76,107` bytes, SHA-256 `c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc`).
   - `npm stage publish` succeeds via OIDC.

If the tarball SHA-256 check fails (for example, due to an unexpected package-content change or tar archive difference between platforms), the workflow **fails closed** before contacting npm for staging. Investigate the diff and review any intentional change before updating the expected hash.

---

## 4. Maintainer Step 3: Review and Approve the Staged Package with 2FA

Until you explicitly approve the staged package on npmjs.com, **`morsetranslators@2.0.0` is not publicly available** and `npm install morsetranslators` continues resolving `1.0.0`.

1. Open **npmjs.com** -> `morsetranslators` -> **Staged Packages** (or the staged-release review page).
2. Verify the staged artifact details before approving:
   - Package name: `morsetranslators`
   - Version: `2.0.0`
   - File count: `81` files (`76,107` bytes compressed)
   - Integrity / SHA-256 matches `c986b9a1b02adb9d6a54a92735634f78d3bc1a301151e9bc1db364937c4f14cc`
   - No `mpg123-decoder`, `@wasm-audio-decoders/common`, `simple-yenc`, or `.wasm` files are present (Model A boundary).
3. If everything matches and you explicitly authorize publication, approve/promote the staged package using your **npm 2FA Security Key / authenticator**.
4. If anything looks unexpected, **reject/discard** the staged package instead of approving.

---

## 5. Post-Approval Verification & Subsequent Release Actions (Separate Maintainer Steps)

Only **after** the maintainer approves the staged package on npmjs.com:

1. Verify public registry availability:
   ```sh
   npm view morsetranslators@2.0.0 version dist.tarball dist.integrity --json --registry=https://registry.npmjs.org/
   ```
2. Install `morsetranslators@2.0.0` from the public registry in a clean temporary consumer directory and repeat the core smoke checks.
3. Separately authorize and create the `v2.0.0` Git tag and GitHub Release using the reviewed draft release notes in [`docs/phase-7-0-release-preflight.md`](phase-7-0-release-preflight.md) (Section 7).
4. Record completion in Section 6 of [`docs/phase-6-5-release-checklist.md`](phase-6-5-release-checklist.md).
