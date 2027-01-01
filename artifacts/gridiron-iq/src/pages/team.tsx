import { TeamLogo } from '@/components/team-logo';
import { useState } from 'react';
import { getGetTeamQueryKey, useGetTeam, type Game, type TeamDetail } from '@/data/api';
import { Search } from 'lucide-react';
import { Link, useParams } from 'wouter';
import { Bones, EmptyState, ErrorState, FavoriteButton, PlayerAvatar, Segmented, SourceNote } from '@/components/bits';
import { usePageTitle } from '@/hooks/use-page';
import { useTeamMap } from '@/hooks/use-teams';
import { DASH, fmtDate, fmtNumber, gameLabel, hex, inkOn, record, signed } from '@/lib/format';
import { groupOf, HEADLINE, metric, show } from '@/lib/stats';
import { cn } from '@/lib/utils';

type Unit = 'all' | 'offense' | 'defense' | 'special';
const SPECIAL = new Set(['K', 'P', 'LS', 'PK', 'KR', 'PR', 'SPEC']);

function unitOf(position: string | null): Unit {
  if (groupOf(position) === 'defense') return 'defense';
  return position && SPECIAL.has(position) ? 'special' : 'offense';
}

function GameRow({ game, id, widest }: { game: Game; id: string; widest: number }) {
  const teams = useTeamMap();
  const home = game.homeTeam === id;
  const opponent = home ? game.awayTeam : game.homeTeam;
  const own = home ? game.homeScore : game.awayScore;
  const theirs = home ? game.awayScore : game.homeScore;
  const margin = own !== null && theirs !== null ? own - theirs : null;
  const width = margin === null ? 0 : (Math.abs(margin) / widest) * 50;
  return (
    <li className="grid min-h-14 grid-cols-[4.75rem_1fr_auto] items-center gap-x-3 px-4 py-2 sm:grid-cols-[6.5rem_1fr_9rem_auto]" data-testid={`row-game-${game.id}`}>
      <span className="text-[13px] leading-tight text-muted-foreground">{gameLabel(game)}<br />{fmtDate(game.date, 'MMM d')}</span>
      <Link href={`/teams/${opponent}`} className="flex min-w-0 items-center gap-2 py-1 font-semibold hover:underline" data-testid={`link-opponent-${game.id}`}>
        <span className="w-4 text-sm font-normal text-muted-foreground">{home ? 'vs' : 'at'}</span>
        <TeamLogo id={opponent} decorative /><span className="truncate">{teams.get(opponent)?.nickname ?? opponent}</span>
      </Link>
      <span aria-hidden className="relative hidden h-3 sm:block">
        <span className="absolute -inset-y-1 left-1/2 w-px bg-muted-foreground" />
        {margin !== null ? <span className={cn('absolute inset-y-0', margin >= 0 ? 'left-1/2 bg-chart-2' : 'right-1/2 bg-chart-3')} style={{ width: `${width}%` }} /> : null}
      </span>
      <span className="num w-[5.5rem] text-right">
        {margin === null ? <span className="text-muted-foreground">{DASH}</span> : (
          <><span className={cn('mr-2 font-semibold', margin > 0 ? 'text-chart-2' : margin < 0 ? 'text-chart-3' : '')}>{margin > 0 ? 'W' : margin < 0 ? 'L' : 'T'}</span>{own}-{theirs}</>
        )}
      </span>
    </li>
  );
}

function Roster({ roster }: { roster: TeamDetail['roster'] }) {
  const [unit, setUnit] = useState<Unit>('all');
  const [search, setSearch] = useState('');
  const needle = search.trim().toLowerCase();
  const rows = roster
    .filter((p) => (unit === 'all' || unitOf(p.position) === unit) && p.name.toLowerCase().includes(needle))
    .sort((a, b) => (a.position ?? 'ZZ').localeCompare(b.position ?? 'ZZ') || b.stats.games - a.stats.games || a.name.localeCompare(b.name));
  const options = ([['all', 'All'], ['offense', 'Offense'], ['defense', 'Defense'], ['special', 'Special']] as [Unit, string][])
    .filter(([value]) => value === 'all' || roster.some((p) => unitOf(p.position) === value))
    .map(([value, label]) => ({ value, label }));

  return (
    <section aria-labelledby="roster" className="panel min-w-0">
      <div className="space-y-3 border-b border-border p-4">
        <h2 id="roster" className="flex items-baseline justify-between font-display text-3xl font-bold leading-none">Roster <span className="num text-base font-normal text-muted-foreground">{rows.length}</span></h2>
        <Segmented label="Unit" value={unit} options={options} onChange={(value) => setUnit(value as Unit)} />
        <label className="relative block">
          <span className="sr-only">Search this roster</span>
          <Search aria-hidden className="absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search this roster" className="field pl-10 pr-3" data-testid="input-roster-search" />
        </label>
      </div>
      {rows.length > 0 ? (
        <ul className="divide-y divide-border">
          {rows.map((p) => (
            <li key={p.id} className="flex items-center pr-1" data-testid={`row-player-${p.id}`}>
              <Link href={`/players/${p.id}`} className="grid min-h-14 min-w-0 flex-1 grid-cols-[2.25rem_auto_1fr] items-center gap-3 py-2 pl-4 transition-colors hover:bg-accent" data-testid={`link-player-${p.id}`}>
                <span className="text-sm font-semibold text-muted-foreground">{p.position ?? DASH}</span>
                <PlayerAvatar name={p.name} url={p.headshotUrl} team={p.team} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold leading-tight">{p.name}</span>
                  <span className="flex gap-3 truncate text-[13px] text-muted-foreground">
                    {HEADLINE[groupOf(p.position)].slice(0, 3).map((id) => <span key={id}><span className="num text-foreground">{show(metric(id), p.stats)}</span> {metric(id).short}</span>)}
                  </span>
                </span>
              </Link>
              <FavoriteButton id={p.id} name={p.name} />
            </li>
          ))}
        </ul>
      ) : <EmptyState title="Nobody here">{roster.length === 0 ? 'No roster has been collected for this team.' : 'No player on this roster matches.'}</EmptyState>}
    </section>
  );
}

function Detail({ data }: { data: TeamDetail }) {
  const { team, roster } = data;
  const games = [...data.games].sort((a, b) => a.date.localeCompare(b.date) || a.week - b.week);
  const widest = Math.max(1, ...games.map((g) => (g.homeScore !== null && g.awayScore !== null ? Math.abs(g.homeScore - g.awayScore) : 0)));
  const season = games.at(-1)?.season;
  const totals: [string, string][] = [
    ['Points for', fmtNumber(team.pointsFor)],
    ['Points against', fmtNumber(team.pointsAgainst)],
    ['Difference', signed(team.pointsFor - team.pointsAgainst)],
  ];
  return (
    <>
      <header className="-mx-4 md:-mx-6" style={{ background: hex(team.color), color: inkOn(team.color) }}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 px-4 pb-6 pt-8 md:px-6 md:pb-9 md:pt-14">
          <div>
            <TeamLogo id={team.id} size="lg" decorative className="mb-3" />
            <p className="font-semibold">{team.division.startsWith(team.conference) ? team.division : `${team.conference} ${team.division}`}</p>
            <h1 className="mt-2 font-display text-6xl font-extrabold leading-[0.82] tracking-[-0.01em] md:text-8xl" data-testid="text-team-name">{team.name}</h1>
          </div>
          <p>
            <span className="num block text-5xl font-semibold leading-none md:text-7xl" data-testid="text-record">{record(team)}</span>
            {season ? <span className="mt-1.5 block">{season} record</span> : null}
          </p>
        </div>
        <div aria-hidden className="h-2.5" style={{ background: hex(team.secondaryColor) }} />
      </header>
      <dl className="grid grid-cols-3 gap-4 py-5">
        {totals.map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="num text-2xl font-semibold md:text-3xl">{value}</dd></div>)}
      </dl>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section aria-labelledby="games" className="panel min-w-0">
          <h2 id="games" className="border-b border-border px-4 py-3 font-display text-3xl font-bold leading-none">Games</h2>
          {games.length > 0 ? <ul className="divide-y divide-border">{games.map((g) => <GameRow key={g.id} game={g} id={team.id} widest={widest} />)}</ul> : <EmptyState title="No games on file">Games appear here once they are collected.</EmptyState>}
        </section>
        <Roster roster={roster} />
      </div>
      <SourceNote className="mt-6" />
    </>
  );
}

export default function TeamPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data, error, isError, refetch } = useGetTeam(id, { query: { enabled: !!id, queryKey: getGetTeamQueryKey(id) } });
  usePageTitle(data?.team.name ?? 'Team');
  if (data) return <Detail key={data.team.id} data={data} />;
  if (isError && (error as { status?: number }).status === 404) {
    return <EmptyState title="No such team" action={<Link href="/teams" className="btn btn-primary" data-testid="link-teams">All teams</Link>}>There is no team on file at this address.</EmptyState>;
  }
  if (isError) return <div className="pt-8"><ErrorState what="this team" onRetry={() => void refetch()} /></div>;
  return <div className="space-y-5 pt-6"><div className="bone h-44" /><div className="grid gap-5 lg:grid-cols-2"><Bones className="panel" /><Bones className="panel" /></div></div>;
}
