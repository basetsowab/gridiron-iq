"""Next-season, per-game performance forecasts.

Ridge regression on the two previous regular seasons, age and games played.
Every test season is predicted by a model trained only on earlier seasons, and
compared with two baselines. Targets are conditional on the player appearing in
MIN_GAMES games the following season (survivorship bias; see the notes).
"""

import numpy as np
import pandas as pd

MIN_GAMES = 6
ALPHA = 10.0
TEST_SEASONS = 7
INTERVAL = (0.10, 0.90)

# (position group, stat column, label)
TARGETS = [
    ("QB", "passing_yards", "Passing yards per game"),
    ("QB", "passing_tds", "Passing touchdowns per game"),
    ("RB", "rushing_yards", "Rushing yards per game"),
    ("RB", "receiving_yards", "Receiving yards per game"),
    ("WR", "receiving_yards", "Receiving yards per game"),
    ("WR", "receptions", "Receptions per game"),
    ("TE", "receiving_yards", "Receiving yards per game"),
    ("TE", "receptions", "Receptions per game"),
    ("DL", "def_sacks", "Sacks per game"),
    ("LB", "tackles", "Tackles per game"),
    ("DB", "tackles", "Tackles per game"),
]
FEATURES = ["last", "previous", "has_previous", "games", "age"]


def prepare(stats: pd.DataFrame, birth_dates: dict) -> pd.DataFrame:
    stats = stats.copy()
    stats["tackles"] = stats[["def_tackles_solo", "def_tackles_with_assist", "def_tackle_assists"]].fillna(0).sum(axis=1)
    born = pd.to_datetime(stats.player_id.map(birth_dates), errors="coerce")
    stats["age"] = stats.season - born.dt.year
    return stats


def rows_for(stats: pd.DataFrame, group: str, column: str, season: int) -> pd.DataFrame:
    """Feature rows built from `season` and earlier only."""
    part = stats[stats.position_group == group]
    now = part[part.season == season].drop_duplicates("player_id").set_index("player_id")
    now = now[now.games >= (MIN_GAMES if season < part.season.max() else 1)]
    before = part[part.season == season - 1].drop_duplicates("player_id").set_index("player_id")
    frame = pd.DataFrame(index=now.index)
    frame["last"] = now[column].fillna(0) / now.games
    previous = (before[column].fillna(0) / before.games).reindex(now.index)
    frame["has_previous"] = previous.notna().astype(float)
    frame["previous"] = previous.fillna(frame["last"])
    frame["games"] = now.games
    frame["age"] = now.age.fillna(now.age.median()).fillna(26)
    frame = frame[now.games >= MIN_GAMES]
    frame["season"] = season
    return frame


def pairs_for(stats: pd.DataFrame, group: str, column: str, last_complete: int) -> pd.DataFrame:
    """Features from season t joined to the outcome in season t+1 (t+1 complete)."""
    frames = []
    for season in range(int(stats.season.min()), last_complete):
        features = rows_for(stats, group, column, season)
        after = stats[(stats.position_group == group) & (stats.season == season + 1) & (stats.games >= MIN_GAMES)]
        after = after.drop_duplicates("player_id").set_index("player_id")
        features["target"] = (after[column].fillna(0) / after.games).reindex(features.index)
        frames.append(features.dropna(subset=["target"]))
    return pd.concat(frames)


def fit(table: pd.DataFrame) -> dict:
    x = table[FEATURES].to_numpy(float)
    mean, scale = x.mean(axis=0), x.std(axis=0)
    scale[scale == 0] = 1
    z = (x - mean) / scale
    y = table.target.to_numpy(float)
    weights = np.linalg.solve(z.T @ z + ALPHA * np.eye(z.shape[1]), z.T @ (y - y.mean()))
    return {"mean": mean.tolist(), "scale": scale.tolist(), "weights": weights.tolist(), "intercept": float(y.mean())}


def predict(model: dict, table: pd.DataFrame) -> np.ndarray:
    z = (table[FEATURES].to_numpy(float) - model["mean"]) / np.array(model["scale"])
    return np.clip(z @ np.array(model["weights"]) + model["intercept"], 0, None)


def walk_forward(pairs: pd.DataFrame) -> tuple[dict, list]:
    seasons = sorted(pairs.season.unique())[-TEST_SEASONS:]
    errors = {"model": [], "lastSeason": [], "twoSeasonAverage": []}
    residuals = []
    for season in seasons:
        # A row from season s has an outcome in s+1, known once s+1 <= season.
        train, test = pairs[pairs.season < season], pairs[pairs.season == season]
        predicted = predict(fit(train), test)
        actual = test.target.to_numpy()
        residuals.extend(actual - predicted)
        errors["model"].extend(np.abs(actual - predicted))
        errors["lastSeason"].extend(np.abs(actual - test["last"]))
        errors["twoSeasonAverage"].extend(np.abs(actual - (test["last"] + test.previous) / 2))
    metrics = {f"{k}Mae": round(float(np.mean(v)), 4) for k, v in errors.items()}
    metrics["testRows"] = len(errors["model"])
    metrics["testSeasons"] = [int(s) + 1 for s in seasons]
    metrics["beatsBaselines"] = bool(metrics["modelMae"] < min(metrics["lastSeasonMae"], metrics["twoSeasonAverageMae"]))
    return metrics, [float(q) for q in np.quantile(residuals, INTERVAL)]


def train(stats: pd.DataFrame, last_complete: int) -> list[dict]:
    models = []
    for group, column, label in TARGETS:
        pairs = pairs_for(stats, group, column, last_complete)
        metrics, interval = walk_forward(pairs)
        models.append({"group": group, "stat": column, "label": label, "trainRows": len(pairs),
                       "model": fit(pairs), "interval": interval, "metrics": metrics})
    return models
