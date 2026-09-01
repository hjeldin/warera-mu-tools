"use client";
import { useState } from "react";
import type { Tip } from "@/lib/types";

export function TipBadge({ tips }: { tips: Tip[] }) {
  const [expanded, setExpanded] = useState(false);
  if (tips.length === 0) return null;
  const top = tips[0];

  return (
    <div className="relative">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-medium hover:bg-amber-500/30 transition-colors"
      >
        <span>{top.icon}</span>
        <span>{top.label}</span>
        {tips.length > 1 && <span className="ml-1 bg-amber-500/40 rounded-full px-1">+{tips.length - 1}</span>}
      </button>
      {expanded && tips.length > 1 && (
        <div className="absolute top-full mt-1 left-0 z-10 bg-gray-800 border border-gray-700 rounded-lg p-2 flex flex-col gap-1 min-w-max shadow-xl">
          {tips.slice(1).map((t) => (
            <span key={t.id} className="flex items-center gap-1.5 text-xs text-gray-300">
              <span>{t.icon}</span><span>{t.label}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function TipList({ tips }: { tips: Tip[] }) {
  if (tips.length === 0) return <span className="text-xs text-gray-600">No tips</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {tips.map((t) => (
        <span key={t.id} className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs">
          {t.icon} {t.label}
        </span>
      ))}
    </div>
  );
}
