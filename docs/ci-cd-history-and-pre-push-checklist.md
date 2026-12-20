# WinterLink CI/CD History and Pre-Push Checklist

**Status date:** 2026-12-18  
**Repository:** `Shresth2006/ShelterGraphWinter`  
**Current branch and commit:** `main`, `a6bd62d`  
**AWS region and stack:** `ap-southeast-2`, `sheltergraph-dev`

## Why this guide exists

This is a handoff and operating guide for the work completed to make WinterLink's
CI/CD safer, and for what still needs attention before treating automatic AWS
deployment as operational. It records both completed work and incomplete
verification. A green CI run, an inspected CloudFormation change set, and an
executed deployment are different outcomes; do not describe them as if they were
the same.

The current state is important: the repository variable `AWS_AUTO_DEPLOY` is
`true`, and the pushed change-set guard fix is on `main`. However, the latest
automatic run inspected its change set but skipped execution and post-deployment
checks. A workflow-condition correction is therefore still needed and has not
been pushed. There is also a deployment-baseline detection issue to address so
an inspection-only job cannot be mistaken for a completed deployment.

Some earlier onboarding and CI/CD documents still describe automatic deployment
as disabled. That no longer matches the repository variable. Use this guide for
the current status until those older statements are reconciled; the checked-in
workflow blocker described below still means that actual automatic execution
has not been verified.

## Work completed, in order

1. **Created the OIDC deployment foundation.** Work began on
   `feat/secure-cicd`, including commit `287b2ac`. The workflows were pinned to
   immutable action revisions, CI was added for Python, infrastructure, and
   mobile code, and the deployment workflow was designed to use GitHub's OIDC
   identity rather than long-lived AWS access keys. CI is configured to run on
   pull requests and pushes to `main`.

2. **Added deployment safeguards.** The pipeline uses a run-specific
   CloudFormation change set and its exact returned ID. It does not choose a
   change set by recency. Inspection fails closed for removals, replacements,
   conditional replacements, unsupported actions, and protected resource
   changes. Manual execution is owner-only and requires a separate dispatch
   using the exact change-set ID that was reviewed. Empty change sets are
   treated as a no-op.

3. **Created and narrowed the AWS OIDC deployment role.** The GitHub role trusts
   the repository's immutable owner/repository identity and the `production`
   environment. The role has no `AdministratorAccess`; its permissions are
   bounded to the application stack and existing deployment resources where
   AWS supports resource scoping. No permanent AWS access key or secret key was
   added for CI. The role's policy was updated only after owner approval when
   deployment attempts identified missing permissions.

4. **Resolved packaging and change-set permission blockers.** GitHub OIDC runs
   first exposed a missing ECR image-manifest read permission, then a missing
   `cloudformation:CreateChangeSet` permission on the AWS-managed SAM transform.
   The approved updates were scoped to the existing optimizer ECR repository
   and the exact SAM transform ARN. The deployment role also received
   narrowly scoped `cloudformation:DeleteChangeSet` permission so the workflow
   can clean up its own unexecuted run-specific change sets.

5. **Hardened change-set inspection.** An early change set contained dynamic
   updates to IAM role policies and the API definition caused by Lambda
   dependencies. The guard was extended to compare the processed current and
   proposed templates. It allows only the reviewed no-op dependency cases when
   the protected properties are identical and the underlying Lambda changes
   are non-replacing code updates. The guard and regression tests are in
   [`scripts/inspect_change_set.py`](../scripts/inspect_change_set.py) and
   [`backend/tests/test_change_set_guard.py`](../backend/tests/test_change_set_guard.py).

6. **Performed a controlled application deployment.** Inspection run
   [50341932595](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50341932595)
   produced the change set that was reviewed before execution. Deployment run
   [50342643977](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50342643977)
   executed it through GitHub OIDC and CloudFormation reached `UPDATE_COMPLETE`.
   That overall workflow run was marked failed because its optimizer smoke test
   then lacked `lambda:InvokeFunction`. The owner approved a separate,
   optimizer-only permission update; this permission is restricted to the
   existing optimizer Lambda.

7. **Verified the deployed application and its retained resources.** Manual
   post-deployment checks passed: the health endpoint returned HTTP 200,
   missing and invalid authentication tokens returned 401, and a synthetic
   CP-SAT optimizer run returned an optimal proposal with two assignments.
   All 15 Lambda functions were Active with successful updates, and CloudWatch
   showed no error-like events for the health and optimizer functions during
   the check. The API retained its ID and 14 routes. All 11 DynamoDB tables
   remained ACTIVE with the recorded baseline counts, and the Cognito user
   estimate remained seven. The owner-only OIDC verification run
   [50344995072](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50344995072)
   later passed these verification-only checks without making another
   application deployment.

8. **Enabled the automatic-deployment setting and fixed the API guard case.**
   After approval, the repository variable `AWS_AUTO_DEPLOY` was set to `true`.
   Run
   [50346161576](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50346161576)
   initially stopped at inspection because the API `Body` change was reported
   through Lambda role references. The processed API body, relevant Lambda
   role references, and IAM policies were identical between current and
   proposed templates; the change set was not executed. The regression fix was
   pushed in commit `a6bd62d`.

9. **Found the remaining automatic-execution blocker.** CI run
   [50348158835](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50348158835)
   passed its CI jobs and the change-set inspection using the pushed guard fix.
   But `Execute reviewed change set` and all post-deployment verification steps
   were skipped. The reusable workflow currently tests for
   `github.event_name == 'workflow_call'`; a reusable workflow retains the
   caller's event context, which is `push` for this CI run. The current
   condition therefore does not enter the execution path. No application
   update happened in run `50348158835`.

## AWS identity and deployment controls

GitHub Actions assumes the existing `ShelterGraphGitHubDeploy` role using OIDC.
The deployment environment is named `production` and restricted to `main`;
it currently has no required reviewer rule. The role ARN is held in the
`AWS_DEPLOY_ROLE_ARN` environment secret and the API health URL is supplied by
the `WINTERLINK_HEALTH_URL` environment variable. The repository-level
`AWS_AUTO_DEPLOY` variable is currently `true`. These settings are managed in
GitHub and do not belong in a developer's `.env` file.

The role includes narrowly scoped permissions for the `sheltergraph-dev` stack,
the existing SAM artifact bucket, the optimizer ECR repository, existing
Lambda functions, and the approved optimizer smoke-test invocation. It also
has the exact AWS SAM transform permission needed for change-set creation.
`ecr:GetAuthorizationToken` uses `Resource: "*"` because that AWS action does
not support resource-level scoping. The live OIDC trust was checked after the
permission updates and was not broadened to permanent credentials.

The deployment path is intended to be non-destructive: it cannot silently
replace or delete protected data resources. A change set that the safety guard
does not understand must stop for review rather than be executed. The existing
monthly AWS budget target remains USD 5; it is an alert, not a hard billing
cap. No AWS Free Plan upgrade or background-planning enablement was requested.

## Current blockers: do not mistake inspection for deployment

Two workflow behaviors need to be verified before relying on automatic
deployment:

1. **Execution condition:** Update the reusable workflow's automatic-call
   conditions to use the caller's `push` event (while retaining the separate
   owner-only `workflow_dispatch` checks). Do not remove the owner check or
   change-set inspection. The local workflow edits for this correction were
   undone and are not present in the current `main` commit.
2. **Deployment baseline:** [`scripts/detect_backend_changes.py`](../scripts/detect_backend_changes.py)
   currently treats a successful reusable deployment job conclusion as a
   successful deployment. Run `50348158835` shows why this is insufficient:
   the job concluded successfully even though its execute step was skipped.
   The detector should only advance its baseline when a real change set was
   executed and post-deployment checks passed, or when inspection confirmed
   there were no changes. Otherwise, a later push could compare against a
   commit that was inspected but never deployed.

Until both behaviors are corrected, pushed backend changes may run CI and
inspection without applying to AWS. A skipped execute step is not success for
deployment purposes. The current CI summary may still show the reusable job as
successful because skipped steps do not necessarily fail the job.

## Checklist before every push

Use this checklist for Shresth, Sachin, Vishal, and any other collaborator.
Direct pushes to `main` currently work, but required checks are not configured
as a branch-protection gate; CI runs after the push and cannot prevent a direct
push from landing.

1. **Synchronize first.** Confirm the intended branch and pull the latest
   `main` without rewriting history. Do not force-push. If using a feature
   branch, keep it current with `main` and review the merge base before opening
   a PR.
2. **Review the exact diff.** Check `git status`, `git diff --stat`,
   `git diff`, and `git diff --check`. Confirm only intended files are staged
   or committed. Do not include generated build output, personal test data,
   Android signing material, or local configuration.
3. **Keep secrets local.** Never commit or send a real `.env`, `.env.local`,
   AWS credentials, Cognito secrets, tokens, or private keys. For local app
   development, use [`app/.env.example`](../app/.env.example) as a template;
   for backend-local configuration, use [`.env.example`](../.env.example) as a
   placeholder template. A developer does not need AWS credentials to push
   code or to have GitHub Actions deploy through OIDC.
4. **Run the repository checks.** On Windows, run
   `powershell -ExecutionPolicy Bypass -File scripts/check.ps1`. On macOS or
   Linux, run `make check` or `./scripts/check.sh`. Fix failures before
   pushing. For mobile-only work, at minimum run the app lint, format,
   typecheck, and test commands documented in the README; for backend or
   optimizer work, run the relevant Python tests and lint/type checks.
5. **Check whether the change is deployment-related.** The detector watches
   `backend/src/`, `backend/optimizer_lambda/`, `optimizer/`,
   `infra/template.yaml`, `scripts/inspect_change_set.py`, and
   `.github/workflows/deploy.yml`. Mobile-only, documentation-only, and
   tests-only changes do not by themselves trigger application deployment.
   Failed backend changes remain eligible for a later deployment by comparing
   against the last successful deployment rather than only the previous
   commit; that baseline logic still needs the correction described above.
6. **Check safety-sensitive changes before pushing.** Review any edits to
   `infra/template.yaml`, `infra/github-oidc.yaml`, change-set inspection,
   deployment workflows, IAM permissions, or protected data resources. Do not
   broaden permissions, disable the guard, or treat an API/IAM change as safe
   merely because `Replacement` is `False`. The processed-template
   equality checks and the exact change details matter.
7. **Push only when ready for the resulting automation.** With
   `AWS_AUTO_DEPLOY=true`, a qualifying push to `main` can start the deployment
   workflow after the CI dependencies pass. Until the execution-condition and
   baseline fixes above are pushed and verified, coordinate backend pushes
   with the repository owner and do not promise that AWS will be updated.
8. **Verify the run after pushing.** Open the GitHub Actions run. Confirm the
   infrastructure, Python, mobile, and change-detection jobs passed. In the
   reusable deployment job, check that OIDC identity verification,
   packaging, exact change-set creation, and inspection succeeded. If there
   are actual changes, confirm `Execute reviewed change set` ran and succeeded,
   followed by resource verification, synthetic optimizer, API/auth, and
   CloudWatch checks. If the set is empty, confirm the explicit no-change
   report instead. A green job with execution skipped does not prove a deploy.
9. **Verify production state and preservation.** After a real deployment,
   confirm CloudFormation reaches `UPDATE_COMPLETE`, the API ID is unchanged,
   Lambdas are Active, health/auth and optimizer smoke checks pass, and
   CloudWatch has no new errors. Confirm existing DynamoDB tables and Cognito
   users are still present. Do not delete, recreate, or reseed production data
   to resolve an application issue.
10. **Keep the cost and test limits.** Stay within the USD 5 monthly budget
    target; do not upgrade the AWS plan or enable extra infrastructure without
    approval. Physical Android device testing remains deferred; simulator,
    unit, lint, and type checks do not substitute for that deferred test.

## Sharing and team onboarding

For code contribution, share the repository README and `CONTRIBUTING.md`.
Share this guide when teammates need the deployment history and pre-push
checks. Share `.env.example` files only as templates; never share actual local
environment files. Sachin and Vishal do not need AWS console credentials,
deployment role credentials, or deployment commands to contribute. GitHub
Actions obtains its AWS role through OIDC. They need repository write access
for direct pushes; because direct pushes are not blocked by required CI checks,
review the Actions run immediately after each push.

Physical Android testing is still deferred. The live deployment and the
verification results above describe the last confirmed state; they do not
prove that commit `a6bd62d` was deployed. Once the workflow condition and
deployment-baseline issues are fixed, the next qualifying deployment must
complete execution and all post-deployment checks before the team calls
automatic deployment verified.
