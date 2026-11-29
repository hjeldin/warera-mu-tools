'use client';
import type { PlayerData, SkillStat, WareraUser } from '@/lib/types';
import { TipBadge } from './tip-badge';

const ITEM_ICONS: Record<string, string> = {
  food: '🍞',
  iron: '⛏️',
  weapon: '⚔️',
  oil: '🛢️',
  grain: '🌾',
  wood: '🪵',
  steel: '🔩',
  concrete: '🧱',
  limestone: '🪨',
  lead: '💎',
  lightAmmo: '⁍',
  heavyAmmo: '⁍',
  bread: '🍞',
};

function fmtDmg(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(n);
}

function SkillBar({ current, total, color }: { current: number; total: number; color: string }) {
  const pct = Math.min(100, total > 0 ? (current / total) * 100 : 0);
  return (
    <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

type StatDef = { label: string; icon: string; suffix?: string; get: (u: WareraUser) => SkillStat | undefined };

const WAR_STATS: StatDef[] = [
  { label: 'Attack', icon: '⚔️', get: (u) => u.skills.attack as SkillStat },
  { label: 'Crit chance', icon: '🎯', suffix: '%', get: (u) => u.skills.criticalChance },
  { label: 'Crit damage', icon: '💥', suffix: '%', get: (u) => u.skills.criticalDamages },
  { label: 'Precision', icon: '🔭', suffix: '%', get: (u) => u.skills.precision },
  { label: 'Armor', icon: '🛡️', get: (u) => u.skills.armor },
  { label: 'Dodge', icon: '💨', suffix: '%', get: (u) => u.skills.dodge },
  { label: 'Loot chance', icon: '🎁', suffix: '%', get: (u) => u.skills.lootChance },
];

const ECO_STATS: StatDef[] = [
  { label: 'Companies', icon: '🏭', get: (u) => u.skills.companies },
  { label: 'Production', icon: '⚙️', get: (u) => u.skills.production },
  { label: 'Management', icon: '👔', get: (u) => u.skills.management },
];

function StatGroup({ title, defs, user }: { title: string; defs: StatDef[]; user: WareraUser }) {
  return (
    <div className="flex-1 min-w-0">
      <div className="text-xs text-gray-600 mb-1">{title}</div>
      {defs.map((d) => {
        const s = d.get(user);
        if (!s || s.total == null) return null;
        return (
          <div key={d.label} className="flex items-center justify-between text-xs py-0.5" title={d.label}>
            <span className="text-gray-400 truncate">{d.icon} {d.label}</span>
            <span className="text-gray-300 font-mono shrink-0">
              {s.total}{d.suffix ?? ''}
              {s.level != null && <span className="text-gray-600"> L{s.level}</span>}
            </span>
          </div>
        );
      })}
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
          <a
            href={`https://app.warera.io/user/${user._id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-sm truncate hover:text-white hover:underline"
          >
            {user.username}
          </a>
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
          <div className="text-xs text-gray-500 mt-0.5">
            <span title="Total damage">⚔️ {fmtDmg(user.rankings?.userDamages?.value ?? 0)}</span>
            {' · '}
            <span title="Weekly damage">📅 {fmtDmg(user.rankings?.weeklyUserDamages?.value ?? 0)}</span>
          </div>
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
              <span className="w-14 shrink-0 whitespace-nowrap">⚡ {user.skills.energy.currentBarValue.toFixed(2)}/{user.skills.energy.total}</span>
              <SkillBar current={user.skills.energy.currentBarValue} total={user.skills.energy.total} color="bg-blue-500" />
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="w-14 shrink-0 whitespace-nowrap">❤️ {user.skills.health.currentBarValue.toFixed(2)}/{user.skills.health.total}</span>
              <SkillBar current={user.skills.health.currentBarValue} total={user.skills.health.total} color="bg-red-500" />
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="w-14 shrink-0 whitespace-nowrap">🍖 {user.skills.hunger.currentBarValue.toFixed(2)}/{user.skills.hunger.total}</span>
              <SkillBar current={user.skills.hunger.currentBarValue} total={user.skills.hunger.total} color="bg-green-500" />
            </div>
          </div>

          {/* Stats: war / eco */}
          <div className="border-t border-gray-800 pt-2 flex gap-3">
            <StatGroup title="⚔️ War" defs={WAR_STATS} user={user} />
            <StatGroup title="💰 Eco" defs={ECO_STATS} user={user} />
          </div>

          {/* Companies */}
          {companies.length > 0 && (
            <div className="border-t border-gray-800 pt-2">
              <div className="text-xs text-gray-600 mb-1">
                Companies ({companies.length})
              </div>
              {companies.map((c) => (
                <div key={c._id} className="flex items-center justify-between text-xs py-0.5">
                  <a
                    href={`https://app.warera.io/company/${c._id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-300 truncate max-w-[110px] hover:text-white hover:underline"
                  >
                    {ITEM_ICONS[c.itemCode] ?? '🏭'} {c.name}
                  </a>
                  <span className="flex gap-2 text-gray-400 shrink-0">
                    <span title="Automation">⚙️{c.activeUpgradeLevels.automatedEngine ?? 0}</span>
                    <span title="Storage">📦{c.activeUpgradeLevels.storage ?? 0}</span>
                    {c.isFull && <span className="text-orange-400">FULL</span>}
                    {c.workerCount === 0 && <span className="text-red-400">NW</span>}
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
