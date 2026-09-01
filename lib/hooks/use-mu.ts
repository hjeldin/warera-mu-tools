'use client';
import { useQuery } from '@tanstack/react-query';
import type { MuRoster } from '@/lib/types';

async function fetchMu(muId: string): Promise<MuRoster> {
  const res = await fetch(`/api/mu?muId=${encodeURIComponent(muId)}`);
  if (!res.ok) throw new Error(`Failed to fetch MU: ${res.status}`);
  return res.json();
}

export function useMu(muId: string) {
  return useQuery({
    queryKey: ['mu', muId],
    queryFn: () => fetchMu(muId),
    enabled: Boolean(muId),
    staleTime: 5 * 60 * 1000, // MU roster changes rarely; cache 5 min
  });
}
