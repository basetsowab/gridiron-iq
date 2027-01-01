/**
 * Static data layer. Reads the JSON files written by pipelines/export_static.py
 * and offers the same hooks the pages used when there was an API server.
 */
import { useQuery, type UseQueryOptions } from '@tanstack/react-query';
import type {
  DataSourceList,
  Game,
  ListPlayersParams,
  Overview,
  PlayerPage,
  PlayerProfile as BaseProfile,
  PlayerRow,
  SeasonStats,
  Team as BaseTeam,
  TeamDetail as BaseTeamDetail,
} from '@workspace/api-client-react';

export { ListPlayersSort } from '@workspace/api-client-react';
export type * from '@workspace/api-client-react';

/** Team configuration from teams.json. A null logoUrl shows the abbreviation badge. */
export type Team = BaseTeam & { accentColor: string; logoUrl: string | null };

export interface Forecast {
  stat: string;
  label: string;
  season: number;
  value: number;
  low: number;
  high: number;
  current: number;
  beatsBaselines: boolean;
}

export type PlayerProfile = BaseProfile & { forecasts: Forecast[] };

export interface ModelReport {
  trainedAt: string;
  trainedThrough: number;
  firstSeason: number;
  minGames: number;
  forecastSeason: number;
  models: {
    group: string;
    stat: string;
    label: string;
    trainRows: number;
    metrics: {
      modelMae: number;
      lastSeasonMae: number;
      twoSeasonAverageMae: number;
      testRows: number;
      testSeasons: number[];
      beatsBaselines: boolean;
    };
  }[];
}

export type { RosterPlayer } from '@/lib/onboarding';
import type { RosterPlayer } from '@/lib/onboarding';

interface Meta {
  season: number;
  latestCompletedWeek: number;
  updatedAt: string;
  playerCount: number;
  gamesPlayed: number;
  seasons: number[];
  positions: string[];
}

export type TeamDetail = Omit<BaseTeamDetail, 'team'> & { team: Team };
export type TeamList = { season: number; items: Team[] };

type SeasonRow = Omit<PlayerRow, 'stats'> & { rosterTeam: string | null; stats: SeasonStats | null };

class DataError extends Error {
  constructor(public status: number) {
    super(`Data file could not be loaded (${status})`);
  }
}

const cache = new Map<string, Promise<unknown>>();

function load<T>(file: string): Promise<T> {
  let request = cache.get(file);
  if (!request) {
    request = fetch(`${import.meta.env.BASE_URL}feeds/${file}`, { cache: 'no-cache' }).then((response) => {
      if (!response.ok) throw new DataError(response.status);
      // A dev server answers missing files with the app's HTML page.
      if (response.headers.get('content-type')?.includes('text/html')) throw new DataError(404);
      return response.json();
    });
    cache.set(file, request);
    request.catch(() => cache.delete(file));
  }
  return request as Promise<T>;
}

const zeroStats = (season: number, team: string | null): SeasonStats => ({
  season, team, games: 0, completions: 0, attempts: 0, passingYards: 0, passingTds: 0,
  passingInterceptions: 0, passingEpa: null, carries: 0, rushingYards: 0, rushingTds: 0,
  targets: 0, receptions: 0, receivingYards: 0, receivingTds: 0, targetShare: null,
  tackles: 0, sacks: 0, interceptions: 0, fantasyPpr: 0,
});

const toRow = (row: SeasonRow, season: number): PlayerRow & { rosterTeam: string | null } => ({
  ...row,
  stats: row.stats ?? zeroStats(season, row.team),
});

export async function loadSeason(season?: number) {
  const meta = await load<Meta>('meta.json');
  const year = season ?? meta.season;
  if (!meta.seasons.includes(year)) return { meta, year, rows: [] };
  const rows = await load<SeasonRow[]>(`season-${year}.json`);
  return { meta, year, rows: rows.map((row) => toRow(row, year)) };
}

async function listPlayers(params: ListPlayersParams = {}): Promise<PlayerPage> {
  const { search, position, team, sort = 'fantasyPpr', page = 1, pageSize = 25 } = params;
  const order = params.order ?? (sort === 'name' ? 'asc' : 'desc');
  const { meta, year, rows } = await loadSeason(params.season);
  const needle = search?.trim().toLowerCase();
  const found = rows.filter(
    (p) =>
      (!needle || p.name.toLowerCase().includes(needle)) &&
      (!position || p.position === position) &&
      (!team || p.stats.team === team),
  );
  const direction = order === 'asc' ? 1 : -1;
  found.sort((a, b) =>
    sort === 'name'
      ? direction * a.name.localeCompare(b.name)
      : direction * (a.stats[sort] - b.stats[sort]) || a.name.localeCompare(b.name),
  );
  return {
    items: found.slice((page - 1) * pageSize, page * pageSize),
    total: found.length,
    page,
    pageSize,
    season: year,
    seasons: meta.seasons,
    positions: meta.positions,
  };
}

const BOARDS = [
  ['passingYards', 'Passing yards'],
  ['rushingYards', 'Rushing yards'],
  ['receivingYards', 'Receiving yards'],
  ['sacks', 'Sacks'],
  ['interceptions', 'Interceptions'],
  ['tackles', 'Tackles'],
] as const;

async function getOverview(): Promise<Overview> {
  const [{ meta, rows }, games] = await Promise.all([loadSeason(), load<Game[]>('games.json')]);
  return {
    season: meta.season,
    latestCompletedWeek: meta.latestCompletedWeek,
    playerCount: meta.playerCount,
    gamesPlayed: meta.gamesPlayed,
    updatedAt: meta.updatedAt,
    leaderBoards: BOARDS.map(([key, label]) => ({
      key,
      label,
      leaders: [...rows]
        .sort((a, b) => b.stats[key] - a.stats[key])
        .slice(0, 5)
        .map((p) => ({
          player: { id: p.id, name: p.name, position: p.position, team: p.stats.team, headshotUrl: p.headshotUrl },
          value: p.stats[key],
        })),
    })),
    recentGames: games
      .filter((g) => g.homeScore !== null)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 16),
  };
}

async function getTeam(id: string): Promise<TeamDetail> {
  const [{ items }, { rows }, games] = await Promise.all([
    load<TeamList>('teams.json'),
    loadSeason(),
    load<Game[]>('games.json'),
  ]);
  const code = id.toUpperCase();
  const team: Team | undefined = items.find((t) => t.id === code);
  if (!team) throw new DataError(404);
  return {
    team,
    roster: rows.filter((p) => p.rosterTeam === code).sort((a, b) => b.stats.fantasyPpr - a.stats.fantasyPpr),
    games: games.filter((g) => g.homeTeam === code || g.awayTeam === code),
  };
}

type Options<T> = { query?: Partial<UseQueryOptions<T>> };

function useData<T>(key: readonly unknown[], fn: () => Promise<T>, options?: Options<T>) {
  return useQuery<T>({ ...options?.query, queryKey: key, queryFn: fn });
}

export const getListPlayersQueryKey = (params?: ListPlayersParams) => ['players', params ?? {}] as const;
export const getGetPlayerQueryKey = (id: string) => ['player', id] as const;
export const getGetTeamQueryKey = (id: string) => ['team', id] as const;

export const useGetOverview = () => useData(['overview'], getOverview);
export const useListPlayers = (params?: ListPlayersParams, options?: Options<PlayerPage>) =>
  useData(getListPlayersQueryKey(params), () => listPlayers(params), options);
export const useGetPlayer = (id: string, options?: Options<PlayerProfile>) =>
  useData(getGetPlayerQueryKey(id), () => load<PlayerProfile>(`players/${encodeURIComponent(id)}.json`), options);
export const useRoster = () => useData(['roster'], () => load<{ updatedAt: string; players: RosterPlayer[] }>('roster.json'));
export const useGames = () => useData(['games'], () => load<Game[]>('games.json'));
export const useListTeams = () => useData(['teams'], () => load<TeamList>('teams.json'));
export const useGetTeam = (id: string, options?: Options<TeamDetail>) =>
  useData(getGetTeamQueryKey(id), () => getTeam(id), options);
export const useListDataSources = () => useData(['sources'], () => load<DataSourceList>('sources.json'));
export const useModelReport = () => useData(['models'], () => load<ModelReport>('models.json'));
export const useSeason = (season?: number) => useData(['season', season ?? 'current'], () => loadSeason(season));
