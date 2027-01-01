import { TeamLogo } from '@/components/team-logo';
import { useState } from 'react';
import { useListTeams, type Team } from '@/data/api';
import { Link } from 'wouter';
import { Bones, EmptyState, ErrorState, PageHead, Segmented, SourceNote } from '@/components/bits';
import { usePageTitle } from '@/hooks/use-page';
import { fmtNumber, fmtPct, record, signed, winPct } from '@/lib/format';
import { cn } from '@/lib/utils';

const ORDER = ['East', 'North', 'South', 'West'];

function Division({ name, teams }: { name: string; teams: Team[] }) {
  const ranked = [...teams].sort((a, b) => (winPct(b) ?? 0) - (winPct(a) ?? 0) || b.pointsFor - b.pointsAgainst - (a.pointsFor - a.pointsAgainst));
  return (
    <section className="panel overflow-hidden">
      <table className="w-full table-fixed">
        <caption className="px-4 pb-1 pt-3 text-left font-display text-3xl font-bold leading-none">{name}</caption>
        <thead>
          <tr className="text-right text-[13px] text-muted-foreground">
            <th scope="col" className="w-[42%] px-4 py-1.5 text-left font-medium">Team</th>
            <th scope="col" className="font-medium">W-L</th>
            <th scope="col" className="font-medium"><abbr title="Winning percentage" className="no-underline">Pct</abbr></th>
            <th scope="col" className="hidden font-medium sm:table-cell"><abbr title="Points for" className="no-underline">PF</abbr></th>
            <th scope="col" className="hidden font-medium sm:table-cell"><abbr title="Points against" className="no-underline">PA</abbr></th>
            <th scope="col" className="pr-4 font-medium"><abbr title="Point difference" className="no-underline">Diff</abbr></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border border-t border-border">
          {ranked.map((team) => (
            <tr key={team.id} className="text-right transition-colors hover:bg-accent" data-testid={`row-team-${team.id}`}>
              <th scope="row" className="text-left font-semibold">
                <Link href={`/teams/${team.id}`} className="flex min-h-12 items-center gap-3 pl-4 hover:underline" data-testid={`link-team-${team.id}`}>
                  <TeamLogo id={team.id} size="md" decorative /><span className="truncate">{team.nickname}</span>
                </Link>
              </th>
              <td className="num font-semibold">{record(team)}</td>
              <td className="num text-muted-foreground">{fmtPct(winPct(team))}</td>
              <td className="num hidden text-muted-foreground sm:table-cell">{fmtNumber(team.pointsFor)}</td>
              <td className="num hidden text-muted-foreground sm:table-cell">{fmtNumber(team.pointsAgainst)}</td>
              <td className="num pr-4">{signed(team.pointsFor - team.pointsAgainst)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default function TeamsPage() {
  usePageTitle('Teams');
  const { data, isError, refetch } = useListTeams();
  const [conference, setConference] = useState('AFC');
  const divisionOf = (team: Team) => team.division.replace(/^(AFC|NFC)\s+/i, '');
  const conferences = [...new Set((data?.items ?? []).map((t) => t.conference))].sort();

  return (
    <>
      <PageHead title="Teams">{data ? <p className="text-muted-foreground md:text-lg">{data.season} records</p> : null}</PageHead>
      {isError && !data ? <ErrorState what="teams" onRetry={() => void refetch()} /> : null}
      {!data && !isError ? <div className="grid gap-5 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <Bones key={i} rows={4} className="panel" />)}</div> : null}
      {data && data.items.length === 0 ? <div className="panel"><EmptyState title="No teams on file">Team records appear once the data has been collected.</EmptyState></div> : null}
      {data && data.items.length > 0 ? (
        <>
          <Segmented label="Conference" value={conferences.includes(conference) ? conference : conferences[0]} options={conferences.map((c) => ({ value: c, label: c }))} onChange={setConference} className="mb-4 lg:hidden" />
          <div className="grid gap-x-8 lg:grid-cols-2">
            {conferences.map((conf) => {
              const teams = data.items.filter((t) => t.conference === conf);
              const divisions = [...new Set(teams.map(divisionOf))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
              const current = conferences.includes(conference) ? conference : conferences[0];
              return (
                <div key={conf} className={cn('space-y-4 lg:block', conf !== current && 'hidden')}>
                  {divisions.map((d) => <Division key={d} name={`${conf} ${d}`} teams={teams.filter((t) => divisionOf(t) === d)} />)}
                </div>
              );
            })}
          </div>
        </>
      ) : null}
      <SourceNote className="mt-6" />
    </>
  );
}
