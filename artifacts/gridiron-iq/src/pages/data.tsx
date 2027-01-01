import { useListDataSources } from '@/data/api';
import { ExternalLink } from 'lucide-react';
import { Link } from 'wouter';
import { Bones, EmptyState, ErrorState, PageHead, SourceNote } from '@/components/bits';
import { usePageTitle } from '@/hooks/use-page';
import { fmtAgo, fmtDate, fmtNumber } from '@/lib/format';

const NOT_BUILT = ['Trade predictions', 'Draft prospects', 'PositionIQ (position fit)', 'Injury availability', 'Salary cap analysis', 'News and transactions'];
const NEEDS_SERVER = ['Free-form general manager questions', 'Accounts and favorites shared between devices', 'Live in-game updates'];

export default function DataPage() {
  usePageTitle('Data sources');
  const { data, isError, refetch } = useListDataSources();
  return (
    <>
      <PageHead title="Data" />
      <p className="max-w-[62ch] pb-7 text-lg">
        Statistics were measured in games already played. Forecasts are model estimates and are always labelled. A dash means the source has no value, which is different from zero.
      </p>
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[1fr_19rem]">
        <section aria-labelledby="sources" className="min-w-0">
          <h2 id="sources" className="mb-3 font-display text-4xl font-bold leading-none">Where it comes from</h2>
          {isError && !data ? <ErrorState what="the source list" onRetry={() => void refetch()} /> : null}
          {!data && !isError ? <Bones rows={4} className="panel" /> : null}
          {data && data.items.length === 0 ? <div className="panel"><EmptyState title="No sources collected">Sources are listed here after the first collection run.</EmptyState></div> : null}
          {data && data.items.length > 0 ? (
            <ul className="border-t-2 border-foreground/70">
              {data.items.map((source, i) => (
                <li key={`${source.name}-${i}`} className="grid gap-x-8 gap-y-3 border-b border-border py-5 md:grid-cols-[1fr_auto]" data-testid={`card-source-${i}`}>
                  <div className="min-w-0">
                    <a href={source.url} target="_blank" rel="noreferrer" className="textlink inline-flex items-center gap-2 text-lg font-bold" data-testid={`link-source-${i}`}>{source.name}<ExternalLink aria-label="Opens in a new tab" className="size-4 shrink-0" /></a>
                    <p className="mt-1">{source.coverage}</p>
                    <p className="mt-1 text-[15px] text-muted-foreground">License: {source.license}</p>
                  </div>
                  <dl className="grid grid-cols-3 gap-x-6 text-[15px] md:text-right">
                    <div><dt className="text-sm text-muted-foreground">Records</dt><dd className="num">{fmtNumber(source.records)}</dd></div>
                    <div><dt className="text-sm text-muted-foreground">Source updated</dt><dd>{fmtDate(source.sourceUpdatedAt)}</dd></div>
                    <div><dt className="text-sm text-muted-foreground">Collected</dt><dd title={fmtDate(source.collectedAt)}>{fmtAgo(source.collectedAt)}</dd></div>
                  </dl>
                </li>
              ))}
            </ul>
          ) : null}
          <SourceNote className="mt-5" />
        </section>
        <section aria-labelledby="missing">
          <h2 id="missing" className="font-display text-4xl font-bold leading-none">Not built yet</h2>
          <p className="mt-2 text-muted-foreground">GridironIQ does not do these things today.</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-muted-foreground">{NOT_BUILT.map((item) => <li key={item}>{item}</li>)}</ul>
          <h3 className="mt-6 font-display text-3xl font-bold leading-none">Needs a live server</h3>
          <p className="mt-2 text-muted-foreground">This site is static files, so it cannot do these.</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-muted-foreground">{NEEDS_SERVER.map((item) => <li key={item}>{item}</li>)}</ul>
          <Link href="/models" className="textlink mt-6 inline-block font-semibold" data-testid="link-model-report">How accurate are the forecasts?</Link>
        </section>
      </div>
    </>
  );
}
