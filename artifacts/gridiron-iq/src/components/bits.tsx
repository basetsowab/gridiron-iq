import { useState, type ReactNode, type SelectHTMLAttributes } from 'react';
import { ChevronDown, RotateCw, Star } from 'lucide-react';
import { Link } from 'wouter';
import { TeamLogo } from '@/components/team-logo';
import { useTeamMap } from '@/hooks/use-teams';
import { toggleFavorite, useFavorites } from '@/hooks/use-favorites';
import { DASH, hex, initials, inkOn } from '@/lib/format';
import { cn } from '@/lib/utils';

export function TeamTag({ id, link = false }: { id: string | null; link?: boolean }) {
  const hasLogo = !!useTeamMap().get(id ?? '')?.logoUrl;
  if (!id) return <span className="text-muted-foreground">{DASH}</span>;
  // The fallback badge already spells the abbreviation, so it is not repeated.
  const body = hasLogo ? (
    <>
      <TeamLogo id={id} decorative />
      <span className="font-semibold">{id}</span>
    </>
  ) : <TeamLogo id={id} />;
  return link ? (
    <Link href={`/teams/${id}`} className="inline-flex items-center gap-1.5 hover:underline" data-testid={`link-team-${id}`}>
      {body}
    </Link>
  ) : (
    <span className="inline-flex items-center gap-1.5">{body}</span>
  );
}

export function PlayerAvatar({ name, url, team, className }: { name: string; url: string | null; team: string | null; className?: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const color = useTeamMap().get(team ?? '')?.color;
  return (
    <span
      className={cn('relative inline-flex size-10 shrink-0 items-end justify-center overflow-hidden rounded-[4px] ring-1 ring-foreground/15', className)}
      style={{ background: color ? hex(color) : 'hsl(var(--muted))', color: color ? inkOn(color) : 'hsl(var(--foreground))' }}
    >
      {url && failedUrl !== url ? (
        <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailedUrl(url)} className="size-full object-cover object-top" />
      ) : (
        <span aria-hidden className="self-center font-display text-[1.25em] font-bold leading-none">{initials(name)}</span>
      )}
    </span>
  );
}

/** Telestrator circle. Reserved for the best number in a set. */
export function Marked({ children, on = true }: { children: ReactNode; on?: boolean }) {
  if (!on) return <>{children}</>;
  return (
    <span className="relative inline-block">
      {children}
      <svg aria-hidden viewBox="0 0 100 40" preserveAspectRatio="none" className="tele pointer-events-none absolute -inset-x-2.5 -inset-y-1 h-[calc(100%+0.5rem)] w-[calc(100%+1.25rem)] overflow-visible">
        <path d="M70 3C42-1 6 3 3 19c-2 15 34 20 58 18 25-2 38-9 36-20C95 5 63 1 34 5" fill="none" stroke="hsl(var(--marker))" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

export function FavoriteButton({ id, name, label = false }: { id: string; name: string; label?: boolean }) {
  const saved = useFavorites().includes(id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from saved players` : `Save ${name}`}
      onClick={() => toggleFavorite(id)}
      data-testid={`button-favorite-${id}`}
      className={label ? 'btn' : 'inline-flex size-11 shrink-0 items-center justify-center rounded text-muted-foreground transition-transform hover:text-foreground active:scale-90'}
    >
      <Star className={cn('size-[18px] transition-transform', saved && 'scale-110 fill-marker text-marker')} />
      {label ? (saved ? 'Saved' : 'Save') : null}
    </button>
  );
}

export function NativeSelect({ label, className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className={cn('relative block min-w-0', className)}>
      <span className="sr-only">{label}</span>
      <select {...props} className="field appearance-none truncate pl-3 pr-8 font-medium">
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </label>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange, className }: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn('no-scrollbar flex max-w-full overflow-x-auto rounded border border-input/60 bg-card p-0.5', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          data-testid={`button-segment-${option.value}`}
          className={cn(
            'min-h-10 flex-1 whitespace-nowrap rounded-[3px] px-3 text-[15px] font-semibold transition-colors',
            option.value === value ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 pb-5 pt-6 md:pt-9">
      <h1 className="font-display text-6xl font-extrabold leading-[0.82] tracking-[-0.01em] md:text-7xl">{title}</h1>
      {children}
    </header>
  );
}

export function SourceNote({ className }: { className?: string }) {
  return (
    <p className={cn('text-sm text-muted-foreground', className)} data-testid="text-source">
      Source:{' '}
      <a href="https://github.com/nflverse" target="_blank" rel="noreferrer" className="textlink text-foreground" data-testid="link-nflverse">nflverse</a>,{' '}
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="textlink text-foreground" data-testid="link-license">CC BY 4.0</a>
      . Historical measurements, not forecasts.
    </p>
  );
}

export function ErrorState({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div role="alert" className="panel flex flex-col items-start gap-4 border-l-4 border-l-destructive p-6" data-testid="status-error">
      <div>
        <h2 className="font-display text-3xl font-bold leading-none">Could not load {what}</h2>
        <p className="mt-2 text-muted-foreground">The data file did not load. Check your connection, then try again.</p>
      </div>
      <button type="button" className="btn" onClick={onRetry} data-testid="button-retry">
        <RotateCw className="size-4" /> Try again
      </button>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 p-6 md:p-10" data-testid="status-empty">
      <svg aria-hidden viewBox="0 0 150 54" className="h-14 w-36">
        <path d="M8 34l12 12m0-12L8 46M52 34l12 12m0-12L52 46" stroke="hsl(var(--muted-foreground))" strokeWidth="3" strokeLinecap="round" />
        <circle cx="36" cy="40" r="6.5" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="3" />
        <path d="M36 28C38 8 70 8 92 16s34 2 46-8m-11-1l12 0-3 12" fill="none" stroke="hsl(var(--marker))" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="max-w-prose">
        <h2 className="font-display text-3xl font-bold leading-none">{title}</h2>
        <div className="mt-2 text-muted-foreground">{children}</div>
      </div>
      {action}
    </div>
  );
}

export function Bones({ rows = 8, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn('divide-y divide-border', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <span className="bone size-10" />
          <span className="flex-1 space-y-2">
            <span className="bone block h-3.5" style={{ width: `${58 - ((i * 13) % 30)}%` }} />
            <span className="bone block h-3 w-1/4" />
          </span>
          <span className="bone h-5 w-16" />
        </div>
      ))}
    </div>
  );
}
