import { useState } from 'react';
import { ListPlayersSort, useGetOverview, type LeaderBoard, type Overview } from '@/data/api';
import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { Bones, EmptyState, ErrorState, Marked, PlayerAvatar, SourceNote, TeamTag } from '@/components/bits';
import { ForYou } from '@/components/for-you';
import { GameLine } from '@/components/game-line';
import { Onboarding } from '@/components/onboarding';
import { usePreferences } from '@/hooks/use-preferences';
import { usePageTitle } from '@/hooks/use-page';
import { DASH, fmtAgo, fmtDate, fmtNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

function Board({ board, season }: { board: LeaderBoard; season: number }) {
  const [first, ...rest] = board.leaders;
  if (!first) return <EmptyState title="No leaders yet">Nobody has recorded {board.label.toLowerCase()} this season.</EmptyState>;
  const sortable = Object.prototype.hasOwnProperty.call(ListPlayersSort, board.key);
  const max = Math.max(first.value, 1);
  return (
    <div key={board.key} className="flex h-full flex-col">
      <Link href={`/players/${first.player.id}`} className="group grid grid-cols-[auto_1fr] items-end gap-4 border-b border-border p-4 md:gap-6 md:p-6" data-testid={`link-leader-${first.player.id}`}>
        <PlayerAvatar name={first.player.name} url={first.player.headshotUrl} team={first.player.team} className="size-28 text-4xl md:size-40 md:text-5xl" />
        <div className="min-w-0">
          <p className="text-[15px] text-muted-foreground">{board.label}</p>
          <p className="mt-1 font-display text-4xl font-bold leading-[0.88] group-hover:underline md:text-5xl">{first.player.name}</p>
          <p className="mt-2 flex gap-2.5 text-[15px]"><span>{first.player.position ?? DASH}</span><TeamTag id={first.player.team} /></p>
          <p className="num ml-2.5 mt-3 text-4xl font-semibold leading-none md:text-6xl" data-testid="text-leader-value"><Marked>{fmtNumber(first.value)}</Marked></p>
        </div>
      </Link>
      <ol start={2} className="flex-1 divide-y divide-border">
        {rest.map(({ player, value }, i) => (
          <li key={player.id}>
            <Link href={`/players/${player.id}`} className="grid min-h-14 grid-cols-[1.25rem_auto_1fr_auto] items-center gap-3 px-4 py-2 transition-colors hover:bg-accent md:px-6" data-testid={`link-leader-${player.id}`}>
              <span className="num text-sm text-muted-foreground">{i + 2}</span>
              <PlayerAvatar name={player.name} url={player.headshotUrl} team={player.team} />
              <span className="min-w-0">
                <span className="flex items-baseline gap-2.5">
                  <span className="truncate font-semibold">{player.name}</span>
                  <span className="shrink-0 text-sm text-muted-foreground"><TeamTag id={player.team} /></span>
                </span>
                <span aria-hidden className="yardage mt-1.5 block h-1.5">
                  <span style={{ right: `${100 - Math.max(0, Math.min(100, (value / max) * 100))}%`, background: 'hsl(var(--foreground) / 0.6)', animationDelay: `${i * 35}ms` }} />
                </span>
              </span>
              <span className="num min-w-16 text-right text-lg font-medium">{fmtNumber(value)}</span>
            </Link>
          </li>
        ))}
      </ol>
      {sortable ? (
        <Link href={`/players?season=${season}&sort=${board.key}`} className="flex min-h-12 items-center justify-between border-t border-border px-4 font-semibold transition-colors hover:bg-accent md:px-6" data-testid="link-full-list">
          Full list by {board.label.toLowerCase()} <ArrowRight className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

function Loaded({ data }: { data: Overview }) {
  const [key, setKey] = useState('');
  const board = data.leaderBoards.find((b) => b.key === key) ?? data.leaderBoards[0];
  return (
    <>
      <header className="grid items-end gap-x-10 gap-y-5 pb-5 pt-6 md:grid-cols-[auto_1fr] md:pt-8">
        <h1 className="font-display text-[5.5rem] font-extrabold leading-[0.74] tracking-[-0.015em] md:text-[8.5rem]" data-testid="text-season">
          {data.season}
          <span className="ml-3 inline-block text-[0.36em] leading-[0.9]">through<br />week {data.latestCompletedWeek}</span>
        </h1>
        <dl className="grid grid-cols-3 gap-4 md:justify-self-end md:text-right">
          <div>
            <dt className="text-sm text-muted-foreground">Players</dt>
            <dd className="num text-xl font-medium" data-testid="text-player-count">{fmtNumber(data.playerCount)}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Games</dt>
            <dd className="num text-xl font-medium" data-testid="text-games-played">{fmtNumber(data.gamesPlayed)}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Data updated</dt>
            <dd className="font-semibold leading-7" data-testid="text-updated"><time dateTime={data.updatedAt} title={fmtDate(data.updatedAt)}>{fmtAgo(data.updatedAt)}</time></dd>
          </div>
        </dl>
      </header>

      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <section aria-label="Leader boards" className="panel grid min-w-0 overflow-hidden md:grid-cols-[15.5rem_1fr]">
          {board ? (
            <>
              <div role="group" aria-label="Choose a leader board" className="no-scrollbar flex overflow-x-auto border-b border-border bg-muted/40 md:flex-col md:border-b-0 md:border-r">
                {data.leaderBoards.map((b) => {
                  const on = b.key === board.key;
                  const leader = b.leaders[0];
                  return (
                    <button
                      key={b.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setKey(b.key)}
                      className={cn('relative min-h-12 shrink-0 px-4 text-left transition-colors md:min-h-[4.25rem] md:border-b md:border-border', on ? 'bg-card' : 'text-muted-foreground hover:text-foreground')}
                      data-testid={`button-board-${b.key}`}
                    >
                      {on ? <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-marker md:inset-x-auto md:inset-y-0 md:left-0 md:h-auto md:w-[3px]" /> : null}
                      <span className="block whitespace-nowrap font-semibold md:whitespace-normal">{b.label}</span>
                      {leader ? (
                        <span className="hidden justify-between gap-2 text-sm text-muted-foreground md:flex">
                          <span className="truncate">{leader.player.name}</span>
                          <span className="num">{fmtNumber(leader.value)}</span>
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <Board key={board.key} board={board} season={data.season} />
            </>
          ) : (
            <EmptyState title="No leader boards yet">Boards fill in once player statistics for {data.season} are collected.</EmptyState>
          )}
        </section>

        <section aria-labelledby="results" className="panel min-w-0">
          <h2 id="results" className="border-b border-border px-4 py-3 font-display text-3xl font-bold leading-none">Recent results</h2>
          {data.recentGames.length > 0 ? (
            <ul className="grid divide-y divide-border md:grid-cols-2 md:gap-x-4 xl:grid-cols-1">{data.recentGames.map((game) => <GameLine key={game.id} game={game} />)}</ul>
          ) : (
            <EmptyState title="No games yet">Finished games appear here.</EmptyState>
          )}
        </section>
      </div>
      <SourceNote className="mt-5" />
    </>
  );
}

export default function OverviewPage() {
  usePageTitle('Season overview');
  const { data, isError, refetch } = useGetOverview();
  const prefs = usePreferences();
  if (!prefs.done) return <Onboarding />;
  if (data) return (
    <>
      <ForYou />
      <Loaded data={data} />
    </>
  );
  if (isError) return <div className="pt-8"><ErrorState what="the season overview" onRetry={() => void refetch()} /></div>;
  return (
    <div className="pt-8">
      <div className="bone mb-6 h-24 w-72" />
      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <Bones rows={8} className="panel" />
        <Bones rows={8} className="panel" />
      </div>
    </div>
  );
}
