// PROTOTYPE variant C — Master-detail: player roster sidebar, full detail panel
"use client";
import { useState } from "react";
import type { Player } from "./mock-data";
import { TipList } from "./tip-badge";

function ResourceBar({ current, total, icon, label }: { current: number; total: number; icon: string; label: string }) {
  const pct = Math.min(100, (current / total) * 100);
  const color = pct < 25 ? "bg-red-500" : pct < 50 ? "bg-yellow-500" : "bg-green-500";
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm w-4">{icon}</span>
      <div className="flex-1">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>{label}</span>
          <span>{current}/{total}</span>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}

function RosterItem({ player, selected, onSelect }: { player: Player; selected: boolean; onSelect: () => void }) {
  const topTip = player.tips[0];
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-center gap-3
        ${selected ? "bg-blue-600/20 border border-blue-500/40" : "hover:bg-gray-800/60 border border-transparent"}
        ${player.isInactive ? "opacity-40" : ""}
        ${player.isStale && !player.isInactive ? "border-l-2 border-l-orange-500 rounded-l-none" : ""}
      `}
    >
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0
        ${player.isInactive ? "bg-gray-800 text-gray-500" : "bg-gray-700 text-gray-200"}`}>
        {player.username[0].toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{player.username}</div>
        <div className="text-xs text-gray-500">Lv {player.level} · {player.money.toLocaleString()} cc</div>
      </div>
      {!player.isInactive && topTip && (
        <span className="shrink-0 text-sm">{topTip.icon}</span>
      )}
      {player.isInactive && <span className="shrink-0 text-xs text-gray-600">zzz</span>}
    </button>
  );
}

function DetailPanel({ player }: { player: Player }) {
  if (player.isInactive) {
    return (
      <div className="flex-1 flex items-center justify-center flex-col gap-3 text-gray-600">
        <span className="text-4xl">💤</span>
        <p className="font-medium">{player.username} is inactive</p>
        <p className="text-sm">Last seen 24h+ ago</p>
      </div>
    );
  }

  return (
    <div className="flex-1 p-8 overflow-y-auto">
      {/* Player header */}
      <div className="flex items-start justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gray-800 flex items-center justify-center text-2xl font-bold text-gray-300">
            {player.username[0].toUpperCase()}
          </div>
          <div>
            <h2 className="text-2xl font-bold">{player.username}</h2>
            <div className="flex items-center gap-3 mt-1 text-sm text-gray-400">
              <span>Level {player.level}</span>
              <span>·</span>
              <span className="text-yellow-400 font-mono">{player.money.toLocaleString()} cc</span>
              {player.buffActive && <span className="text-purple-400">✨ buff active</span>}
              {player.isStale && <span className="text-orange-400">⚠ stale data</span>}
            </div>
          </div>
        </div>
        <button className="px-3 py-1.5 border border-gray-700 hover:border-gray-500 rounded-lg text-sm text-gray-400 hover:text-gray-200 transition-colors">
          ↻ Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-8">
        {/* Left column */}
        <div className="flex flex-col gap-6">
          {/* Resources */}
          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Resources</h3>
            <div className="flex flex-col gap-3">
              <ResourceBar current={player.skills.energy.current} total={player.skills.energy.total} icon="⚡" label="Energy" />
              <ResourceBar current={player.skills.health.current} total={player.skills.health.total} icon="❤️" label="Health" />
              <ResourceBar current={player.skills.hunger.current} total={player.skills.hunger.total} icon="🍖" label="Hunger" />
            </div>
          </div>

          {/* Equipment */}
          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Equipment</h3>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(player.equipment).map(([slot, item]) => (
                <div key={slot} className="bg-gray-800/60 rounded-lg px-3 py-2">
                  <div className="text-xs text-gray-600 capitalize">{slot}</div>
                  <div className="text-sm text-gray-300 mt-0.5">{item}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-6">
          {/* Companies */}
          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Companies ({player.companies.length})
            </h3>
            {player.companies.length === 0 ? (
              <p className="text-sm text-gray-600">No companies</p>
            ) : (
              <div className="flex flex-col gap-2">
                {player.companies.map((c) => (
                  <div key={c.id} className="bg-gray-800/60 rounded-xl p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm">{c.name}</span>
                      <span className="text-xs text-gray-500 uppercase">{c.itemCode}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-gray-400">
                      <span>⚙️ Auto <strong className="text-blue-400">{c.automationLevel}</strong></span>
                      <span>📦 Store <strong className="text-purple-400">{c.storageLevel}</strong></span>
                      <span>👷 {c.workerCount} workers</span>
                    </div>
                    {(c.isFull || c.workerCount === 0) && (
                      <div className="flex gap-2 mt-2">
                        {c.isFull && <span className="text-xs px-2 py-0.5 bg-orange-500/20 text-orange-400 rounded-full">full</span>}
                        {c.workerCount === 0 && <span className="text-xs px-2 py-0.5 bg-red-500/20 text-red-400 rounded-full">no workers</span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tips */}
          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Tips ({player.tips.length})
            </h3>
            <TipList tips={player.tips} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function VariantC({ players }: { players: Player[] }) {
  const [selected, setSelected] = useState(players[0]?.id ?? null);
  const selectedPlayer = players.find((p) => p.id === selected) ?? players[0];

  return (
    <div className="h-screen flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-800 bg-gray-900/80">
        <h1 className="font-bold">Brigata Okami</h1>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500">refreshed 2m ago</span>
          <button className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium">↻ Refresh all</button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar roster */}
        <div className="w-64 border-r border-gray-800 bg-gray-900/50 flex flex-col p-3 gap-1 overflow-y-auto shrink-0">
          <div className="px-2 py-1 text-xs text-gray-600 font-semibold uppercase tracking-wider mb-1">
            {players.length} members
          </div>
          {players.map((p) => (
            <RosterItem key={p.id} player={p} selected={selected === p.id} onSelect={() => setSelected(p.id)} />
          ))}
        </div>

        {/* Detail panel */}
        {selectedPlayer && <DetailPanel player={selectedPlayer} />}
      </div>
    </div>
  );
}
