"""City-scale synthetic comparison of the greedy baseline and the CP-SAT solvers.

Two seeded scenarios on one synthetic city (about 500 shelters, 22 responder teams). All numbers are
synthetic and the results are measured, never hand-set:

* ``placement``: a very large number of groups compete for beds. Bed stage only (virtual
  self-travel teams, as in ``run.py``), greedy versus CP-SAT.
* ``dispatch``: a smaller set of groups that need a vehicle. Beds and vehicles, greedy versus the
  sequential CP-SAT stages versus the joint model.

Run: ``python optimizer/benchmarks/city_scale.py --seed 7`` (writes JSON next to ``latest.json``).
"""

from __future__ import annotations

import argparse
import json
import math
import random
import time
from datetime import timedelta
from pathlib import Path
from typing import Any

from run import (
    BASE_TIME,
    _entry,
    _surplus_teams,
    measure,
)

from sheltergraph_optimizer.dispatch import assign_dispatch
from sheltergraph_optimizer.greedy import solve_greedy
from sheltergraph_optimizer.joint import solve_joint
from sheltergraph_optimizer.models import (
    Request,
    Shelter,
    Snapshot,
    Team,
    TravelMatrix,
)
from sheltergraph_optimizer.placement import solve_placement

SPECIALITIES = ["women", "family", "medical", "elderly"]
SPECIALITY_WEIGHTS = [0.35, 0.30, 0.20, 0.15]
CITY_KM = 30.0  # a 30 km x 30 km synthetic city
MINUTES_PER_KM = 2.0  # about 30 km/h average, a rough winter-night assumption


def build_city(
    seed: int, n_shelters: int, n_requests: int, n_teams: int, load: float
) -> tuple[Snapshot, dict[str, tuple[float, float]]]:
    """One synthetic city and entity positions in km. ``load`` is demand versus free beds."""
    rng = random.Random(seed)
    shelters: list[Shelter] = []
    for i in range(n_shelters):
        large = rng.random() < 0.15  # 15 percent are large halls of 50-100 beds
        capacity = rng.randint(50, 100) if large else rng.randint(10, 20)
        suitability = ["general"]  # "just resting" shelters accept general demand only
        if rng.random() < 0.5:  # the other half add one speciality (and still take general)
            suitability.append(rng.choices(SPECIALITIES, SPECIALITY_WEIGHTS)[0])
        # winter nights: shelters already hold 30-70 percent of their capacity
        occupied = round(capacity * rng.uniform(0.3, 0.7))
        shelters.append(
            Shelter(
                id=f"s{i:03d}",
                name=f"Shelter {i}",
                lat=0.0,
                lng=0.0,
                capacity=capacity,
                occupied=occupied,
                reserved=0,
                suitability=suitability,
                status="open",
                version=1,
            )  # type: ignore[arg-type]  # fmt: skip
        )
    free = sum(s.capacity - s.occupied for s in shelters)
    requests: list[Request] = []
    people = 0
    target = free * load
    i = 0
    while people < target and i < n_requests:
        size = rng.choices([1, 2, 3, 4, 5, 6], [0.25, 0.25, 0.2, 0.15, 0.1, 0.05])[0]
        roll = rng.random()
        need = ["general"]
        if roll < 0.12:
            need = ["medical"]
        elif roll < 0.27:
            need = ["women"]
        elif roll < 0.42:
            need = ["family"]
        elif roll < 0.50:
            need = ["elderly"]
        requests.append(
            Request(
                id=f"r{i:04d}",
                lat=0.0,
                lng=0.0,
                groupSize=size,
                requirements=need,
                urgency=rng.randint(1, 5),
                createdAt=BASE_TIME + timedelta(minutes=i),
                status="requested",
                version=1,
            )  # type: ignore[arg-type]  # fmt: skip
        )
        people += size
        i += 1
    teams = [
        Team(id=f"t{i:02d}", lat=0.0, lng=0.0, seats=rng.randint(4, 8), available=True, version=1)
        for i in range(n_teams)
    ]
    pos = {
        x.id: (rng.uniform(0, CITY_KM), rng.uniform(0, CITY_KM))
        for x in [*shelters, *requests, *teams]
    }

    def minutes(a: str, b: str) -> int:
        return max(1, round(math.dist(pos[a], pos[b]) * MINUTES_PER_KM))

    entries = []
    for r in requests:
        entries += [_entry(r.id, s.id, minutes(r.id, s.id)) for s in shelters]
        entries += [_entry(t.id, r.id, minutes(t.id, r.id)) for t in teams]
    snapshot = Snapshot(
        snapshotVersion=1, generatedAt=BASE_TIME, shelters=shelters, requests=requests,
        teams=teams, committedAssignments=[], travel=TravelMatrix(entries=entries),
    )  # fmt: skip
    return snapshot, pos


def _row(name: str, snap: Snapshot, plan: Any, started: float, extra_ms: float = 0.0) -> dict:
    elapsed = (time.perf_counter() - started) * 1000 + extra_ms
    people = sum(r.groupSize for r in snap.requests)
    m = measure(snap, plan, [])
    return {
        "run": name,
        "total_people": people,
        "total_groups": len(snap.requests),
        "placed_people": m["placed_people"],
        "dispatched_people": m["dispatched_people"],
        "placed_pct": round(100 * m["placed_people"] / people, 2),
        "dispatched_pct": round(100 * m["dispatched_people"] / people, 2),
        "weighted_unmatched": m["weighted_unmatched_placement"],
        "shelter_minutes": m["shelter_minutes"],
        "team_minutes": m["team_minutes"],
        "violations": m["violations"],
        "status": m["status"],
        "runtime_ms": round(elapsed, 1),
    }


def run_placement(seed: int, limit_ms: int, n_shelters: int, load: float) -> list[dict]:
    snap, _ = build_city(seed, n_shelters, 5000, 22, load)
    surplus = _surplus_teams(snap)
    rows = []
    t0 = time.perf_counter()
    rows.append(_row("greedy", surplus, solve_greedy(surplus), t0))
    t0 = time.perf_counter()
    rows.append(_row("cpsat", surplus, solve_placement(surplus, time_limit_ms=limit_ms), t0))
    return rows


def run_pruned(seed: int, limit_ms: int, n_shelters: int, load: float, nearest: int) -> list[dict]:
    """One city-wide model where each group may only use its ``nearest`` closest shelters."""
    snap, _ = build_city(seed, n_shelters, 5000, 22, load)
    shelter_ids = {s.id for s in snap.shelters}
    by_request: dict[str, list[Any]] = {}
    others = []
    for e in snap.travel.entries:
        if e.fromId.startswith("r") and e.toId in shelter_ids:
            by_request.setdefault(e.fromId, []).append(e)
        else:
            others.append(e)
    kept = [
        e for items in by_request.values() for e in sorted(items, key=lambda x: x.minutes)[:nearest]
    ]
    pruned = snap.model_copy(update={"travel": TravelMatrix(entries=[*kept, *others])})
    surplus = _surplus_teams(pruned)
    rows = []
    t0 = time.perf_counter()
    rows.append(_row("greedy", surplus, solve_greedy(surplus), t0))
    t0 = time.perf_counter()
    rows.append(_row("cpsat", surplus, solve_placement(surplus, time_limit_ms=limit_ms), t0))
    return rows


def run_dispatch(seed: int, limit_ms: int, n_shelters: int, load: float) -> list[dict]:
    snap, _ = build_city(seed, n_shelters, 5000, 22, load)
    rows = []
    t0 = time.perf_counter()
    rows.append(_row("greedy", snap, solve_greedy(snap), t0))
    t0 = time.perf_counter()
    placed = solve_placement(snap, time_limit_ms=limit_ms)
    t1 = time.perf_counter()
    plan = assign_dispatch(snap, placed, time_limit_ms=limit_ms)
    rows.append(_row("cpsat_sequential", snap, plan, t1, extra_ms=(t1 - t0) * 1000))
    t0 = time.perf_counter()
    rows.append(_row("joint", snap, solve_joint(snap, time_limit_ms=limit_ms), t0))
    return rows


def run_districts(
    seed: int, limit_ms: int, n_shelters: int, load: float, grid: tuple[int, int]
) -> dict:
    """Split the city into districts and solve each one independently (beds only)."""
    snap, pos = build_city(seed, n_shelters, 5000, 22, load)
    cols, rows_n = grid
    cell = CITY_KM / cols, CITY_KM / rows_n

    def district(entity_id: str) -> int:
        x, y = pos[entity_id]
        return min(int(y // cell[1]), rows_n - 1) * cols + min(int(x // cell[0]), cols - 1)

    out: dict[str, Any] = {"districts": cols * rows_n, "per_district": []}
    totals = {
        "greedy": [0, 0, 0.0, 0.0],
        "cpsat": [0, 0, 0.0, 0.0],
    }  # placed, people, sum ms, max ms
    statuses: dict[str, int] = {}
    for d in range(cols * rows_n):
        shelters = [s for s in snap.shelters if district(s.id) == d]
        requests = [r for r in snap.requests if district(r.id) == d]
        if not shelters or not requests:
            continue
        ids = {x.id for x in [*shelters, *requests]}
        sub = snap.model_copy(
            update={
                "shelters": shelters,
                "requests": requests,
                "teams": [],
                "travel": TravelMatrix(
                    entries=[e for e in snap.travel.entries if e.fromId in ids and e.toId in ids]
                ),
            }
        )
        surplus = _surplus_teams(sub)
        t0 = time.perf_counter()
        g = _row("greedy", surplus, solve_greedy(surplus), t0)
        t0 = time.perf_counter()
        c = _row("cpsat", surplus, solve_placement(surplus, time_limit_ms=limit_ms), t0)
        for name, row in (("greedy", g), ("cpsat", c)):
            totals[name][0] += row["placed_people"]
            totals[name][1] += row["total_people"]
            totals[name][2] += row["runtime_ms"]
            totals[name][3] = max(totals[name][3], row["runtime_ms"])
        statuses[c["status"]] = statuses.get(c["status"], 0) + 1
        out["per_district"].append(
            {
                "district": d,
                "shelters": len(shelters),
                "groups": len(requests),
                "greedy": g,
                "cpsat": c,
            }
        )
    for name, (placed, people, total_ms, max_ms) in totals.items():
        out[name] = {
            "placed_people": placed,
            "total_people": people,
            "placed_pct": round(100 * placed / people, 2),
            "runtime_sum_ms": round(total_ms, 1),
            "runtime_slowest_district_ms": round(max_ms, 1),
        }
    out["cpsat_status_counts"] = statuses
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--shelters", type=int, default=500)
    ap.add_argument("--placement-load", type=float, default=1.0)
    ap.add_argument("--dispatch-load", type=float, default=0.02)
    ap.add_argument("--time-limit-ms", type=int, default=30000)
    ap.add_argument(
        "--out", type=Path, default=Path("optimizer/benchmarks/results/city_scale.json")
    )
    ap.add_argument("--nearest", type=int, default=30)
    ap.add_argument(
        "--only", choices=["placement", "districts", "pruned", "dispatch"], default=None
    )
    args = ap.parse_args()
    out: dict[str, Any] = {"args": {k: str(v) for k, v in vars(args).items()}}
    if args.only in (None, "placement"):
        out["placement"] = run_placement(
            args.seed, args.time_limit_ms, args.shelters, args.placement_load
        )
        print(json.dumps(out["placement"], indent=1))
    if args.only in (None, "districts"):
        out["districts"] = run_districts(
            args.seed, args.time_limit_ms, args.shelters, args.placement_load, (5, 2)
        )
        print(
            json.dumps({k: v for k, v in out["districts"].items() if k != "per_district"}, indent=1)
        )
    if args.only in (None, "pruned"):
        out["pruned"] = run_pruned(
            args.seed, args.time_limit_ms, args.shelters, args.placement_load, args.nearest
        )
        print(json.dumps(out["pruned"], indent=1))
    if args.only in (None, "dispatch"):
        out["dispatch"] = run_dispatch(
            args.seed, args.time_limit_ms, args.shelters, args.dispatch_load
        )
        print(json.dumps(out["dispatch"], indent=1))
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(out, indent=2), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
