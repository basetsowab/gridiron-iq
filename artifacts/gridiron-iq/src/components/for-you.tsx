import { Link } from 'wouter';
import { Bones, EmptyState, ErrorState, FavoriteButton, PlayerAvatar, TeamTag } from '@/components/bits';
import { TeamLogo } from '@/components/team-logo';
import { GameLine } from '@/components/game-line';
import { ForecastPanel } from '@/components/scouting';
import { SeasonChart } from '@/components/season-chart';
import { getGetPlayerQueryKey, useGames, useGetPlayer, useListTeams, useRoster, type Game, type Team } from '@/data/api';
import { useFavorites } from '@/hooks/use-favorites';
import { usePreferences } from '@/hooks/use-preferences';
import { fmtDate, fmtPct, record, winPct } from '@/lib/format';
import { STATUS_LABEL } from '@/lib/onboarding';
import { groupOf, HEADLINE, metric, show, sortSeasons } from '@/lib/stats';

const title = 'font-display text-3xl font-bold leading-none';

function Games({ heading, games, empty }: { heading: string; games: Game[]; empty: string }) {
  return (
    <section className="panel min-w-0">
      <h3 className={`${title} border-b border-border px-4 py-3`}>{heading}</h3>
      {games.length ? <ul className="divide-y divide-border">{games.map((g) => <GameLine key={g.id} game={g} />)}</ul> : <p className="p-4 text-muted-foreground">{empty}</p>}
    </section>
  );
}

function TeamSection({ team, all }: { team: Team; all: Team[] }) {
  const games = useGames();
  const mine = (games.data ?? []).filter((g) => g.homeTeam === team.id || g.awayTeam === team.id);
  const standings = all.filter((t) => t.division === team.division).sort((a, b) => (winPct(b) ?? 0) - (winPct(a) ?? 0));
  return (
    <>
      <section className="panel p-4" aria-label="Favorite team">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className={`${title} flex items-center gap-3`}><TeamLogo id={team.id} size="md" decorative />{team.name}</h3>
          <Link href={`/teams/${team.id}`} className="textlink" data-testid="link-favorite-team">Roster and schedule</Link>
        </div>
        <p className="num mt-2 text-lg" data-testid="text-team-record">{record(team)}, {team.pointsFor} points for, {team.pointsAgainst} against</p>
        <table className="mt-3 w-full max-w-md text-[15px]">
          <caption className="text-left text-sm text-muted-foreground">{team.division} by win percentage (tiebreakers not applied)</caption>
          <tbody className="divide-y divide-border">
            {standings.map((t) => (
              <tr key={t.id} className={t.id === team.id ? 'font-semibold' : ''}>
                <th scope="row" className="py-1.5 text-left font-[inherit]"><TeamTag id={t.id} link /></th>
                <td className="num text-right">{record(t)}</td>
                <td className="num w-16 text-right">{fmtPct(winPct(t))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {games.isError ? <ErrorState what="the schedule" onRetry={() => void games.refetch()} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          <Games heading="Upcoming games" empty="No scheduled games in the current data." games={mine.filter((g) => g.homeScore === null).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4)} />
          <Games heading="Recent results" empty="No finished games yet." games={mine.filter((g) => g.homeScore !== null).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)} />
        </div>
      )}
    </>
  );
}

function PlayerSection({ id }: { id: string }) {
  const { data: player, isError, refetch } = useGetPlayer(id, { query: { queryKey: getGetPlayerQueryKey(id) } });
  const roster = useRoster();
  if (isError) return <ErrorState what="your favorite player" onRetry={() => void refetch()} />;
  if (!player) return <Bones rows={3} className="panel" />;
  const entry = roster.data?.players.find((p) => p.id === id);
  const group = groupOf(player.position);
  const latest = sortSeasons(player.seasons).at(-1);
  return (
    <>
      <section className="panel p-4" aria-label="Favorite player">
        <div className="flex items-center gap-4">
          <PlayerAvatar name={player.name} url={player.headshotUrl} team={player.team} className="size-20 text-2xl" />
          <div className="min-w-0 flex-1">
            <h3 className={title}><Link href={`/players/${player.id}`} className="hover:underline" data-testid="link-favorite-player">{player.name}</Link></h3>
            <p className="mt-1 flex flex-wrap gap-x-3">
              <span>{player.position ?? '?'}{player.jerseyNumber === null ? '' : ` #${player.jerseyNumber}`}</span>
              <TeamTag id={entry?.team ?? null} link />
              <span className="font-semibold" data-testid="text-player-status">{entry ? STATUS_LABEL[entry.status] : roster.data ? 'Not on a current roster' : ''}</span>
            </p>
          </div>
        </div>
        {latest ? (
          <>
            <p className="mt-4 text-sm text-muted-foreground">{latest.season} season, {latest.games} {latest.games === 1 ? 'game' : 'games'}</p>
            <dl className="mt-1 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {HEADLINE[group].map((key) => (
                <div key={key} className="border-t-2 border-foreground/70 pt-1">
                  <dt className="text-sm text-muted-foreground">{metric(key).label}</dt>
                  <dd className="num text-2xl font-semibold">{show(metric(key), latest)}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : <p className="mt-4 text-muted-foreground">No season statistics are on file.</p>}
      </section>
      {latest ? <section aria-label="Favorite player history" className="panel overflow-hidden"><SeasonChart seasons={player.seasons} group={group} name={player.name} /></section> : null}
      {player.forecasts.length ? <ForecastPanel player={player} /> : <p className="panel p-4 text-muted-foreground">No performance projection is available for {player.name}.</p>}
    </>
  );
}

function Watchlist({ exclude }: { exclude: string | null }) {
  const ids = useFavorites().filter((id) => id !== exclude);
  const { data } = useRoster();
  return (
    <section className="panel" aria-label="Watchlist">
      <h3 className={`${title} border-b border-border px-4 py-3`}>Watchlist</h3>
      {!ids.length ? (
        <p className="p-4 text-muted-foreground">Use Save on any <Link href="/players" className="textlink">player</Link> to follow him here.</p>
      ) : data ? (
        <ul className="divide-y divide-border">
          {ids.map((id) => {
            const p = data.players.find((x) => x.id === id);
            return (
              <li key={id} className="flex min-h-14 items-center gap-3 px-4">
                <Link href={`/players/${id}`} className="min-w-0 flex-1 font-semibold hover:underline">{p?.name ?? 'Player not on a current roster'}</Link>
                {p ? <><span className="text-sm text-muted-foreground">{p.position} <TeamTag id={p.team} /> · {STATUS_LABEL[p.status]}</span><FavoriteButton id={id} name={p.name} /></> : null}
              </li>
            );
          })}
        </ul>
      ) : <Bones rows={2} />}
    </section>
  );
}

export function ForYou() {
  const prefs = usePreferences();
  const teams = useListTeams();
  const roster = useRoster();
  const team = teams.data?.items.find((t) => t.id === prefs.team);
  if (!prefs.name && !prefs.team && !prefs.player) return null;
  return (
    <section aria-labelledby="greeting" className="space-y-4 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="greeting" className="font-display text-5xl font-extrabold leading-[0.9]" data-testid="text-greeting">{prefs.name ? `Welcome, ${prefs.name}` : 'Welcome back'}</h2>
        <Link href="/settings" className="textlink">Change preferences</Link>
      </div>
      {team ? <TeamSection team={team} all={teams.data!.items} /> : null}
      {prefs.player ? <PlayerSection key={prefs.player} id={prefs.player} /> : null}
      {!prefs.team && !prefs.player ? <div className="panel"><EmptyState title="Make it yours" action={<Link href="/settings" className="btn btn-primary">Choose favorites</Link>}>Pick a team or player to see them here.</EmptyState></div> : null}
      <Watchlist exclude={prefs.player} />
      <details className="panel p-4">
        <summary className="min-h-8 cursor-pointer font-semibold">What isn't available yet</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>Trade candidates and team compatibility: there is no tested model. You can still build a trade in the <Link href="/trade" className="textlink">trade simulator</Link>.</li>
          <li>Draft prospects: no draft prospect data is collected.</li>
          <li>News: there is no licensed news source.</li>
          <li>Availability forecasts: there is no injury or availability model. Roster status above is current as of {roster.data ? fmtDate(roster.data.updatedAt) : 'the last update'}.</li>
        </ul>
      </details>
    </section>
  );
}
