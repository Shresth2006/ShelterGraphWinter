"""Bar charts for the README, drawn only from measured benchmark output.

Inputs: ``results/latest.json`` (``run.py``) and, if present, ``results/city_scale.json``
(``city_scale.py``). Output: PNG files in ``docs/benchmarks``. Needs ``pip install matplotlib``.

Run: ``python optimizer/benchmarks/plots.py``
"""

from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path
from typing import Any

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from run import generate_scenario  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
RESULTS = ROOT / "optimizer" / "benchmarks" / "results"
OUT = ROOT / "docs" / "benchmarks"

SURFACE = "#ffffff"
INK = "#191919"
INK2 = "#666666"
GRID = "#e6e6e6"
GREEDY = "#f47230"  # categorical slot 2 (orange)
CPSAT = "#257de0"  # categorical slot 1 (blue)
JOINT = "#00b894"  # categorical slot 3 (aqua)

KIND_LABEL = {
    "balanced": "Balanced demand",
    "scarcity": "Bed scarcity",
    "category_restriction": "Category restrictions",
    "indivisible_groups": "Large indivisible groups",
    "unreachable_routes": "Unreachable routes",
    "team_shortage": "Team shortage",
    "sudden_closure": "Sudden shelter closure",
}


def _style(ax: Any) -> None:
    ax.set_facecolor(SURFACE)
    for side in ("top", "right", "left"):
        ax.spines[side].set_visible(False)
    ax.spines["bottom"].set_color(GRID)
    ax.tick_params(colors=INK2, labelsize=9, length=0)
    ax.xaxis.grid(True, color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)


def _figure(w: float, h: float) -> tuple[Any, Any]:
    fig, ax = plt.subplots(figsize=(w, h), dpi=160, facecolor=SURFACE)
    _style(ax)
    return fig, ax


def _pct(values: list[float], q: float) -> float:
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, round(q * (len(ordered) - 1)))]


def _hbars(
    ax: Any, labels: list[str], series: list[tuple[str, str, list[float]]], fmt: str
) -> None:
    n = len(series)
    height = 0.8 / n
    for j, (name, colour, values) in enumerate(series):
        ys = [i + (j - (n - 1) / 2) * height for i in range(len(labels))]
        ax.barh(
            ys,
            values,
            height=height * 0.9,
            color=colour,
            label=name,
            edgecolor=SURFACE,
            linewidth=1.5,
        )
        top = max(max(v) for _, _, v in series)
        for y, v in zip(ys, values, strict=True):
            ax.text(
                v + top * 0.012, y, fmt.format(v), va="center", ha="left", fontsize=8, color=INK
            )
    ax.set_yticks(range(len(labels)), labels, color=INK, fontsize=9)
    ax.invert_yaxis()


def _legend(ax: Any, loc: str = "") -> None:
    """Legend in its own row under the title, never over the bars."""
    handles, names = ax.get_legend_handles_labels()
    leg = ax.figure.legend(
        handles, names, loc="upper left", bbox_to_anchor=(0.01, 0.925),
        ncol=len(names), frameon=False, fontsize=9, labelcolor=INK,
    )  # fmt: skip
    for h in leg.legend_handles:
        h.set_edgecolor(SURFACE)


def _note(fig: Any, text: str) -> None:
    fig.text(0.01, 0.005, text, fontsize=7.5, color=INK2, ha="left", va="bottom")


def benchmark_people_served(rows: list[dict[str, Any]], meta: dict[str, str]) -> None:
    total: dict[tuple[str, int], int] = {}
    for kind, seed in {(r["kind"], r["seed"]) for r in rows}:
        snapshot, _ = generate_scenario(kind, seed, int(meta["scale"]))
        total[(kind, seed)] = sum(r.groupSize for r in snapshot.requests)
    per: dict[str, dict[str, list[tuple[int, int]]]] = defaultdict(lambda: defaultdict(list))
    for r in rows:
        if r["run"] in ("greedy_placement", "cpsat_placement"):
            per[r["kind"]][r["run"]].append((r["placed_people"], total[(r["kind"], r["seed"])]))
    kinds = [k for k in KIND_LABEL if k in per]

    def share(run: str, kind: str | None) -> float:
        pairs = [p for k in per for p in per[k][run]] if kind is None else per[kind][run]
        return 100 * sum(a for a, _ in pairs) / sum(b for _, b in pairs)

    labels = [KIND_LABEL[k] for k in kinds] + ["All 100 scenarios"]
    greedy = [share("greedy_placement", k) for k in kinds] + [share("greedy_placement", None)]
    cpsat = [share("cpsat_placement", k) for k in kinds] + [share("cpsat_placement", None)]
    fig, ax = _figure(8.4, 4.6)
    _hbars(
        ax,
        labels,
        [("Greedy baseline", GREEDY, greedy), ("CP-SAT optimizer", CPSAT, cpsat)],
        "{:.1f}%",
    )
    ax.set_xlim(0, 112)
    ax.set_xlabel(
        "People placed in a suitable bed (% of people requesting)", color=INK2, fontsize=9
    )
    fig.suptitle(
        "Share of people placed: CP-SAT vs greedy", x=0.01, ha="left", fontsize=12, color=INK
    )
    _legend(ax)
    _note(
        fig,
        f"Synthetic seeded scenarios ({meta['n_scenarios']} runs, seed {meta['seed']}, "
        f"{meta['time_limit_ms']} ms solver limit). Bed stage only, same data for both methods.",
    )
    fig.tight_layout(rect=(0, 0.03, 1, 0.87))
    fig.savefig(OUT / "people-served-by-scenario.png", facecolor=SURFACE)
    plt.close(fig)


def benchmark_response_time(rows: list[dict[str, Any]], meta: dict[str, str]) -> None:
    def times(run: str) -> list[float]:
        return [r["runtime_ms"] for r in rows if r["run"] == run]

    groups = [
        ("Bed placement only", "greedy_placement", "cpsat_placement"),
        ("Beds + vehicles (end to end)", "greedy_e2e", "cpsat_e2e"),
    ]
    fig, axes = plt.subplots(1, 2, figsize=(8.4, 3.6), dpi=160, facecolor=SURFACE, sharex=False)
    for ax, (title, g, c) in zip(axes, groups, strict=True):
        _style(ax)
        labels = ["Median (p50)", "Slow case (p95)"]
        greedy = [_pct(times(g), 0.5), _pct(times(g), 0.95)]
        cpsat = [_pct(times(c), 0.5), _pct(times(c), 0.95)]
        _hbars(
            ax,
            labels,
            [("Greedy baseline", GREEDY, greedy), ("CP-SAT optimizer", CPSAT, cpsat)],
            "{:,.0f} ms",
        )
        ax.set_xlim(0, max(cpsat) * 1.3)
        ax.set_title(title, loc="left", fontsize=10, color=INK)
        ax.set_xlabel("Solver response time (ms)", color=INK2, fontsize=9)
    _legend(axes[1])
    fig.suptitle(
        "Response time per plan: greedy vs CP-SAT", x=0.01, ha="left", fontsize=12, color=INK
    )
    _note(
        fig,
        f"Same {meta['n_scenarios']} synthetic scenarios (20 shelters, 50 requests each), one CPU.",
    )
    fig.tight_layout(rect=(0, 0.04, 1, 0.82))
    fig.savefig(OUT / "response-time.png", facecolor=SURFACE)
    plt.close(fig)


def city_charts(city: dict[str, Any]) -> None:
    args = city["args"]
    pruned = city.get("placement_pruned") or {}
    disp = {r["run"]: r for r in city.get("dispatch", [])}
    if pruned:
        cats = [("normal", "Cold night"), ("severe", "Severe cold night")]
        pick = lambda k, run: next(r for r in pruned[k] if r["run"] == run)  # noqa: E731
        fig, ax = _figure(7.6, 3.6)
        _hbars(
            ax,
            [f"{label}\n({pick(k, 'greedy')['total_people']:,} people)" for k, label in cats],
            [
                ("Greedy baseline", GREEDY, [pick(k, "greedy")["placed_pct"] for k, _ in cats]),
                ("CP-SAT optimizer", CPSAT, [pick(k, "cpsat")["placed_pct"] for k, _ in cats]),
            ],
            "{:.1f}%",
        )
        ax.set_xlim(0, 112)
        ax.set_xlabel(
            f"% of people placed in a suitable bed ({args['shelters']} shelters, "
            f"each group considers its {args['nearest_shelters']} nearest)",
            color=INK2,
            fontsize=9,
        )
        fig.suptitle(
            "City scale: share of people placed", x=0.01, ha="left", fontsize=12, color=INK
        )
        _legend(ax, "lower right")
        _note(
            fig,
            "Synthetic city, beds only. CP-SAT stopped at 60 s (best plan found).",
        )
        fig.tight_layout(rect=(0, 0.05, 1, 0.86))
        fig.savefig(OUT / "city-people-placed.png", facecolor=SURFACE)
        plt.close(fig)
    if disp:
        runs = [
            ("greedy", "Greedy baseline", GREEDY),
            ("cpsat_sequential", "CP-SAT, two stages", CPSAT),
            ("joint", "CP-SAT, joint model", JOINT),
        ]
        fig, ax = _figure(7.4, 3.3)
        _hbars(
            ax,
            ["People placed and collected by a team"],
            [(name, col, [disp[k]["dispatched_pct"]]) for k, name, col in runs if k in disp],
            "{:.1f}%",
        )
        ax.set_xlim(0, 112)
        first = next(iter(disp.values()))
        ax.set_xlabel(
            f"% of {first['total_people']:,} people ({first['total_groups']} groups) served, "
            f"{args.get('dispatch_teams', 22)} teams, one trip each",
            color=INK2,
            fontsize=9,
        )
        fig.suptitle(
            "City scale, rescue dispatch (500 shelters, 22 teams)",
            x=0.01,
            ha="left",
            fontsize=12,
            color=INK,
        )
        _legend(ax, "lower right")
        _note(fig, "Synthetic city. 'Served' = has a bed and a team assigned. One trip per team.")
        fig.tight_layout(rect=(0, 0.05, 1, 0.86))
        fig.savefig(OUT / "city-dispatch-served.png", facecolor=SURFACE)
        plt.close(fig)
    panels = []
    if pruned:
        panels.append(
            (
                "Bed placement (cold night)",
                [
                    ("Greedy baseline", GREEDY, pick("normal", "greedy")["runtime_ms"] / 1000),
                    ("CP-SAT optimizer", CPSAT, pick("normal", "cpsat")["runtime_ms"] / 1000),
                ],
            )
        )
    if disp:
        panels.append(
            (
                "Rescue dispatch (22 teams)",
                [(name, col, disp[k]["runtime_ms"] / 1000) for k, name, col in runs if k in disp],
            )
        )
    if panels:
        fig, axes = plt.subplots(1, len(panels), figsize=(8.6, 3.4), dpi=160, facecolor=SURFACE)
        axes = [axes] if len(panels) == 1 else list(axes)
        for ax, (title, items) in zip(axes, panels, strict=True):
            _style(ax)
            for i, (_, col, val) in enumerate(items):
                ax.barh(i, val, height=0.6, color=col, edgecolor=SURFACE, linewidth=1.5)
                ax.text(val + max(v for *_, v in items) * 0.02, i, f"{val:.1f} s", va="center",
                        fontsize=8, color=INK)  # fmt: skip
            ax.set_yticks(range(len(items)), [n for n, *_ in items], color=INK, fontsize=9)
            ax.invert_yaxis()
            ax.set_xlim(0, max(v for *_, v in items) * 1.3)
            ax.set_title(title, loc="left", fontsize=10, color=INK)
            ax.set_xlabel("Wall-clock time to a plan (seconds)", color=INK2, fontsize=9)
        fig.suptitle(
            "City scale: how long each method takes", x=0.01, ha="left", fontsize=12, color=INK
        )
        _note(
            fig,
            "Same synthetic city and machine. CP-SAT limits: 60 s beds, 30 s dispatch.",
        )
        fig.tight_layout(rect=(0, 0.05, 1, 0.93))
        fig.savefig(OUT / "city-response-time.png", facecolor=SURFACE)
        plt.close(fig)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    latest = json.loads((RESULTS / "latest.json").read_text(encoding="utf-8"))
    rows, meta = latest["rows"], latest["args"]
    benchmark_people_served(rows, meta)
    benchmark_response_time(rows, meta)
    city_path = RESULTS / "city_scale.json"
    if city_path.exists():
        city_charts(json.loads(city_path.read_text(encoding="utf-8")))
    print("wrote", ", ".join(sorted(p.name for p in OUT.glob("*.png"))))


if __name__ == "__main__":
    main()
