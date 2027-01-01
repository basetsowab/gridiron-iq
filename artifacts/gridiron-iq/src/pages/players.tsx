import { useEffect, useRef, useState, type ReactNode } from 'react';
import { keepPreviousData } from '@tanstack/react-query';
import {
  getGetPlayerQueryKey, getListPlayersQueryKey, ListPlayersSort, useGetPlayer, useListPlayers, useListTeams,
  type ListPlayersParams, type PlayerRow,
} from '@/data/api';
import { ArrowDown, ArrowDownUp, ArrowUp, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { Link, useLocation, useSearch } from 'wouter';
import { Bones, EmptyState, ErrorState, FavoriteButton, NativeSelect, PageHead, PlayerAvatar, Segmented, SourceNote, TeamTag } from '@/components/bits';
import { useFavorites } from '@/hooks/use-favorites';
import { TeamLogo } from '@/components/team-logo';
import { useIsMobile } from '@/hooks/use-mobile';
import { usePageTitle } from '@/hooks/use-page';
import { DASH, fmtNumber } from '@/lib/format';
import { COLUMNS, DEFAULT_SORT, groupOf, HEADLINE, metric, metricForSort, show, sortSeasons, type MetricId } from '@/lib/stats';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 25;
type Patch = Record<string, string | null>;

function positive(value: string | null): number | undefined {
  const n = Number(value);
  return value && Number.isInteger(n) && n > 0 ? n : undefined;
}

function PlayerListRow({ player, main, extra, children }: { player: PlayerRow; main: MetricId; extra: MetricId[]; children?: ReactNode }) {
  return (
    <li className="flex items-center pr-1" data-testid={`row-player-${player.id}`}>
      <Link href={`/players/${player.id}`} className="grid min-w-0 flex-1 grid-cols-[auto_1fr_auto] items-center gap-3 py-2.5 pl-3 transition-colors active:bg-accent" data-testid={`link-player-${player.id}`}>
        <PlayerAvatar name={player.name} url={player.headshotUrl} team={player.team} className="size-11" />
        <span className="min-w-0">
          <span className="block truncate font-semibold leading-tight">{player.name}</span>
          <span className="mt-0.5 flex gap-2 text-sm text-muted-foreground"><span>{player.position ?? DASH}</span><TeamTag id={player.team} /></span>
          <span className="mt-0.5 flex gap-2.5 truncate text-[13px] text-muted-foreground">
            {extra.map((id) => <span key={id}><span className="num text-foreground">{show(metric(id), player.stats)}</span> {metric(id).short}</span>)}
          </span>
        </span>
        <span className="text-right">
          <span className="num block text-xl font-semibold leading-tight">{show(metric(main), player.stats)}</span>
          <span className="text-xs text-muted-foreground">{metric(main).short}</span>
        </span>
      </Link>
      {children ?? <FavoriteButton id={player.id} name={player.name} />}
    </li>
  );
}

function SavedRow({ id }: { id: string }) {
  const { data, isError, refetch } = useGetPlayer(id, { query: { enabled: !!id, queryKey: getGetPlayerQueryKey(id) } });
  if (isError) {
    return (
      <li className="flex min-h-16 items-center gap-3 pl-4 pr-1">
        <span className="flex-1 text-muted-foreground">This player did not load.</span>
        <button type="button" className="btn" onClick={() => void refetch()} data-testid={`button-retry-${id}`}>Try again</button>
        <FavoriteButton id={id} name="this player" />
      </li>
    );
  }
  if (!data) return <li><Bones rows={1} /></li>;
  const latest = sortSeasons(data.seasons).at(-1);
  const [main, ...extra] = HEADLINE[groupOf(data.position)];
  if (!latest) {
    return (
      <li className="flex min-h-16 items-center gap-3 pl-3 pr-1">
        <PlayerAvatar name={data.name} url={data.headshotUrl} team={data.team} className="size-11" />
        <Link href={`/players/${id}`} className="flex-1 font-semibold hover:underline" data-testid={`link-player-${id}`}>{data.name}</Link>
        <FavoriteButton id={id} name={data.name} />
      </li>
    );
  }
  return (
    <PlayerListRow player={{ ...data, stats: latest }} main={main} extra={extra.slice(0, 2)}>
      <span className="num hidden w-16 text-center text-sm text-muted-foreground sm:block">{latest.season}</span>
      <FavoriteButton id={id} name={data.name} />
    </PlayerListRow>
  );
}

function Saved() {
  const ids = useFavorites();
  if (ids.length === 0) {
    return (
      <div className="panel">
        <EmptyState title="No saved players" action={<Link href="/players" className="btn btn-primary" data-testid="link-explore">Explore players</Link>}>
          Tap the star beside any player to keep them here. Saved players stay in this browser.
        </EmptyState>
      </div>
    );
  }
  const picks = ids.slice(0, 3);
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">Latest season for each player. Saved in this browser.</p>
        {ids.length > 1 ? (
          <Link href={`/compare?ids=${picks.map(encodeURIComponent).join(',')}`} className="btn" data-testid="link-compare-saved">
            Compare {ids.length > 3 ? 'first three' : `all ${ids.length === 2 ? 'two' : 'three'}`}
          </Link>
        ) : null}
      </div>
      <ul className="panel divide-y divide-border">{ids.map((id) => <SavedRow key={id} id={id} />)}</ul>
    </>
  );
}

export default function PlayersPage() {
  usePageTitle('Players');
  const query = useSearch();
  const [, navigate] = useLocation();
  const isMobile = useIsMobile();
  const savedCount = useFavorites().length;
  const listRef = useRef<HTMLDivElement>(null);
  const { data: teams } = useListTeams();

  const url = new URLSearchParams(query);
  const saved = url.get('view') === 'saved';
  const search = url.get('search') ?? '';
  const position = url.get('position') ?? '';
  const team = url.get('team') ?? '';
  const season = positive(url.get('season'));
  const page = positive(url.get('page')) ?? 1;
  const group = position ? groupOf(position) : 'all';
  const rawSort = url.get('sort');
  const sort: ListPlayersSort = Object.values(ListPlayersSort).find((s) => s === rawSort) ?? DEFAULT_SORT[group];
  const rawOrder = url.get('order');
  const order = rawOrder === 'asc' || rawOrder === 'desc' ? rawOrder : sort === 'name' ? 'asc' : 'desc';

  const queryRef = useRef(query);
  queryRef.current = query;
  const patch = (changes: Patch, replace = false) => {
    const next = new URLSearchParams(queryRef.current);
    if (!('page' in changes)) next.delete('page');
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const text = next.toString();
    navigate(text ? `/players?${text}` : '/players', { replace });
  };

  const [draft, setDraft] = useState(search);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (timer.current === undefined) setDraft(search);
  }, [search]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const type = (value: string) => {
    setDraft(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      patch({ search: value.trim() || null }, true);
    }, 250);
  };
  const clear = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setDraft('');
    navigate('/players');
  };

  const params: ListPlayersParams = {
    search: search || undefined, position: position || undefined, team: team || undefined, season, sort, order, page, pageSize: PAGE_SIZE,
  };
  const { data, isError, isFetching, refetch } = useListPlayers(params, {
    query: { enabled: !saved, placeholderData: keepPreviousData, queryKey: getListPlayersQueryKey(params) },
  });

  const sortMetric = metricForSort(sort);
  const columns = sortMetric && !COLUMNS[group].includes(sortMetric) ? [...COLUMNS[group], sortMetric] : COLUMNS[group];
  const main = sortMetric ?? 'ppr';
  const sortBy = (key: ListPlayersSort) => patch({ sort: key, order: key === sort ? (order === 'desc' ? 'asc' : 'desc') : null });
  const filtered = !!(search || position || team || season);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const go = (next: number) => {
    patch({ page: next === 1 ? null : String(next) });
    listRef.current?.scrollIntoView({ block: 'start' });
  };
  const SortIcon = order === 'desc' ? ArrowDown : ArrowUp;

  return (
    <>
      <PageHead title="Players">
        <Segmented
          label="Player list"
          value={saved ? 'saved' : 'all'}
          options={[{ value: 'all', label: 'Everyone' }, { value: 'saved', label: `Saved (${savedCount})` }]}
          onChange={(value) => patch({ view: value === 'saved' ? 'saved' : null })}
        />
      </PageHead>

      {saved ? <Saved /> : (
        <>
          <div role="search" className="grid grid-cols-3 gap-2 lg:grid-cols-[1fr_9rem_13rem_8rem_auto]">
            <label className="relative col-span-3 lg:col-span-1">
              <span className="sr-only">Search by name</span>
              <Search aria-hidden className="absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
              <input type="search" value={draft} onChange={(e) => type(e.target.value)} placeholder="Search by name" autoComplete="off" className="field pl-10 pr-3" data-testid="input-search" />
            </label>
            <NativeSelect label="Position" value={position} onChange={(e) => patch({ position: e.target.value, sort: null, order: null })} data-testid="select-position">
              <option value="">Position</option>
              {position && !data?.positions.includes(position) ? <option value={position}>{position}</option> : null}
              {data?.positions.map((p) => <option key={p} value={p}>{p}</option>)}
            </NativeSelect>
            <div className="flex min-w-0 items-center gap-1.5">
            <TeamLogo id={team || null} />
            <NativeSelect className="flex-1" label="Team" value={team} onChange={(e) => patch({ team: e.target.value })} data-testid="select-team">
              <option value="">Team</option>
              {team && !teams?.items.some((t) => t.id === team) ? <option value={team}>{team}</option> : null}
              {teams ? [...teams.items].sort((a, b) => a.name.localeCompare(b.name)).map((t) => <option key={t.id} value={t.id}>{t.name}</option>) : null}
            </NativeSelect>
            </div>
            <NativeSelect label="Season" value={season ?? data?.season ?? ''} onChange={(e) => patch({ season: e.target.value })} data-testid="select-season">
              {!data ? <option value={season ?? ''}>{season ?? 'Season'}</option> : null}
              {data ? [...data.seasons].sort((a, b) => b - a).map((s) => <option key={s} value={s}>{s}</option>) : null}
            </NativeSelect>
            {filtered ? (
              <button type="button" className="btn col-span-3 lg:col-span-1" onClick={clear} data-testid="button-clear-filters"><X className="size-4" /> Clear filters</button>
            ) : null}
          </div>

          <div ref={listRef} className="flex scroll-mt-20 items-center justify-between gap-3 py-3">
            <p aria-live="polite" className="text-[15px] text-muted-foreground" data-testid="text-total">
              {data ? <><span className="num text-foreground">{fmtNumber(data.total)}</span> {data.total === 1 ? 'player' : 'players'} in {data.season}</> : 'Loading players'}
            </p>
            {isMobile ? (
              <div className="flex gap-1.5">
                <NativeSelect label="Sort by" value={sort} onChange={(e) => patch({ sort: e.target.value, order: null })} className="w-40" data-testid="select-sort">
                  {columns.filter((id) => metric(id).sort).map((id) => <option key={id} value={metric(id).sort}>{metric(id).label}</option>)}
                  <option value="name">Name</option>
                </NativeSelect>
                <button type="button" className="btn w-11 px-0" onClick={() => sortBy(sort)} aria-label={order === 'desc' ? 'Sorted high to low. Reverse order' : 'Sorted low to high. Reverse order'} data-testid="button-order"><SortIcon className="size-4" /></button>
              </div>
            ) : null}
          </div>

          {isError && !data ? <ErrorState what="players" onRetry={() => void refetch()} /> : null}
          {isError && data ? <div className="mb-3"><ErrorState what="this selection" onRetry={() => void refetch()} /></div> : null}
          {!data && !isError ? <Bones rows={10} className="panel" /> : null}
          {data && data.items.length === 0 ? (
            <div className="panel">
              <EmptyState title="Nobody fits that search" action={<button type="button" className="btn btn-primary" onClick={clear} data-testid="button-reset-filters">Clear filters</button>}>
                Try a shorter name, another season, or drop a filter.
              </EmptyState>
            </div>
          ) : null}

          {data && data.items.length > 0 ? (
            <div aria-busy={isFetching} className={cn('transition-opacity', isFetching && 'opacity-60')}>
              {isMobile ? (
                <ul className="panel divide-y divide-border">
                  {data.items.map((player) => <PlayerListRow key={player.id} player={player} main={main} extra={(group === 'all' ? HEADLINE[groupOf(player.position)] : columns).filter((id) => id !== main && id !== 'games').slice(0, 2)} />)}
                </ul>
              ) : (
                <div className="panel overflow-x-auto">
                  <table className="w-full text-[15px]">
                    <caption className="sr-only">Player statistics, {data.season} season</caption>
                    <thead>
                      <tr className="border-b border-border">
                        <th scope="col" className="w-11"><span className="sr-only">Save</span></th>
                        <th scope="col" aria-sort={sort === 'name' ? (order === 'asc' ? 'ascending' : 'descending') : 'none'} className="sticky left-0 z-10 bg-card text-left">
                          <button type="button" onClick={() => sortBy('name')} className={cn('flex h-11 items-center gap-1.5 px-2 text-sm font-semibold hover:text-foreground', sort !== 'name' && 'text-muted-foreground')} data-testid="button-sort-name">Player {sort === 'name' ? <SortIcon className="size-3.5" /> : null}</button>
                        </th>
                        <th scope="col" className="px-2 text-left text-sm font-semibold text-muted-foreground">Pos</th>
                        <th scope="col" className="px-2 text-left text-sm font-semibold text-muted-foreground">Team</th>
                        {columns.map((id) => {
                          const m = metric(id);
                          const key = m.sort;
                          const on = key === sort;
                          return (
                            <th key={id} scope="col" aria-sort={key ? (on ? (order === 'asc' ? 'ascending' : 'descending') : 'none') : undefined} className={cn('whitespace-nowrap text-right text-sm font-semibold', on ? 'bg-muted/60' : 'text-muted-foreground')}>
                              {key ? (
                                <button type="button" title={m.label} aria-label={`Sort by ${m.label}`} onClick={() => sortBy(key)} className="ml-auto flex h-11 items-center gap-1 px-3 hover:text-foreground" data-testid={`button-sort-${key}`}>
                                  {on ? <SortIcon className="size-3.5 text-marker" /> : <ArrowDownUp className="size-3 opacity-50" />}{m.short}
                                </button>
                              ) : <abbr title={m.label} className="px-3 no-underline">{m.short}</abbr>}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.items.map((player) => (
                        <tr key={player.id} className="group hover:bg-accent" data-testid={`row-player-${player.id}`}>
                          <td><FavoriteButton id={player.id} name={player.name} /></td>
                          <th scope="row" className="sticky left-0 z-10 bg-card py-1.5 pl-2 pr-4 text-left font-semibold group-hover:bg-accent">
                            <Link href={`/players/${player.id}`} className="flex items-center gap-3 whitespace-nowrap hover:underline" data-testid={`link-player-${player.id}`}>
                              <PlayerAvatar name={player.name} url={player.headshotUrl} team={player.team} className="size-9" />{player.name}
                            </Link>
                          </th>
                          <td className="px-2">{player.position ?? DASH}</td>
                          <td className="px-2"><TeamTag id={player.team} link /></td>
                          {columns.map((id) => (
                            <td key={id} className={cn('num px-3 text-right', metric(id).sort === sort ? 'bg-muted/60 font-semibold' : !metric(id).get(player.stats) && 'text-muted-foreground')}>{show(metric(id), player.stats)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {data && data.total > 0 ? (
            <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3">
              <button type="button" className="btn" disabled={page <= 1} onClick={() => go(page - 1)} data-testid="button-previous"><ChevronLeft className="size-4" /> Previous</button>
              <span className="text-[15px] text-muted-foreground" data-testid="text-page">Page <span className="num text-foreground">{page}</span> of <span className="num text-foreground">{pages}</span></span>
              <button type="button" className="btn" disabled={page >= pages} onClick={() => go(page + 1)} data-testid="button-next">Next <ChevronRight className="size-4" /></button>
            </nav>
          ) : null}
        </>
      )}
      <SourceNote className="mt-6" />
    </>
  );
}
