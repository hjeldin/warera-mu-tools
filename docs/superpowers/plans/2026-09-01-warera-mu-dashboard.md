# Warera MU Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Next.js local dashboard that shows Warera game stats for all members of a configured Military Unit, with auto-polling, actionable tips, and per-player cards.

**Architecture:** Three Next.js API proxy routes forward requests to the public Warera tRPC API; TanStack Query drives client-side polling (one query per player); tip logic is a pure function over the user + company data. All app state lives in React + TanStack Query cache; settings (MU ID, poll interval) live in localStorage.

**Tech Stack:** Next.js 15 (App Router), React 19, TanStack Query v5, Tailwind CSS, p-limit v6, Vitest

**Spec:** `.scratch/warera-mu-dashboard/map.md` and all resolved tickets in `.scratch/warera-mu-dashboard/issues/`

## Global Constraints

- API base URL: `https://api2.warera.io/trpc` — all POST, public, no auth
- `company.getCompanies` requires `{"json": {…}}` body wrapper; all other endpoints use flat body
- p-limit concurrency cap: 10 (used in `/api/companies/[userId]` fan-out)
- Default poll interval: 30 minutes (1 800 000 ms); configurable via settings UI
- Player inactive threshold: 24 h without `dates.lastConnectionAt` update
- Stale = last fetch failed but prior data exists → show orange border on card
- Inactive = grey card, `opacity-50 grayscale`, no tips shown
- Tip priority order (1 = highest): daily reward → daily calendar → hunger full → energy <25% → health <25% → company full (per company, named) → company empty (per company, named) → skill points
- Max 1 tip badge visible on card; click to expand the rest
- UI layout: Variant A (card grid) from prototype at `components/variant-a.tsx`

---

## File Map

**New files:**
- `lib/types.ts` — all shared TypeScript interfaces (WareraUser, WareraCompany, WareraMu, Tip, PlayerData, AppSettings)
- `lib/warera-api.ts` — typed fetch wrappers for each Warera endpoint
- `lib/tips.ts` — pure `computeTips(user, companies, previousDayAt)` and `isInactive(user)` functions
- `lib/settings.ts` — `getSettings()` / `saveSettings()` for localStorage (SSR-safe)
- `lib/hooks/use-settings.ts` — React hook wrapping `lib/settings.ts`
- `lib/hooks/use-mu.ts` — TanStack Query hook for MU roster
- `lib/hooks/use-player.ts` — TanStack Query hook for one player (user + companies + tips)
- `lib/query-client.ts` — singleton `QueryClient` factory
- `app/providers.tsx` — `"use client"` QueryClientProvider wrapper
- `app/api/mu/route.ts` — proxy: calls `mu.getById`, returns `{id, name, memberIds}`
- `app/api/players/[userId]/route.ts` — proxy: calls `user.getUserById`
- `app/api/companies/[userId]/route.ts` — proxy: calls `getCompanies` → `getById` fan-out with p-limit(10)
- `app/api/game-dates/route.ts` — proxy: calls `gameConfig.getDates`, returns `previousDayAt`
- `app/dashboard/page.tsx` — thin server shell
- `app/dashboard/dashboard-client.tsx` — `"use client"` dashboard grid + polling
- `app/settings/page.tsx` — `"use client"` settings form
- `components/player-card.tsx` — production player card (Variant A style)
- `components/dashboard-header.tsx` — MU name, member count, last refresh time, global refresh button
- `vitest.config.ts` — test runner config
- `lib/__tests__/tips.test.ts` — unit tests for tip logic
- `lib/__tests__/settings.test.ts` — unit tests for settings serialisation

**Modified files:**
- `app/layout.tsx` — wrap children with `<Providers>`
- `app/page.tsx` — redirect client to `/dashboard` (or `/settings` if no muId)
- `package.json` — add `@tanstack/react-query`, `p-limit`, `vitest`, `@vitest/ui`

**Prototype files (keep, do not delete):**
- `components/variant-a.tsx`, `variant-b.tsx`, `variant-c.tsx`, `tip-badge.tsx`, `mock-data.ts`, `prototype-switcher.tsx`
- `app/prototype/dashboard/` — reference during development

---

## Task 1: Dependencies, types, test setup

**Files:**
- Modify: `package.json`
- Create: `lib/types.ts`
- Create: `vitest.config.ts`

**Interfaces:**
- Produces: all types consumed by every subsequent task

- [ ] **Step 1: Install dependencies**

```bash
npm install @tanstack/react-query
npm install p-limit
npm install --save-dev vitest @vitest/ui
```

- [ ] **Step 2: Create `vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['lib/__tests__/**/*.test.ts'],
  },
});
```

- [ ] **Step 3: Add test script to `package.json`**

Open `package.json` and add to `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 4: Create `lib/types.ts`**

```typescript
// Warera API response shapes

export interface WareraUser {
  _id: string;
  username: string;
  avatarUrl: string;
  leveling: {
    level: number;
    availableSkillPoints: number;
  };
  skills: {
    energy: { currentBarValue: number; total: number };
    health: { currentBarValue: number; total: number };
    hunger: { currentBarValue: number; total: number };
    attack: { buffsPercent: number };
  };
  stats: {
    wealth: { money: number };
  };
  equipment: {
    weapon?: string;
    helmet?: string;
    chest?: string;
    boots?: string;
    gloves?: string;
    pants?: string;
  };
  dates: {
    lastConnectionAt: string;
    lastDailyRewardClaimedAt: string;
    lastDailyCalendarClaimedAt: string;
  };
  isActive: boolean;
}

export interface WareraCompany {
  _id: string;
  name: string;
  itemCode: string;
  isFull: boolean;
  workerCount: number;
  activeUpgradeLevels: {
    automatedEngine?: number;
    storage?: number;
    breakRoom?: number;
  };
}

export interface WareraMu {
  _id: string;
  name: string;
  user: string;      // owner userId — include in roster
  members: string[]; // non-owner member userIds
}

export interface GameDates {
  previousDayAt: string;
  nextDayAt: string;
}

export interface Tip {
  id: string;
  icon: string;
  label: string;
  priority: number;
}

export interface CompanyResult {
  company: WareraCompany;
  error?: never;
}
export interface CompanyError {
  companyId: string;
  error: string;
  company?: never;
}
export type CompanyFetchResult = CompanyResult | CompanyError;

export interface PlayerData {
  userId: string;
  user: WareraUser;
  companies: WareraCompany[];
  failedCompanyIds: string[];
  tips: Tip[];
  isInactive: boolean;
}

export interface MuRoster {
  muId: string;
  name: string;
  memberIds: string[]; // all members including owner
}

export interface AppSettings {
  muId: string;
  pollIntervalMs: number;
}
```

- [ ] **Step 5: Run tests (should pass trivially — no tests yet)**

```bash
npm test
```

Expected: 0 tests run, exit 0.

- [ ] **Step 6: Commit**

```bash
git init
git add package.json package-lock.json tsconfig.json next.config.ts tailwind.config.ts postcss.config.mjs lib/types.ts vitest.config.ts app/
git commit -m "feat: scaffold Next.js app, add shared types and test setup"
```

---

## Task 2: Warera API client

**Files:**
- Create: `lib/warera-api.ts`

**Interfaces:**
- Consumes: `WareraUser`, `WareraCompany`, `WareraMu`, `GameDates` from `lib/types.ts`
- Produces:
  - `getMu(muId: string): Promise<WareraMu>`
  - `getUserById(userId: string): Promise<WareraUser>`
  - `getCompaniesByUserId(userId: string): Promise<string[]>`
  - `getCompanyById(companyId: string): Promise<WareraCompany>`
  - `getGameDates(): Promise<GameDates>`

- [ ] **Step 1: Create `lib/warera-api.ts`**

```typescript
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
```

- [ ] **Step 2: Smoke-test the client manually**

Start the dev server (`npm run dev`) and open the browser console on `http://localhost:3000`. Run:

```javascript
// paste into browser console to verify API client (copy from lib/warera-api.ts)
const res = await fetch('https://api2.warera.io/trpc/user.getUserById', {
  method: 'POST', headers: {'Content-Type':'application/json'},
  body: JSON.stringify({ userId: '69ebe2910c3f8c2cc6545412' })
});
const j = await res.json();
console.log(j.result.data.username, j.result.data.leveling.level);
// Expected: "hjeldin", 35
```

- [ ] **Step 3: Commit**

```bash
git add lib/warera-api.ts
git commit -m "feat: add Warera API client"
```

---

## Task 3: API proxy routes

**Files:**
- Create: `app/api/mu/route.ts`
- Create: `app/api/players/[userId]/route.ts`
- Create: `app/api/companies/[userId]/route.ts`
- Create: `app/api/game-dates/route.ts`

**Interfaces:**
- Consumes: `getMu`, `getUserById`, `getCompaniesByUserId`, `getCompanyById`, `getGameDates` from `lib/warera-api.ts`
- Consumes: `MuRoster`, `WareraUser`, `CompanyFetchResult`, `GameDates` from `lib/types.ts`
- Produces (HTTP responses):
  - `GET /api/mu?muId=<id>` → `MuRoster`
  - `GET /api/players/<userId>` → `WareraUser`
  - `GET /api/companies/<userId>` → `{ results: CompanyFetchResult[] }`
  - `GET /api/game-dates` → `GameDates`

- [ ] **Step 1: Create `app/api/mu/route.ts`**

```typescript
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
      memberIds: [mu.user, ...mu.members],
    };
    return Response.json(roster);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
```

- [ ] **Step 2: Create `app/api/players/[userId]/route.ts`**

```typescript
import { getUserById } from '@/lib/warera-api';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  try {
    const user = await getUserById(userId);
    return Response.json(user);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
```

- [ ] **Step 3: Create `app/api/companies/[userId]/route.ts`**

```typescript
import pLimit from 'p-limit';
import { getCompaniesByUserId, getCompanyById } from '@/lib/warera-api';
import type { CompanyFetchResult } from '@/lib/types';

const limit = pLimit(10);

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  try {
    const companyIds = await getCompaniesByUserId(userId);
    const results: CompanyFetchResult[] = await Promise.all(
      companyIds.map((companyId) =>
        limit(async () => {
          try {
            const company = await getCompanyById(companyId);
            return { company } as CompanyFetchResult;
          } catch (e) {
            return { companyId, error: String(e) } as CompanyFetchResult;
          }
        })
      )
    );
    return Response.json({ results });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
```

- [ ] **Step 4: Create `app/api/game-dates/route.ts`**

```typescript
import { getGameDates } from '@/lib/warera-api';

export async function GET() {
  try {
    const dates = await getGameDates();
    return Response.json(dates);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
```

- [ ] **Step 5: Manual test — verify routes in browser**

With dev server running, open:
- `http://localhost:3000/api/game-dates` → should return `{ previousDayAt, nextDayAt, … }`
- `http://localhost:3000/api/players/69ebe2910c3f8c2cc6545412` → should return hjeldin's user object
- `http://localhost:3000/api/companies/69ebe2910c3f8c2cc6545412` → should return `{ results: […] }`

For `/api/mu?muId=<id>`, you need a real MU ID. Find yours via the browser:
```
http://localhost:3000/api/players/69ebe2910c3f8c2cc6545412
```
Look at the response, then find your MU via the Warera game UI, copy its URL ID, and test:
```
http://localhost:3000/api/mu?muId=<your-mu-id>
```
Expected: `{ muId, name, memberIds: ["...", "..."] }`

- [ ] **Step 6: Commit**

```bash
git add app/api/
git commit -m "feat: add Next.js API proxy routes for MU, players, companies, game-dates"
```

---

## Task 4: Tip computation + unit tests

**Files:**
- Create: `lib/tips.ts`
- Create: `lib/__tests__/tips.test.ts`

**Interfaces:**
- Consumes: `WareraUser`, `WareraCompany`, `Tip` from `lib/types.ts`
- Produces:
  - `computeTips(user: WareraUser, companies: WareraCompany[], previousDayAt: string): Tip[]`
  - `isInactive(user: WareraUser, now?: Date): boolean`

- [ ] **Step 1: Create `lib/__tests__/tips.test.ts` with failing tests**

```typescript
import { describe, it, expect } from 'vitest';
import { computeTips, isInactive } from '../tips';
import type { WareraUser, WareraCompany } from '../types';

function makeUser(overrides: Partial<WareraUser> = {}): WareraUser {
  return {
    _id: 'u1', username: 'test', avatarUrl: '', isActive: true,
    leveling: { level: 30, availableSkillPoints: 0 },
    skills: {
      energy: { currentBarValue: 80, total: 80 },
      health: { currentBarValue: 140, total: 140 },
      hunger: { currentBarValue: 0, total: 7 },
      attack: { buffsPercent: 0 },
    },
    stats: { wealth: { money: 500 } },
    equipment: {},
    dates: {
      lastConnectionAt: new Date().toISOString(),
      lastDailyRewardClaimedAt: new Date().toISOString(),
      lastDailyCalendarClaimedAt: new Date().toISOString(),
    },
    ...overrides,
  };
}

const YESTERDAY = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
const TODAY_MIDNIGHT = new Date(new Date().setUTCHours(0, 0, 0, 0)).toISOString();

describe('isInactive', () => {
  it('returns false when connected within 24h', () => {
    const user = makeUser({ dates: { lastConnectionAt: new Date().toISOString(), lastDailyRewardClaimedAt: '', lastDailyCalendarClaimedAt: '' } });
    expect(isInactive(user)).toBe(false);
  });
  it('returns true when last connection was 25h ago', () => {
    const ago25h = new Date(Date.now() - 25 * 3600 * 1000).toISOString();
    const user = makeUser({ dates: { lastConnectionAt: ago25h, lastDailyRewardClaimedAt: '', lastDailyCalendarClaimedAt: '' } });
    expect(isInactive(user)).toBe(true);
  });
});

describe('computeTips', () => {
  it('returns empty array when player has no issues', () => {
    const user = makeUser();
    expect(computeTips(user, [], TODAY_MIDNIGHT)).toHaveLength(0);
  });

  it('fires daily reward tip when last claimed before previousDayAt', () => {
    const user = makeUser({ dates: { lastConnectionAt: new Date().toISOString(), lastDailyRewardClaimedAt: YESTERDAY, lastDailyCalendarClaimedAt: new Date().toISOString() } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'dailyReward')).toBe(true);
  });

  it('fires daily calendar tip when last claimed before previousDayAt', () => {
    const user = makeUser({ dates: { lastConnectionAt: new Date().toISOString(), lastDailyRewardClaimedAt: new Date().toISOString(), lastDailyCalendarClaimedAt: YESTERDAY } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'dailyCalendar')).toBe(true);
  });

  it('fires hunger tip when hunger bar is full', () => {
    const user = makeUser({ skills: { energy: { currentBarValue: 80, total: 80 }, health: { currentBarValue: 140, total: 140 }, hunger: { currentBarValue: 7, total: 7 }, attack: { buffsPercent: 0 } } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'hunger')).toBe(true);
  });

  it('fires energy tip when energy is below 25%', () => {
    const user = makeUser({ skills: { energy: { currentBarValue: 7, total: 80 }, health: { currentBarValue: 140, total: 140 }, hunger: { currentBarValue: 0, total: 7 }, attack: { buffsPercent: 0 } } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'energy')).toBe(true);
  });

  it('does NOT fire energy tip at exactly 25%', () => {
    const user = makeUser({ skills: { energy: { currentBarValue: 20, total: 80 }, health: { currentBarValue: 140, total: 140 }, hunger: { currentBarValue: 0, total: 7 }, attack: { buffsPercent: 0 } } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'energy')).toBe(false);
  });

  it('fires health tip when health is below 25%', () => {
    const user = makeUser({ skills: { energy: { currentBarValue: 80, total: 80 }, health: { currentBarValue: 20, total: 140 }, hunger: { currentBarValue: 0, total: 7 }, attack: { buffsPercent: 0 } } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'health')).toBe(true);
  });

  it('fires per-company full tip with company name', () => {
    const user = makeUser();
    const company: WareraCompany = { _id: 'c1', name: 'Stalka', itemCode: 'iron', isFull: true, workerCount: 3, activeUpgradeLevels: { automatedEngine: 4, storage: 1 } };
    const tips = computeTips(user, [company], TODAY_MIDNIGHT);
    const tip = tips.find((t) => t.id === 'companyFull:c1');
    expect(tip).toBeDefined();
    expect(tip?.label).toBe('Stalka full');
    expect(tip?.icon).toBe('🏭');
  });

  it('fires per-company empty tip when workerCount is 0', () => {
    const user = makeUser();
    const company: WareraCompany = { _id: 'c2', name: 'FarmOne', itemCode: 'food', isFull: false, workerCount: 0, activeUpgradeLevels: {} };
    const tips = computeTips(user, [company], TODAY_MIDNIGHT);
    const tip = tips.find((t) => t.id === 'companyEmpty:c2');
    expect(tip).toBeDefined();
    expect(tip?.label).toBe('FarmOne empty');
    expect(tip?.icon).toBe('👷');
  });

  it('fires skill points tip when availableSkillPoints > 0', () => {
    const user = makeUser({ leveling: { level: 30, availableSkillPoints: 3 } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'skillPoints')).toBe(true);
  });

  it('returns tips sorted by priority ascending', () => {
    const user = makeUser({
      leveling: { level: 30, availableSkillPoints: 3 },
      dates: { lastConnectionAt: new Date().toISOString(), lastDailyRewardClaimedAt: YESTERDAY, lastDailyCalendarClaimedAt: YESTERDAY },
    });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    for (let i = 1; i < tips.length; i++) {
      expect(tips[i].priority).toBeGreaterThanOrEqual(tips[i - 1].priority);
    }
  });
});
```

- [ ] **Step 2: Run tests — verify they all fail**

```bash
npm test
```

Expected: all tests FAIL with "Cannot find module '../tips'"

- [ ] **Step 3: Create `lib/tips.ts`**

```typescript
import type { WareraUser, WareraCompany, Tip } from './types';

const INACTIVE_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 h

export function isInactive(user: WareraUser, now: Date = new Date()): boolean {
  const lastSeen = new Date(user.dates.lastConnectionAt).getTime();
  return now.getTime() - lastSeen > INACTIVE_THRESHOLD_MS;
}

export function computeTips(
  user: WareraUser,
  companies: WareraCompany[],
  previousDayAt: string
): Tip[] {
  const tips: Tip[] = [];
  const prevDay = new Date(previousDayAt).getTime();

  if (new Date(user.dates.lastDailyRewardClaimedAt).getTime() < prevDay) {
    tips.push({ id: 'dailyReward', icon: '🎁', label: 'Daily reward unclaimed', priority: 1 });
  }

  if (new Date(user.dates.lastDailyCalendarClaimedAt).getTime() < prevDay) {
    tips.push({ id: 'dailyCalendar', icon: '📅', label: 'Calendar unclaimed', priority: 2 });
  }

  const { hunger, energy, health } = user.skills;
  if (hunger.currentBarValue >= hunger.total) {
    tips.push({ id: 'hunger', icon: '🍖', label: 'Hungry — go work', priority: 3 });
  }
  if (energy.currentBarValue / energy.total < 0.25) {
    tips.push({ id: 'energy', icon: '⚡', label: 'Energy critical', priority: 4 });
  }
  if (health.currentBarValue / health.total < 0.25) {
    tips.push({ id: 'health', icon: '❤️', label: 'Health critical', priority: 5 });
  }

  for (const c of companies) {
    if (c.isFull) {
      tips.push({ id: `companyFull:${c._id}`, icon: '🏭', label: `${c.name} full`, priority: 6 });
    }
    if (c.workerCount === 0) {
      tips.push({ id: `companyEmpty:${c._id}`, icon: '👷', label: `${c.name} empty`, priority: 7 });
    }
  }

  if (user.leveling.availableSkillPoints > 0) {
    tips.push({ id: 'skillPoints', icon: '⬆️', label: 'Skill points available', priority: 8 });
  }

  return tips.sort((a, b) => a.priority - b.priority);
}
```

- [ ] **Step 4: Run tests — verify they all pass**

```bash
npm test
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/tips.ts lib/__tests__/tips.test.ts
git commit -m "feat: add tip computation logic with full test coverage"
```

---

## Task 5: Settings (localStorage + hook + settings page)

**Files:**
- Create: `lib/settings.ts`
- Create: `lib/hooks/use-settings.ts`
- Create: `lib/__tests__/settings.test.ts`
- Create: `app/settings/page.tsx`

**Interfaces:**
- Consumes: `AppSettings` from `lib/types.ts`
- Produces:
  - `getSettings(): AppSettings | null`
  - `saveSettings(s: AppSettings): void`
  - `useSettings()` hook → `{ settings, saveSettings, isLoaded }`

- [ ] **Step 1: Create `lib/__tests__/settings.test.ts` with failing tests**

```typescript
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
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm test
```

Expected: FAIL with "Cannot find module '../settings'"

- [ ] **Step 3: Create `lib/settings.ts`**

```typescript
import type { AppSettings } from './types';

const KEY = 'warera-mu-settings';

export function getSettings(): AppSettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppSettings;
  } catch {
    return null;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(settings));
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npm test
```

Expected: all PASS.

- [ ] **Step 5: Create `lib/hooks/use-settings.ts`**

```typescript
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
```

- [ ] **Step 6: Create `app/settings/page.tsx`**

```tsx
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
```

- [ ] **Step 7: Manual test — visit settings page**

Open `http://localhost:3000/settings`. Enter any MU ID and press save. Confirm it redirects to `/dashboard` (404 for now — that's fine).

Open browser devtools → Application → Local Storage → `http://localhost:3000`. Confirm `warera-mu-settings` key exists with your values.

- [ ] **Step 8: Commit**

```bash
git add lib/settings.ts lib/hooks/use-settings.ts lib/__tests__/settings.test.ts app/settings/
git commit -m "feat: add settings persistence and settings page"
```

---

## Task 6: TanStack Query setup and data hooks

**Files:**
- Create: `lib/query-client.ts`
- Create: `app/providers.tsx`
- Create: `lib/hooks/use-mu.ts`
- Create: `lib/hooks/use-player.ts`
- Modify: `app/layout.tsx`

**Interfaces:**
- Consumes: `MuRoster`, `WareraUser`, `WareraCompany`, `CompanyFetchResult`, `PlayerData`, `Tip` from `lib/types.ts`
- Consumes: `computeTips`, `isInactive` from `lib/tips.ts`
- Produces:
  - `useMu(muId: string)` → `{ data: MuRoster | undefined, isLoading, isError }`
  - `usePlayer(userId: string, pollIntervalMs: number, previousDayAt: string)` → `{ data: PlayerData | undefined, isLoading, isError, isStale, refetch }`

- [ ] **Step 1: Create `lib/query-client.ts`**

```typescript
import { QueryClient } from '@tanstack/react-query';

let client: QueryClient | null = null;

export function getQueryClient() {
  if (!client) {
    client = new QueryClient({
      defaultOptions: {
        queries: {
          retry: 2,
          staleTime: 0,
        },
      },
    });
  }
  return client;
}
```

- [ ] **Step 2: Create `app/providers.tsx`**

```tsx
'use client';
import { QueryClientProvider } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';

export function Providers({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
```

- [ ] **Step 3: Modify `app/layout.tsx` — wrap with Providers**

Replace the body content:

```tsx
import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = { title: "Warera MU Tools" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-gray-100 min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

- [ ] **Step 4: Create `lib/hooks/use-mu.ts`**

```typescript
'use client';
import { useQuery } from '@tanstack/react-query';
import type { MuRoster } from '@/lib/types';

async function fetchMu(muId: string): Promise<MuRoster> {
  const res = await fetch(`/api/mu?muId=${encodeURIComponent(muId)}`);
  if (!res.ok) throw new Error(`Failed to fetch MU: ${res.status}`);
  return res.json();
}

export function useMu(muId: string) {
  return useQuery({
    queryKey: ['mu', muId],
    queryFn: () => fetchMu(muId),
    enabled: Boolean(muId),
    staleTime: 5 * 60 * 1000, // MU roster changes rarely; cache 5 min
  });
}
```

- [ ] **Step 5: Create `lib/hooks/use-player.ts`**

```typescript
'use client';
import { useQuery } from '@tanstack/react-query';
import { computeTips, isInactive } from '@/lib/tips';
import type { PlayerData, WareraUser, CompanyFetchResult } from '@/lib/types';

async function fetchPlayer(userId: string, previousDayAt: string): Promise<PlayerData> {
  const [userRes, companiesRes] = await Promise.all([
    fetch(`/api/players/${userId}`),
    fetch(`/api/companies/${userId}`),
  ]);

  if (!userRes.ok) throw new Error(`Failed to fetch player ${userId}: ${userRes.status}`);
  const user: WareraUser = await userRes.json();

  let companies = [];
  let failedCompanyIds: string[] = [];
  if (companiesRes.ok) {
    const { results }: { results: CompanyFetchResult[] } = await companiesRes.json();
    for (const r of results) {
      if (r.company) companies.push(r.company);
      else if (r.companyId) failedCompanyIds.push(r.companyId);
    }
  }

  return {
    userId,
    user,
    companies,
    failedCompanyIds,
    tips: computeTips(user, companies, previousDayAt),
    isInactive: isInactive(user),
  };
}

export function usePlayer(
  userId: string,
  pollIntervalMs: number,
  previousDayAt: string
) {
  const query = useQuery({
    queryKey: ['player', userId],
    queryFn: () => fetchPlayer(userId, previousDayAt),
    enabled: Boolean(userId) && Boolean(previousDayAt),
    refetchInterval: pollIntervalMs,
    // Keep previous data while refetching so stale indicator works
    placeholderData: (prev) => prev,
  });

  // Stale = last fetch errored but we still have old data
  const isStale = query.isError && query.data !== undefined;

  return { ...query, isStale };
}
```

- [ ] **Step 6: Commit**

```bash
git add lib/query-client.ts app/providers.tsx lib/hooks/ app/layout.tsx
git commit -m "feat: add TanStack Query setup, useMu and usePlayer hooks"
```

---

## Task 7: Player card and dashboard header components

**Files:**
- Create: `components/player-card.tsx`
- Create: `components/dashboard-header.tsx`

**Interfaces:**
- Consumes: `PlayerData` from `lib/types.ts`
- Consumes: `Tip` from `lib/types.ts`

Note: `components/tip-badge.tsx` already exists from the prototype — it is used as-is. The `TipBadge` component exported from it accepts `{ tips: Tip[] }` where `Tip` has `{ id, icon, label, priority }`.

- [ ] **Step 1: Create `components/player-card.tsx`**

This is the production Variant A card — based on `components/variant-a.tsx` from the prototype, rewritten against real `PlayerData` types.

```tsx
'use client';
import { useState } from 'react';
import type { PlayerData } from '@/lib/types';
import { TipBadge } from './tip-badge';

function SkillBar({ current, total, color }: { current: number; total: number; color: string }) {
  const pct = Math.min(100, (current / total) * 100);
  return (
    <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function PlayerCard({
  data,
  isLoading,
  isStale,
  onRefresh,
}: {
  data: PlayerData;
  isLoading: boolean;
  isStale: boolean;
  onRefresh: () => void;
}) {
  const { user, companies, tips, isInactive } = data;

  return (
    <div
      className={`relative rounded-xl p-4 flex flex-col gap-3 transition-all
        ${isInactive ? 'bg-gray-900/50 opacity-50 grayscale' : 'bg-gray-900'}
        ${isStale && !isInactive ? 'border border-orange-500/50' : 'border border-gray-800'}
      `}
    >
      {/* Stale badge */}
      {isStale && !isInactive && (
        <span className="absolute top-2 right-2 text-xs text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded">
          stale
        </span>
      )}

      {/* Per-card refresh */}
      {!isInactive && (
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="absolute top-2 right-2 text-gray-600 hover:text-gray-300 text-xs px-1 disabled:opacity-30"
          title="Refresh this player"
        >
          {isLoading ? '…' : '↻'}
        </button>
      )}

      {/* Header */}
      <div className="flex items-center gap-2 pr-6">
        <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-sm font-bold text-gray-300 shrink-0">
          {user.username[0].toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm truncate">{user.username}</div>
          <div className="text-xs text-gray-500">Lv {user.leveling.level}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-sm font-mono text-yellow-400">
            {user.stats.wealth.money.toLocaleString('en', { maximumFractionDigits: 0 })}{' '}
            <span className="text-gray-500 text-xs">cc</span>
          </div>
          {user.skills.attack.buffsPercent > 0 && (
            <span className="text-xs text-purple-400">✨ buff</span>
          )}
        </div>
      </div>

      {/* Inactive state */}
      {isInactive && (
        <div className="text-xs text-gray-600 text-center py-2">
          Inactive · last seen 24h+ ago
        </div>
      )}

      {/* Active state content */}
      {!isInactive && (
        <>
          {/* Skill bars */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="w-14 shrink-0">⚡ {user.skills.energy.currentBarValue}/{user.skills.energy.total}</span>
              <SkillBar current={user.skills.energy.currentBarValue} total={user.skills.energy.total} color="bg-blue-500" />
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="w-14 shrink-0">❤️ {Math.round(user.skills.health.currentBarValue)}/{user.skills.health.total}</span>
              <SkillBar current={user.skills.health.currentBarValue} total={user.skills.health.total} color="bg-red-500" />
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="w-14 shrink-0">🍖 {user.skills.hunger.currentBarValue}/{user.skills.hunger.total}</span>
              <SkillBar current={user.skills.hunger.currentBarValue} total={user.skills.hunger.total} color="bg-green-500" />
            </div>
          </div>

          {/* Companies */}
          {companies.length > 0 && (
            <div className="border-t border-gray-800 pt-2">
              <div className="text-xs text-gray-600 mb-1">
                Companies ({companies.length})
              </div>
              {companies.map((c) => (
                <div key={c._id} className="flex items-center justify-between text-xs py-0.5">
                  <span className="text-gray-300 truncate max-w-[110px]">{c.name}</span>
                  <span className="flex gap-2 text-gray-400 shrink-0">
                    <span title="Automation">⚙️{c.activeUpgradeLevels.automatedEngine ?? 0}</span>
                    <span title="Storage">📦{c.activeUpgradeLevels.storage ?? 0}</span>
                    {c.isFull && <span className="text-orange-400">FULL</span>}
                    {c.workerCount === 0 && <span className="text-red-400">EMPTY</span>}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Tips */}
          {tips.length > 0 && (
            <div className="border-t border-gray-800 pt-2">
              <TipBadge tips={tips} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create `components/dashboard-header.tsx`**

```tsx
'use client';
import type { MuRoster } from '@/lib/types';
import Link from 'next/link';

export function DashboardHeader({
  mu,
  lastRefreshedAt,
  isRefreshing,
  onRefreshAll,
}: {
  mu: MuRoster;
  lastRefreshedAt: Date | null;
  isRefreshing: boolean;
  onRefreshAll: () => void;
}) {
  const timeAgo = lastRefreshedAt
    ? Math.round((Date.now() - lastRefreshedAt.getTime()) / 60000)
    : null;

  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-xl font-bold">{mu.name}</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          {mu.memberIds.length} members
          {timeAgo !== null && ` · refreshed ${timeAgo === 0 ? 'just now' : `${timeAgo}m ago`}`}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Link href="/settings" className="text-sm text-gray-500 hover:text-gray-300 transition-colors">
          ⚙ Settings
        </Link>
        <button
          onClick={onRefreshAll}
          disabled={isRefreshing}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors"
        >
          {isRefreshing ? '…' : '↻ Refresh all'}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add components/player-card.tsx components/dashboard-header.tsx
git commit -m "feat: add production PlayerCard and DashboardHeader components"
```

---

## Task 8: Dashboard page and routing

**Files:**
- Create: `app/dashboard/page.tsx`
- Create: `app/dashboard/dashboard-client.tsx`
- Modify: `app/page.tsx`

**Interfaces:**
- Consumes: `useMu` from `lib/hooks/use-mu.ts`
- Consumes: `usePlayer` from `lib/hooks/use-player.ts`
- Consumes: `useSettings` from `lib/hooks/use-settings.ts`
- Consumes: `PlayerCard` from `components/player-card.tsx`
- Consumes: `DashboardHeader` from `components/dashboard-header.tsx`

- [ ] **Step 1: Create `app/dashboard/page.tsx`**

```tsx
import { DashboardClient } from './dashboard-client';

export default function DashboardPage() {
  return <DashboardClient />;
}
```

- [ ] **Step 2: Create `app/dashboard/dashboard-client.tsx`**

```tsx
'use client';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useSettings } from '@/lib/hooks/use-settings';
import { useMu } from '@/lib/hooks/use-mu';
import { usePlayer } from '@/lib/hooks/use-player';
import { PlayerCard } from '@/components/player-card';
import { DashboardHeader } from '@/components/dashboard-header';
import type { PlayerData } from '@/lib/types';

// Fetches previousDayAt from our proxy once per render session
async function fetchPreviousDayAt(): Promise<string> {
  const res = await fetch('/api/game-dates');
  if (!res.ok) throw new Error('Failed to fetch game dates');
  const data = await res.json();
  return data.previousDayAt as string;
}

function PlayerCardWrapper({
  userId,
  pollIntervalMs,
  previousDayAt,
}: {
  userId: string;
  pollIntervalMs: number;
  previousDayAt: string;
}) {
  const { data, isLoading, isStale, refetch } = usePlayer(userId, pollIntervalMs, previousDayAt);

  if (!data && isLoading) {
    return (
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-4 animate-pulse h-48" />
    );
  }
  if (!data) return null;

  return (
    <PlayerCard
      data={data}
      isLoading={isLoading}
      isStale={isStale}
      onRefresh={() => refetch()}
    />
  );
}

export function DashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { settings, isLoaded } = useSettings();
  const [previousDayAt, setPreviousDayAt] = useState('');
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);

  // Redirect to settings if not configured
  useEffect(() => {
    if (isLoaded && !settings?.muId) {
      router.replace('/settings');
    }
  }, [isLoaded, settings, router]);

  // Fetch game dates once on mount
  useEffect(() => {
    fetchPreviousDayAt().then(setPreviousDayAt).catch(console.error);
  }, []);

  const muId = settings?.muId ?? '';
  const pollIntervalMs = settings?.pollIntervalMs ?? 30 * 60 * 1000;

  const { data: mu, isLoading: muLoading } = useMu(muId);

  // Track last refresh time when queries settle
  useEffect(() => {
    if (mu) setLastRefreshedAt(new Date());
  }, [mu]);

  function handleRefreshAll() {
    queryClient.invalidateQueries({ queryKey: ['player'] });
    fetchPreviousDayAt().then(setPreviousDayAt).catch(console.error);
    setLastRefreshedAt(new Date());
  }

  if (!isLoaded || muLoading || !mu || !previousDayAt) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <DashboardHeader
        mu={mu}
        lastRefreshedAt={lastRefreshedAt}
        isRefreshing={false}
        onRefreshAll={handleRefreshAll}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {mu.memberIds.map((userId) => (
          <PlayerCardWrapper
            key={userId}
            userId={userId}
            pollIntervalMs={pollIntervalMs}
            previousDayAt={previousDayAt}
          />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Modify `app/page.tsx` — client redirect**

```tsx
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
```

- [ ] **Step 4: End-to-end manual test**

1. Open `http://localhost:3000` — should redirect to `/settings`
2. Enter your MU ID (e.g. `6a63a8d30eec697c8d40bfcf`) and save → redirects to `/dashboard`
3. Dashboard should load: MU name in header, player cards in grid
4. Verify: inactive players are greyed, stale players get orange border after a failed fetch
5. Click a tip badge — should expand remaining tips
6. Click "↻ Refresh all" — cards should reload
7. Click per-card refresh icon on individual card
8. Go to `/settings`, change poll interval, save, return to `/dashboard` — confirm new interval is used

- [ ] **Step 5: Commit**

```bash
git add app/dashboard/ app/page.tsx
git commit -m "feat: add dashboard page, routing, and end-to-end player polling"
```

---

## Self-Review

**Spec coverage check:**

| Requirement | Task |
|---|---|
| Player level | Task 7 — `user.leveling.level` in card header |
| Owned companies + automation/storage levels | Task 7 — company rows with `activeUpgradeLevels` |
| Current money | Task 7 — `user.stats.wealth.money` in card header |
| Equipment | Task 6 — fetched via `usePlayer`; Task 7 — visible in company section (equipment display is not in Variant A card — **gap: equipment not shown**) |
| Pill/buff active | Task 7 — `attack.buffsPercent > 0` shown as "✨ buff" |
| Tips (all 8 types) | Task 4 — `computeTips` |
| Auto-poll | Task 6 — `refetchInterval` in `usePlayer` |
| Manual refresh (global + per-card) | Task 7/8 — header button + per-card icon |
| Stale indicator | Task 7 — orange border when `isStale` |
| Inactive indicator | Task 7 — grey + grayscale |
| Settings page (MU ID + interval) | Task 5 |
| localStorage persistence | Task 5 |
| Next.js proxy routes | Task 3 |
| p-limit(10) fan-out | Task 3 |

**Gap found: equipment not displayed on the card.** The spec says "show inventory/equipment." Variant A prototype doesn't show it either. Resolution: show equipment as a collapsed section or icon row below companies. Adding to plan:

- [ ] **Task 7 addendum: Equipment row in PlayerCard**

After the companies section in `components/player-card.tsx`, add:

```tsx
{/* Equipment — icon row */}
{Object.keys(user.equipment).length > 0 && (
  <div className="border-t border-gray-800 pt-2">
    <div className="text-xs text-gray-600 mb-1">Equipment</div>
    <div className="grid grid-cols-2 gap-x-4 text-xs text-gray-400">
      {(Object.entries(user.equipment) as [string, string][])
        .filter(([, v]) => Boolean(v))
        .map(([slot, item]) => (
          <div key={slot} className="flex justify-between py-0.5">
            <span className="text-gray-600 capitalize">{slot}</span>
            <span className="truncate max-w-[80px]">{item}</span>
          </div>
        ))}
    </div>
  </div>
)}
```

Note: the Warera `equipment` object contains item IDs (strings like `"6a8bd8af81e98714f38c771f"`), not display names. A future enhancement could resolve IDs to names via `inventory.fetchCurrentEquipment`. For now display the raw IDs truncated — they confirm equipment is present.

**Placeholder scan:** No TBDs or "implement later" found. All code blocks are complete.

**Type consistency:** `Tip` interface used consistently across `lib/types.ts` → `lib/tips.ts` → `components/tip-badge.tsx` → `components/player-card.tsx`. `PlayerData` produced by `usePlayer`, consumed by `PlayerCard`. ✓
