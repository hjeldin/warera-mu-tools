'use client';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useSettings } from '@/lib/hooks/use-settings';
import { useMu } from '@/lib/hooks/use-mu';
import { usePlayer } from '@/lib/hooks/use-player';
import { PlayerCard } from '@/components/player-card';
import { DashboardHeader } from '@/components/dashboard-header';

// Fetches previousDayAt from our proxy once per render session
async function fetchPreviousDayAt(): Promise<string> {
  const res = await fetch('/api/game-dates');
  if (!res.ok) throw new Error('Failed to fetch game dates');
  const data = await res.json();
  return data.previousDayAt as string;
}

function PlayerCardWrapper({
  userId,
  pollIntervalMs,
  previousDayAt,
}: {
  userId: string;
  pollIntervalMs: number;
  previousDayAt: string;
}) {
  const { data, isLoading, isStale, refetch } = usePlayer(userId, pollIntervalMs, previousDayAt);

  if (!data && isLoading) {
    return (
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-4 animate-pulse h-48" />
    );
  }
  if (!data) return null;

  return (
    <PlayerCard
      data={data}
      isLoading={isLoading}
      isStale={isStale}
      onRefresh={() => refetch()}
    />
  );
}

export function DashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { settings, isLoaded } = useSettings();
  const [previousDayAt, setPreviousDayAt] = useState('');
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);

  // Redirect to settings if not configured
  useEffect(() => {
    if (isLoaded && !settings?.muId) {
      router.replace('/settings');
    }
  }, [isLoaded, settings, router]);

  // Fetch game dates once on mount
  useEffect(() => {
    fetchPreviousDayAt().then(setPreviousDayAt).catch(console.error);
  }, []);

  const muId = settings?.muId ?? '';
  const pollIntervalMs = settings?.pollIntervalMs ?? 1_800_000;

  const { data: mu, isLoading: muLoading } = useMu(muId);

  // Track last refresh time when mu roster is available
  useEffect(() => {
    if (mu) setLastRefreshedAt(new Date());
  }, [mu]);

  function handleRefreshAll() {
    queryClient.invalidateQueries({ queryKey: ['player'] });
    fetchPreviousDayAt().then(setPreviousDayAt).catch(console.error);
    setLastRefreshedAt(new Date());
  }

  if (!isLoaded || muLoading || !mu || !previousDayAt) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <DashboardHeader
        mu={mu}
        lastRefreshedAt={lastRefreshedAt}
        isRefreshing={false}
        onRefreshAll={handleRefreshAll}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {mu.memberIds.map((userId) => (
          <PlayerCardWrapper
            key={userId}
            userId={userId}
            pollIntervalMs={pollIntervalMs}
            previousDayAt={previousDayAt}
          />
        ))}
      </div>
    </div>
  );
}
