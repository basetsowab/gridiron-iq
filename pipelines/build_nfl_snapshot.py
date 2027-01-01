"""Build the website's data snapshot from nflverse releases (CC BY 4.0).

Run: python pipelines/build_nfl_snapshot.py
"""

import io
import json
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from nflverse import API, RELEASES, fetch

HISTORY = 6  # seasons shown on the site
OUT = Path(__file__).parents[1] / "artifacts/api-server/src/data/snapshot.json"

sources = []


def load(tag: str, files: list[str], name: str, coverage: str) -> list[pd.DataFrame]:
    updated = {a["name"]: a["updated_at"] for a in json.loads(fetch(f"{API}/{tag}"))["assets"]}
    frames = [pd.read_csv(io.BytesIO(fetch(f"{RELEASES}/{tag}/{f}")), low_memory=False) for f in files]
    sources.append({
        "name": name,
        "url": f"https://github.com/nflverse/nflverse-data/releases/tag/{tag}",
        "license": "CC BY 4.0",
        "coverage": coverage,
        "records": int(sum(len(f) for f in frames)),
        "sourceUpdatedAt": max(updated[f] for f in files),
        "collectedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    })
    return frames


def clean(v):
    if v is None or (not isinstance(v, str) and pd.isna(v)):
        return None
    return v.item() if hasattr(v, "item") else v


def whole(v):
    v = clean(v)
    return None if v is None else int(v)


games, = load("schedules", ["games.csv"], "Schedules and scores", "1999-present")
# The latest season with at least one finished regular-season game.
SEASON = int(games[(games.game_type == "REG") & games.home_score.notna()].season.max())
SEASONS = range(SEASON - HISTORY + 1, SEASON + 1)
games = games[games.season == SEASON]

players, = load("players", ["players.csv"], "Player directory", "All listed players")
stats = load("stats_player", [f"stats_player_reg_{y}.csv" for y in SEASONS],
             "Regular-season player statistics", f"{SEASONS[0]}-{SEASON} regular seasons")
roster, = load("rosters", [f"roster_{SEASON}.csv"], "Team rosters", f"{SEASON} season")
teams, = load("teams", ["teams_colors_logos.csv"], "Team directory", "Team names, divisions and colors")

current = sorted(set(games.home_team) | set(games.away_team))
game_rows = [{
    "id": g.game_id, "season": int(g.season), "week": int(g.week), "gameType": g.game_type,
    "date": g.gameday, "homeTeam": g.home_team, "awayTeam": g.away_team,
    "homeScore": whole(g.home_score), "awayScore": whole(g.away_score),
} for g in games.itertuples()]

# Only logos we have permission to use: an https URL or a file under public/. null shows a badge.
LOGOS = json.loads((Path(__file__).parent / "team_logos.json").read_text())
team_rows = []
for t in teams[teams.team_abbr.isin(current)].itertuples():
    wins = losses = ties = scored = allowed = 0
    for g in game_rows:
        if g["gameType"] != "REG" or g["homeScore"] is None or t.team_abbr not in (g["homeTeam"], g["awayTeam"]):
            continue
        home = g["homeTeam"] == t.team_abbr
        us, them = (g["homeScore"], g["awayScore"]) if home else (g["awayScore"], g["homeScore"])
        scored, allowed = scored + us, allowed + them
        wins, losses, ties = wins + (us > them), losses + (us < them), ties + (us == them)
    team_rows.append({"id": t.team_abbr, "name": t.team_name, "nickname": t.team_nick,
                      "conference": t.team_conf, "division": t.team_division, "color": t.team_color,
                      "secondaryColor": t.team_color2,
                      "accentColor": clean(t.team_color3) or t.team_color2, "logoUrl": LOGOS[t.team_abbr], "wins": wins, "losses": losses, "ties": ties,
                      "pointsFor": scored, "pointsAgainst": allowed})
assert len(team_rows) == 32, len(team_rows)

FIELDS = {"games": "games", "completions": "completions", "attempts": "attempts",
          "passingYards": "passing_yards", "passingTds": "passing_tds",
          "passingInterceptions": "passing_interceptions", "carries": "carries",
          "rushingYards": "rushing_yards", "rushingTds": "rushing_tds", "targets": "targets",
          "receptions": "receptions", "receivingYards": "receiving_yards",
          "receivingTds": "receiving_tds", "interceptions": "def_interceptions"}
seasons: dict[str, list] = {}
for frame in stats:
    for row in frame.to_dict("records"):
        item = {"season": int(row["season"]), "team": clean(row["recent_team"])}
        item.update({k: whole(row[c]) or 0 for k, c in FIELDS.items()})
        item["passingEpa"] = None if pd.isna(row["passing_epa"]) else round(float(row["passing_epa"]), 1)
        item["targetShare"] = None if pd.isna(row["target_share"]) else round(float(row["target_share"]), 3)
        item["tackles"] = sum(whole(row[c]) or 0 for c in
                              ("def_tackles_solo", "def_tackles_with_assist", "def_tackle_assists"))
        item["sacks"] = float(clean(row["def_sacks"]) or 0)
        item["fantasyPpr"] = round(float(clean(row["fantasy_points_ppr"]) or 0), 1)
        seasons.setdefault(row["player_id"], []).append(item)

on_roster = roster.dropna(subset=["gsis_id"]).drop_duplicates("gsis_id", keep="last").set_index("gsis_id")
keep = set(seasons) | set(on_roster.index)
player_rows = []
for p in players[players.gsis_id.isin(keep)].to_dict("records"):
    r = on_roster.loc[p["gsis_id"]] if p["gsis_id"] in on_roster.index else None
    player_rows.append({
        "id": p["gsis_id"], "name": p["display_name"], "position": clean(p["position"]),
        "team": clean(r.team) if r is not None else None,
        "headshotUrl": clean(p["headshot"]) or (clean(r.headshot_url) if r is not None else None),
        "birthDate": clean(p["birth_date"]), "heightInches": clean(p["height"]),
        "weightPounds": clean(p["weight"]), "college": clean(p["college_name"]),
        "jerseyNumber": whole(r.jersey_number) if r is not None else None,
        "rookieSeason": whole(p["rookie_season"]), "draftYear": whole(p["draft_year"]),
        "draftRound": whole(p["draft_round"]), "draftPick": whole(p["draft_pick"]),
        "status": clean(r.status) if r is not None else None,
        "statusDetail": clean(r.status_description_abbr) if r is not None else None,
        "seasons": sorted(seasons.get(p["gsis_id"], []), key=lambda s: s["season"]),
    })

done = games[games.game_type == "REG"].groupby("week").home_score.apply(lambda s: s.notna().all())
latest_week = int(done[done].index.max()) if done.any() else 0
OUT.write_text(json.dumps({
    "season": SEASON, "latestCompletedWeek": latest_week,
    "updatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    "players": player_rows, "teams": team_rows, "games": game_rows, "sources": sources,
}, separators=(",", ":"), allow_nan=False))
print(len(player_rows), "players", OUT.stat().st_size, "bytes")
