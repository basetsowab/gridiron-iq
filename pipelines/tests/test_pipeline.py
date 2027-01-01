"""Uses small SYNTHETIC tables only."""

import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).parents[2]
sys.path[:0] = [str(ROOT / "ml/performance_forecasting"), str(ROOT / "pipelines")]

import forecast  # noqa: E402


def stats(seasons=range(2012, 2026), n=40):
    rng = np.random.default_rng(1)
    skill = rng.uniform(20, 90, n)
    return pd.DataFrame([
        {"player_id": f"p{i}", "season": s, "position_group": "WR", "games": 16, "age": 25,
         "receiving_yards": (skill[i] + rng.normal(0, 5)) * 16}
        for s in seasons for i in range(n)])


def test_features_never_use_later_seasons():
    table = stats()
    changed = table.copy()
    changed.loc[changed.season > 2020, "receiving_yards"] = 0
    a = forecast.rows_for(table, "WR", "receiving_yards", 2020)
    b = forecast.rows_for(changed, "WR", "receiving_yards", 2020)
    pd.testing.assert_frame_equal(a, b)


def test_pairs_stop_at_last_complete_season():
    pairs = forecast.pairs_for(stats(), "WR", "receiving_yards", 2023)
    assert pairs.season.max() == 2022


def test_walk_forward_reports_baselines_and_interval():
    pairs = forecast.pairs_for(stats(), "WR", "receiving_yards", 2025)
    metrics, (low, high) = forecast.walk_forward(pairs)
    assert low < 0 < high
    assert metrics["modelMae"] < metrics["lastSeasonMae"]
    assert metrics["testSeasons"][-1] == 2025


def test_roster_offers_only_current_players_with_plain_status():
    import export_static

    def player(pid, status, detail="A01", team="KC"):
        return {"id": pid, "name": pid, "position": "WR", "team": team, "headshotUrl": None,
                "jerseyNumber": 1, "status": status, "statusDetail": detail}

    out = export_static.roster({"updatedAt": "x", "sources": [], "players": [
        player("a", "ACT"), player("b", "ACT", "I01"), player("c", "RES", "R01"), player("d", "RES", "R04"),
        player("e", "DEV", "P01"), player("f", "RET"), player("g", "CUT"), player("h", None, None, None)]})
    assert {p["id"]: p["status"] for p in out["players"]} == {
        "a": "active", "b": "inactive", "c": "ir", "d": "reserve", "e": "practice"}
