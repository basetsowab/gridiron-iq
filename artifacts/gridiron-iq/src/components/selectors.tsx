import { TeamLogo } from '@/components/team-logo';
import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { Bones, ErrorState, PlayerAvatar, TeamTag } from '@/components/bits';
import { useListTeams, useRoster } from '@/data/api';
import { fmtDate } from '@/lib/format';
import { searchPlayers, STATUS_LABEL } from '@/lib/onboarding';
import { cn } from '@/lib/utils';

const choice = 'flex min-h-12 w-full items-center gap-3 rounded border px-3 py-2 text-left transition-colors hover:bg-accent';
const chosen = 'border-primary bg-accent ring-1 ring-primary';

export function TeamSelector({ value, onChange }: { value: string | null; onChange: (team: string | null) => void }) {
  const { data, isError, refetch } = useListTeams();
  const [query, setQuery] = useState('');
  if (isError) return <ErrorState what="the teams" onRetry={() => void refetch()} />;
  if (!data) return <Bones rows={6} />;
  const needle = query.trim().toLowerCase();
  const found = data.items
    .filter((t) => !needle || `${t.name} ${t.id} ${t.division}`.toLowerCase().includes(needle))
    .sort((a, b) => a.name.localeCompare(b.name));
  const divisions = [...new Set(found.map((t) => t.division))].sort();
  return (
    <div>
      <label className="block">
        <span className="sr-only">Search teams</span>
        <input type="search" className="field px-3" placeholder="Search teams" value={query} onChange={(e) => setQuery(e.target.value)} data-testid="input-team-search" />
      </label>
      <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={cn(choice, 'mt-3', value === null && chosen)} data-testid="button-team-none">
        I don't have a favorite team
      </button>
      {!found.length ? <p className="mt-3 text-muted-foreground">No team matches "{query}".</p> : null}
      {['AFC', 'NFC'].map((conference) => (
        <section key={conference} aria-label={conference}>
          {divisions.some((d) => d.startsWith(conference)) ? <h3 className="mt-5 font-display text-3xl font-bold leading-none">{conference}</h3> : null}
          <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-4">
            {divisions.filter((d) => d.startsWith(conference)).map((division) => (
              <div key={division}>
                <h4 className="mt-3 text-sm font-semibold text-muted-foreground">{division}</h4>
                <ul className="mt-1 space-y-1.5">
                  {found.filter((t) => t.division === division).map((t) => (
                    <li key={t.id}>
                      <button type="button" aria-pressed={value === t.id} onClick={() => onChange(t.id)} className={cn(choice, 'motion-safe:transition-all motion-safe:active:scale-95', value === t.id && cn(chosen, 'motion-safe:scale-[1.02]'))} data-testid={`button-team-${t.id}`}>
                        <TeamLogo id={t.id} size="md" decorative />
                        <span className="min-w-0 flex-1 font-semibold">{t.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

const LIMIT = 30;

export function PlayerSelector({ value, team, onChange }: { value: string | null; team: string | null; onChange: (id: string | null) => void }) {
  const roster = useRoster();
  const teams = useListTeams();
  const [query, setQuery] = useState('');
  const names = useMemo(() => new Map((teams.data?.items ?? []).map((t) => [t.id, t.name])), [teams.data]);
  if (roster.isError) return <ErrorState what="the current rosters" onRetry={() => void roster.refetch()} />;
  if (!roster.data) return <Bones rows={6} />;
  const found = searchPlayers(roster.data.players, query, team, names);
  const selected = roster.data.players.find((p) => p.id === value);
  return (
    <div>
      <label className="block">
        <span className="sr-only">Search players by name, position, number or team</span>
        <input type="search" className="field px-3" placeholder="Name, position, number or team" value={query} onChange={(e) => setQuery(e.target.value)} data-testid="input-player-search" />
      </label>
      <p className="mt-2 text-sm text-muted-foreground" data-testid="text-roster-updated">Current rosters, last updated {fmtDate(roster.data.updatedAt, 'MMM d, yyyy h:mm a')}. Retired and released players are left out.</p>
      {value ? (
        <p className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span>Chosen: <strong>{selected?.name ?? 'a player no longer on a current roster'}</strong></span>
          <button type="button" className="btn" onClick={() => onChange(null)} data-testid="button-player-clear">Remove</button>
        </p>
      ) : null}
      <ul className="mt-3 grid gap-1.5 md:grid-cols-2">
        {found.slice(0, LIMIT).map((p) => (
          <li key={p.id}>
            <button type="button" aria-pressed={value === p.id} onClick={() => onChange(p.id)} className={cn(choice, value === p.id && chosen)} data-testid={`button-player-${p.id}`}>
              <PlayerAvatar name={p.name} url={p.headshotUrl} team={p.team} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {p.position ?? '?'}{p.jersey === null ? '' : ` #${p.jersey}`} <TeamTag id={p.team} />
                  <span className={cn(p.status !== 'active' && 'font-semibold text-destructive')}> · {STATUS_LABEL[p.status]}</span>
                </span>
              </span>
              {value === p.id ? <Check className="size-4" /> : null}
            </button>
          </li>
        ))}
      </ul>
      {!found.length ? <p className="mt-3 text-muted-foreground">No current player matches "{query}".</p> : null}
      {found.length > LIMIT ? <p className="mt-3 text-sm text-muted-foreground">Showing {LIMIT} of {found.length}. Search to narrow the list.</p> : null}
    </div>
  );
}
