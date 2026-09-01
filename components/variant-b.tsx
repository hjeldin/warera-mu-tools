// PROTOTYPE variant B — Compact Table: dense rows, expandable per-player drawer
"use client";
import { useState } from "react";
import type { Player } from "./mock-data";
import { TipBadge, TipList } from "./tip-badge";

function ResourcePip({ current, total, icon }: { current: number; total: number; icon: string }) {
  const pct = current / total;
  const color = pct < 0.25 ? "text-red-400" : pct < 0.5 ? "text-yellow-400" : "text-green-400";
  return <span className={`text-xs font-mono ${color}`}>{icon}{Math.round(pct * 100)}%</span>;
}

function PlayerRow({ player, expanded, onToggle }: { player: Player; expanded: boolean; onToggle: () => void }) {
  const inactive = player.isInactive;
  const stale = player.isStale;

  return (
    <>
      <tr
        className={`border-b border-gray-800 cursor-pointer transition-colors
          ${inactive ? "opacity-40 bg-gray-900/30" : "hover:bg-gray-800/50"}
          ${stale && !inactive ? "border-l-2 border-l-orange-500" : ""}
          ${expanded ? "bg-gray-800/40" : ""}
        `}
        onClick={onToggle}
      >
        <td className="px-4 py-2.5 w-4">
          <span className="text-gray-600 text-xs">{expanded ? "▼" : "▶"}</span>
        </td>
        <td className="px-2 py-2.5">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-gray-700 flex items-center justify-center text-xs font-bold text-gray-400">
              {player.username[0].toUpperCase()}
            </div>
            <span className="font-medium text-sm">{player.username}</span>
            {inactive && <span className="text-xs bg-gray-700 text-gray-500 px-1.5 rounded">inactive</span>}
            {stale && !inactive && <span className="text-xs text-orange-400">⚠ stale</span>}
          </div>
        </td>
        <td className="px-2 py-2.5 text-sm text-gray-400 text-center">Lv {player.level}</td>
        <td className="px-2 py-2.5 font-mono text-sm text-yellow-400 text-right">{player.money.toLocaleString()}</td>
        <td className="px-2 py-2.5 text-center text-sm text-gray-400">{player.companies.length}</td>
        {!inactive ? (
          <td className="px-2 py-2.5">
            <div className="flex gap-2">
              <ResourcePip current={player.skills.energy.current} total={player.skills.energy.total} icon="⚡" />
              <ResourcePip current={player.skills.health.current} total={player.skills.health.total} icon="❤️" />
              <ResourcePip current={player.skills.hunger.current} total={player.skills.hunger.total} icon="🍖" />
            </div>
          </td>
        ) : (
          <td className="px-2 py-2.5" />
        )}
        <td className="px-4 py-2.5">
          {!inactive && <TipBadge tips={player.tips} />}
        </td>
        <td className="px-2 py-2.5 text-center">
          <button
            onClick={(e) => { e.stopPropagation(); }}
            className="text-gray-600 hover:text-gray-300 text-xs px-2"
          >↻</button>
        </td>
      </tr>

      {expanded && !inactive && (
        <tr className="bg-gray-900/60 border-b border-gray-800">
          <td colSpan={8} className="px-8 py-4">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <div className="text-xs text-gray-500 font-semibold mb-2 uppercase tracking-wider">Companies</div>
                {player.companies.length === 0 ? (
                  <p className="text-xs text-gray-600">No companies</p>
                ) : (
                  <table className="w-full text-xs">
                    <thead><tr className="text-gray-600"><th className="text-left py-1">Name</th><th>Type</th><th>Auto</th><th>Store</th><th>Workers</th><th>Status</th></tr></thead>
                    <tbody>
                      {player.companies.map((c) => (
                        <tr key={c.id} className="border-t border-gray-800">
                          <td className="py-1 text-gray-300">{c.name}</td>
                          <td className="text-center text-gray-500">{c.itemCode}</td>
                          <td className="text-center text-blue-400">⚙️{c.automationLevel}</td>
                          <td className="text-center text-purple-400">📦{c.storageLevel}</td>
                          <td className="text-center text-gray-400">{c.workerCount}</td>
                          <td className="text-center">
                            {c.isFull && <span className="text-orange-400">full</span>}
                            {c.workerCount === 0 && <span className="text-red-400">empty</span>}
                            {!c.isFull && c.workerCount > 0 && <span className="text-green-400">ok</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              <div>
                <div className="text-xs text-gray-500 font-semibold mb-2 uppercase tracking-wider">All tips</div>
                <TipList tips={player.tips} />
                <div className="mt-3 text-xs text-gray-500 font-semibold mb-1 uppercase tracking-wider">Equipment</div>
                <div className="grid grid-cols-2 gap-x-4 text-xs text-gray-400">
                  {Object.entries(player.equipment).map(([slot, item]) => (
                    <div key={slot} className="flex justify-between py-0.5">
                      <span className="text-gray-600">{slot}</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function VariantB({ players }: { players: Player[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="min-h-screen p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold">Brigata Okami</h1>
          <p className="text-xs text-gray-500 mt-0.5">11 members · refreshed 2m ago</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium">↻ Refresh all</button>
      </div>

      <div className="rounded-xl border border-gray-800 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800 bg-gray-900/80 text-xs text-gray-500 uppercase tracking-wider">
              <th className="w-4" />
              <th className="px-2 py-3 text-left">Player</th>
              <th className="px-2 py-3 text-center">Level</th>
              <th className="px-2 py-3 text-right">Money</th>
              <th className="px-2 py-3 text-center">Co.</th>
              <th className="px-2 py-3 text-left">Resources</th>
              <th className="px-2 py-3 text-left">Top tip</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <PlayerRow
                key={p.id}
                player={p}
                expanded={expanded === p.id}
                onToggle={() => setExpanded(expanded === p.id ? null : p.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
