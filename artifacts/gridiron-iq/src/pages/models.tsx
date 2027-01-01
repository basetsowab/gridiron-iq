import { Bones, ErrorState, PageHead } from '@/components/bits';
import { useModelReport } from '@/data/api';
import { usePageTitle } from '@/hooks/use-page';
import { fmtDate } from '@/lib/format';

export default function ModelsPage() {
  usePageTitle('Forecast accuracy');
  const { data, isError, refetch } = useModelReport();
  return (
    <>
      <PageHead title="Models" />
      {isError && !data ? <ErrorState what="the model report" onRetry={() => void refetch()} /> : null}
      {!data && !isError ? <Bones rows={6} className="panel" /> : null}
      {data ? (
        <>
          <p className="max-w-[65ch] text-lg">
            Forecasts estimate per-game production in {data.forecastSeason}. The model uses the last two regular seasons, age and games played. It was trained on {data.firstSeason}-{data.trainedThrough} and last retrained {fmtDate(data.trainedAt)}.
          </p>
          <p className="mt-3 max-w-[65ch] text-muted-foreground">
            Each test season was predicted using only earlier seasons. Error is the average miss per game, so lower is better. Only players who went on to play at least {data.minGames} games are counted, so injuries and players who lose their job are not predicted.
          </p>
          <div className="panel mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label="Model accuracy">
            <table className="w-full whitespace-nowrap text-[15px]">
              <thead>
                <tr className="border-b border-border text-sm text-muted-foreground">
                  <th scope="col" className="sticky left-0 bg-card px-4 py-2.5 text-left">Forecast</th>
                  <th scope="col" className="px-3 text-right">Model</th>
                  <th scope="col" className="px-3 text-right">Repeat last season</th>
                  <th scope="col" className="px-3 text-right">Two-season average</th>
                  <th scope="col" className="px-3 text-right">Tests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.models.map((m) => (
                  <tr key={`${m.group}-${m.stat}`}>
                    <th scope="row" className="sticky left-0 bg-card px-4 py-2.5 text-left font-semibold">
                      {m.group} {m.label.replace(' per game', '').toLowerCase()}
                      {m.metrics.beatsBaselines ? null : <span className="block text-sm text-destructive">Does not beat the baselines</span>}
                    </th>
                    <td className="num px-3 text-right font-semibold">{m.metrics.modelMae.toFixed(3)}</td>
                    <td className="num px-3 text-right">{m.metrics.lastSeasonMae.toFixed(3)}</td>
                    <td className="num px-3 text-right">{m.metrics.twoSeasonAverageMae.toFixed(3)}</td>
                    <td className="num px-3 text-right">{m.metrics.testRows}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </>
  );
}
