// PROTOTYPE variant A — Card Grid: all stats visible per card, responsive columns
"use client";
import type { Player } from "./mock-data";
import { TipBadge } from "./tip-badge";

function SkillBar({ current, total, color }: { current: number; total: number; color: string }) {
  const pct = Math.min(100, (current / total) * 100);
  return (
    <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function CompanyRow({ c }: { c: Player["companies"][number] }) {
  return (
    <div className="flex items-center justify-between text-xs py-0.5">
      <span className="text-gray-300 truncate max-w-[100px]">{c.name}</span>
      <span className="flex gap-2 text-gray-400 shrink-0">
        <span title="Automation">⚙️{c.automationLevel}</span>
        <span title="Storage">📦{c.storageLevel}</span>
        {c.isFull && <span className="text-orange-400">FULL</span>}
        {c.workerCount === 0 && <span className="text-red-400">EMPTY</span>}
      </span>
    </div>
  );
}

function PlayerCard({ player }: { player: Player }) {
  const inactive = player.isInactive;
  const stale = player.isStale;

  return (
    <div className={`relative rounded-xl p-4 flex flex-col gap-3 transition-all
      ${inactive ? "bg-gray-900/50 opacity-50 grayscale" : "bg-gray-900"}
      ${stale && !inactive ? "border border-orange-500/50" : "border border-gray-800"}
    `}>
      {stale && !inactive && (
        <span className="absolute top-2 right-2 text-xs text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded">stale</span>
      )}

      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-sm font-bold text-gray-300">
          {player.username[0].toUpperCase()}
        </div>
        <div>
          <div className="font-semibold text-sm">{player.username}</div>
          <div className="text-xs text-gray-500">Lv {player.level}</div>
        </div>
        <div className="ml-auto text-right">
          <div className="text-sm font-mono text-yellow-400">{player.money.toLocaleString()} <span className="text-gray-500 text-xs">cc</span></div>
          {player.buffActive && <span className="text-xs text-purple-400">✨ buff</span>}
        </div>
      </div>

      {/* Skills */}
      {!inactive && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="w-12">⚡ {player.skills.energy.current}/{player.skills.energy.total}</span>
            <SkillBar current={player.skills.energy.current} total={player.skills.energy.total} color="bg-blue-500" />
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="w-12">❤️ {player.skills.health.current}/{player.skills.health.total}</span>
            <SkillBar current={player.skills.health.current} total={player.skills.health.total} color="bg-red-500" />
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="w-12">🍖 {player.skills.hunger.current}/{player.skills.hunger.total}</span>
            <SkillBar current={player.skills.hunger.current} total={player.skills.hunger.total} color="bg-green-500" />
          </div>
        </div>
      )}

      {/* Companies */}
      {!inactive && player.companies.length > 0 && (
        <div className="border-t border-gray-800 pt-2">
          <div className="text-xs text-gray-600 mb-1">Companies ({player.companies.length})</div>
          {player.companies.map((c) => <CompanyRow key={c.id} c={c} />)}
        </div>
      )}

      {/* Tips */}
      {!inactive && player.tips.length > 0 && (
        <div className="border-t border-gray-800 pt-2">
          <TipBadge tips={player.tips} />
        </div>
      )}

      {inactive && <div className="text-xs text-gray-600 text-center py-2">Inactive · last seen 24h+ ago</div>}
    </div>
  );
}

export function VariantA({ players }: { players: Player[] }) {
  return (
    <div className="min-h-screen p-6">
      {/* Header bar */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">Brigata Okami</h1>
          <p className="text-xs text-gray-500 mt-0.5">11 members · refreshed 2m ago</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium">↻ Refresh all</button>
      </div>

      {/* Card grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {players.map((p) => <PlayerCard key={p.id} player={p} />)}
      </div>
    </div>
  );
}
