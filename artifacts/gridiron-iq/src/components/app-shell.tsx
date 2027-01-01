import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeftRight, Database, LayoutList, Moon, Repeat, Search, Settings, Shield, Sun, Users } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { TeamLogo } from '@/components/team-logo';
import { usePreferences } from '@/hooks/use-preferences';
import { PlayerPicker } from '@/components/player-picker';
import { TeamTheme } from '@/components/team-theme';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', label: 'Season', icon: LayoutList },
  { href: '/players', label: 'Players', icon: Users },
  { href: '/compare', label: 'Compare', icon: ArrowLeftRight },
  { href: '/trade', label: 'Trade', icon: Repeat },
  { href: '/teams', label: 'Teams', icon: Shield },
  { href: '/data', label: 'Data', icon: Database },
];

function Underline() {
  return (
    <svg aria-hidden viewBox="0 0 60 8" preserveAspectRatio="none" className="tele absolute inset-x-2 bottom-1 h-1.5 w-[calc(100%-1rem)] overflow-visible">
      <path d="M1 5C18 2 40 2 59 4 44 4 30 5 20 7" fill="none" stroke="hsl(var(--sidebar-primary))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const [searching, setSearching] = useState(false);
  const { dark, toggle } = useTheme();
  const { team } = usePreferences();
  const isActive = (href: string) => (href === '/' ? location === '/' : location === href || location.startsWith(`${href}/`));

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <a href="#main" className="sr-only z-50 bg-primary p-3 text-primary-foreground focus:not-sr-only focus:fixed focus:left-2 focus:top-2" data-testid="link-skip">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-sidebar-border bg-sidebar pt-[env(safe-area-inset-top)] text-sidebar-foreground">
        <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-2 px-4 md:px-6">
          <Link href="/" aria-label="GridironIQ, season overview" className="flex items-center gap-2" data-testid="link-home">
            <svg aria-hidden viewBox="0 0 32 28" className="h-7 w-8">
              <path d="M4 5l7 7m0-7l-7 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <path d="M7 23c11 2 17-4 17-17m-6 5l6-7 6 7" fill="none" stroke="hsl(var(--sidebar-primary))" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="font-display text-[1.75rem] font-extrabold leading-none">GridironIQ</span>
          </Link>
          <span className="mr-auto flex md:mr-6">
            {team ? (
              <Link key={team} href={`/teams/${team}`} className="flex min-h-11 items-center motion-safe:animate-in motion-safe:zoom-in-75" data-testid="link-nav-favorite-team">
                <TeamLogo id={team} size="md" />
              </Link>
            ) : null}
          </span>
          <nav aria-label="Main" className="mr-auto hidden h-full md:flex">
            {NAV.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(href) ? 'page' : undefined}
                className={cn('relative flex items-center px-3.5 font-semibold transition-opacity', isActive(href) ? '' : 'opacity-70 hover:opacity-100')}
                data-testid={`link-nav-${label.toLowerCase()}`}
              >
                {label}
                {isActive(href) ? <Underline /> : null}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => setSearching(true)}
            aria-label="Find a player"
            className="flex size-11 items-center justify-center gap-2 rounded text-[15px] transition-colors hover:bg-sidebar-accent lg:h-10 lg:w-60 lg:justify-start lg:border lg:border-sidebar-foreground/35 lg:px-3"
            data-testid="button-search"
          >
            <Search className="size-[18px]" />
            <span className="hidden flex-1 text-left opacity-80 lg:block">Find a player</span>
            <kbd className="num hidden text-xs opacity-70 lg:block">Ctrl K</kbd>
          </button>
          <Link href="/settings" aria-label="Settings" className="flex size-11 items-center justify-center rounded transition-colors hover:bg-sidebar-accent" data-testid="link-settings">
            <Settings className="size-[18px]" />
          </Link>
          <button
            type="button"
            onClick={toggle}
            aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="-mr-2 flex size-11 items-center justify-center rounded transition-colors hover:bg-sidebar-accent"
            data-testid="button-theme"
          >
            {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
          </button>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1500px] flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] outline-none md:px-6 md:pb-16">
        {children}
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] text-sidebar-foreground md:hidden">
        <div className="grid h-16 grid-cols-6">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? 'page' : undefined}
              className={cn('relative flex flex-col items-center justify-center gap-0.5 pb-1.5 text-[13px] font-semibold transition-transform active:scale-95', isActive(href) ? '' : 'opacity-70')}
              data-testid={`link-tab-${label.toLowerCase()}`}
            >
              <Icon className="size-5" />
              {label}
              {isActive(href) ? <Underline /> : null}
            </Link>
          ))}
        </div>
      </nav>

      <TeamTheme />
      <PlayerPicker open={searching} onOpenChange={setSearching} title="Find a player" onPick={(player) => navigate(`/players/${player.id}`)} />
    </div>
  );
}
