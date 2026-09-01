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

// getCompanies returns paginated company IDs. perPage: 100 covers any realistic company count.
// NOTE: this endpoint requires {"json": {…}} body wrapper (tRPC native format).
export async function getCompaniesByUserId(userId: string): Promise<string[]> {
  const data = await post<{ items: string[] }>(
    'company.getCompanies',
    { userId, perPage: 100 },
    { jsonWrapper: true }
  );
  // If the response shape differs, inspect `data` and adjust here.
  return Array.isArray(data) ? data : (data.items ?? []);
}

export async function getCompanyById(companyId: string): Promise<WareraCompany> {
  return post<WareraCompany>('company.getById', { companyId });
}

export async function getGameDates(): Promise<GameDates> {
  return post<GameDates>('gameConfig.getDates', {});
}
