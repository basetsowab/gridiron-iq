import { useMemo } from 'react';
import { useListTeams, type Team } from '@/data/api';

export function useTeamMap() {
  const { data } = useListTeams();
  return useMemo(() => new Map<string, Team>((data?.items ?? []).map((team) => [team.id, team])), [data]);
}
