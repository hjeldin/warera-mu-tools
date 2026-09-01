## Destination

A Next.js local dashboard that pulls MU member stats from the public Warera API and displays per player: level, owned companies with automation+storage upgrade levels, current money, inventory/equipment, pill status (when taken), and actionable tips — with auto-polling and manual refresh. Settings page lets user configure which MU to track and polling interval.

## Notes

- API: `https://api2.warera.io/trpc/<endpoint>` — all POST, public, no auth
- Key endpoints confirmed: `user.getUserById`, `company.getCompanies`, `upgrade.getUpgradeByTypeAndEntity`, `inventory.fetchCurrentEquipment`, `mu.getById`, `mu.getManyPaginated`
- Money lives in `stats.wealth.money` on the user object
- Level lives in `leveling.level`
- Skills (energy, health, hunger, attack, etc.) all present in `getUserById` with `currentBarValue` and `total`
- `availableSkillPoints` in `leveling` block
- Tech: Next.js (local dev, no deploy target)
- Refresh: auto-poll + manual override

## Decisions so far

- [MU roster endpoint](issues/01-mu-roster-endpoint.md) — single call `mu.getById {muId}` → `result.data.members[]`; owner at `result.data.user`; no pagination
- [Company+upgrade data shape](issues/03-company-upgrade-data-shape.md) — `getCompanies {userId}` for IDs, then `getById` per company; automation+storage levels in `activeUpgradeLevels`; no separate upgrade calls needed
- [Pill detection](issues/02-pill-detection.md) — not reliably detectable; transactions require auth; only signal is `skills.attack.buffsPercent > 0` (buff active, no pill identity or timestamp); UI marks as "buff active: yes/no"
- [Data layer design](issues/06-data-layer-design.md) — TanStack Query (one query/player), Next.js per-resource proxy routes, p-limit(10) server-side, localStorage settings, 30min default poll, orange-badge stale indicator, global + per-card refresh
- [Tips logic design](issues/04-tips-logic-design.md) — 8 tips (daily timers → resource crits → per-company issues → skill points), 1 visible max per card, inactive players greyed out, short icon+label copy, per-company named labels
- [UI layout design](issues/05-ui-layout-design.md) — Variant A: responsive card grid, skill bars, per-company rows, single TipBadge (expand for rest), inactive=grey+grayscale, stale=orange border

## Not yet specified

- How pagination interacts with MU member list if roster is large (>100 members)
- Whether pill status warrants a dedicated API probe of consumable item transactions
- Exact tip threshold values (e.g., "energy low" at what % of max?)

## Out of scope

- Authentication / logged-in user features (private data)
- Deployment (Vercel, Docker, etc.)
- Battle tracking or war maps
- Economy/market analysis beyond company levels
