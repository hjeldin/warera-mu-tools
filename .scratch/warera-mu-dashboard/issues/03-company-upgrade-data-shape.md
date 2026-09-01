Type: research
Status: resolved

## Question

What does the company + upgrade data look like for a real user? Probe:

1. `company.getCompanies` with a `userId` — what fields does each company have? (name, type, level?)
2. `upgrade.getUpgradeByTypeAndEntity` with `upgradeType: "automatedEngine"` and a `companyId` — what is the upgrade level shape?
3. Same for `upgradeType: "storage"`

Determine: what single API call chain gives us (a) list of company IDs + names for a user, and (b) automation + storage upgrade level per company. Record the exact field paths.

## Answer

Call chain: `company.getCompanies {userId}` → IDs only → one `company.getById {companyId}` per company.

`getById` response contains upgrade levels directly — no separate upgrade endpoint needed:
- `result.data.name` — company name
- `result.data.itemCode` — company type (e.g. `"iron"`) — no separate `type` field
- `result.data.activeUpgradeLevels.automatedEngine` — automation level (integer)
- `result.data.activeUpgradeLevels.storage` — storage level (integer)
- `result.data.workerCount`, `result.data.isFull`, `result.data.production` — bonus fields

No rate-limit signals observed. `getCompanies` needs a `{"json": {...}}` wrapper; `getById` takes a flat body.
