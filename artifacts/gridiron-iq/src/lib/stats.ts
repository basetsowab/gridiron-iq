import type { ListPlayersSort, SeasonStats } from '@/data/api';
import { DASH, fmtNumber, signed } from './format';

export interface Metric {
  id: string;
  short: string;
  label: string;
  get: (s: SeasonStats) => number | null;
  digits?: number;
  suffix?: string;
  signed?: boolean;
  sort?: ListPlayersSort;
  lowerIsBetter?: boolean;
}

const ratio = (a: number, b: number, scale = 1) => (b > 0 ? (a / b) * scale : null);

const METRICS = {
  games: { id: 'games', short: 'G', label: 'Games', get: (s) => s.games, sort: 'games' },
  comp: { id: 'comp', short: 'CMP', label: 'Completions', get: (s) => s.completions },
  att: { id: 'att', short: 'ATT', label: 'Pass attempts', get: (s) => s.attempts },
  cmpPct: { id: 'cmpPct', short: 'CMP%', label: 'Completion rate', get: (s) => ratio(s.completions, s.attempts, 100), digits: 1, suffix: '%' },
  passYds: { id: 'passYds', short: 'PASS YDS', label: 'Passing yards', get: (s) => s.passingYards, sort: 'passingYards' },
  ypa: { id: 'ypa', short: 'Y/A', label: 'Yards per attempt', get: (s) => ratio(s.passingYards, s.attempts), digits: 1 },
  passTd: { id: 'passTd', short: 'PASS TD', label: 'Passing touchdowns', get: (s) => s.passingTds, sort: 'passingTds' },
  passInt: { id: 'passInt', short: 'INT THR', label: 'Interceptions thrown', get: (s) => s.passingInterceptions, lowerIsBetter: true },
  epa: { id: 'epa', short: 'PASS EPA', label: 'Passing EPA', get: (s) => s.passingEpa, digits: 1, signed: true },
  car: { id: 'car', short: 'CAR', label: 'Carries', get: (s) => s.carries },
  rushYds: { id: 'rushYds', short: 'RUSH YDS', label: 'Rushing yards', get: (s) => s.rushingYards, sort: 'rushingYards' },
  ypc: { id: 'ypc', short: 'Y/C', label: 'Yards per carry', get: (s) => ratio(s.rushingYards, s.carries), digits: 1 },
  rushTd: { id: 'rushTd', short: 'RUSH TD', label: 'Rushing touchdowns', get: (s) => s.rushingTds, sort: 'rushingTds' },
  tgt: { id: 'tgt', short: 'TGT', label: 'Targets', get: (s) => s.targets },
  rec: { id: 'rec', short: 'REC', label: 'Receptions', get: (s) => s.receptions, sort: 'receptions' },
  recYds: { id: 'recYds', short: 'REC YDS', label: 'Receiving yards', get: (s) => s.receivingYards, sort: 'receivingYards' },
  ypr: { id: 'ypr', short: 'Y/R', label: 'Yards per reception', get: (s) => ratio(s.receivingYards, s.receptions), digits: 1 },
  recTd: { id: 'recTd', short: 'REC TD', label: 'Receiving touchdowns', get: (s) => s.receivingTds, sort: 'receivingTds' },
  tgtShare: { id: 'tgtShare', short: 'TGT%', label: 'Target share', get: (s) => (s.targetShare === null ? null : s.targetShare <= 1 ? s.targetShare * 100 : s.targetShare), digits: 1, suffix: '%' },
  tackles: { id: 'tackles', short: 'TKL', label: 'Tackles', get: (s) => s.tackles, sort: 'tackles' },
  sacks: { id: 'sacks', short: 'SACK', label: 'Sacks', get: (s) => s.sacks, sort: 'sacks' },
  defInt: { id: 'defInt', short: 'INT', label: 'Interceptions made', get: (s) => s.interceptions, sort: 'interceptions' },
  ppr: { id: 'ppr', short: 'PPR', label: 'Fantasy points (PPR)', get: (s) => s.fantasyPpr, digits: 1, sort: 'fantasyPpr' },
} satisfies Record<string, Metric>;

export type MetricId = keyof typeof METRICS;

export const metric = (id: MetricId): Metric => METRICS[id];

export const metricForSort = (sort: ListPlayersSort): MetricId | undefined =>
  (Object.keys(METRICS) as MetricId[]).find((id) => metric(id).sort === sort);

export function show(m: Metric, s: SeasonStats | null | undefined): string {
  return s ? showValue(m, m.get(s)) : DASH;
}

export function showValue(m: Metric, value: number | null): string {
  if (value === null) return DASH;
  return (m.signed ? signed(value, m.digits) : fmtNumber(value, m.digits)) + (m.suffix ?? '');
}

export type Group = 'all' | 'passing' | 'rushing' | 'receiving' | 'defense' | 'other';

const DEFENSE = new Set(['DE', 'DT', 'DL', 'NT', 'EDGE', 'LB', 'OLB', 'ILB', 'MLB', 'CB', 'S', 'SS', 'FS', 'DB', 'SAF']);

export function groupOf(position: string | null | undefined): Group {
  if (!position) return 'other';
  if (position === 'QB') return 'passing';
  if (['RB', 'FB', 'HB'].includes(position)) return 'rushing';
  if (['WR', 'TE'].includes(position)) return 'receiving';
  return DEFENSE.has(position) ? 'defense' : 'other';
}

/** Every column worth showing for a position. */
export const FULL: Record<Group, MetricId[]> = {
  all: ['games', 'passYds', 'rushYds', 'rec', 'recYds', 'tackles', 'sacks', 'defInt', 'ppr'],
  passing: ['games', 'comp', 'att', 'cmpPct', 'passYds', 'ypa', 'passTd', 'passInt', 'epa', 'rushYds', 'rushTd', 'ppr'],
  rushing: ['games', 'car', 'rushYds', 'ypc', 'rushTd', 'tgt', 'rec', 'recYds', 'recTd', 'ppr'],
  receiving: ['games', 'tgt', 'rec', 'recYds', 'ypr', 'recTd', 'tgtShare', 'rushYds', 'ppr'],
  defense: ['games', 'tackles', 'sacks', 'defInt'],
  other: ['games', 'tackles', 'ppr'],
};

/** Columns for the explorer table. */
export const COLUMNS: Record<Group, MetricId[]> = {
  all: FULL.all,
  passing: ['games', 'cmpPct', 'passYds', 'passTd', 'passInt', 'epa', 'rushYds', 'ppr'],
  rushing: ['games', 'car', 'rushYds', 'ypc', 'rushTd', 'rec', 'recYds', 'ppr'],
  receiving: ['games', 'tgt', 'rec', 'recYds', 'recTd', 'tgtShare', 'ppr'],
  defense: FULL.defense,
  other: FULL.other,
};

/** The few numbers that identify a season at a glance. */
export const HEADLINE: Record<Group, MetricId[]> = {
  all: ['ppr', 'games'],
  passing: ['passYds', 'passTd', 'passInt', 'cmpPct'],
  rushing: ['rushYds', 'rushTd', 'ypc', 'recYds'],
  receiving: ['recYds', 'rec', 'recTd', 'tgtShare'],
  defense: ['tackles', 'sacks', 'defInt', 'games'],
  other: ['games'],
};

export const DEFAULT_SORT: Record<Group, ListPlayersSort> = {
  all: 'fantasyPpr',
  passing: 'passingYards',
  rushing: 'rushingYards',
  receiving: 'receivingYards',
  defense: 'tackles',
  other: 'games',
};

export function sortSeasons(seasons: SeasonStats[]): SeasonStats[] {
  return [...seasons].sort((a, b) => a.season - b.season);
}

export function totalOf(seasons: SeasonStats[]): SeasonStats | null {
  if (seasons.length === 0) return null;
  const sum = (pick: (s: SeasonStats) => number) => seasons.reduce((n, s) => n + pick(s), 0);
  const hasEpa = seasons.some((s) => s.passingEpa !== null);
  return {
    season: 0,
    team: null,
    games: sum((s) => s.games),
    completions: sum((s) => s.completions),
    attempts: sum((s) => s.attempts),
    passingYards: sum((s) => s.passingYards),
    passingTds: sum((s) => s.passingTds),
    passingInterceptions: sum((s) => s.passingInterceptions),
    passingEpa: hasEpa ? sum((s) => s.passingEpa ?? 0) : null,
    carries: sum((s) => s.carries),
    rushingYards: sum((s) => s.rushingYards),
    rushingTds: sum((s) => s.rushingTds),
    targets: sum((s) => s.targets),
    receptions: sum((s) => s.receptions),
    receivingYards: sum((s) => s.receivingYards),
    receivingTds: sum((s) => s.receivingTds),
    targetShare: null,
    tackles: sum((s) => s.tackles),
    sacks: sum((s) => s.sacks),
    interceptions: sum((s) => s.interceptions),
    fantasyPpr: sum((s) => s.fantasyPpr),
  };
}
