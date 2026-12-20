# WinterLink mobile modernization — local review

## Handover summary

The modernization was implemented incrementally in the original repository. The final source and all modifications are local and uncommitted. 384 regression tests passed (307 backend/optimizer and 77 mobile), with five opt-in backend integration tests skipped. The release-optimized ARM64 APK was generated in a physically short staging directory using the successful app-level CMake configuration. An identical copy has been preserved in the original repository at `artifacts/releases/WinterLink-modernized-arm64.apk`. The original older APK is unchanged. `C:\WL` and its successful build caches are retained.

The available x86_64 Android emulator could install the ARM64 APK and resolve the registered Cognito intents, but its native bridge/SoLoader lookup failed before JS initialized. Native launch, in-app callback navigation, physical-device theme persistence and release performance remain pending physical ARM64 testing. No further build, deployment, provisioning or architecture changes were attempted after the user's handover instruction.

## Original requirements and implementation status

| Feature | Implementation | Local verification | Native verification | Live verification |
| --- | --- | --- | --- | --- |
| Signature Light and Midnight Dark | Implemented, identical shared screen structures | Web screenshots, theme storage test, contrast checks | Pending physical device | Not required |
| Splash/welcome, language and profile access | Implemented | Mobile screen render tests and web preview | Pending | Pending authenticated device |
| All existing role screens, map/filters, request/status, coordination, assignments and simulation | Incremental themed shared components and screen styles; existing operational behavior retained | Regression tests; synthetic Community home/status rendering | Pending | Pending isolated workflow |
| Shelter illustration and capacity totals | Implemented; query values drive totals | Synthetic web fixture visual review and local tests | Pending | Pending deployed data retrieval |
| Animations, haptics and accessibility | Implemented native driver spring/opacity, tab indicator, sheet transitions, Android vibration, reduced-motion support; existing loading/error states retained | Type/lint/render tests and preliminary browser scroll sample | Pending physical frame and accessibility checks | Not required |
| Cognito callback/logout paths and automatic role entry | Implemented; PKCE and secure refresh storage preserved | Callback rendering, route and session tests | OS URI resolution verified; in-app navigation pending | Pending deployed identities and real OAuth flows |
| Mandatory onboarding and profile editing | Implemented, gated by authenticated membership profile | Unit/regression tests, API schema and validation | Pending | Pending profile endpoint deployment |
| Session refresh/account switching | Implemented versioned membership provider and query scope, expiry cleanup | Session tests | Pending | Pending real token exchange/refresh |
| Requester contact disclosure | Implemented for consented self-request pickup with assigned responder authorization | Backend authorization tests | Pending | Pending deployment/consented demo flow |
| Judge access | Implemented opt-in UI and local provisioning procedure | Dry run, UI/translation tests | Pending | Accounts not provisioned |
| AWS architecture, permissions, transactions and isolation | Preserved existing architecture; additive profile API and scoped user write | Full backend/optimizer tests and SAM validation | Not applicable | No AWS changes applied |
| Android release artifact | Implemented and preserved; release build and signature verified | Two diagnosed build attempts, second successful | Install and OS intent resolution verified; launch blocked on emulator | No deployment |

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

**New release APK (repository copy):** `C:\Users\shand\Documents\WinterLink\ShelterGraphWinter\artifacts\releases\WinterLink-modernized-arm64.apk`

**Original successful staging APK:** `C:\WL\app\android\app\build\outputs\apk\release\app-release.apk` (52,737,038 bytes, ARM64-v8a, built 2026-12-20). APK SHA-256: `ADAD1F85E0F49EEE9B4E92C7F02C6B64DFD24388F8324485D30B7A3B65FD076E`. Android apksigner verified the V2 signature using the existing local Android Debug signing certificate. This is a release-optimized, demo-installable APK; production distribution signing is not configured. The original repository's APK (35,938,700 bytes) is still the 2026-12-18 artifact.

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

## Rebuild from the existing successful staging caches

This section is for Fusion or the next coding agent. Do not run these commands as part of this handover. The original repository is the source of truth. C:\WL is a disposable build copy, but preserve its current caches and the `app/android/app/build.gradle` app-level Windows configuration. Do not mirror-delete directories or copy the original `node_modules`, `.cxx`, `.gradle`, `build`, `.expo`, or `dist` folders. Do not replace the staged `app/android/app/build.gradle` with the original unpatched file. The two logs are `C:\WL\gradle-release.log` and `C:\WL\gradle-release-attempt2.log`; both staging caches are retained.

For incremental source-only changes, run PowerShell from the original repository:

```powershell
$Repo = 'C:\Users\shand\Documents\WinterLink\ShelterGraphWinter'
$Stage = 'C:\WL'
$env:ANDROID_HOME = 'C:\Users\shand\AppData\Local\Android\Sdk'
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:GRADLE_USER_HOME = 'C:\Users\shand\.gradle'
$oldLock = (Get-FileHash "$Stage\app\package-lock.json").Hash
foreach ($folder in @('src','assets','public','scripts')) {
    robocopy "$Repo\app\$folder" "$Stage\app\$folder" /E /NFL /NDL /NJH /NJS /NP
    if ($LASTEXITCODE -ge 8) { throw "Sync failed for $folder" }
}
robocopy "$Repo\contracts" "$Stage\contracts" /E /NFL /NDL /NJH /NJS /NP
if ($LASTEXITCODE -ge 8) { throw 'Contract sync failed' }
foreach ($file in @('package.json','package-lock.json','app.config.ts','app.json','metro.config.js','tsconfig.json')) {
    Copy-Item -LiteralPath "$Repo\app\$file" -Destination "$Stage\app\$file" -Force
}
Copy-Item -LiteralPath "$Repo\design.md" -Destination "$Stage\design.md" -Force
$newLock = (Get-FileHash "$Stage\app\package-lock.json").Hash
if ($oldLock -ne $newLock) {
    Push-Location "$Stage\app"
    try { npm.cmd ci --no-audit --no-fund; if ($LASTEXITCODE -ne 0) { throw 'Install failed' } }
    finally { Pop-Location }
}
# Sync intentionally deleted source files individually if necessary; do not use /MIR.
# Keep the staging app's existing CMake 3.31.6 / object-path maximum 200 configuration.
Push-Location "$Stage\app\android"
try {
    .\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a --no-build-cache --max-workers=4 --stacktrace 2>&1 |
        Tee-Object -FilePath "$Stage\gradle-release-next.log"
    if ($LASTEXITCODE -ne 0) { throw 'Release build failed' }
} finally { Pop-Location }
Get-FileHash "$Stage\app\android\app\build\outputs\apk\release\app-release.apk" -Algorithm SHA256
```

Check `.env` separately when changing build environments; preserve the live API and Cognito URLs and keep `EXPO_PUBLIC_USE_MOCKS=false` for a judge/live artifact. Never print token or secret values. If provisioning changes are approved, opt into `EXPO_PUBLIC_ENABLE_JUDGE_ACCESS=true` only in the isolated demo build. Rebuild only after future changes are tested. Artifact output remains `C:\WL\app\android\app\build\outputs\apk\release\app-release.apk`. Keep the successful handover artifact immutable with a new timestamped filename for future releases.

## Physical ARM64 Android test plan (pending)

Connect a physical Android 24+ device with USB debugging authorized. Confirm it advertises `arm64-v8a`, then use the exact repository artifact:

```powershell
$adb = 'C:\Users\shand\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$apk = 'C:\Users\shand\Documents\WinterLink\ShelterGraphWinter\artifacts\releases\WinterLink-modernized-arm64.apk'
& $adb devices -l
& $adb -s <device-serial> shell getprop ro.product.cpu.abilist
& $adb -s <device-serial> install -r $apk
& $adb -s <device-serial> shell am force-stop com.crunchhack.sheltergraph
& $adb -s <device-serial> shell am start -W -a android.intent.action.VIEW -d 'sheltergraph://auth/callback' -p com.crunchhack.sheltergraph
& $adb -s <device-serial> shell am start -W -a android.intent.action.VIEW -d 'sheltergraph://auth/logout' -p com.crunchhack.sheltergraph
```

An incompatible pre-existing signing key may cause `INSTALL_FAILED_UPDATE_INCOMPATIBLE`. Do not uninstall an existing app or clear its data without explicit approval. The callback alone tests routing, not Cognito authorization code exchange. Verify cold and warm normal launch, both redirect forms, cancel sign-in, real Cognito login/logout and refresh once isolated backend/accounts are approved, invalid/valid profile saves, retry and account switching. Confirm Light/Dark/System saves across force-stop/relaunch; verify language, increased font size, keyboard and back navigation, accessibility, shelter map, status and role flows. Capture device screenshots after successful launch. For release performance, reset and collect actual frame stats around timed scrolls, transitions and map interactions:

```powershell
& $adb -s <device-serial> shell dumpsys gfxinfo com.crunchhack.sheltergraph reset
# Run representative scroll and transition interactions on the device.
& $adb -s <device-serial> shell dumpsys gfxinfo com.crunchhack.sheltergraph framestats
```

Report total frames, janky frames, frame timing percentiles, refresh rate and device model. Do not infer native FPS from the web frame sample.

## Design system tokens and shared UI architecture

| Token | Signature Light | Midnight Dark |
| --- | --- | --- |
| Page background (`surface`) | #FFF8F4 | #10151D |
| Card surface (`surfaceAlt`) | #FFFFFF | #1C2430 |
| Elevated/secondary surface (`surfaceAlt2`) | #FCE5D4 | #242D39 |
| Primary accent (`primary`) | #B64E29 | #FF913D |
| Strong primary (`primaryStrong`) | #963B1E | #FF913D |
| On-primary | #FFFFFF | #211C19 |
| Primary text | #211C19 | #F5F7FA |
| Secondary text | #70645D | #AAB4C2 |
| Border | #EDE2DA | #303A48 |
| Success text | #237A50 | #6DD6A0 |

`design.md` front matter is the light token source; `app/scripts/gen-tokens.ts` generates `tokens.generated.ts`. `app/src/theme/appearance.ts` owns the dark palette, system selection and persisted Zustand appearance store. Shared UI components use `useThemeColors()` with memoized theme-aware style factories, shared typography and reusable `PaperBackground`, `Text`, `Button`, `Icon`, `Badge`, `ListRow`, `Inputs`, `ChipStrip`, `BottomSheet`, `NavigationChrome`, `HeroNumeral`, `StatusTimeline` and `ShelterCard`. Typography uses Inter and Noto Sans Devanagari; the shelter landscape is a bundled vector component. Consistent spacing is based on 4/8dp increments and 16dp gutters; interactive buttons target 48dp minimum. The shared animations use native-driver spring transform/opacity, animated selection and subtle capacity feedback, short theme fade and system/app reduced-motion preference through `useMotion`. Android press feedback uses existing RN vibration with no new dependencies. Live map data, markers, layers and gesture engine remain in their original components. Theme-based map style cache preserves the existing style loading/fallback logic. Physical-device behavior of these controls remains pending.

## Remaining cosmetic tasks for Fusion

Fusion should work only on presentation and accessibility polish. Preserve the approved palettes, both themes' identical structures and behavior, illustration assets, existing role navigation, map engine, security boundaries and animations. No unnecessary backend, authorization, infrastructure, dependency or stable business-logic changes.

- Remove excessive orange button glow and bright inset strokes in dark cards. Use restrained elevation and themed borders. Review `design.md` shadow/recipe tokens, `app/src/theme/tokens.ts` and shared `Button`/`Card` components.
- Use balanced 14?16dp button radii where appropriate instead of overly rounded pill treatments; preserve 48dp touch targets and icon sizes.
- Refine secondary text contrast, spacing, alignment, card density and typography across all roles. Keep readable, complete shelter names and emergency copy, including Hindi and increased font scaling. Avoid screenshot-specific hardcoded data.
- Make the welcome/sign-in hierarchy more polished. Keep judge access concise, a clear sign-in action and role selection as a login hint. Show a well-designed landscape/brand visual where appropriate. Preserve actual Cognito authorization and profile gate.
- Default a fresh installation to English in `app/src/i18n/index.ts` / `app/src/state/languageStore.ts`, while retaining Hindi and saved language preference. Existing logic currently uses the device locale for initial default, so English-by-default is a pending cosmetic/UX refinement.
- Review responsive layouts on small/medium/large Android phones, and verify keyboard, system insets, accessibility/TalkBack and map controls on physical device.
- Preserve the original locally illustrated warm and midnight shelter assets, live bed/shelter counts, and existing list/map and status interactions.

**Judge credentials box:** The opt-in Demo Access section is implemented in `app/src/app/index.tsx` and controlled by `EXPO_PUBLIC_ENABLE_JUDGE_ACCESS`. It includes Community `help@example.com`, Coordinator `admin@example.com`, Responder `helper@example.com` and the shared demonstration password `WinterLink@AWS26`, with role selection, email/password copy controls and Cognito `login_hint` on the selected role. It is intentionally disabled in the current normal release because the isolated accounts have not been provisioned. Fusion may improve the compact card layout and quick sign-in affordance; real accounts/hosted-page behavior remain an AWS task. Do not bypass Cognito, disclose live credentials, or enable this flag outside the approved synthetic demo build.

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

The implementation is local and uncommitted. The changed files are grouped below. The exact file inventory follows these groups and the working tree remains available via `git status --short` and `git diff --stat`. The pre-existing untracked `docs/ci-cd-history-and-pre-push-checklist.md` was left alone.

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

No commit, push, merge, pull request, GitHub Actions invocation, deployment, live Cognito update or live data write was performed. The original source, original APK and staging build caches are preserved. No additional build was performed after the successful second short-path approach.


## Exact modified and new file inventory

Paths below reflect Git-tracked edits and newly created deliverables. The release artifact is local and uncommitted. Generated caches and the existing pre-task untracked CI/CD checklist are excluded.

### App configuration and API

- `app/.env.example`
- `app/app.config.ts`
- `app/app.json`
- `app/eslint.config.js`
- `app/src/api/client.ts`
- `app/src/api/types.ts`
- `app/src/config/environment.ts`

### App routes, auth and state

- `app/src/app/(auth)/login.tsx`
- `app/src/app/(intro)/index.tsx`
- `app/src/app/(onboarding)/language.tsx`
- `app/src/app/_layout.tsx`
- `app/src/app/account/alerts.tsx`
- `app/src/app/account/edit.tsx`
- `app/src/app/account/profile.tsx`
- `app/src/app/auth/callback.tsx` (new)
- `app/src/app/auth/logout.tsx` (new)
- `app/src/app/community/_layout.tsx`
- `app/src/app/complete-profile.tsx` (new)
- `app/src/app/coordinator/_layout.tsx`
- `app/src/app/dev/_layout.tsx`
- `app/src/app/index.tsx`
- `app/src/app/responder/_layout.tsx`
- `app/src/app/settings/index.tsx`
- `app/src/auth/AuthProvider.tsx`
- `app/src/auth/MembershipProvider.tsx`
- `app/src/auth/RoleGate.tsx`
- `app/src/auth/roleRouting.ts`
- `app/src/auth/session.ts`

### Theme, shared components and translations

- `app/src/components/domain/MapLegend.tsx`
- `app/src/components/domain/ShelterCard.tsx`
- `app/src/components/domain/StateEmptyError.tsx`
- `app/src/components/domain/StatusTimeline.tsx`
- `app/src/components/ui/Badges.tsx`
- `app/src/components/ui/BottomSheet.tsx`
- `app/src/components/ui/Button.tsx`
- `app/src/components/ui/ChipStrip.tsx`
- `app/src/components/ui/HairlineGrid.tsx`
- `app/src/components/ui/HeroNumeral.tsx`
- `app/src/components/ui/Icon.tsx`
- `app/src/components/ui/Inputs.tsx`
- `app/src/components/ui/LanguageToggle.tsx`
- `app/src/components/ui/ListRow.tsx`
- `app/src/components/ui/NavigationChrome.tsx`
- `app/src/components/ui/NoticeBanner.tsx`
- `app/src/components/ui/PaperBackground.tsx`
- `app/src/components/ui/ProgressBar.tsx`
- `app/src/components/ui/ShelterLandscape.tsx` (new)
- `app/src/components/ui/Text.tsx`
- `app/src/components/ui/WatercolorWash.tsx`
- `app/src/components/ui/statusMeta.ts`
- `app/src/i18n/locales/en.ts`
- `app/src/i18n/locales/hi.ts`
- `app/src/theme/appearance.ts` (new)
- `app/src/theme/tokens.generated.ts`
- `app/src/theme/typography.ts`
- `app/src/theme/useAppFonts.ts`
- `app/src/theme/useMotion.ts`
- `design.md`

### Role workflows and maps

- `app/src/features/community/LocationConfirmScreen.tsx`
- `app/src/features/community/MyStatusScreen.tsx`
- `app/src/features/community/RequestFormScreen.tsx`
- `app/src/features/community/ShelterDetailScreen.tsx`
- `app/src/features/community/SheltersHomeScreen.tsx`
- `app/src/features/coordinator/CoordinatorHeaderStrip.tsx`
- `app/src/features/coordinator/CoordinatorSheltersScreen.tsx`
- `app/src/features/coordinator/OperationalMapScreen.tsx`
- `app/src/features/coordinator/PlanScreen.tsx`
- `app/src/features/coordinator/QueueScreen.tsx`
- `app/src/features/dev/GalleryScreen.tsx`
- `app/src/features/lab/ResilienceLabScreen.tsx`
- `app/src/features/map/GridLayer.tsx`
- `app/src/features/map/PerfBenchScreen.tsx`
- `app/src/features/map/WinterMap.native.tsx`
- `app/src/features/map/WinterMap.tsx`
- `app/src/features/map/WinterMap.web.tsx`
- `app/src/features/map/mapStyle.ts`
- `app/src/features/responder/ResponderMapScreen.tsx`
- `app/src/features/responder/ResponderMeScreen.tsx`
- `app/src/features/responder/ResponderTasksScreen.tsx`

### Backend and infrastructure

- `backend/src/sheltergraph_backend/handlers/get_membership.py`
- `backend/src/sheltergraph_backend/models/requests.py`
- `backend/src/sheltergraph_backend/services/pickup.py`
- `contracts/openapi.yaml`
- `infra/template.yaml`

### Regression tests

- `app/tests/setup.ts`
- `app/tests/unit/components.test.tsx`
- `app/tests/unit/genTokens.test.ts`
- `app/tests/unit/i18n.test.tsx`
- `app/tests/unit/lintRules.test.ts`
- `app/tests/unit/modernization.test.tsx` (new)
- `backend/tests/test_pickup.py`
- `backend/tests/test_profile.py` (new)

### Build, screenshots, documentation and APK

- `artifacts/releases/WinterLink-modernized-arm64.apk` (new)
- `docs/MODERNIZATION_HANDOVER.md` (new)
- `docs/mobile-modernization-review.md` (new)
- `docs/modernization-screenshots/community-dark-web.png` (new)
- `docs/modernization-screenshots/community-light-web.png` (new)
- `docs/modernization-screenshots/status-dark-web.png` (new)
- `docs/modernization-screenshots/status-light-web.png` (new)
- `scripts/build-android-short-path.ps1` (new)
- `scripts/provision-judge-users.py` (new)

## Final artifact integrity

- Repository APK: `artifacts/releases/WinterLink-modernized-arm64.apk`
- Size: **52,737,038 bytes**; copied byte-for-byte from staging.
- SHA-256: `ADAD1F85E0F49EEE9B4E92C7F02C6B64DFD24388F8324485D30B7A3B65FD076E` (identical on source and repository copy).
- Signature: V2 verified on both files. Certificate DN `CN=Android Debug, OU=Android, O=Unknown, L=Unknown, ST=Unknown, C=US`; certificate SHA-256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`.
- Application ID `com.crunchhack.sheltergraph`, version code 1, version name 0.1.0, min SDK 24, target SDK 36, ARM64-v8a.
- Runtime diagnostic log: `C:\WL\native-emulator-crash.log`. Build logs: `C:\WL\gradle-release.log`, `C:\WL\gradle-release-attempt2.log`; locked install log: `C:\WL\npm-install.log`.
