"""Train the forecast models and write ml/performance_forecasting/model.json.

The file holds plain coefficients and evaluation results (no pickles).
"""

import io
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).parents[1]
sys.path.insert(0, str(ROOT / "ml/performance_forecasting"))
sys.path.insert(0, str(ROOT / "pipelines"))

import forecast  # noqa: E402
from nflverse import RELEASES, fetch  # noqa: E402

FIRST_SEASON = 2012
OUT = ROOT / "ml/performance_forecasting/model.json"


def read(path: str) -> pd.DataFrame:
    return pd.read_csv(io.BytesIO(fetch(f"{RELEASES}/{path}")), low_memory=False)


def main() -> None:
    games = read("schedules/games.csv")
    regular = games[games.game_type == "REG"]
    finished = regular.groupby("season").home_score.apply(lambda s: s.notna().all())
    last_complete = int(finished[finished].index.max())
    players = read("players/players.csv")
    stats = pd.concat(read(f"stats_player/stats_player_reg_{y}.csv") for y in range(FIRST_SEASON, last_complete + 1))
    stats = forecast.prepare(stats, dict(zip(players.gsis_id, players.birth_date)))
    OUT.write_text(json.dumps({
        "trainedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "trainedThrough": last_complete, "firstSeason": FIRST_SEASON,
        "minGames": forecast.MIN_GAMES, "features": forecast.FEATURES,
        "models": forecast.train(stats, last_complete),
    }, indent=1, allow_nan=False))
    for m in json.loads(OUT.read_text())["models"]:
        print(m["group"], m["stat"], m["metrics"])


if __name__ == "__main__":
    main()
