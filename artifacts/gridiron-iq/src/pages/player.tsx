import { getGetPlayerQueryKey, useGetPlayer, type PlayerProfile } from '@/data/api';
import { ArrowLeftRight } from 'lucide-react';
import { Link, useParams } from 'wouter';
import { Bones, EmptyState, ErrorState, FavoriteButton, PlayerAvatar, SourceNote, TeamTag } from '@/components/bits';
import { ForecastPanel, ScoutingPanel } from '@/components/scouting';
import { SeasonChart } from '@/components/season-chart';
import { usePageTitle } from '@/hooks/use-page';
import { useTeamMap } from '@/hooks/use-teams';
import { DASH, fmtDate, fmtHeight, hex, signed } from '@/lib/format';
import { FULL, groupOf, HEADLINE, metric, show, sortSeasons, totalOf } from '@/lib/stats';

function draftText(p: PlayerProfile): string {
  if (p.draftYear === null) return DASH;
  const parts = [String(p.draftYear)];
  if (p.draftRound !== null) parts.push(`round ${p.draftRound}`);
  if (p.draftPick !== null) parts.push(`pick ${p.draftPick}`);
  return parts.join(', ');
}

function Profile({ player }: { player: PlayerProfile }) {
  const team = useTeamMap().get(player.team ?? '');
  const group = groupOf(player.position);
  const seasons = sortSeasons(player.seasons);
  const latest = seasons.at(-1);
  const prior = latest ? seasons.find((s) => s.season === latest.season - 1) : undefined;
  const columns = FULL[group];
  const bio: [string, string][] = [
    ['Height', fmtHeight(player.heightInches)],
    ['Weight', player.weightPounds === null ? DASH : `${player.weightPounds} lb`],
    ['Born', fmtDate(player.birthDate)],
    ['College', player.college ?? DASH],
    ['Drafted', draftText(player)],
    ['First season', player.rookieSeason === null ? DASH : String(player.rookieSeason)],
    ['Roster status', player.status ?? DASH],
  ];

  return (
    <>
      <header className="relative -mx-4 overflow-hidden border-b border-border bg-card md:-mx-6">
        <div aria-hidden className="h-3" style={{ background: `linear-gradient(180deg, ${hex(team?.color)} 0 60%, ${hex(team?.secondaryColor)} 60%)` }} />
        {player.jerseyNumber !== null ? (
          <span aria-hidden className="pointer-events-none absolute -bottom-8 right-0 select-none font-display text-[13rem] font-extrabold leading-none text-foreground/[0.07] md:right-8 md:text-[22rem]">{player.jerseyNumber}</span>
        ) : null}
        <div className="relative grid grid-cols-[auto_1fr] items-end gap-x-4 gap-y-5 px-4 py-5 md:gap-x-8 md:px-6 md:py-8">
          <PlayerAvatar name={player.name} url={player.headshotUrl} team={player.team} className="size-28 text-4xl md:row-span-2 md:size-52 md:text-7xl" />
          <div className="min-w-0">
            <h1 className="font-display text-5xl font-extrabold leading-[0.84] tracking-[-0.01em] md:text-8xl" data-testid="text-player-name">{player.name}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 md:text-lg">
              <span className="font-semibold">{player.position ?? DASH}</span>
              {player.jerseyNumber !== null ? <span className="num">No. {player.jerseyNumber}</span> : null}
              <TeamTag id={player.team} link />
            </p>
          </div>
          <div className="col-span-2 flex gap-2 md:col-span-1">
            <Link href={`/compare?ids=${encodeURIComponent(player.id)}`} className="btn btn-primary" data-testid="link-compare"><ArrowLeftRight className="size-4" /> Compare</Link>
            <FavoriteButton id={player.id} name={player.name} label />
          </div>
        </div>
      </header>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_17rem]">
        <div className="min-w-0 space-y-5">
          {latest ? (
            <section aria-labelledby="latest">
              <h2 id="latest" className="font-display text-3xl font-bold leading-none">{latest.season} season</h2>
              <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4">
                {HEADLINE[group].map((id) => {
                  const m = metric(id);
                  const now = m.get(latest);
                  const before = prior ? m.get(prior) : null;
                  return (
                    <div key={id} className="border-t-2 border-foreground/70 pt-2" data-testid={`stat-${id}`}>
                      <dt className="text-sm text-muted-foreground">{m.label}</dt>
                      <dd className="num text-3xl font-semibold leading-tight md:text-4xl">{show(m, latest)}</dd>
                      {now !== null && before !== null ? <dd className="text-[13px] text-muted-foreground"><span className="num">{signed(now - before, m.digits)}</span> on {latest.season - 1}</dd> : null}
                    </div>
                  );
                })}
              </dl>
            </section>
          ) : null}

          <ForecastPanel player={player} />
          {latest ? <ScoutingPanel player={player} latest={latest} prior={prior} /> : null}

          {latest ? (
            <>
              <section aria-label="Season history chart" className="panel overflow-hidden"><SeasonChart seasons={player.seasons} group={group} name={player.name} /></section>
              <section aria-labelledby="seasons" className="panel overflow-hidden">
                <h2 id="seasons" className="border-b border-border px-4 py-3 font-display text-3xl font-bold leading-none">Season by season</h2>
                <div className="overflow-x-auto" tabIndex={0} role="region" aria-labelledby="seasons">
                  <table className="w-full whitespace-nowrap text-[15px]">
                    <thead>
                      <tr className="border-b border-border text-sm text-muted-foreground">
                        <th scope="col" className="sticky left-0 bg-card px-4 py-2.5 text-left font-semibold">Season</th>
                        <th scope="col" className="px-3 text-left font-semibold">Team</th>
                        {columns.map((id) => <th key={id} scope="col" className="px-3 text-right font-semibold"><abbr title={metric(id).label} className="no-underline">{metric(id).short}</abbr></th>)}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {[...seasons].reverse().map((s, i) => (
                        <tr key={`${s.season}-${i}`} data-testid={`row-season-${s.season}`}>
                          <th scope="row" className="num sticky left-0 bg-card px-4 py-2.5 text-left font-semibold">{s.season}</th>
                          <td className="px-3"><TeamTag id={s.team} link /></td>
                          {columns.map((id) => <td key={id} className="num px-3 text-right">{show(metric(id), s)}</td>)}
                        </tr>
                      ))}
                    </tbody>
                    {seasons.length > 1 ? (
                      <tfoot>
                        <tr className="border-t-2 border-foreground/60 font-semibold">
                          <th scope="row" className="sticky left-0 bg-card px-4 py-2.5 text-left">Total</th>
                          <td />
                          {columns.map((id) => <td key={id} className="num px-3 text-right">{show(metric(id), totalOf(seasons))}</td>)}
                        </tr>
                      </tfoot>
                    ) : null}
                  </table>
                </div>
                {seasons.length > 1 ? <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">Totals cover the seasons listed here, which may not be a full career.</p> : null}
              </section>
            </>
          ) : (
            <div className="panel"><EmptyState title="No recorded seasons">This player is on file, but has no season statistics in the collected data.</EmptyState></div>
          )}
        </div>

        <aside aria-labelledby="bio">
          <h2 id="bio" className="font-display text-3xl font-bold leading-none">Bio</h2>
          <dl className="mt-3 divide-y divide-border border-y border-border">
            {bio.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
      <SourceNote className="mt-6" />
    </>
  );
}

export default function PlayerPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data, error, isError, refetch } = useGetPlayer(id, { query: { enabled: !!id, queryKey: getGetPlayerQueryKey(id) } });
  usePageTitle(data?.name ?? 'Player');
  if (data) return <Profile key={data.id} player={data} />;
  if (isError && (error as { status?: number }).status === 404) {
    return <EmptyState title="No such player" action={<Link href="/players" className="btn btn-primary" data-testid="link-explore">Explore players</Link>}>There is no player on file at this address.</EmptyState>;
  }
  if (isError) return <div className="pt-8"><ErrorState what="this player" onRetry={() => void refetch()} /></div>;
  return (
    <div className="space-y-5 pt-6">
      <div className="flex items-end gap-5"><div className="bone size-28 md:size-52" /><div className="bone h-16 w-1/2" /></div>
      <div className="bone h-72" />
      <Bones rows={4} className="panel" />
    </div>
  );
}
