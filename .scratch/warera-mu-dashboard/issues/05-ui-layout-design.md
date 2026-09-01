Type: prototype
Status: resolved
Blocked by: 04

## Question

What should the dashboard look like? For each MU member, how is their data laid out — card, table row, expandable panel? How are tips surfaced — inline badges, a separate column, a summary banner?

Prototype a rough layout showing:
- The player list/grid
- Per-player stat display (level, money, companies, pill)
- Tip indicators
- Settings page (MU ID input, refresh interval)
- Refresh controls (auto-poll status + manual button)

Resolve after tips logic (04) is settled so the prototype reflects real data fields.

## Answer

**Variant A chosen — Card Grid.**

- Responsive grid (1→2→3→4 cols), one card per player
- Card header: avatar initial, username, level, money (top-right), buff active
- Skill bars: energy, health, hunger with colour-coded fill (green/yellow/red)
- Companies section: per-company row with automation + storage level, FULL/EMPTY flags
- Tip section: single TipBadge (highest priority), click to expand remaining tips
- Inactive players: greyed + `opacity-50 grayscale`, "Inactive · last seen 24h+ ago" message
- Stale players: orange border (`border-orange-500/50`) + "stale" top-right chip
- Global refresh button in header; per-card refresh icon (to be added in production code)

Prototype code lives in `components/variant-a.tsx` and `app/prototype/dashboard/`.
