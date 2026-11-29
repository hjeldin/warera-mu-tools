import { getMu } from '@/lib/warera-api';
import type { MuRoster } from '@/lib/types';
import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  const muId = req.nextUrl.searchParams.get('muId');
  if (!muId) return Response.json({ error: 'muId required' }, { status: 400 });

  try {
    const mu = await getMu(muId);
    const roster: MuRoster = {
      muId: mu._id,
      name: mu.name,
      memberIds: Array.from(new Set([mu.user, ...mu.members])),
    };
    return Response.json(roster);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
