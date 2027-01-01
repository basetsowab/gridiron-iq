/** Deterministic, template-based scouting report. */
import type { Forecast, PlayerRow, SeasonStats } from '@/data/api';
import { groupOf, type Group } from '@/lib/stats';

const MIN_GAMES = 6;
const MIN_PEERS = 15;

type Rate = { label: string; get: (s: SeasonStats) => number; digits: number };

const perGame = (label: string, key: keyof SeasonStats, digits = 1): Rate => ({
  label: `${label} per game`,
  get: (s) => Number(s[key]) / s.games,
  digits,
});

const RATES: Record<Group, Rate[]> = {
  all: [],
  other: [],
  passing: [perGame('passing yards', 'passingYards'), perGame('passing touchdowns', 'passingTds', 2), perGame('rushing yards', 'rushingYards')],
  rushing: [perGame('rushing yards', 'rushingYards'), perGame('rushing touchdowns', 'rushingTds', 2), perGame('receptions', 'receptions')],
  receiving: [perGame('receiving yards', 'receivingYards'), perGame('receptions', 'receptions'), perGame('targets', 'targets'), perGame('receiving touchdowns', 'receivingTds', 2)],
  defense: [perGame('tackles', 'tackles'), perGame('sacks', 'sacks', 2), perGame('interceptions', 'interceptions', 2)],
};

const ordinal = (n: number) => {
  const tail = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${tail}`;
};

export interface ScoutingReport {
  summary: string;
  lines: { text: string; tone: 'strength' | 'typical' | 'limited' }[];
  outlook: string[];
}

export function scoutingReport(
  name: string,
  position: string | null,
  latest: SeasonStats,
  prior: SeasonStats | undefined,
  peers: PlayerRow[],
  forecasts: Forecast[],
): ScoutingReport {
  const group = groupOf(position);
  const eligible = peers.filter((p) => p.position === position && p.stats.games >= MIN_GAMES);
  const rates = RATES[group];
  let summary = `${name} appeared in ${latest.games} ${latest.games === 1 ? 'game' : 'games'} in ${latest.season}.`;
  const lines: ScoutingReport['lines'] = [];

  if (!rates.length) summary += ' No rate report is written for this position, because the collected statistics do not describe it well.';
  else if (latest.games < MIN_GAMES) summary += ` That is below the ${MIN_GAMES}-game minimum for a percentile report.`;
  else if (eligible.length < MIN_PEERS) summary += ' There are too few players at this position to rank against.';
  else {
    summary += ` Percentiles compare him with ${eligible.length} players listed at ${position} with at least ${MIN_GAMES} games.`;
    for (const rate of rates) {
      const value = rate.get(latest);
      const below = eligible.filter((p) => rate.get(p.stats) < value).length;
      const pct = Math.min(99, Math.round((below / eligible.length) * 100));
      let text = `${value.toFixed(rate.digits)} ${rate.label}, ${ordinal(pct)} percentile`;
      if (prior && prior.games >= MIN_GAMES) text += ` (${rate.get(prior).toFixed(rate.digits)} in ${prior.season})`;
      lines.push({ text: `${text}.`, tone: pct >= 75 ? 'strength' : pct <= 25 ? 'limited' : 'typical' });
    }
  }

  const outlook = forecasts.map((f) => {
    const move = f.value - f.current;
    const direction = Math.abs(move) < Math.abs(f.current) * 0.05 ? 'about level with' : move > 0 ? 'up from' : 'down from';
    return `${f.label}: ${f.value.toFixed(2)} projected for ${f.season}, ${direction} ${f.current.toFixed(2)}.`;
  });

  return { summary, lines, outlook };
}
