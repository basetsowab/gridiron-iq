import { useState } from 'react';
import { useLocation } from 'wouter';
import { PageHead } from '@/components/bits';
import { PlayerSelector, TeamSelector } from '@/components/selectors';
import { usePageTitle } from '@/hooks/use-page';
import { savePreferences, usePreferences } from '@/hooks/use-preferences';
import { NEW_PREFERENCES } from '@/lib/onboarding';

export default function SettingsPage() {
  usePageTitle('Settings');
  const prefs = usePreferences();
  const [, navigate] = useLocation();
  const [name, setName] = useState(prefs.name);
  const change = (next: Partial<typeof prefs>) => savePreferences({ ...prefs, ...next, done: true });

  return (
    <div className="space-y-5">
      <PageHead title="Settings" />
      <p className="max-w-[65ch]">Changes save as you make them, only in this browser. No account is needed.</p>
      <section className="panel p-4">
        <label className="block max-w-sm">
          <span className="mb-1 block font-semibold">First name (optional)</span>
          <input className="field px-3" autoComplete="given-name" maxLength={30} value={name} onChange={(e) => { setName(e.target.value); change({ name: e.target.value }); }} data-testid="input-name" />
        </label>
      </section>
      <section className="panel p-4" aria-labelledby="set-team">
        <h2 id="set-team" className="mb-3 font-display text-3xl font-bold leading-none">Favorite team</h2>
        <TeamSelector value={prefs.team} onChange={(team) => change({ team })} />
      </section>
      <section className="panel p-4" aria-labelledby="set-player">
        <h2 id="set-player" className="mb-3 font-display text-3xl font-bold leading-none">Favorite player</h2>
        <PlayerSelector value={prefs.player} team={prefs.team} onChange={(player) => change({ player })} />
      </section>
      <section className="panel p-4">
        <p>Reset forgets your name, team and player and starts setup again. Your watchlist is kept.</p>
        <button type="button" className="btn mt-3" onClick={() => { savePreferences(NEW_PREFERENCES); navigate('/'); }} data-testid="button-reset">Reset preferences</button>
      </section>
    </div>
  );
}
