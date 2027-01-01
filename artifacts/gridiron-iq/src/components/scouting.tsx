import { Link } from 'wouter';
import { useSeason, type PlayerProfile, type SeasonStats } from '@/data/api';
import { Bones } from '@/components/bits';
import { scoutingReport } from '@/lib/scouting';

export function ForecastPanel({ player }: { player: PlayerProfile }) {
  if (!player.forecasts.length) return null;
  return (
    <section aria-labelledby="forecast" className="panel p-4">
      <h2 id="forecast" className="font-display text-3xl font-bold leading-none">{player.forecasts[0].season} forecast</h2>
      <p className="mt-2 text-sm text-muted-foreground">A model estimate, not a measurement. Assumes he plays at least 6 games.</p>
      <dl className="mt-3 divide-y divide-border">
        {player.forecasts.map((f) => (
          <div key={f.stat} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5" data-testid={`forecast-${f.stat}`}>
            <dt>{f.label}</dt>
            <dd className="num text-right">
              <span className="text-2xl font-semibold">{f.value.toFixed(2)}</span>
              <span className="block text-[13px] text-muted-foreground">80% range {f.low.toFixed(2)} to {f.high.toFixed(2)}</span>
            </dd>
          </div>
        ))}
      </dl>
      <Link href="/models" className="textlink mt-2 inline-block text-sm" data-testid="link-models">How accurate is this?</Link>
    </section>
  );
}

export function ScoutingPanel({ player, latest, prior }: { player: PlayerProfile; latest: SeasonStats; prior?: SeasonStats }) {
  const { data, isError } = useSeason(latest.season);
  if (isError) return null;
  if (!data) return <Bones rows={3} className="panel" />;
  const report = scoutingReport(player.name, player.position, latest, prior, data.rows, player.forecasts);
  const tag = { strength: 'Strength', typical: 'Typical', limited: 'Low' } as const;
  return (
    <section aria-labelledby="scouting" className="panel p-4">
      <h2 id="scouting" className="font-display text-3xl font-bold leading-none">Scouting report</h2>
      <p className="mt-2">{report.summary}</p>
      {report.lines.length ? (
        <ul className="mt-3 divide-y divide-border">
          {report.lines.map((line) => (
            <li key={line.text} className="grid grid-cols-[5rem_1fr] gap-3 py-2">
              <span className="text-sm font-semibold text-muted-foreground">{tag[line.tone]}</span>
              <span>{line.text}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {report.outlook.length ? <p className="mt-3 text-muted-foreground">{report.outlook.join(' ')}</p> : null}
      <p className="mt-3 text-sm text-muted-foreground">Written from fixed templates using the numbers on this page. Volume statistics are not a full measure of skill.</p>
    </section>
  );
}
