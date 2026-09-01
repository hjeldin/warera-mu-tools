'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSettings } from '@/lib/settings';

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    const s = getSettings();
    router.replace(s?.muId ? '/dashboard' : '/settings');
  }, [router]);

  return null;
}
