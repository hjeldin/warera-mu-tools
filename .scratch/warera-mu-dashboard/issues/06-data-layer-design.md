Type: grilling
Status: resolved
Blocked by: 01, 03

## Question

How should the data layer work in Next.js? Decide:

1. **API call strategy**: Client-side fetch (React Query / SWR) or Next.js server actions / route handlers as a proxy?
2. **Settings persistence**: Where is the MU ID and polling interval stored? (localStorage, a config file, Next.js env vars?)
3. **Polling**: How is auto-poll implemented — `setInterval` in a hook, React Query `refetchInterval`, or SWR `refreshInterval`?
4. **Parallelism**: For N members, do we fetch all user+company data in parallel or batched? Any rate-limit concern on the public API?
5. **Error handling**: What happens when one member's fetch fails — skip and show stale, or block the whole refresh?

Resolve after MU roster shape (01) and company data shape (03) are known, since those determine the call graph.

## Answer

| Decision | Answer |
|---|---|
| API layer | Next.js per-resource proxy routes: `/api/mu`, `/api/players/[userId]`, `/api/companies/[userId]` |
| Client state | TanStack Query — one `useQuery` per player |
| Settings persistence | `localStorage` — MU ID + poll interval; editable via settings page |
| Default poll interval | 30 min via `refetchInterval` on each player query |
| Concurrency cap | `p-limit(10)` applied server-side inside `/api/companies/[userId]` fan-out |
| Company errors | Partial — failed company fetches return an error flag; rest of player data shown |
| Stale indicator | Orange border/badge on player card when data is from a prior poll cycle |
| Manual refresh | Global "refresh all" button + per-card refresh icon; both call `queryClient.invalidateQueries` |
