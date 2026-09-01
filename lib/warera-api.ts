import type { WareraUser, WareraCompany, WareraMu, GameDates } from './types';

const BASE = 'https://api2.warera.io/trpc';

async function post<T>(
  endpoint: string,
  body: unknown,
  opts: { jsonWrapper?: boolean } = {}
): Promise<T> {
  const payload = opts.jsonWrapper ? { json: body } : body;
  const res = await fetch(`${BASE}/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Warera API ${endpoint} responded ${res.status}`);
  }
  const json = await res.json();
  return json.result.data as T;
}

export async function getMu(muId: string): Promise<WareraMu> {
  return post<WareraMu>('mu.getById', { muId });
}

export async function getUserById(userId: string): Promise<WareraUser> {
  return post<WareraUser>('user.getUserById', { userId });
}

// getCompanies filters by userId when called WITHOUT jsonWrapper.
// With jsonWrapper it returns a global list (ignores userId) — do not add jsonWrapper here.
// Paginates via cursor up to 20 pages to collect all user-owned company IDs.
export async function getCompaniesByUserId(userId: string): Promise<string[]> {
  const firstPage = await post<{ items: string[]; nextCursor?: string }>(
    'company.getCompanies',
    { userId }
  );
  const ids: string[] = Array.isArray(firstPage) ? firstPage : (firstPage.items ?? []);
  let cursor = Array.isArray(firstPage) ? undefined : firstPage.nextCursor;
  let page = 0;
  while (cursor && page++ < 19) {
    const next = await post<{ items: string[]; nextCursor?: string }>(
      'company.getCompanies',
      { userId, cursor }
    );
    const pageItems = Array.isArray(next) ? next : (next.items ?? []);
    for (const id of pageItems) if (!ids.includes(id)) ids.push(id);
    cursor = Array.isArray(next) ? undefined : next.nextCursor;
    if (!pageItems.length) break;
  }
  return ids;
}

export async function getCompanyById(companyId: string): Promise<WareraCompany> {
  return post<WareraCompany>('company.getById', { companyId });
}

export async function getGameDates(): Promise<GameDates> {
  return post<GameDates>('gameConfig.getDates', {});
}
