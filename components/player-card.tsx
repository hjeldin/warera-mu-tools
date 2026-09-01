'use client';
import type { PlayerData } from '@/lib/types';
import { TipBadge } from './tip-badge';

function SkillBar({ current, total, color }: { current: number; total: number; color: string }) {
  const pct = Math.min(100, total > 0 ? (current / total) * 100 : 0);
  return (
    <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function PlayerCard({
  data,
  isLoading,
  isStale,
  onRefresh,
}: {
  data: PlayerData;
  isLoading: boolean;
  isStale: boolean;
  onRefresh: () => void;
}) {
  const { user, companies, tips, isInactive } = data;

  return (
    <div
      className={`relative rounded-xl p-4 flex flex-col gap-3 transition-all
        ${isInactive ? 'bg-gray-900/50 opacity-50 grayscale' : 'bg-gray-900'}
        ${isStale && !isInactive ? 'border border-orange-500/50' : 'border border-gray-800'}
      `}
    >
      {/* Stale badge */}
      {isStale && !isInactive && (
        <span className="absolute top-2 right-2 text-xs text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded">
          stale
        </span>
      )}

      {/* Per-card refresh */}
      {!isInactive && (
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="absolute top-2 right-2 text-gray-600 hover:text-gray-300 text-xs px-1 disabled:opacity-30"
          title="Refresh this player"
        >
          {isLoading ? '…' : '↻'}
        </button>
      )}

      {/* Header */}
      <div className="flex items-center gap-2 pr-6">
        <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-sm font-bold text-gray-300 shrink-0">
          {user.username?.[0]?.toUpperCase() ?? '?'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm truncate">{user.username}</div>
          <div className="text-xs text-gray-500">Lv {user.leveling.level}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-sm font-mono text-yellow-400">
            {user.stats.wealth.money.toLocaleString('en', { maximumFractionDigits: 0 })}{' '}
            <span className="text-gray-500 text-xs">cc</span>
          </div>
          {user.skills.attack.buffsPercent > 0 && (
            <span className="text-xs text-purple-400">✨ buff</span>
          )}
        </div>
      </div>

      {/* Inactive state */}
      {isInactive && (
        <div className="text-xs text-gray-600 text-center py-2">
          Inactive · last seen 24h+ ago
        </div>
      )}

      {/* Active state content */}
      {!isInactive && (
        <>
          {/* Skill bars */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="w-14 shrink-0">⚡ {user.skills.energy.currentBarValue}/{user.skills.energy.total}</span>
              <SkillBar current={user.skills.energy.currentBarValue} total={user.skills.energy.total} color="bg-blue-500" />
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="w-14 shrink-0">❤️ {Math.round(user.skills.health.currentBarValue)}/{user.skills.health.total}</span>
              <SkillBar current={user.skills.health.currentBarValue} total={user.skills.health.total} color="bg-red-500" />
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="w-14 shrink-0">🍖 {user.skills.hunger.currentBarValue}/{user.skills.hunger.total}</span>
              <SkillBar current={user.skills.hunger.currentBarValue} total={user.skills.hunger.total} color="bg-green-500" />
            </div>
          </div>

          {/* Companies */}
          {companies.length > 0 && (
            <div className="border-t border-gray-800 pt-2">
              <div className="text-xs text-gray-600 mb-1">
                Companies ({companies.length})
              </div>
              {companies.map((c) => (
                <div key={c._id} className="flex items-center justify-between text-xs py-0.5">
                  <span className="text-gray-300 truncate max-w-[110px]">{c.name}</span>
                  <span className="flex gap-2 text-gray-400 shrink-0">
                    <span title="Automation">⚙️{c.activeUpgradeLevels.automatedEngine ?? 0}</span>
                    <span title="Storage">📦{c.activeUpgradeLevels.storage ?? 0}</span>
                    {c.isFull && <span className="text-orange-400">FULL</span>}
                    {c.workerCount === 0 && <span className="text-red-400">EMPTY</span>}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Tips */}
          {tips.length > 0 && (
            <div className="border-t border-gray-800 pt-2">
              <TipBadge tips={tips} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
