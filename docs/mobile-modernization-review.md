# WinterLink mobile modernization — local review

## Delivery checklist

- [x] Inspect existing Expo Router, Cognito/PKCE, membership authorization, AWS SAM, DynamoDB, API contract, operational state and map implementation.
- [x] Establish backend baseline (300 passed, 5 opt-in integration tests skipped). Initial mobile baseline was blocked by missing installed dependencies; the existing dependency lock was restored with npm.
- [x] Signature Light and Midnight Dark theme palettes, persistent Light/Dark/System selection, centralized typography and themed styles across the role screens and shared controls.
- [x] Illustrated shelter banner backed by shelter query totals, full shelter names, list/map filters, active request and updated status language.
- [x] Native-driver button feedback, animated tab selection and capacity updates, reduced-motion-aware transitions and sheets. Existing skeleton loading and map interactions retained.
- [x] Cognito callback/logout routes, fresh OAuth state/PKCE request per login, automatic role routing from server membership, profile completion gate and account-local state clearing.
- [x] Authenticated profile GET/PATCH on `/me`, server-side name and international phone validation, self-contact consent and authorization for assigned responders, profile editing.
- [x] Local judge account provisioning script and opt-in Demo Access UI with role selection and credential copy controls.
- [x] OpenAPI schema and generated TypeScript client types, scoped IAM and SAM template validation.
- [x] Backend, optimizer, and mobile test suites, static type checks, token generation and English/Hindi copy checks.
- [x] Local web rendering and screenshots from the existing synthetic fixture. No live AWS data used in screenshots.
- [x] Clean short-path ARM64 Android release APK built, cryptographically verified and installed on local emulator.
- [ ] Android frame measurements and in-app native screenshot verification remain blocked by the available x86_64 emulator's ARM64 translation/SoLoader lookup mismatch.
- [ ] Live Cognito cold/warm start, expiry/refresh and end-to-end account switching against the updated deployed backend: pending separate deployment approval and isolated accounts.
- [ ] On-device small/medium/large, keyboard, TalkBack, increased font scale, haptics and release performance verification. Browser review was at 390 × 844; no claim of physical-device 60 FPS.
- [x] Reduced-motion-aware theme transition, animated capacity and selection feedback and short native Android press vibration.
- [ ] Physical-device haptic behavior, additional animation refinement and hosted-login-page customization remain to be verified. Cognito login hint behavior depends on the deployed managed login configuration.

## Architecture and behavior

The existing app uses Expo Router under `app/src/app`, a Cognito authorization-code flow with SecureStore for native refresh tokens, a workspace membership resolved by `/me`, role-protected route segments, TanStack Query scoped by membership, and existing AWS API transport. The optimizer, planning transactions, public shelter and operational APIs, workspace isolation, idempotency, simulation engine and CI/CD workflows remain in place. MapLibre's existing engines, marker/layer source handling and gestures are retained; themed map styles and surrounding controls now read the appearance palette.

The unmatched routes originated from configured redirects `sheltergraph://auth/callback` and `sheltergraph://auth/logout` without corresponding route screens. The new return screens forward to the boot route, while OAuth code/state validation and token exchange remain in AuthProvider. Role-specific destinations derive from membership. Legacy memberships missing profile data route to the mandatory completion form. The profile PATCH writes only the caller's profile attribute using subject-derived keys and an active membership/workspace/role condition. The API responds `Cache-Control: no-store` to membership/profile reads and writes. Existing memberships continue to work as legacy rows and acquire profile data on first completion. The server continues to authorize operational requests independently of the UI route guard. Responders receive a self-requester's contact only through the existing scoped private pickup endpoint after explicit updated location/contact consent, active assignment authorization and workspace checks. Historical pickups lack the contact flag and do not reveal profile contact. Community reports remain coarse and do not disclose another person's name or phone.

## Verification

| Check | Result |
| --- | --- |
| Baseline backend and optimizer | 300 passed, 5 skipped |
| Final backend and optimizer | 307 passed, 5 skipped (opt-in live API/workflow and local DynamoDB checks), 1 existing optimizer serialization warning |
| Mobile regression (Vitest) | 77 tests across 16 files passed, including existing role screens and new callback/profile destination, theme storage and account switching tests |
| Python static checks | mypy 67 source files passed; Ruff lint and formatting passed |
| SAM validate --lint | Valid SAM template; sandbox denied optional global SAM metadata writes |
| OpenAPI | Regenerated with repository `gen:types` command |
| Token and i18n checks | Generated tokens synchronized; paired English/Hindi keys and copy budgets checked |
| Local judge account tool | Dry run listed the three proposed identities; no AWS calls made in dry run |
| Web bundle | Expo production web export completed in explicit existing synthetic mode |
| Browser visual check | Community pending-request fixture (`req-101`) rendered; View navigated to its real status screen; system preference changed both themes |
| Browser scroll frame sample | 120 requestAnimationFrame intervals; mean 16.665 ms, p95 16.700 ms, zero intervals >33.3 ms, approximately 60.0 FPS on headless Chromium. This is a browser observation only, not Android release performance. |
| Android release | Attempt 2 passed `assembleRelease` in 4m 50s; 967 tasks. Signed ARM64 APK 52,737,038 bytes. |
| Android OS deep-link registration | Android resolved all four double/triple-slash callback/logout URI forms to `com.crunchhack.sheltergraph/.MainActivity`. |
| Android runtime | Installed successfully; x86_64 emulator ARM translation failed before React Native initialized (`libreactnative.so` SoLoader ABI lookup mismatch). Runtime callback navigation and frame statistics remain unverified. |
| Midnight palette contrast | 11 representative text/icon pairs calculated, ranging from 5.98:1 to 17.06:1. |

The end-to-end local backend regression suite includes request creation and verification, optimization/planning jobs, approval, assignment lifecycle, pickup, admission, security and concurrency/idempotency regressions. The live workflow integration tests intentionally require explicit disposable AWS workspace writes, which were outside the authorized local scope.

## Screenshots

These are actual production-mode web exports of the existing mobile UI in a phone-sized browser viewport (390 × 844 CSS pixels, 2× capture), using the existing isolated synthetic test mode and its fixture. They are not Android device screenshots. The latest source includes a minor Report someone label refinement after the capture.

- [Community home — Signature Light](modernization-screenshots/community-light-web.png)
- [Community home — Midnight Dark](modernization-screenshots/community-dark-web.png)
- [Request status — Signature Light](modernization-screenshots/status-light-web.png)
- [Request status — Midnight Dark](modernization-screenshots/status-dark-web.png)

## Android release build and native verification

**New release APK:** `C:\WL\app\android\app\build\outputs\apk\release\app-release.apk` (52,737,038 bytes, ARM64-v8a, built 2026-12-20). APK SHA-256: `ADAD1F85E0F49EEE9B4E92C7F02C6B64DFD24388F8324485D30B7A3B65FD076E`. Android apksigner verified the V2 signature using the existing local Android Debug signing certificate. This is a release-optimized, demo-installable APK; production distribution signing is not configured. The original repository's APK (35,938,700 bytes) is still the 2026-12-18 artifact.

The initial long-checkout failures came from CMake/Ninja directory creation with deeply nested absolute object paths. Windows `LongPathsEnabled=1`, but the existing CMake 3.22.1/Ninja 1.10.2 toolchain still encountered legacy path failures. Mapping a drive letter canonicalized back to the existing long path. No dependency versions were changed, and temporary installed-dependency experiments were restored.

Following the user's instruction, exactly two further build approaches were used:

1. **Clean short physical path:** copied the current uncommitted app and contracts to the new `C:\WL` directory (no build caches or dependency tree copied). The package-lock SHA-256 matched the original and `npm ci` installed 915 packages. Screens and Worklets compiled, but app-level autogenerated Gesture Handler code failed at `:app:buildCMakeRelWithDebInfo[arm64-v8a]`. CMake defaulted to `-DCMAKE_OBJECT_PATH_MAX=1024`; the failing directory was 278 characters. The complete log is `C:\WL\gradle-release.log`.
2. **App CMake toolchain and shorter object paths:** in the disposable staging project's app Gradle configuration only, selected installed CMake 3.31.6/Ninja 1.12.1 and `-DCMAKE_OBJECT_PATH_MAX=200`. Renamed the staged app's first `.cxx` cache to `.cxx-attempt1` and generated a new config. The new CMakeCache confirmed the requested Ninja and limit; generated path components were hashed. Library dependencies were untouched. The build passed native compilation, release lint, R8 minification, signing and packaging: `BUILD SUCCESSFUL in 4m 50s`. Complete log: `C:\WL\gradle-release-attempt2.log`.

To reproduce the successful configuration from the original repository, use a **new** physical short directory (the script refuses existing folders) and the installed SDK/Gradle cache:

```powershell
$env:ANDROID_HOME='C:\Users\shand\AppData\Local\Android\Sdk'
$env:GRADLE_USER_HOME='C:\Users\shand\.gradle'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build-android-short-path.ps1 -StagingRoot C:\WL2 -Architectures arm64-v8a -UseWindowsAppCMakeFix
```

The script preserves the original source and dependency lock, copies the app into the new physical directory, installs locked dependencies, applies the app-only native configuration in staging, and saves complete install/build logs there. The artifact remains in the staging directory by default; `-CopyArtifactToRepo` is optional. The original repository and its existing APK were not rebuilt or overwritten by the short-path attempts.

### Native runtime test limitation

The existing API 36.1 Android emulator is x86_64 with `libndk_translation.so`, advertising ARM64 compatibility. The new APK installed via `adb install -r` successfully. Android package resolution succeeded for `sheltergraph://auth/callback`, `sheltergraph://auth/logout`, `sheltergraph:///auth/callback`, and `sheltergraph:///auth/logout`, each targeting MainActivity. However, both cold callback launch and direct app launch failed before the React Native JS runtime initialized:

```text
FATAL EXCEPTION: main
Process: com.crunchhack.sheltergraph
couldn't find DSO to load: libreactnative.so
DirectApkSoSource[root = [.../base.apk!/lib/x86_64]]
Native lib dir: .../lib/arm64
```

The APK ZIP contains `lib/arm64-v8a/libreactnative.so`, `libhermesvm.so`, `libappmodules.so` and other ARM64 native libraries. The installed package's `primaryCpuAbi=arm64-v8a`; the emulator's SoLoader direct APK source nevertheless resolves `lib/x86_64`. This is the specific ABI translation mismatch observed, not proof of a physical ARM64 failure. No app frames were available from gfxinfo. No actual Android screen, Cognito code exchange, in-app callback navigation, or release 60 FPS claim can be made from this test. Only an x86_64 emulator system image is installed. The exact signed ARM64 APK should be tested on a physical ARM64 Android phone. An x86_64 or multi-ABI build with the same validated short-path recipe is the alternative, but the user limited further build attempts to two, so no extra build was invoked.

The web screenshots and the 120-frame browser measurement are preliminary UI results and are not a replacement for the blocked Android runtime measurement.

## Deployment and judge access (approval required)

1. Review the local SAM diff. Deploy the reviewed update to a dedicated dev or staging stack only after approval. The existing UsersTable requires no destructive schema or primary-key change. The `/me` Lambda requires scoped `dynamodb:UpdateItem` on UsersTable and a PATCH route; its existing GET permissions remain. Check the deployed API endpoint and Cognito callback/logout URLs remain the configured `sheltergraph://auth/callback` and `sheltergraph://auth/logout`.
2. Use the existing synthetic workspace seeder with `contracts/examples/demo-video-workspace.json`, workspace `demo-judge`, and a dedicated dev/staging environment. Use the seeded team `video-team-a`. The public shelter endpoint's `PublicWorkspaceId` must be set to the same synthetic workspace on that dedicated demonstration stack, so the community capacity display reflects that workspace. Never repoint a production public shelter endpoint.
3. Run the judge provisioning script dry run and review. Apply only after explicit approval on the isolated synthetic stack. It creates missing named identities, checks existing membership ownership/workspace/role and avoids resetting existing passwords or granting a new membership to an existing unmatched account. The proposed shared password is public demo-only. Review synthetic profile names and phones before using the accounts. No live identities were created or updated during this task.
4. Enable `EXPO_PUBLIC_ENABLE_JUDGE_ACCESS=true` only for the dedicated demonstration build after provisioning; keep it disabled for normal builds. The role selection controls the login hint only. Cognito/PKCE and membership resolution determine actual role access.
5. Install the existing ARM64 release APK on a physical ARM64 device (or build a separately authorized x86_64 APK for this emulator), then test sign-in/cancellation/refresh/logout, onboarding retry and profile edits, assignment contact privacy, back/deep links and appearance persistence. Run release frame stats on representative phones via `adb shell dumpsys gfxinfo com.crunchhack.sheltergraph reset` and subsequent `framestats` after timed interactions. The connected emulator installed the new APK but could not initialize React Native because its direct APK native-library source selected the wrong ABI.

Dry run (local only):

```powershell
$env:PYTHONPATH='backend/src;optimizer/src'
.venv\Scripts\python.exe scripts/provision-judge-users.py
```

## Changed files

The implementation is local and uncommitted. The changed files are grouped below. The repository's full exact list remains available via `git status --short` and `git diff --stat`. The pre-existing untracked `docs/ci-cd-history-and-pre-push-checklist.md` was left alone.

- `app/src/app`: route guards, OAuth callbacks, mandatory onboarding, welcome, account and appearance screens and role layouts.
- `app/src/auth`, `app/src/api`, `app/src/state`: membership/profile transport, role destination and session state isolation, regenerated API types.
- `app/src/theme`, `app/src/components`: signature palettes, font/spacing tokens, native-driver feedback, illustration, navigation, cards, alerts, status and typography.
- `app/src/features`: incremental role-screen styling, capacity data, status labels, existing map palette and contact presentation.
- `app/src/i18n/locales`: English/Hindi profile, appearance, judge access and verification copy.
- `backend/src/sheltergraph_backend`: profile handler and consented pickup contact projection.
- `contracts/openapi.yaml`, `infra/template.yaml`: contract and scoped infrastructure changes.
- `app/tests`, `backend/tests`: revised design expectations and added regression coverage.
- `design.md`, `app/app.config.ts`, `app/app.json`, `app/.env.example`, `app/eslint.config.js`: palette, automatic appearance and shared motion configuration.
- `scripts/provision-judge-users.py`, `scripts/build-android-short-path.ps1`: local provisioning and build recovery tools.

No commit, push, merge, pull request, GitHub Actions invocation, deployment, live Cognito update or live data write was performed.
