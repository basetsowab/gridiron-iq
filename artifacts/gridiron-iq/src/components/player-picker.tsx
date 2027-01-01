import { useState } from 'react';
import { getListPlayersQueryKey, useListPlayers, type PlayerRow } from '@/data/api';
import { Command, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { PlayerAvatar, TeamTag } from '@/components/bits';
import { useDebounced } from '@/hooks/use-page';
import { DASH } from '@/lib/format';

export function PlayerPicker({ open, onOpenChange, title, onPick, exclude = [] }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  onPick: (player: PlayerRow) => void;
  exclude?: string[];
}) {
  const [query, setQuery] = useState('');
  const search = useDebounced(query.trim());
  const ready = search.length >= 2;
  const params = { search, pageSize: 12 };
  const { data, isError, isFetching, refetch } = useListPlayers(params, {
    query: { enabled: open && ready, queryKey: getListPlayersQueryKey(params) },
  });
  const items = ready ? (data?.items ?? []).filter((player) => !exclude.includes(player.id)) : [];

  const change = (next: boolean) => {
    if (!next) setQuery('');
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className="top-4 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] translate-y-0 gap-0 overflow-hidden rounded border-popover-border bg-popover p-0 sm:top-[12vh] sm:max-w-xl">
        <DialogTitle className="px-4 pb-1 pt-4 font-display text-3xl font-bold leading-none tracking-normal">{title}</DialogTitle>
        <DialogDescription className="px-4 pb-3 text-muted-foreground">
          {data ? `Players with a ${data.season} season.` : 'Type at least two letters of a name.'}
        </DialogDescription>
        <Command shouldFilter={false} className="bg-transparent">
          <CommandInput value={query} onValueChange={setQuery} placeholder="Player name" className="h-12 text-base" data-testid="input-player-picker" />
          <CommandList className="max-h-[min(55dvh,460px)] min-h-24 p-1.5">
            {isError && ready ? (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 p-3">
                Search did not load.
                <button type="button" className="btn" onClick={() => void refetch()} data-testid="button-retry-search">Try again</button>
              </div>
            ) : null}
            {ready && isFetching && items.length === 0 ? (
              <div role="status" aria-label="Searching" className="space-y-2 p-2">
                <div className="bone h-11" /><div className="bone h-11" /><div className="bone h-11" />
              </div>
            ) : null}
            {ready && data && !isFetching && items.length === 0 ? (
              <p className="p-3 text-muted-foreground">No player matches "{search}".</p>
            ) : null}
            {items.map((player) => (
              <CommandItem
                key={player.id}
                value={player.id}
                onSelect={() => {
                  onPick(player);
                  change(false);
                }}
                className="min-h-14 gap-3 rounded-[3px] px-2.5 text-base data-[selected=true]:bg-accent"
                data-testid={`button-pick-${player.id}`}
              >
                <PlayerAvatar name={player.name} url={player.headshotUrl} team={player.team} className="size-9" />
                <span className="min-w-0 flex-1 truncate font-semibold">{player.name}</span>
                <span className="text-sm text-muted-foreground">{player.position ?? DASH}</span>
                <span className="w-14 text-sm"><TeamTag id={player.team} /></span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
