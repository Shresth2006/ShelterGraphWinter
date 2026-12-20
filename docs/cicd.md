# WinterLink CI/CD

## Workflows

- `.github/workflows/ci.yml` runs Python lint/type/tests, mobile lint/type/tests,
  cfn-lint/SAM validation for pull requests and pushes to `main`.
- The CI workflow considers backend deployment only when deployment-related
  paths change. It compares `main` with the latest successful CI run whose
  reusable deployment job succeeded, so backend changes from failed,
  cancelled, or superseded runs remain eligible for a later deployment.
- `.github/workflows/deploy.yml` builds and packages the SAM application,
  creates a run-specific change set, and inspects the exact change-set ID
  returned by CloudFormation. Manual dispatch defaults to inspection-only.
  Execution requires a second owner-only dispatch with the exact ID from the
  reviewed run, so approval occurs after inspecting the proposed changes.
- The deployment job uses one `sheltergraph-dev` concurrency group, the
  `production` GitHub environment, read-only contents permission, and OIDC.
  CI runs are serialized without automatic cancellation, preventing a newer
  push from cancelling a deployment job while CloudFormation is executing.
- Deployment verifies the assumed AWS role/account, stack status, stable API ID,
  active optimizer Lambda, a synthetic CP-SAT proposal, public health, 401 auth
  enforcement, and new CloudWatch error events.
- `AWS_AUTO_DEPLOY` must be exactly `true` for CI to call the deployment
  workflow. It remains `false`; do not enable it until an OIDC deployment has
  completed successfully and the repository owner approves enabling it.

## GitHub to AWS

`infra/github-oidc.yaml` creates the GitHub OIDC provider and
`ShelterGraphGitHubDeploy`. Its live trust requires the exact audience and the
`production` environment subject, which includes immutable owner and repository
IDs.
The deployment environment is restricted to `main`. The role ARN is stored
as the `AWS_DEPLOY_ROLE_ARN` environment secret; the health URL is the
`WINTERLINK_HEALTH_URL` environment variable. No AWS access key or secret is
stored.

The deployment role is intended to be limited to the `sheltergraph-dev`
CloudFormation stack and Sydney region where resource APIs support scoping.
Its policy includes the scoped ECR upload actions needed for the existing
optimizer repository and `ecr:GetAuthorizationToken` on `*` (which does not
support resource-level scoping). The live role now has repository-scoped
`ecr:BatchGetImage` for Docker's manifest existence check. It can update
existing Lambda functions, read the existing Cognito and DynamoDB
configuration, access the named SAM artifact bucket, and perform bounded API
Gateway operations. `lambda:InvokeFunction` is limited to the exact existing
optimizer function for the synthetic post-deployment check. It cannot create
IAM roles or mutate policies on other roles. Its only IAM policy write is
`iam:PutRolePolicy`, scoped to the SAM-generated
`sheltergraph-dev-GetMembershipFunctionRole-*` role so the reviewed profile
change can add `dynamodb:UpdateItem` on `UsersTable`. The change-set guard
rejects other policy changes.
AdministratorAccess is not attached.

The approved IAM update added `cloudformation:DeleteChangeSet` on the
`sheltergraph-dev` stack ARN, conditioned on the change-set name starting with
`winterlink-`, and `ecr:BatchGetImage` on the existing optimizer repository.
Cleanup passes the exact change-set name and refuses other prefixes or
executing sets. The OIDC retry confirmed ECR packaging now succeeds.

That retry then failed creating the application change set: CloudFormation
requires `cloudformation:CreateChangeSet` on the AWS-managed
`Serverless-2016-10-31` transform ARN. The owner-approved IAM change set
`winterlink-iam-transform-50336277534` completed with `UPDATE_COMPLETE`. It
added only `cloudformation:CreateChangeSet` on that exact transform ARN. The
live role policy and unchanged OIDC trust were read back after the update.

The approved IAM stack update also reconciled the stored trust expression to
the working live immutable-ID subject. The target trust value was verified
after the update and the role remained assumable by GitHub OIDC.

The application deployment then exposed a missing `lambda:InvokeFunction`
permission for the synthetic optimizer check. The owner-approved IAM change
set `winterlink-iam-invoke-smoke-50342643977` completed with
`UPDATE_COMPLETE`; it grants invocation only on the current optimizer Lambda
ARN. The permission is present in the live policy; the local IAM template is
updated but still needs to be committed and pushed by the repository owner.

The identity stack was deployed in `ap-southeast-2`; its current deployment role
is `arn:aws:iam::774051615661:role/ShelterGraphGitHubDeploy`. Subsequent changes
to its trust or permissions must be explicitly reviewed and deployed separately
from the application workflow.

```powershell
aws cloudformation deploy `
  --template-file infra/github-oidc.yaml `
  --stack-name sheltergraph-github-oidc `
  --region ap-southeast-2 `
  --profile winterlink-dev `
  --capabilities CAPABILITY_NAMED_IAM `
  --parameter-overrides GitHubThumbprint=6938fd4d98bab03faadb97b34396831e3780aea1
```

The deployment uses the existing SAM artifact bucket and optimizer ECR
repository by exact name; it does not create repositories or buckets. The
deployment role cannot create IAM roles, mutate policies on other roles, or
modify DynamoDB/Cognito data. The scoped membership-role policy write above is
the sole exception. Changes to the identity stack still require a separate,
owner-reviewed infrastructure deployment.

## Change-set safety

The deployment workflow runs `sam build` and `sam package`, then calls
CloudFormation `CreateChangeSet` with a unique run/attempt name and client
token. It records and uses the returned change-set ID; it never chooses a
change set by recency. The inspection helper also uses paginated exact-name
lookup for idempotent recovery. It accepts only `CREATE_COMPLETE` /
`AVAILABLE` sets, treats the recognized empty-change-set response as a no-op,
and rejects other failed or non-executable states.

The guard in `scripts/inspect_change_set.py` blocks:

- any `Remove` or `Replace` action;
- any conditional replacement or unsupported change-set action;
- additions or modifications to DynamoDB, Cognito, or S3 resources;
- IAM role or API Gateway API modifications unless they are verified no-op
  dependency updates: the processed current and proposed templates must have
  identical `Policies` or API `Body` properties, respectively, and the only
  causes must be non-replacing Lambda code updates or, for API `Body`, Lambda
  role-reference updates whose role policies are also verified unchanged.

The workflow can execute only a non-empty, non-destructive inspected set. The
CI caller passes its `execute` input only when `AWS_AUTO_DEPLOY` is enabled;
it is currently enabled for qualifying pushes to `main`. For manual execution,
first dispatch with the default `execute=false`, inspect the reported change-set
actions and exact ID,
then dispatch again as the repository owner with `execute=true` and that ID.
The second run re-inspects that exact set before executing it. Owner-only
`verify_only=true` runs post-deployment checks without creating or executing a
change set. The `production`
environment currently has a `main` branch policy and no reviewer rule. The
existing stack data and operational resources are never deleted or reseeded.

## Repository contribution and protection

Direct pushes to `main` currently work, and mandatory pull-request approvals
are not enforced. Pull requests are optional, and the same CI jobs
run on pushes and pull requests. The checks are
`Python (lint + typecheck + pytest)`,
`Infrastructure validation`, and `App (lint + format + typecheck + vitest)`.
Do not treat these checks as protection against a direct push: checks run after
the push. Verify branch rules and `production` environment reviewers in the
GitHub repository settings before relying on them as merge/deployment gates.
The workflow refers to the `production` environment and obtains the AWS role
through its `AWS_DEPLOY_ROLE_ARN` secret; no permanent AWS access key is used.

## Team contribution workflow

1. Sachin works on optimizer changes, Vishal on mobile changes, and Shresth on
   backend/infrastructure changes. Shared contract changes should include the
   affected owners in the review.
2. Contributors may push directly to `main` or use an optional feature branch
   and pull request. Coordinate shared work with the affected owners.
3. Review all three required CI jobs before treating a change as validated.
   Because direct pushes are currently accepted, CI cannot prevent an
   unreviewed push from reaching `main`.
4. Backend/optimizer/template changes are detected relative to the last
   successful deployment, not just the preceding commit. Mobile-only,
   tests-only, and documentation-only changes do not trigger deployment.
5. Automatic deployment is enabled (`AWS_AUTO_DEPLOY=true`) and executes the
   reviewed change set on qualifying pushes to `main`. It is not considered
   verified until a real push runs `Execute reviewed change set` and every
   post-deployment check. Manual `workflow_dispatch` defaults to
   inspection-only; only the repository owner can request execution in a
   second dispatch that supplies the reviewed run's exact change-set ID. The
   deployment baseline advances only when a change set was executed and
   verified, or inspection found no changes; a skipped execute step does not
   count.
6. If the change set proposes deletion/replacement or modifies a protected
   resource class, stop. The deploy role cannot perform the corresponding
   destructive/IAM operations; discuss and review a separate migration plan.

## Cost controls

The existing AWS Budget remains USD 5 monthly. It is an alert, not a hard cap;
billing data may lag. CI runs on GitHub-hosted runners and does not create new
AWS services. The SAM artifact bucket and optimizer ECR repository are reused,
and background planning stays disabled. Lambda, API Gateway, S3/ECR storage,
CloudWatch logs, and optimizer invocations can incur usage charges.

## Rollback

CloudFormation update rollback is the first recovery mechanism. For an
application regression, restore or reapply the previous source in a feature
branch and create a new reviewed change set; do not reset tables or reseed
users. DynamoDB, Cognito, and S3 data are not recreated by a code rollback.
Stack deletion or cleanup of retained resources requires separate owner review.
If the application stack reaches `UPDATE_ROLLBACK_FAILED`, the deployment
workflow intentionally stops before preparing another change set. An owner
must review the stack events and recover it with a separately approved
`ContinueUpdateRollback` operation before retrying deployment. After successful
recovery to `UPDATE_ROLLBACK_COMPLETE`, the workflow accepts that stable status
as a base for a new reviewed change set. The GitHub deployment role does not
have permission to perform rollback recovery.

## Verification status

- The approved IAM change set `winterlink-iam-final-20261218-1930` completed
  with `UPDATE_COMPLETE`, adding scoped cleanup and ECR manifest-read actions.
  The live role has the approved permissions, and `infra/github-oidc.yaml`
  remains synchronized with the live policy.
- GitHub Actions run
  [50334643376](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50334643376)
  authenticated with OIDC and passed template/stack checks, then failed at
  ECR packaging with 403 on the image manifest check. Image layers were
  uploaded, but no manifest or application change set was created and no
  CloudFormation application update ran.
- GitHub Actions run
  [50336277534](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50336277534)
  authenticated with OIDC, built and packaged the image, then failed because
  the role lacks permission on the AWS SAM transform ARN. It did not execute
  or apply an application change set. Its failed, unavailable run-owned change
  set was deleted; the application stack was unchanged.
- GitHub Actions run
  [50338776168](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50338776168)
  authenticated with OIDC, built and packaged successfully, and created an
  available change set. The pushed inspector stopped before execution because
  it treated dynamic IAM-role/API dependencies as protected changes. The set
  contains 15 non-replacing Lambda `Code` updates and reports no additions,
  removals, or replacements. The two IAM roles' `Policies` and API `Body`
  properties are identical in current and proposed processed templates; only
  Lambda ARN dependencies caused those resource updates. The local guard now
  verifies this equality and accepts only that narrow no-op case. The set was
  not executed by that run.
- GitHub Actions run
  [50341932595](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50341932595)
  completed successfully in inspection-only mode. Its exact change set was
  reviewed and explicitly approved before execution.
- GitHub Actions run
  [50342643977](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50342643977)
  executed that approved set through OIDC. CloudFormation reached
  `UPDATE_COMPLETE` and the resource-status step passed. The run failed at the
  optimizer check because the role lacked `lambda:InvokeFunction`; that
  permission has since been narrowly added as described above.
- Post-deployment verification through the local AWS profile passed the
  synthetic CP-SAT optimizer test (`optimal`, 2 assignments), `/health` (200),
  and missing/invalid-token authentication checks (401). All 15 Lambda
  functions are `Active` with successful updates. CloudWatch had zero
  error-like events for the health and optimizer functions after deployment.
  The API ID `ou5j5z4cul` and its 14 routes remain present. All 11 DynamoDB
  tables remain `ACTIVE` with item counts matching the recorded baseline;
  Cognito estimated users remain 7.
- `AWS_AUTO_DEPLOY` remains `false`. The deployed application passed manual
- GitHub Actions run
  [50344995072](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50344995072)
  completed the OIDC `verify_only` checks successfully without creating or
  executing a change set.
- `AWS_AUTO_DEPLOY` is now `true`. Automatic run
  [50346161576](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50346161576)
  authenticated with OIDC, built and packaged, and created an available
  run-owned change set. Inspection stopped before execution because the guard
  did not recognize the unchanged API body dependency chain through Lambda
  role references. The processed API body, Lambda role references, and related
  IAM policies were identical; there were no removals or replacements, and the
  CloudFormation stack remained `UPDATE_COMPLETE`. The local guard fix and
  regression tests for this case have not been pushed.
- The live deployment role has scoped change-set cleanup, ECR manifest-read,
  exact SAM transform, and optimizer-only invoke permissions. The role trust
  remained unchanged.
- Direct pushes are accepted by the current repository configuration; mandatory
  PR approvals are not in effect.
- Local verification: backend suite `116 passed, 5 skipped`; Ruff, mypy for
  the changed deployment helper, cfn-lint, AWS template validation, workflow
  YAML parsing, and `git diff --check` passed. GitHub CI run
  [50341113331](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50341113331)
  passed on the pushed commit before the latest local IAM/workflow updates.
- The IAM template and verification-only workflow updates are local and
  uncommitted; the repository owner must commit and push them before the
  verification-only OIDC run can be performed.
- The AWS monthly budget target remains USD 5. This change does not raise the
  budget or enable background planning. The budget is an alert, not a hard cap.
- CI/CD is not complete until the owner-approved workflow performs a successful
  GitHub OIDC change-set inspection and actual deployment, followed by smoke
  tests and CloudWatch verification.
- GitHub Actions run
  [50644517496](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50644517496)
  failed while CloudFormation updated `GetMembershipFunctionRole`: the
  deployment role lacked `iam:PutRolePolicy` on that SAM-generated role. The
  stack is now `UPDATE_ROLLBACK_FAILED`; the optimizer and health updates were
  canceled during rollback.
- After refreshing the AWS CLI session, identity change set
  `winterlink-iam-membership-putrolepolicy-20261220-retry2` completed with
  `UPDATE_COMPLETE`. The deployment role has only the approved
  `iam:PutRolePolicy` scope for `sheltergraph-dev-GetMembershipFunctionRole-*`.
  `ContinueUpdateRollback` recovered the application stack to
  `UPDATE_ROLLBACK_COMPLETE` without skipping resources. No new application
  change set has been created or executed; the deployment workflow's local
  baseline now accepts this stable recovered state.
