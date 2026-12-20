# ADR-001: Optimization Engine Design

- **Owner:** Sachin
- **Status:** Accepted (benchmark numbers below come from one local run; reproduce with `make bench`)
- **Date:** 2026-12-18

## Context
Synthetic/authorized-data prototype: given shelter beds, outreach requests, rescue teams and travel
times, propose which shelter each group goes to and which team collects it. Groups are indivisible,
eligibility (open, suitable, routable, seats) is a hard rule, and coordinators approve every plan.
The solver never calls AWS or writes to a database; it maps a `Snapshot` to a validated `Plan`.

## Decision
- **Placement** (`placement.py`): OR-Tools CP-SAT, binary `x[r,s]`, `u[r]`,
  `sum_s x + u = 1`, `sum_r groupSize*x <= free[s]`.
- **Dispatch** (`dispatch.py`): second CP-SAT stage over placed groups, binary `y[a,t]`, one trip per
  team, seats and route as hard eligibility.
- **Joint** (`joint.py`): one model deciding bed and vehicle together; a request is placed only if it
  also gets a team. This is what the backend uses for assisted transport.
- **Baseline** (`greedy.py`): deterministic nearest-eligible-shelter, then nearest team.
- **Replanning** (`replan.py`): re-solve from a fresh snapshot; confirmed commitments are copied
  through and flagged for humans if their shelter closed or the request was cancelled.
- Every plan goes through `validate.py` (independent of solver internals) before it is returned.

### Objective (lexicographic, two solves)
1. Minimise `sum(urgency * groupSize * unmet)`. Urgency is a 1-5 coordinator-assigned priority
   weight, not a medically validated exposure model.
2. With (1) fixed as a hard bound, minimise travel minutes (shelter and team legs) plus churn.
   Churn = one unit per pending (proposed/approved) assignment that changes shelter or team.
Coverage always dominates travel, so serving more people can raise total travel.

### Timeout behaviour
One wall-clock budget is shared by both solves. Only a proven result is labelled `optimal`; an
incumbent that was not proven is `feasible`. If no incumbent exists, the validated greedy plan is
returned as `timeout_fallback`. A `feasible` plan is never described as proven optimal.

## Alternatives Considered
- Pure greedy: fails the counterexample (a flexible group takes the only shelter a restricted group
  can use); it is kept as the fairness baseline.
- Min-cost flow: solves unit-demand assignment well but cannot enforce unsplittable groups
  (generalised assignment is NP-hard) without integer variables.
- Sequential placement-then-dispatch only: simple, but see limitations.

## Consequences & Limitations
- **Sequential stages can miss the joint optimum.** Placement ignores vehicles, so it can give the
  last beds to a group no team can carry. `tests/test_joint.py` has a constructed case where
  sequential serves weight 0 and joint serves weight 2. On the benchmark scenarios (50 requests,
  3 teams) the two tied on coverage in 100/100 scenarios: the team count was the bottleneck, so the
  benefit is a measured speed-up, not a coverage gain, at that scale.
- Dispatch is one trip per team; multi-stop routing is out of scope.
- Joint with `num_workers=1` left 85/100 scenarios unproven in 2 s; with 8 workers it proved all
  100. Multi-worker CP-SAT does not break ties deterministically, so non-optimal-status runs can
  differ between executions even though the objective value of an optimal run does not.
- Benchmark (`--seed 42 --n-scenarios 100`, 20 shelters / 50 requests / 3 teams, 2 s limit):

  | run | weighted unserved (mean) | status | runtime p50 / p95 ms |
  |---|---|---|---|
  | greedy_placement (beds only) | 19.5 | feasible | 12 / 54 |
  | cpsat_placement | 14.8 | 91 optimal, 9 feasible | 678 / 2070 |
  | greedy_e2e | 376.9 | feasible | 5 / 8 |
  | cpsat_e2e (sequential) | 360.1 | 85 optimal, 15 feasible | 1126 / 2839 |
  | joint_e2e | 360.1 | 100 optimal | 474 / 934 |

  Placement: CP-SAT better than greedy in 40/100 scenarios, tied in 60, never worse. End to end:
  better than greedy in 94, tied in 6. All plans: 0 constraint violations. Greedy ties wherever
  capacity is plentiful (balanced, closure, shortage, unreachable kinds), so these results do not
  show a benefit there. Runtimes are from one machine and one run.

### City-scale benchmark
Synthetic city of about 500 shelters and 22 teams (`python optimizer/benchmarks/city_scale.py --seed 7`;
charts in `docs/benchmarks/` via `python optimizer/benchmarks/plots.py`, needs `matplotlib`; raw JSON
goes to the git-ignored `optimizer/benchmarks/results/`). All plans: 0 constraint violations.

- **Placement** (5,381 people, 1,968 groups, split into 10 districts): CP-SAT placed 88.9% versus
  83.5% for greedy, all ten district solves proven optimal. Total solve time was about 60 s versus
  0.6 s. A single unsplit global solve timed out and returned the labelled greedy fallback.
- **Dispatch** (116 people, 43 groups): greedy dispatched 49.1%, sequential CP-SAT 62.1%, joint
  61.2% (proven optimal in about 0.8 s) using 287 team-minutes versus 706 for sequential.
- One seed, one machine, one run; serving more people can raise total travel.
