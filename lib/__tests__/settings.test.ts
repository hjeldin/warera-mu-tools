import { describe, it, expect, beforeEach } from 'vitest';
import { getSettings, saveSettings } from '../settings';

// Vitest runs in Node — mock localStorage
const store: Record<string, string> = {};
global.localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
  clear: () => Object.keys(store).forEach((k) => delete store[k]),
  length: 0,
  key: () => null,
};

beforeEach(() => localStorage.clear());

describe('settings', () => {
  it('returns null when nothing saved', () => {
    expect(getSettings()).toBeNull();
  });

  it('round-trips muId and pollIntervalMs', () => {
    saveSettings({ muId: 'abc123', pollIntervalMs: 1_800_000 });
    expect(getSettings()).toEqual({ muId: 'abc123', pollIntervalMs: 1_800_000 });
  });

  it('overwrites previous settings', () => {
    saveSettings({ muId: 'old', pollIntervalMs: 60_000 });
    saveSettings({ muId: 'new', pollIntervalMs: 300_000 });
    expect(getSettings()?.muId).toBe('new');
  });
});
