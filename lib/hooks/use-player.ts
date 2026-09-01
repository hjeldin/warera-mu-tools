'use client';
import { useQuery } from '@tanstack/react-query';
import { computeTips, isInactive } from '@/lib/tips';
import type { PlayerData, WareraUser, CompanyFetchResult } from '@/lib/types';

async function fetchPlayer(userId: string, previousDayAt: string): Promise<PlayerData> {
  const [userRes, companiesRes] = await Promise.all([
    fetch(`/api/players/${userId}`),
    fetch(`/api/companies/${userId}`),
  ]);

  if (!userRes.ok) throw new Error(`Failed to fetch player ${userId}: ${userRes.status}`);
  const user: WareraUser = await userRes.json();

  let companies = [];
  let failedCompanyIds: string[] = [];
  if (companiesRes.ok) {
    const { results }: { results: CompanyFetchResult[] } = await companiesRes.json();
    for (const r of results) {
      if (r.company) companies.push(r.company);
      else if (r.companyId) failedCompanyIds.push(r.companyId);
    }
  }

  return {
    userId,
    user,
    companies,
    failedCompanyIds,
    tips: computeTips(user, companies, previousDayAt),
    isInactive: isInactive(user),
  };
}

export function usePlayer(
  userId: string,
  pollIntervalMs: number,
  previousDayAt: string
) {
  const query = useQuery({
    queryKey: ['player', userId],
    queryFn: () => fetchPlayer(userId, previousDayAt),
    enabled: Boolean(userId) && Boolean(previousDayAt),
    refetchInterval: pollIntervalMs,
    // Keep previous data while refetching so stale indicator works
    placeholderData: (prev) => prev,
  });

  // Stale = last fetch errored but we still have old data
  const isStale = query.isError && query.data !== undefined;

  return { ...query, isStale };
}
