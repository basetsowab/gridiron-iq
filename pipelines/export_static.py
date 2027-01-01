"""Turn the data snapshot and trained models into the website's JSON files.

No network access and no third-party packages beyond numpy/pandas.
"""

import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).parents[1]
sys.path.insert(0, str(ROOT / "ml/performance_forecasting"))

import forecast  # noqa: E402
import pandas as pd  # noqa: E402

SNAPSHOT = ROOT / "artifacts/api-server/src/data/snapshot.json"
MODEL = ROOT / "ml/performance_forecasting/model.json"
OUT = ROOT / "artifacts/gridiron-iq/public/feeds"
SUMMARY = ("id", "name", "position", "team", "headshotUrl")
# Snapshot field -> column name used by the models.
COLUMNS = {"passingYards": "passing_yards", "passingTds": "passing_tds", "rushingYards": "rushing_yards",
           "receivingYards": "receiving_yards", "receptions": "receptions", "sacks": "def_sacks", "tackles": "tackles"}
GROUPS = {"QB": "QB", "RB": "RB", "FB": "RB", "HB": "RB", "WR": "WR", "TE": "TE",
          **dict.fromkeys(["DE", "DT", "DL", "NT"], "DL"),
          **dict.fromkeys(["LB", "ILB", "MLB", "OLB"], "LB"),
          **dict.fromkeys(["CB", "DB", "S", "SS", "FS", "SAF"], "DB")}


def forecasts(snapshot: dict, trained: dict) -> dict:
    """player id -> forecasts for the season after the snapshot season."""
    season = snapshot["season"]
    rows = []
    for p in snapshot["players"]:
        born = p.get("birthDate")
        for s in p["seasons"]:
            if s["season"] >= season - 1 and p["position"] in GROUPS:
                rows.append({"player_id": p["id"], "season": s["season"], "games": s["games"],
                             "position_group": GROUPS[p["position"]],
                             "age": s["season"] - int(born[:4]) if born else float("nan"),
                             **{column: s[key] for key, column in COLUMNS.items()}})
    stats = pd.DataFrame(rows)
    active = {p["id"] for p in snapshot["players"] if p["team"]}
    out: dict = {}
    for m in trained["models"]:
        table = forecast.rows_for(stats, m["group"], m["stat"], season)
        table = table[table.index.isin(active)]
        if table.empty:
            continue
        low, high = m["interval"]
        for player, value, last in zip(table.index, forecast.predict(m["model"], table), table["last"]):
            out.setdefault(player, []).append({
                "stat": m["stat"], "label": m["label"], "season": season + 1,
                "value": round(float(value), 3), "low": round(max(0.0, float(value) + low), 3),
                "high": round(max(0.0, float(value) + high), 3), "current": round(float(last), 3),
                "beatsBaselines": m["metrics"]["beatsBaselines"],
            })
    return out


def roster_status(status: str | None, detail: str | None) -> str | None:
    """Plain roster status for current players; None for cut, retired or unclear codes."""
    if status == "ACT":
        return "inactive" if (detail or "").startswith("I") else "active"
    if status == "RES":
        return "ir" if detail == "R01" else "reserve"
    return {"DEV": "practice", "INA": "inactive", "EXE": "exempt"}.get(status)


def roster(snapshot: dict) -> dict:
    """Current players offered in the favorite-player selector."""
    updated = next((s["sourceUpdatedAt"] for s in snapshot["sources"] if s["name"] == "Team rosters"),
                   snapshot["updatedAt"])
    players = []
    for p in snapshot["players"]:
        status = roster_status(p.get("status"), p.get("statusDetail"))
        if p["team"] and status:
            players.append({**{k: p[k] for k in SUMMARY}, "jersey": p.get("jerseyNumber"), "status": status})
    return {"updatedAt": updated, "players": sorted(players, key=lambda p: p["name"])}


def write(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, separators=(",", ":"), allow_nan=False))


def export(snapshot: dict, trained: dict, out: Path) -> None:
    shutil.rmtree(out, ignore_errors=True)
    season, players = snapshot["season"], snapshot["players"]
    predicted = forecasts(snapshot, trained)
    years = sorted({s["season"] for p in players for s in p["seasons"]}, reverse=True)

    for year in years:
        rows = []
        for p in players:
            stats = next((s for s in p["seasons"] if s["season"] == year), None)
            # Rostered players without statistics appear in the current season only.
            if stats is None and not (year == season and p["team"]):
                continue
            row = {k: p[k] for k in SUMMARY}
            row["team"] = stats["team"] if stats else p["team"]
            row["rosterTeam"] = p["team"]
            row["stats"] = stats
            rows.append(row)
        write(out / f"season-{year}.json", rows)

    for p in players:
        write(out / f"players/{p['id']}.json", {**p, "forecasts": predicted.get(p["id"], [])})

    played = [g for g in snapshot["games"] if g["homeScore"] is not None]
    write(out / "meta.json", {
        "season": season, "latestCompletedWeek": snapshot["latestCompletedWeek"],
        "updatedAt": snapshot["updatedAt"], "playerCount": len(players), "gamesPlayed": len(played),
        "seasons": years, "positions": sorted({p["position"] for p in players if p["position"]}),
    })
    write(out / "teams.json", {"season": season, "items": snapshot["teams"]})
    write(out / "games.json", snapshot["games"])
    write(out / "roster.json", roster(snapshot))
    write(out / "sources.json", {"items": snapshot["sources"]})
    write(out / "models.json", {
        **{k: trained[k] for k in ("trainedAt", "trainedThrough", "firstSeason", "minGames")},
        "forecastSeason": season + 1,
        "models": [{k: m[k] for k in ("group", "stat", "label", "trainRows", "metrics")} for m in trained["models"]],
    })


if __name__ == "__main__":
    export(json.loads(SNAPSHOT.read_text()), json.loads(MODEL.read_text()), OUT)
    print("Wrote", sum(1 for _ in OUT.rglob("*.json")), "files to", OUT.relative_to(ROOT))
