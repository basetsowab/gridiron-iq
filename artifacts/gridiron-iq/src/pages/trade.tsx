import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Bones, ErrorState, NativeSelect, PageHead, SourceNote } from '@/components/bits';
import { TeamLogo } from '@/components/team-logo';
import { useListTeams, useSeason } from '@/data/api';
import { usePageTitle } from '@/hooks/use-page';
import { fmtNumber } from '@/lib/format';

const KEY = 'gridiron-iq:trade';

interface Side {
  team: string;
  players: string[];
  picks: string[];
}

const empty = (): [Side, Side] => [
  { team: '', players: [], picks: [] },
  { team: '', players: [], picks: [] },
];

function restore(): [Side, Side] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as [Side, Side] | null;
    if (saved?.length === 2 && saved.every((s) => Array.isArray(s.players) && Array.isArray(s.picks))) return saved;
  } catch {
    // Unreadable or blocked storage starts a fresh trade.
  }
  return empty();
}

const TOTALS = [
  ['passingYards', 'Passing yards'],
  ['rushingYards', 'Rushing yards'],
  ['receivingYards', 'Receiving yards'],
  ['tackles', 'Tackles'],
  ['sacks', 'Sacks'],
  ['interceptions', 'Interceptions'],
] as const;

export default function TradePage() {
  usePageTitle('Trade simulator');
  const teams = useListTeams();
  const season = useSeason();
  const [sides, setSides] = useState(restore);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(sides));
    } catch {
      // The trade then lasts for this visit only.
    }
  }, [sides]);

  const update = (i: number, next: Partial<Side>) =>
    setSides((now) => now.map((s, j) => (j === i ? { ...s, ...next } : s)) as [Side, Side]);

  if (teams.isError || season.isError) {
    return <div className="pt-8"><ErrorState what="the rosters" onRetry={() => { void teams.refetch(); void season.refetch(); }} /></div>;
  }
  if (!teams.data || !season.data) return <Bones rows={8} className="panel mt-6" />;

  const rows = season.data.rows;
  const byId = new Map(rows.map((p) => [p.id, p]));
  const items = [...teams.data.items].sort((a, b) => a.name.localeCompare(b.name));
  // Drop anyone who has left the chosen team since the trade was saved.
  const outgoing = sides.map((side) => side.players.flatMap((id) => {
    const p = byId.get(id);
    return p && p.rosterTeam === side.team ? [p] : [];
  }));
  const ready = sides[0].team && sides[1].team;
  const hasAssets = sides.some((s, i) => outgoing[i].length || s.picks.length);

  return (
    <>
      <PageHead title="Trade" />
      <p className="max-w-[65ch]">Build a hypothetical two-team trade and see what each roster gives up and gets. It moves {season.data.year} production between rosters. It does not predict future play or whether a trade will happen. Rosters follow the source file, which can include injured or released players.</p>
      <p className="panel mt-4 max-w-[65ch] border-l-4 border-l-destructive p-3 text-[15px]">Not validated: there is no contract or salary cap data, so this cannot tell you whether a trade is affordable or allowed.</p>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {sides.map((side, i) => {
          const roster = rows.filter((p) => p.rosterTeam === side.team && !side.players.includes(p.id)).sort((a, b) => a.name.localeCompare(b.name));
          return (
            <section key={i} aria-label={`Team ${i + 1}`} className="panel space-y-3 p-4">
              <TeamLogo id={side.team || null} size="md" />
              <NativeSelect label={`Team ${i + 1}`} value={side.team} onChange={(e) => update(i, { team: e.target.value, players: [] })} data-testid={`select-trade-team-${i}`}>
                <option value="">Choose team {i + 1}</option>
                {items.filter((t) => t.id !== sides[1 - i].team).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </NativeSelect>
              {side.team ? (
                <>
                  <NativeSelect label="Add a player to send" value="" onChange={(e) => e.target.value && update(i, { players: [...side.players, e.target.value] })} data-testid={`select-trade-player-${i}`}>
                    <option value="">Add a player to send</option>
                    {roster.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.position ?? '?'})</option>)}
                  </NativeSelect>
                  <NativeSelect label="Add a draft pick to send" value="" onChange={(e) => e.target.value && update(i, { picks: [...side.picks, e.target.value] })} data-testid={`select-trade-pick-${i}`}>
                    <option value="">Add a draft pick to send</option>
                    {[1, 2].flatMap((y) => [1, 2, 3, 4, 5, 6, 7].map((round) => `${season.data.meta.season + y} round ${round}`)).filter((pick) => !side.picks.includes(pick)).map((pick) => <option key={pick}>{pick}</option>)}
                  </NativeSelect>
                  <ul className="divide-y divide-border">
                    {[...outgoing[i].map((p) => ({ key: p.id, text: `${p.name}, ${p.position ?? '?'}` })), ...side.picks.map((p) => ({ key: p, text: p }))].map((asset) => (
                      <li key={asset.key} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">{byId.has(asset.key) ? <TeamLogo id={side.team} /> : null}{asset.text}</span>
                        <button type="button" className="flex size-11 items-center justify-center" aria-label={`Remove ${asset.text}`} onClick={() => update(i, { players: side.players.filter((id) => id !== asset.key), picks: side.picks.filter((p) => p !== asset.key) })}><X className="size-4" /></button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>
          );
        })}
      </div>

      {ready && hasAssets ? (
        <div className="mt-5 grid gap-5 md:grid-cols-2" data-testid="trade-result">
          {sides.map((side, i) => {
            const before = rows.filter((p) => p.rosterTeam === side.team);
            const out = new Set(outgoing[i].map((p) => p.id));
            const after = [...before.filter((p) => !out.has(p.id)), ...outgoing[1 - i]];
            const positions = [...new Set([...outgoing[0], ...outgoing[1]].map((p) => p.position))];
            const sum = (list: typeof rows, key: (typeof TOTALS)[number][0]) => list.reduce((n, p) => n + p.stats[key], 0);
            return (
              <section key={side.team} className="panel overflow-hidden" aria-label={`${side.team} before and after`}>
                <h2 className="flex items-center gap-3 border-b border-border px-4 py-3 font-display text-3xl font-bold leading-none"><TeamLogo id={side.team} size="md" decorative />{side.team} hypothetical</h2>
                <table className="w-full text-[15px]">
                  <thead><tr className="text-sm text-muted-foreground"><th scope="col" className="px-4 py-2 text-left">{season.data.year} totals</th><th scope="col" className="px-2 text-right">Before</th><th scope="col" className="px-4 text-right">After</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {TOTALS.map(([key, label]) => (
                      <tr key={key}><th scope="row" className="px-4 py-2 text-left font-normal">{label}</th><td className="num px-2 text-right">{fmtNumber(sum(before, key), key === 'sacks' ? 1 : 0)}</td><td className="num px-4 text-right font-semibold">{fmtNumber(sum(after, key), key === 'sacks' ? 1 : 0)}</td></tr>
                    ))}
                    {positions.map((pos) => {
                      const was = before.filter((p) => p.position === pos).length;
                      const now = after.filter((p) => p.position === pos).length;
                      return <tr key={pos}><th scope="row" className="px-4 py-2 text-left font-normal">{pos ?? 'Unlisted'} on roster{now < was ? <span className="ml-2 text-sm text-destructive">thinner</span> : null}</th><td className="num px-2 text-right">{was}</td><td className="num px-4 text-right font-semibold">{now}</td></tr>;
                    })}
                  </tbody>
                </table>
              </section>
            );
          })}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <SourceNote />
        <button type="button" className="btn" onClick={() => setSides(empty())} data-testid="button-trade-reset">Start over</button>
      </div>
    </>
  );
}
