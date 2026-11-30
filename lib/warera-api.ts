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

// tRPC batching: one HTTP request carries many calls of the same procedure.
// Returns one entry per input, in order; a failed item is an Error, not a throw.
async function batch<T>(endpoint: string, inputs: unknown[]): Promise<(T | Error)[]> {
  if (!inputs.length) return [];
  const names = inputs.map(() => endpoint).join(',');
  const body = Object.fromEntries(inputs.map((input, i) => [String(i), input]));
  const res = await fetch(`${BASE}/${names}?batch=1`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  // tRPC answers with a non-2xx status when every item failed, but the body is
  // still the per-item array, so read it before judging the status.
  const json: Array<{ result?: { data: T }; error?: unknown }> | null = await res
    .json()
    .catch(() => null);
  if (!Array.isArray(json)) {
    throw new Error(`Warera API ${endpoint} batch responded ${res.status}`);
  }
  return inputs.map((_, i) => {
    const item = json[i];
    return item?.result
      ? item.result.data
      : new Error(`Warera API ${endpoint} item ${i} failed: ${JSON.stringify(item?.error ?? 'no result')}`);
  });
}

// Small in-memory TTL cache shared by all clients hitting this server process.
// Also dedupes concurrent identical requests via the stored promise.
const cache = new Map<string, { at: number; value: Promise<unknown> }>();
function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as Promise<T>;
  const value = load();
  cache.set(key, { at: Date.now(), value });
  value.catch(() => {
    if (cache.get(key)?.value === value) cache.delete(key);
  });
  return value;
}

const USER_TTL_MS = 60_000;
const COMPANY_IDS_TTL_MS = 60 * 60_000; // ownership rarely changes
const COMPANY_TTL_MS = 5 * 60_000;
const BATCH_SIZE = 50;

export async function getMu(muId: string): Promise<WareraMu> {
  return post<WareraMu>('mu.getById', { muId });
}

export async function getUserById(userId: string): Promise<WareraUser> {
  return cached(`user:${userId}`, USER_TTL_MS, () =>
    post<WareraUser>('user.getUserById', { userId })
  );
}

// getCompanies filters by userId when called WITHOUT jsonWrapper.
// With jsonWrapper it returns a global list (ignores userId) — do not add jsonWrapper here.
// Paginates via cursor up to 20 pages to collect all user-owned company IDs.
export function getCompaniesByUserId(userId: string): Promise<string[]> {
  return cached(`companyIds:${userId}`, COMPANY_IDS_TTL_MS, () => fetchCompanyIds(userId));
}

async function fetchCompanyIds(userId: string): Promise<string[]> {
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

// Many users in batched requests. Per-item cache; only misses hit the API.
export async function getUsersByIds(
  userIds: string[]
): Promise<Map<string, WareraUser | Error>> {
  const out = new Map<string, WareraUser | Error>();
  const misses: string[] = [];
  for (const id of userIds) {
    const hit = cache.get(`user:${id}`);
    if (hit && Date.now() - hit.at < USER_TTL_MS) {
      try {
        out.set(id, (await hit.value) as WareraUser);
        continue;
      } catch {
        /* refetch */
      }
    }
    misses.push(id);
  }
  for (let i = 0; i < misses.length; i += BATCH_SIZE) {
    const ids = misses.slice(i, i + BATCH_SIZE);
    try {
      const results = await batch<WareraUser>(
        'user.getUserById',
        ids.map((userId) => ({ userId }))
      );
      results.forEach((r, j) => {
        if (!(r instanceof Error)) {
          cache.set(`user:${ids[j]}`, { at: Date.now(), value: Promise.resolve(r) });
        }
        out.set(ids[j], r);
      });
    } catch (e) {
      for (const id of ids) out.set(id, e instanceof Error ? e : new Error(String(e)));
    }
  }
  return out;
}

// Company ID lists for many users. Uncached users are fetched in batched
// first-page requests; users with more pages fall back to the paginated path.
export async function getCompanyIdsForUsers(
  userIds: string[]
): Promise<Map<string, string[] | Error>> {
  const out = new Map<string, string[] | Error>();
  const misses: string[] = [];
  for (const id of userIds) {
    const hit = cache.get(`companyIds:${id}`);
    if (hit && Date.now() - hit.at < COMPANY_IDS_TTL_MS) {
      try {
        out.set(id, (await hit.value) as string[]);
        continue;
      } catch {
        /* refetch */
      }
    }
    misses.push(id);
  }
  type Page = string[] | { items?: string[]; nextCursor?: string };
  for (let i = 0; i < misses.length; i += BATCH_SIZE) {
    const ids = misses.slice(i, i + BATCH_SIZE);
    try {
      const pages = await batch<Page>(
        'company.getCompanies',
        ids.map((userId) => ({ userId }))
      );
      await Promise.all(
        pages.map(async (page, j) => {
          const userId = ids[j];
          if (page instanceof Error) return void out.set(userId, page);
          if (!Array.isArray(page) && page.nextCursor) {
            try {
              out.set(userId, await getCompaniesByUserId(userId));
            } catch (e) {
              out.set(userId, e instanceof Error ? e : new Error(String(e)));
            }
            return;
          }
          const list = Array.isArray(page) ? page : (page.items ?? []);
          cache.set(`companyIds:${userId}`, { at: Date.now(), value: Promise.resolve(list) });
          out.set(userId, list);
        })
      );
    } catch (e) {
      for (const id of ids) out.set(id, e instanceof Error ? e : new Error(String(e)));
    }
  }
  return out;
}

// Fetches many companies in batched requests. Per-item cache; only misses hit the API.
export async function getCompaniesByIds(
  companyIds: string[]
): Promise<{ companyId: string; company?: WareraCompany; error?: string }[]> {
  const out = new Map<string, { companyId: string; company?: WareraCompany; error?: string }>();
  const misses: string[] = [];
  for (const id of companyIds) {
    const hit = cache.get(`company:${id}`);
    if (hit && Date.now() - hit.at < COMPANY_TTL_MS) {
      try {
        out.set(id, { companyId: id, company: (await hit.value) as WareraCompany });
        continue;
      } catch {
        /* fall through to refetch */
      }
    }
    misses.push(id);
  }
  for (let i = 0; i < misses.length; i += BATCH_SIZE) {
    const ids = misses.slice(i, i + BATCH_SIZE);
    try {
      const results = await batch<WareraCompany>(
        'company.getById',
        ids.map((companyId) => ({ companyId }))
      );
      results.forEach((r, j) => {
        if (r instanceof Error) out.set(ids[j], { companyId: ids[j], error: r.message });
        else {
          cache.set(`company:${ids[j]}`, { at: Date.now(), value: Promise.resolve(r) });
          out.set(ids[j], { companyId: ids[j], company: r });
        }
      });
    } catch (e) {
      for (const id of ids) out.set(id, { companyId: id, error: String(e) });
    }
  }
  return companyIds.map((id) => out.get(id)!);
}

export async function getGameDates(): Promise<GameDates> {
  return post<GameDates>('gameConfig.getDates', {});
}
