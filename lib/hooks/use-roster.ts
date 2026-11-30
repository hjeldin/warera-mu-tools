'use client';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { computeTips, isInactive } from '@/lib/tips';
import type { PlayerData, RosterEntry } from '@/lib/types';

async function fetchRoster(ids: string[]): Promise<RosterEntry[]> {
  const res = await fetch(`/api/roster?ids=${ids.join(',')}`);
  if (!res.ok) throw new Error(`Failed to fetch roster: ${res.status}`);
  const { entries } = await res.json();
  return entries;
}

// One query for the whole MU. Tips are derived client-side so a new
// previousDayAt never triggers a refetch.
export function useRoster(ids: string[], pollIntervalMs: number, previousDayAt: string) {
  const key = ids.join(',');
  const query = useQuery({
    queryKey: ['roster', key],
    queryFn: () => fetchRoster(ids),
    enabled: ids.length > 0,
    refetchInterval: pollIntervalMs,
    placeholderData: (prev) => prev,
  });

  const players = useMemo(() => {
    const map = new Map<string, PlayerData>();
    for (const e of query.data ?? []) {
      if (!e.user) continue;
      const companies = e.companies ?? [];
      map.set(e.userId, {
        userId: e.userId,
        user: e.user,
        companies,
        failedCompanyIds: e.failedCompanyIds ?? [],
        tips: computeTips(e.user, companies, previousDayAt),
        isInactive: isInactive(e.user),
      });
    }
    return map;
  }, [query.data, previousDayAt]);

  return { ...query, players, isStale: query.isError && query.data !== undefined };
}
