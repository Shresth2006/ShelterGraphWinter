<div align="center">

<img src="docs/assets/winterlink-hero.svg" alt="WinterLink — Every bed matters. Every minute counts." width="100%" />

# WinterLink

**Intelligent shelter allocation, rescue dispatch and dynamic replanning for extreme cold waves.**

Built by **Team CrunchHack** for **AWS × WeMakeDevs Winter Hacks**

![AWS](https://img.shields.io/badge/AWS-Serverless-FF9900?style=for-the-badge&logo=amazonwebservices) ![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native-Mobile-61DAFB?style=for-the-badge&logo=react&logoColor=black) ![Expo](https://img.shields.io/badge/Expo-Android-000020?style=for-the-badge&logo=expo) ![OR Tools](https://img.shields.io/badge/OR--Tools-CP--SAT-4285F4?style=for-the-badge)

[Architecture](docs/architecture.md) · [Benchmarks](#-optimization--benchmarks) · [Demo walkthrough](docs/demo-script.md) · [Setup](#-getting-started)

</div>

---

## 🌨️ The challenge

During severe cold waves, an available shelter is only useful if someone can reach it. Municipalities and NGOs must coordinate limited beds, competing assistance requests, rescue teams and unexpected closures, often with fragmented information.

**The nearest shelter is not necessarily the best shelter.** Independent decisions can consume scarce capacity and leave other requests unserved.

WinterLink treats emergency coordination as a network-wide resource allocation problem rather than a simple map search.

## 💡 One platform. Three connected roles.

WinterLink connects communities, coordinators and field responders through a human-supervised workflow backed by mathematical optimization and transactional cloud infrastructure.

| 👤 Community | 🏢 Coordinator | 🚑 Responder |
|---|---|---|
| Discover shelters and capacity | Verify assistance requests | View assigned pickups |
| Request assistance | Compare optimized and greedy plans | Access authorized pickup details |
| Submit coarse community reports | Inspect solver-backed explanations | Confirm pickup and admission |
| Consent to precise location sharing | Approve capacity reservations | Opt in to foreground location sharing |
| Track truthful request status | Replan closures and simulate scenarios | Use protected pickup screens |

```mermaid
flowchart LR
 A[Request] --> B[Verify] --> C[Optimize] --> D[Approve] --> E[Pickup] --> F[Admission]
 G[Shelter closure] --> C
 D -->|Stale plan| C
```

## ⚡ What makes WinterLink different?

| Capability | Engineering implementation |
|---|---|
| Intelligent allocation | OR-Tools CP-SAT evaluates shelter placement and rescue dispatch constraints across requests; a greedy baseline enables comparison. |
| Dynamic replanning | Shelter closures and stale plans trigger revised decisions using updated operational state. |
| Distributed consistency | Atomic capacity reservations, concurrency-aware approvals, idempotent retries and HTTP 409 stale-plan protection. |
| Resilience Lab | Isolated synthetic simulations and deterministic failure scenarios: 409, 429, 503, timeout, offline and GPS denied. |
| Secure coordination | Cognito authentication, role-based authorization, workspace isolation and restricted pickup information. |
| Privacy by design | Explicit location consent, coarse report coordinates and Android `FLAG_SECURE` for sensitive pickup screens. |
| Accessible experience | English/Hindi interfaces, interactive maps, deterministic demo fixtures and accessibility checks. |
| Reliable delivery | Automated tests, controlled assignment transitions, failure recovery and CloudWatch diagnostics. |

Responder assignments follow `RESERVED → PICKED_UP → ADMITTED`. Optimization outputs remain proposals until a coordinator approves them.

## ☁️ Cloud architecture

```mermaid
flowchart TD
 U[WinterLink mobile app] --> A[API Gateway]
 C[Amazon Cognito] --> U
 C --> A
 A --> L[AWS Lambda API handlers]
 L --> D[(DynamoDB)]
 L --> P[Planning workflow]
 P --> O[Containerized optimizer Lambda]
 E[Amazon ECR] --> O
 O --> S[OR-Tools CP-SAT]
 L --> W[CloudWatch]
 O --> W
 G[GitHub Actions] --> I[IAM / OIDC]
 I --> F[SAM / CloudFormation]
 F --> L
 F --> O
```

| AWS technology | Responsibility |
|---|---|
| AWS Lambda | Serverless APIs, verification, planning and dispatch workflows |
| Amazon API Gateway | Secure REST APIs and authenticated application access |
| Amazon DynamoDB | Transactional state, atomic reservations, concurrency control and idempotency |
| Amazon Cognito | Hosted authentication, PKCE, token refresh and identity management |
| Amazon ECR | Containerized OR-Tools CP-SAT optimization engine |
| Amazon S3 | Deployment artifacts and infrastructure packaging |
| Amazon CloudWatch | Centralized logging, operational metrics and performance monitoring |
| AWS IAM | Scoped permissions and infrastructure security |
| IAM · OIDC | Credential-free GitHub Actions authentication and secure CI/CD |
| AWS CloudFormation | Infrastructure provisioning, reviewed change sets and rollback recovery |
| AWS SAM | Reproducible serverless infrastructure, packaging and deployment |
| DynamoDB Transactions | Atomic capacity allocation and concurrent approval protection |
| Lambda Container Images | Execution of computationally intensive optimization workloads |

**Region:** Sydney (`ap-southeast-2`). Docker packages the optimizer's native dependencies for Lambda. GitHub Actions validates code and infrastructure; qualifying backend pushes to `main` can automatically deploy. Manual dispatch is inspection-only unless a reviewed change-set ID is supplied. Direct pushes are not blocked by required checks.

## 📊 Optimization & benchmarks

Measured on synthetic scenarios, CP-SAT serves more people than the greedy nearest-shelter baseline. The evaluation examines allocation effectiveness and computational response time, including city-scale placement and dispatch.

| People served | Response time |
|---|---|
| ![People served](docs/benchmarks/people-served-by-scenario.png) | ![Response time](docs/benchmarks/response-time.png) |
| **City-scale placement** | **City-scale dispatch** |
| ![City placement](docs/benchmarks/city-people-placed.png) | ![City dispatch](docs/benchmarks/city-dispatch-served.png) |

[Optimizer methodology](optimizer/docs/adr-optimizer.md) · [Verification and benchmarks](backend/docs/verification.md)

## 📱 Try WinterLink

[![Android APK](https://img.shields.io/badge/Android-Download_APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Shresth2006/ShelterGraphWinter/releases)

| Demo build (`preview-demo`) | Live build (`preview-live`) |
|---|---|
| Offline synthetic fixtures | Deployed AWS backend |
| No login required | Hosted Cognito sign-in |
| Scenario switching | Authorized role-based workflows |

Install the available APK on Android 8+ and allow installation from your browser if prompted. Live demonstration credentials are supplied privately. Verify native map rendering, GPS, Hindi typography and accessibility on the target device.

## 🚀 Getting started

```bash
git clone https://github.com/Shresth2006/ShelterGraphWinter.git
cd ShelterGraphWinter/app
npm ci
```

Copy `.env.example` to `.env`; enable `EXPO_PUBLIC_USE_MOCKS=true` for offline development, or configure the deployed API and authentication settings for live operation.

```bash
npx expo start --web
# Native Android
npx expo run:android --device
```

Web uses MapLibre GL; native uses React Native Maps. Open `/dev/panel` to explore deterministic failure scenarios. Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run format:check`, `npm run copy-check` and `npm run i18n-check` before release.

## 👥 Team CrunchHack

| Subsystem | Path | Owner | Stack |
|---|---|---|---|
| Optimization engine & benchmarks | `optimizer/` | Sachin | Python 3.12, Pydantic v2, OR-Tools CP-SAT, pytest |
| API handlers & state consistency | `backend/` | Shresth | Python 3.12, boto3, AWS Lambda |
| Cloud infrastructure | `infra/` | Shresth | AWS SAM (`ap-southeast-2` Sydney), DynamoDB, S3, CloudWatch |
| Mobile community, coordinator & responder app | `app/` | Vishal | React Native, Expo, TypeScript, TanStack Query, Zustand, Vitest |
| Shared API & fixture contracts | `contracts/` | All three | OpenAPI 3.0, JSON Schema, synthetic fixtures |

## 📚 Engineering documentation

| Architecture & cloud | Product & verification |
|---|---|
| [Architecture](docs/architecture.md) | [Design system](design.md) |
| [CI/CD](docs/cicd.md) | [Android setup](docs/setup-android.md) |
| [Live acceptance](docs/deployment-sydney.md) | [Device matrix](docs/device-matrix.md) |
| [Security review](backend/docs/security-review.md) | [Accessibility audit](docs/a11y-audit.md) |
| [Contribution summary](backend/docs/contribution-summary.md) | [Manual regression](docs/manual-regression.md) |
| [Backend ADR](backend/docs/adr-backend.md) | [Demo script](docs/demo-script.md) |
| [Optimization plan](ShelterGraph_Sachin_Optimization.md) | [AI disclosure](docs/ai-disclosure.md) |


<div align="center">

**Technology cannot stop a cold wave. Better coordination can make a difference.**

*Because an available shelter only matters when someone can reach it.*

**Team CrunchHack · AWS × WeMakeDevs Winter Hacks**

</div>
