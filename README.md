# ShelterGraphWinter

**Cold-wave shelter placement, rescue dispatch, and dynamic replanning mobile app** (Team CrunchHack — AWS × WeMakeDevs Winter Hacks).

## Overview
ShelterGraph helps municipal coordinators and NGOs match outreach requests to night shelters and rescue teams during cold waves:
1. **Community** users browse nearby shelter availability, confirm location with explicit consent, submit assistance requests or coarse community reports, and track truthful lifecycle status.
2. **Coordinators** triage the verification queue, inspect coarse/consented locations, run the optimization engine (`sheltergraph_optimizer`, OR-Tools CP-SAT or Greedy baseline) with solver-backed explanations, approve capacity atomically, resolve `409` stale plans, handle sudden shelter closures, and replay scenarios in the isolated **Resilience Lab**.
3. **Responders** view assigned pickups (protected with `FLAG_SECURE`), transition `RESERVED → PICKED_UP → ADMITTED` with confirmations, and share foreground location only on explicit opt-in.

### Benchmark highlights
Measured on synthetic data: the CP-SAT optimizer serves more people than the greedy nearest-shelter
baseline. Full method, numbers and caveats are in [Optimization & Benchmarks](#optimization--benchmarks).

| People served by scenario | Response time |
|---|---|
| ![People served by scenario](docs/benchmarks/people-served-by-scenario.png) | ![Response time](docs/benchmarks/response-time.png) |

| City placement | City dispatch |
|---|---|
| ![City people placed](docs/benchmarks/city-people-placed.png) | ![City dispatch served](docs/benchmarks/city-dispatch-served.png) |

## Quickstart
```bash
git clone https://github.com/Shresth2006/ShelterGraphWinter.git && cd ShelterGraphWinter
powershell -ExecutionPolicy Bypass -File scripts/setup.ps1   # macOS/Linux: ./scripts/setup.sh
powershell -ExecutionPolicy Bypass -File scripts/dev.ps1     # macOS/Linux: ./scripts/dev.sh
```

## Mobile App Setup (`app/`)
1. Install pinned dependencies:
   ```bash
   cd app
   npm ci
   ```
2. Regenerate design tokens from `design.md` or Solar SVG icons if modified:
   ```bash
   node app/scripts/gen-tokens.ts
   node app/scripts/gen-icons.ts
   ```
3. Configure `app/.env` (see `.env.example`):
   - `EXPO_PUBLIC_USE_MOCKS=true` (run offline with deterministic fixtures & Dev Panel scenario switcher)
   - `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000` (local mock API / deployed API Gateway URL)
   - `EXPO_PUBLIC_MAP_PROVIDER=google`
   - `EXPO_PUBLIC_MAP_STYLE_URL=` (optional Amazon Location v2 Monochrome style URL for web MapLibre; defaults to OpenStreetMap grayscale in local dev)
   - `GOOGLE_MAPS_ANDROID_API_KEY=` (Android Google Maps SDK key for dev/release builds; Expo Go on Android works without a key)
   - `EXPO_PUBLIC_DEFAULT_REGION=28.6448,77.2167,0.08,0.08`
4. Run checks & tests:
   ```bash
   cd app
   npm run lint
   npm run format:check
   npm run typecheck
   npm run copy-check
   npm run i18n-check
   npm run test
   ```
5. Run in Browser (Web) or on Android device (`docs/setup-android.md`):
   ```bash
   cd app
   npx expo start --web        # Web uses MapLibre GL (WinterMap.web.tsx)
   npx expo run:android --device   # Native uses react-native-maps (WinterMap.native.tsx)
   ```
   Open `/dev/panel` (or deep-link `sheltergraph://dev/scenario?name=stale-plan`) to switch roles or inject `409`, `429`, `503`, `timeout`, `offline`, and `gps-denied` states.

## Install (Android)
1. Open the GitHub Releases page on your Android phone (Android 8+) and download `WinterLink-v1.0.0-demo.apk` (or `WinterLink-v1.0.0-live.apk`).
2. Tap the downloaded APK. If Android prompts, allow **"Install unknown apps"** for your browser or file manager.
3. Open **WinterLink**. The demo build (`preview-demo`) needs no login and runs on deterministic synthetic data; switching `EN ↔ हिं` persists on-device.
4. Live build (`preview-live`): sign in via hosted Cognito with the demo accounts supplied privately.
5. Verify download integrity if needed with `certutil -hashfile WinterLink-v1.0.0-live.apk SHA256`.

Note: Prototype with synthetic data. In a real emergency call local emergency services.

## Team Ownership
| Subsystem | Path | Owner | Stack |
|---|---|---|---|
| Optimization engine & benchmarks | `optimizer/` | Sachin | Python 3.12, Pydantic v2, OR-Tools CP-SAT, pytest |
| API handlers & state consistency | `backend/` | Shresth | Python 3.12, boto3, AWS Lambda |
| Cloud infrastructure | `infra/` | Shresth | AWS SAM (`ap-southeast-2` Sydney), DynamoDB, S3, CloudWatch |
| Mobile community, coordinator & responder app | `app/` | Vishal | React Native, Expo, TypeScript, TanStack Query, Zustand, Vitest |
| Shared API & fixture contracts | `contracts/` | All three | OpenAPI 3.0, JSON Schema, synthetic fixtures |

## Contribution and CI/CD
Direct pushes to `main` currently work; pull requests are optional. CI runs on
pushes and pull requests, but required checks run after a direct push and do
not prevent it. Automatic AWS deployment is enabled for qualifying backend pushes to
`main`; confirm in the Actions run that the execute step ran. Manual
workflow dispatch is inspection-only unless the owner supplies a reviewed
change-set ID. See [CI/CD and deployment](docs/cicd.md) for deployment safeguards,
current verification status, and remaining limitations.

## Repository Docs
- [CI/CD and deployment](docs/cicd.md)
- [Architecture](docs/architecture.md)
- [Sydney deployment and live acceptance](docs/deployment-sydney.md)
- [Backend architecture decision](backend/docs/adr-backend.md)
- [Backend verification and benchmark](backend/docs/verification.md)
- [Optimizer design (ADR)](optimizer/docs/adr-optimizer.md) & [Optimization plan](ShelterGraph_Sachin_Optimization.md)
- [Security and deployment review](backend/docs/security-review.md)
- [Cloud and mobile engineering contributions](backend/docs/contribution-summary.md)
- [88-Hour Timeline](docs/timeline.md)
- [Design System](design.md) & [Task Plan](tasks.md)
- [Android Device Setup](docs/setup-android.md) & [Device Matrix](docs/device-matrix.md)
- [ADRs](docs/adr/ADR-001-map-library.md) (`ADR-001` through `ADR-005`)
- [Contract Gaps & Fallbacks](docs/contract-gaps.md)
- [Accessibility & Contrast Audit](docs/a11y-audit.md)
- [Manual Regression Sheet](docs/manual-regression.md)
- [Demo Script](docs/demo-script.md) & [Interview Notes](docs/interview-notes.md)
- [AI-Tool Disclosure](docs/ai-disclosure.md)

## Optimization & Benchmarks
The decision engine (`optimizer/`) compares a deterministic **greedy** nearest-shelter baseline with
**OR-Tools CP-SAT** placement, dispatch and a **joint** bed-and-vehicle model. Groups are
indivisible, eligibility is a hard rule, and every plan passes an independent validator (zero
violations in every run below). Design, objectives and timeout behaviour are in the
[optimizer ADR](optimizer/docs/adr-optimizer.md); the original plan is in
[ShelterGraph_Sachin_Optimization.md](ShelterGraph_Sachin_Optimization.md). All data is synthetic
and every figure is measured by the scripts, not hand-set. Raw JSON/CSV is written to
`optimizer/benchmarks/results/` (git-ignored), so re-run to reproduce.

**100 seeded scenarios** (`python optimizer/benchmarks/run.py --seed 42 --n-scenarios 100 --time-limit-ms 2000`):
mean priority-weighted unmatched people in the bed stage was 14.81 for CP-SAT versus 19.48 for greedy
(indivisible-group scenarios: 7.29 vs 20.64). Joint planning beat greedy end to end in 94 of 100
scenarios and tied in 6. Greedy was far faster (p95 8 ms versus about 2.8 s for CP-SAT end to end).

![People served by scenario](docs/benchmarks/people-served-by-scenario.png)
![Response time](docs/benchmarks/response-time.png)

**City scale** (about 500 shelters, 22 teams; `python optimizer/benchmarks/city_scale.py --seed 7`,
charts via `python optimizer/benchmarks/plots.py`, needs `matplotlib`):

- *Placement, 5,381 people in 1,968 groups, split into 10 districts:* CP-SAT placed 88.9% versus
  83.5% for greedy, all ten district solves proven optimal. Cost: about 60 s of total solve time
  versus 0.6 s. A single unsplit global solve timed out and returned the labelled greedy fallback.
- *Dispatch, 116 people in 43 groups:* greedy dispatched 49.1%, sequential CP-SAT 62.1% and the joint
  model 61.2% (proven optimal in about 0.8 s) using 287 team-minutes versus 706 for sequential.

![City people placed](docs/benchmarks/city-people-placed.png)
![City dispatch served](docs/benchmarks/city-dispatch-served.png)
![City response time](docs/benchmarks/city-response-time.png)

Trade-offs: serving more people can raise total travel, and statuses are reported honestly
(`optimal` only when proven, otherwise `feasible` or `timeout_fallback`). Optimizer output is a
proposal; coordinators approve every plan.

## Known Limitations & Safety Notice
- **Prototype only:** Designed for hackathon demonstration with synthetic or authorized public shelter data; not an operational emergency dispatch service.
- **Human-in-the-loop:** Optimizer outputs are proposals only; human coordinators must approve reservations before dispatch.
- **Coarse location & fallback routing:** Community report coordinates are snapped to coarse cells; straight-line distance fallback estimates are explicitly labeled `ESTIMATE`.
- **Contract fallbacks:** Deferred endpoints (`GET /requests/mine`, persistent simulation run retrieval, `REPORT PROBLEM`, responder availability toggle) follow documented fallbacks in `docs/contract-gaps.md`. The backend supports isolated synthetic solver comparisons.
- **Telemetry / attribution:** Map basemap tiles show MapLibre/Amazon Location or OpenStreetMap attribution on Web, and Google attribution on Android.
- **Web vs Android:** Web renders maps with MapLibre GL (`WinterMap.web.tsx`) and Android/iOS renders with `react-native-maps` (`WinterMap.native.tsx`). Because web map ≠ phone map, verify map visuals, Hindi typography, GPS, secure storage (`FLAG_SECURE`), and TalkBack on both web and Android.
