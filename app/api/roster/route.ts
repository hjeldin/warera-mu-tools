import { NextRequest } from 'next/server';
import {
  getUsersByIds,
  getCompanyIdsForUsers,
  getCompaniesByIds,
} from '@/lib/warera-api';
import type { RosterEntry } from '@/lib/types';

// One call for the whole MU: users, company IDs and companies, all batched.
export async function GET(req: NextRequest) {
  const ids = Array.from(
    new Set((req.nextUrl.searchParams.get('ids') ?? '').split(',').filter(Boolean))
  );
  if (!ids.length) return Response.json({ error: 'ids required' }, { status: 400 });

  try {
    const [users, companyIds] = await Promise.all([
      getUsersByIds(ids),
      getCompanyIdsForUsers(ids),
    ]);
    const allCompanyIds = Array.from(
      new Set(
        Array.from(companyIds.values()).flatMap((v) => (v instanceof Error ? [] : v))
      )
    );
    const companies = new Map(
      (await getCompaniesByIds(allCompanyIds)).map((r) => [r.companyId, r])
    );

    const entries: RosterEntry[] = ids.map((userId) => {
      const user = users.get(userId);
      if (!user || user instanceof Error) {
        return { userId, error: user instanceof Error ? user.message : 'missing' };
      }
      const ids = companyIds.get(userId);
      const list = ids instanceof Error || !ids ? [] : ids;
      return {
        userId,
        user,
        companies: list.flatMap((id) => (companies.get(id)?.company ? [companies.get(id)!.company!] : [])),
        failedCompanyIds: [
          ...list.filter((id) => !companies.get(id)?.company),
        ],
      };
    });
    return Response.json({ entries });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
