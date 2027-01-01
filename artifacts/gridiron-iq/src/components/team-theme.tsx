import { useTeamMap } from '@/hooks/use-teams';
import { usePreferences } from '@/hooks/use-preferences';
import { teamThemeCss } from '@/lib/onboarding';

/** Recolors the site with the favorite team's palette. */
export function TeamTheme() {
  const { team } = usePreferences();
  const info = useTeamMap().get(team ?? '');
  return info ? <style>{teamThemeCss(info.color ?? '', info.secondaryColor ?? '')}</style> : null;
}
