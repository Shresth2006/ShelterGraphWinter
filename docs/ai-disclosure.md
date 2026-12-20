# AI-Tool Disclosure (§10 / L4)

- **Scope assisted:** Initial project scaffolding, React Native UI primitives (`src/components/ui`, `src/components/domain`), token/icon codegen scripts (`app/scripts/gen-tokens.ts`, `app/scripts/gen-icons.ts`), mock transport fixtures, screen layouts, and unit tests were drafted with AI coding assistance.
- **Human verification & guardrails:**
  - Design conformance enforced automatically via generated tokens from `design.md` and ESLint `no-restricted-syntax` / `no-restricted-imports` rules.
  - Contract alignment verified against `contracts/openapi.yaml` (`tsc --noEmit` strict mode + `noUncheckedIndexedAccess`).
  - Privacy boundaries (`redact()`, `shouldDehydratePublicQuery`, coarse snapping, and Lab mutation isolation) verified via dedicated unit and ESLint tests.
- **Claude Code (optimizer testing and AWS fixes):** Claude assisted with benchmarking and testing the optimizer (city-scale benchmark script, chart generation, results write-up) and with the AWS/database fixes: pointing the public shelters endpoint at the `demo-video` workspace (CloudFormation default, change-set parameter override, deploy workflow) and extending the change-set safety guard (`scripts/inspect_change_set.py`) with tests so that rollout could deploy. A human reviewed and pushed each change; CI and the deploy safeguards verified them.
