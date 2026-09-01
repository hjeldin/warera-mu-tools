"use client";
import { useRouter, useSearchParams } from "next/navigation";

const VARIANTS = [
  { key: "A", name: "Card Grid" },
  { key: "B", name: "Compact Table" },
  { key: "C", name: "Master-Detail" },
];

export function PrototypeSwitcher({ current }: { current: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const idx = VARIANTS.findIndex((v) => v.key === current);
  const go = (key: string) => {
    const p = new URLSearchParams(searchParams.toString());
    p.set("variant", key);
    router.replace(`?${p.toString()}`);
  };
  const prev = () => go(VARIANTS[(idx - 1 + VARIANTS.length) % VARIANTS.length].key);
  const next = () => go(VARIANTS[(idx + 1) % VARIANTS.length].key);

  if (process.env.NODE_ENV === "production") return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-gray-900/95 border border-gray-700 rounded-full px-4 py-2 shadow-2xl backdrop-blur">
      <button onClick={prev} className="text-gray-400 hover:text-white px-1 text-lg">←</button>
      <span className="text-sm font-mono text-white">
        <span className="text-gray-500 mr-1">PROTOTYPE</span>
        {current} — {VARIANTS[idx].name}
      </span>
      <button onClick={next} className="text-gray-400 hover:text-white px-1 text-lg">→</button>
    </div>
  );
}
