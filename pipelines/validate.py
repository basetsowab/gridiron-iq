"""Fail the build if generated data looks wrong. Run after export_static.py."""

import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).parents[1]
DATA = ROOT / "artifacts/gridiron-iq/public/feeds"
# Markers of competition data, which must never be published.
FORBIDDEN = ("combine_tracking", "game_tracking", "ngs_athleticism", "ngs_final_score")


def check(data: Path) -> list[str]:
    problems: list[str] = []
    load = lambda name: json.loads((data / name).read_text())
    meta, teams = load("meta.json"), load("teams.json")["items"]
    rows = load(f"season-{meta['season']}.json")
    if len(teams) != 32:
        problems.append(f"expected 32 teams, got {len(teams)}")
    if any(not (t.get("color") and t.get("accentColor") and "logoUrl" in t) for t in teams):
        problems.append("incomplete team configuration")
    if sum(t["wins"] for t in teams) != sum(t["losses"] for t in teams):
        problems.append("league wins and losses differ")
    if len(rows) < 1500:
        problems.append(f"only {len(rows)} players this season")
    if len({r["id"] for r in rows}) != len(rows):
        problems.append("duplicate player ids")
    if meta["latestCompletedWeek"] >= 4 and sum(bool(r["stats"]) for r in rows) < 800:
        problems.append("too few players with statistics")
    if len(load("roster.json")["players"]) < 1500:
        problems.append("current roster list is too small")
    models = load("models.json")["models"]
    if not models or not all(math.isfinite(m["metrics"]["modelMae"]) for m in models):
        problems.append("model evaluation missing or not finite")
    for path in data.rglob("*.json"):
        text = path.read_text()
        if any(marker in text for marker in FORBIDDEN):
            problems.append(f"restricted competition content in {path.name}")
        if path.parent.name == "players":
            for f in json.loads(text)["forecasts"]:
                if not 0 <= f["low"] <= f["high"] or not math.isfinite(f["value"]):
                    problems.append(f"bad forecast interval in {path.name}")
    return problems


if __name__ == "__main__":
    found = check(DATA)
    for problem in found[:20]:
        print("ERROR:", problem)
    print("Validation", "failed" if found else "passed")
    sys.exit(1 if found else 0)
