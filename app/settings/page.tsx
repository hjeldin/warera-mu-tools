'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSettings } from '@/lib/hooks/use-settings';

const INTERVALS = [
  { label: '5 minutes', value: 5 * 60 * 1000 },
  { label: '15 minutes', value: 15 * 60 * 1000 },
  { label: '30 minutes (default)', value: 30 * 60 * 1000 },
  { label: '1 hour', value: 60 * 60 * 1000 },
];

export default function SettingsPage() {
  const { settings, saveSettings, isLoaded } = useSettings();
  const router = useRouter();
  const [muId, setMuId] = useState('');
  const [pollIntervalMs, setPollIntervalMs] = useState(30 * 60 * 1000);

  useEffect(() => {
    if (settings) {
      setMuId(settings.muId);
      setPollIntervalMs(settings.pollIntervalMs);
    }
  }, [settings]);

  if (!isLoaded) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!muId.trim()) return;
    saveSettings({ muId: muId.trim(), pollIntervalMs });
    router.push('/dashboard');
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-bold mb-2">Settings</h1>
        <p className="text-gray-500 text-sm mb-8">Configure your MU to track.</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Military Unit ID
            </label>
            <input
              type="text"
              value={muId}
              onChange={(e) => setMuId(e.target.value)}
              placeholder="e.g. 6a63a8d30eec697c8d40bfcf"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm font-mono focus:outline-none focus:border-blue-500"
              required
            />
            <p className="text-xs text-gray-600 mt-1">
              Find it in the Warera URL when viewing your MU page.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Auto-refresh interval
            </label>
            <select
              value={pollIntervalMs}
              onChange={(e) => setPollIntervalMs(Number(e.target.value))}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
            >
              {INTERVALS.map((i) => (
                <option key={i.value} value={i.value}>{i.label}</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-semibold transition-colors"
          >
            Save & open dashboard →
          </button>
        </form>
      </div>
    </main>
  );
}
