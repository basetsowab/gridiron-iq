import type { Game } from '@/data/api';
import { Link } from 'wouter';
import { TeamLogo } from '@/components/team-logo';
import { useTeamMap } from '@/hooks/use-teams';
import { fmtDate, fmtNumber, gameLabel } from '@/lib/format';
import { cn } from '@/lib/utils';

export function GameLine({ game }: { game: Game }) {
  const teams = useTeamMap();
  const home = game.homeScore;
  const away = game.awayScore;
  const sides = [
    { id: game.awayTeam, score: away, won: home !== null && away !== null && away > home },
    { id: game.homeTeam, score: home, won: home !== null && away !== null && home > away },
  ];
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-2.5" data-testid={`row-game-${game.id}`}>
      <div className="min-w-0">
        {sides.map(({ id, score, won }, i) => (
          <div key={id} className={cn('flex items-center gap-2.5 py-0.5', won ? 'font-bold' : 'text-muted-foreground')}>
            <TeamLogo id={id} decorative />
            <Link href={`/teams/${id}`} className="min-w-0 flex-1 truncate py-0.5 hover:underline" data-testid={`link-game-${game.id}-${i === 0 ? 'away' : 'home'}`}>
              <span className="sr-only">{i === 0 ? 'Away: ' : 'Home: '}</span>
              {teams.get(id)?.nickname ?? id}
            </Link>
            <span className="num w-8 text-right">{fmtNumber(score)}</span>
          </div>
        ))}
      </div>
      <div className="w-20 text-right text-[13px] leading-tight text-muted-foreground">
        <div>{gameLabel(game)}</div>
        <div>{fmtDate(game.date, 'MMM d')}</div>
      </div>
    </li>
  );
}
