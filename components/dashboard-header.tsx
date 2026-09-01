'use client';
import type { MuRoster } from '@/lib/types';
import Link from 'next/link';

export function DashboardHeader({
  mu,
  lastRefreshedAt,
  isRefreshing,
  onRefreshAll,
}: {
  mu: MuRoster;
  lastRefreshedAt: Date | null;
  isRefreshing: boolean;
  onRefreshAll: () => void;
}) {
  const timeAgo = lastRefreshedAt
    ? Math.round((Date.now() - lastRefreshedAt.getTime()) / 60000)
    : null;

  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-xl font-bold">{mu.name}</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          {mu.memberIds.length} members
          {timeAgo !== null && ` · refreshed ${timeAgo === 0 ? 'just now' : `${timeAgo}m ago`}`}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Link href="/settings" className="text-sm text-gray-500 hover:text-gray-300 transition-colors">
          ⚙ Settings
        </Link>
        <button
          onClick={onRefreshAll}
          disabled={isRefreshing}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors"
        >
          {isRefreshing ? '…' : '↻ Refresh all'}
        </button>
      </div>
    </div>
  );
}
