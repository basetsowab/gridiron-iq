import { useState } from 'react';
import { useTeamMap } from '@/hooks/use-teams';
import { hex, inkOn } from '@/lib/format';
import { cn } from '@/lib/utils';

const SIZES = {
  sm: 'h-5 w-8 text-[11px]',
  md: 'h-8 w-10 text-sm',
  lg: 'h-16 w-20 text-3xl md:h-24 md:w-28 md:text-5xl',
};

/**
 * A team's logo when an authorized one is configured, otherwise its abbreviation in team colors.
 * Pass `decorative` when the team name is written next to it.
 */
export function TeamLogo({ id, size = 'sm', decorative = false, className }: {
  id: string | null;
  size?: keyof typeof SIZES;
  decorative?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const team = useTeamMap().get(id ?? '');
  if (!id) return null;
  const name = team?.name ?? id;
  const url = team?.logoUrl;
  const box = cn('inline-flex shrink-0 items-center justify-center rounded-[3px]', SIZES[size], className);
  if (url && failed !== url) {
    return (
      // A white plate keeps any logo visible on team colors and in both themes.
      <span className={cn(box, 'bg-white p-0.5 ring-1 ring-black/15')}>
        <img
          src={url.startsWith('https://') ? url : `${import.meta.env.BASE_URL}${url}`}
          alt={decorative ? '' : `${name} logo`}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(url)}
          className="size-full object-contain"
        />
      </span>
    );
  }
  return (
    <span
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name })}
      className={cn(box, 'border-b-[3px] font-display font-extrabold leading-none ring-1 ring-foreground/30')}
      style={{ background: hex(team?.color), color: inkOn(team?.color), borderBottomColor: hex(team?.secondaryColor) }}
    >
      {id}
    </span>
  );
}
