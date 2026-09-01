'use client';
import { useState, useEffect } from 'react';
import { getSettings, saveSettings } from '@/lib/settings';
import type { AppSettings } from '@/lib/types';

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setSettings(getSettings());
    setIsLoaded(true);
  }, []);

  function save(s: AppSettings) {
    saveSettings(s);
    setSettings(s);
  }

  return { settings, saveSettings: save, isLoaded };
}
