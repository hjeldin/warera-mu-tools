Type: grilling
Status: resolved
Blocked by: 01, 02, 03

## Question

What are the exact tip rules and thresholds? For each tip type, decide:

- Trigger condition (field, operator, threshold)
- Tip message copy
- Priority / ordering when multiple tips fire

Known candidates from API data:
- Unspent skill points: `leveling.availableSkillPoints > 0`
- Daily reward unclaimed: `dates.lastDailyRewardClaimedAt` vs current game day
- Hunger maxed: `skills.hunger.currentBarValue >= skills.hunger.total` → "go work"
- Energy low: `skills.energy.currentBarValue / skills.energy.total < ?%` → "rest before battle"
- Company upgrade available: money vs upgrade cost (needs upgrade cost data from 03)
- Pill status: depends on findings from 02

Resolve after 01, 02, 03 are done.

## Answer

**Tips set (priority order, 1 = highest):**

| Priority | Tip | Trigger | Label |
|---|---|---|---|
| 1 | Daily reward unclaimed | `lastDailyRewardClaimedAt < previousDayAt` (midnight UTC from `gameConfig.getDates`) | `🎁 Daily reward unclaimed` |
| 2 | Calendar unclaimed | `lastDailyCalendarClaimedAt < previousDayAt` | `📅 Calendar unclaimed` |
| 3 | Hunger full → work | `hunger.currentBarValue >= hunger.total` | `🍖 Hungry — go work` |
| 4 | Energy critical | `energy.currentBarValue / energy.total < 0.25` | `⚡ Energy critical` |
| 5 | Health critical | `health.currentBarValue / health.total < 0.25` | `❤️ Health critical` |
| 6 | Company full | `company.isFull === true` (per company) | `🏭 <CompanyName> full` |
| 7 | Company empty | `company.workerCount === 0` (per company) | `👷 <CompanyName> empty` |
| 8 | Skill points | `leveling.availableSkillPoints > 0` | `⬆️ Skill points available` |

**Display rules:**
- Card shows max 1 tip (highest priority); click/expand to see all
- Per-company tips are individual entries named by company name
- Inactive player (`dates.lastConnectionAt < now - 24h`): grey card, tips suppressed entirely
- `previousDayAt` fetched fresh from `gameConfig.getDates` on each poll cycle
- Buff active (`attack.buffsPercent > 0`) excluded — too ambiguous, not actionable
