import { useMemo, useState } from 'react';
import { getGetPlayerQueryKey, useGetPlayer, type PlayerProfile, type SeasonStats } from '@/data/api';
import { Plus, X } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link, useLocation, useSearch } from 'wouter';
import { EmptyState, ErrorState, Marked, NativeSelect, PageHead, PlayerAvatar, SourceNote, TeamTag } from '@/components/bits';
import { PlayerPicker } from '@/components/player-picker';
import { AXIS, SERIES, TOOLTIP } from '@/components/season-chart';
import { usePageTitle } from '@/hooks/use-page';
import { DASH } from '@/lib/format';
import { FULL, groupOf, HEADLINE, metric, show, showValue, sortSeasons, totalOf, type MetricId } from '@/lib/stats';
import { cn } from '@/lib/utils';

function useSlot(id: string | undefined) {
  const key = id ?? '';
  return useGetPlayer(key, { query: { enabled: !!key, queryKey: getGetPlayerQueryKey(key) } });
}

function pickSeason(player: PlayerProfile, choice: string): SeasonStats | null {
  if (choice === 'total') return totalOf(player.seasons);
  if (choice === 'latest') return sortSeasons(player.seasons).at(-1) ?? null;
  return player.seasons.find((s) => String(s.season) === choice) ?? null;
}

/** Index of the single best value, or -1 when there is no clear winner. */
function winner(values: (number | null)[], lowerIsBetter?: boolean): number {
  const real = values.filter((v): v is number => v !== null);
  if (real.length < 2) return -1;
  const target = lowerIsBetter ? Math.min(...real) : Math.max(...real);
  return real.filter((v) => v === target).length === 1 ? values.indexOf(target) : -1;
}

function History({ players, metrics }: { players: PlayerProfile[]; metrics: MetricId[] }) {
  const [chosen, setChosen] = useState<MetricId>(HEADLINE[groupOf(players[0].position)][0]);
  const id = metrics.includes(chosen) ? chosen : metrics[0];
  const m = metric(id);
  const rows = useMemo(() => {
    const years = [...new Set(players.flatMap((p) => p.seasons.map((s) => s.season)))].sort((a, b) => a - b);
    return years.map((season) => {
      const row: Record<string, number | null> = { season };
      players.forEach((p) => {
        const s = p.seasons.find((item) => item.season === season);
        row[p.id] = s ? metric(id).get(s) : null;
      });
      return row;
    });
  }, [players, id]);

  return (
    <figure className="panel">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <h2 className="font-display text-3xl font-bold leading-none">Across seasons</h2>
        <NativeSelect label="Statistic to chart" value={id} onChange={(e) => setChosen(metrics.find((x) => x === e.target.value) ?? id)} className="w-full sm:w-64" data-testid="select-chart-metric">
          {metrics.map((x) => <option key={x} value={x}>{metric(x).label}</option>)}
        </NativeSelect>
      </div>
      <div className="h-64 px-2 md:h-80" role="group" aria-label={`${m.label} by season for ${players.map((p) => p.name).join(', ')}`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 12, right: 12, bottom: 0, left: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="season" {...AXIS} padding={{ left: 16, right: 16 }} />
            <YAxis {...AXIS} axisLine={false} width={48} tickFormatter={(v: number) => v.toLocaleString('en-US')} />
            <Tooltip {...TOOLTIP} formatter={(value: unknown, name: unknown): [string, string] => [showValue(m, typeof value === 'number' ? value : null), String(name)]} />
            {players.map((p, i) => (
              <Line key={p.id} dataKey={p.id} name={p.name} stroke={SERIES[i].color} strokeDasharray={SERIES[i].dash} strokeWidth={2.5} dot={{ r: 4, fill: 'hsl(var(--card))', strokeWidth: 2.5, strokeDasharray: '' }} activeDot={{ r: 6 }} connectNulls={false} isAnimationActive={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1.5 px-4 pb-4 pt-3 text-[15px]">
        {players.map((p, i) => (
          <span key={p.id} className="flex items-center gap-2">
            <svg aria-hidden width="26" height="8"><path d="M1 4h24" stroke={SERIES[i].color} strokeWidth="3" strokeDasharray={SERIES[i].dash} /></svg>
            {p.name}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

export default function ComparePage() {
  usePageTitle('Compare players');
  const url = new URLSearchParams(useSearch());
  const [, navigate] = useLocation();
  const [picking, setPicking] = useState(false);
  const ids = [...new Set((url.get('ids') ?? '').split(',').filter(Boolean))].slice(0, 3);
  const slots = [useSlot(ids[0]), useSlot(ids[1]), useSlot(ids[2])].slice(0, ids.length);
  const [a, b, c] = slots.map((slot) => slot.data);
  const players = useMemo(() => [a, b, c].filter((p): p is PlayerProfile => !!p), [a, b, c]);
  const choice = url.get('season') ?? 'latest';

  const update = (nextIds: string[], season = choice) => {
    const parts: string[] = [];
    if (nextIds.length > 0) parts.push(`ids=${nextIds.map(encodeURIComponent).join(',')}`);
    if (season !== 'latest') parts.push(`season=${encodeURIComponent(season)}`);
    navigate(parts.length > 0 ? `/compare?${parts.join('&')}` : '/compare', { replace: true });
  };

  const metrics = useMemo(() => [...new Set(players.flatMap((p) => FULL[groupOf(p.position)]))], [players]);
  const years = [...new Set(players.flatMap((p) => p.seasons.map((s) => s.season)))].sort((x, y) => y - x);
  const picked = players.map((p) => pickSeason(p, choice));
  const failed = slots.filter((slot) => slot.isError);
  const loading = slots.some((slot) => !slot.data && !slot.isError);
  const mixed = new Set(players.map((p) => groupOf(p.position))).size > 1;

  return (
    <>
      <PageHead title="Compare">
        {ids.length > 0 ? (
          <div className="flex w-full gap-2 sm:w-auto">
            <NativeSelect label="Season to compare" value={choice} onChange={(e) => update(ids, e.target.value)} className="flex-1 sm:w-52" data-testid="select-compare-season">
              <option value="latest">Latest season each</option>
              <option value="total">All seasons, total</option>
              {!['latest', 'total'].includes(choice) && !years.some((y) => String(y) === choice) ? <option value={choice}>{choice}</option> : null}
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </NativeSelect>
            {ids.length < 3 ? <button type="button" className="btn btn-primary" onClick={() => setPicking(true)} data-testid="button-add-player"><Plus className="size-4" /> Add player</button> : null}
          </div>
        ) : null}
      </PageHead>

      {ids.length === 0 ? (
        <div className="panel">
          <EmptyState title="Put two or three players side by side" action={<button type="button" className="btn btn-primary" onClick={() => setPicking(true)} data-testid="button-first-player"><Plus className="size-4" /> Choose a player</button>}>
            The better number in each row gets circled. The page address holds your picks, so you can send the comparison to someone.
          </EmptyState>
        </div>
      ) : null}

      {failed.length > 0 ? (
        <div className="mb-4 space-y-2">
          <ErrorState what={failed.length === 1 ? 'one of these players' : 'these players'} onRetry={() => failed.forEach((slot) => void slot.refetch())} />
          <button type="button" className="btn" onClick={() => update(ids.filter((_, i) => !slots[i].isError))} data-testid="button-remove-failed">Remove from comparison</button>
        </div>
      ) : null}
      {loading ? <div role="status" aria-label="Loading players" className="mb-4 grid grid-cols-3 gap-3">{ids.map((id) => <div key={id} className="bone h-40" />)}</div> : null}

      {players.length > 0 ? (
        <div className="grid items-start gap-5 xl:grid-cols-[1.15fr_1fr]">
          <section aria-label="Side by side" className="panel">
            <table className="w-full table-fixed">
              <colgroup><col className="w-[25%] md:w-[28%]" />{players.map((p) => <col key={p.id} />)}</colgroup>
              <thead>
                <tr>
                  <td className="border-b border-border" />
                  {players.map((p, i) => {
                    const s = picked[i];
                    return (
                      <th key={p.id} scope="col" className="relative border-b border-border px-1.5 pb-3 pt-4 text-left align-top font-normal md:px-4">
                        <span aria-hidden className="absolute inset-x-1.5 top-0 h-1 md:inset-x-4" style={{ background: SERIES[i].color }} />
                        <span className="flex items-start justify-between">
                          <PlayerAvatar name={p.name} url={p.headshotUrl} team={p.team} className="size-12 md:size-20 md:text-2xl" />
                          <button type="button" aria-label={`Remove ${p.name}`} onClick={() => update(ids.filter((id) => id !== p.id))} className="-mr-1.5 -mt-1.5 flex size-11 items-center justify-center rounded text-muted-foreground transition-transform hover:text-foreground active:scale-90" data-testid={`button-remove-${p.id}`}><X className="size-4" /></button>
                        </span>
                        <Link href={`/players/${p.id}`} className="mt-2 block break-words font-display text-2xl font-bold leading-[0.9] hover:underline md:text-4xl" data-testid={`link-player-${p.id}`}>{p.name}</Link>
                        <span className="mt-1.5 flex flex-wrap gap-x-2 text-sm">{p.position ?? DASH}<TeamTag id={s?.team ?? p.team} /></span>
                        <span className="block text-sm text-muted-foreground">{choice === 'total' ? `${p.seasons.length} ${p.seasons.length === 1 ? 'season' : 'seasons'}` : s ? s.season : `No ${choice === 'latest' ? '' : `${choice} `}season`}</span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {metrics.map((id) => {
                  const m = metric(id);
                  const values = picked.map((s) => (s ? m.get(s) : null));
                  const best = id === 'games' ? -1 : winner(values, m.lowerIsBetter);
                  const max = Math.max(...values.map((v) => Math.abs(v ?? 0)));
                  return (
                    <tr key={id} data-testid={`row-metric-${id}`}>
                      <th scope="row" className="py-3 pl-3 pr-1 text-left text-[13px] font-medium leading-tight text-muted-foreground md:pl-4 md:text-[15px]">{m.label}</th>
                      {values.map((value, i) => (
                        <td key={players[i].id} className="px-2 py-3 md:px-5">
                          <span className={cn('num text-[17px] md:text-xl', i === best && 'font-semibold')}><Marked on={i === best}>{show(m, picked[i])}{i === best ? <span className="sr-only"> (best)</span> : null}</Marked></span>
                          <span aria-hidden className="yardage mt-2 block h-1"><span style={{ right: `${100 - (max > 0 ? (Math.abs(value ?? 0) / max) * 100 : 0)}%`, background: SERIES[i].color }} /></span>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {mixed ? <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">These players have different jobs. Circles mark the better number, not the better player.</p> : null}
          </section>
          <div className="min-w-0 space-y-4 xl:sticky xl:top-20">
            {players.length === 1 && ids.length === 1 ? (
              <button type="button" onClick={() => setPicking(true)} className="flex min-h-24 w-full items-center justify-center gap-2 rounded border-2 border-dashed border-input font-semibold transition-colors hover:bg-accent" data-testid="button-second-player"><Plus className="size-5" /> Choose someone to compare with {players[0].name}</button>
            ) : null}
            <History key={players[0].id} players={players} metrics={metrics} />
          </div>
        </div>
      ) : null}
      <SourceNote className="mt-6" />
      <PlayerPicker open={picking} onOpenChange={setPicking} title="Add a player" exclude={ids} onPick={(player) => update([...ids, player.id])} />
    </>
  );
}
