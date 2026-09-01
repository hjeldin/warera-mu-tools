Type: research
Status: resolved

## Question

How is pill consumption represented in the Warera API? `user.getUserById` has no explicit pill field. Investigate:

1. `inventory.fetchCurrentEquipment` — does it include a consumable/pill slot?
2. `transaction.getPaginatedTransactions` with `transactionType: "craftItem"` or `"itemMarket"` — do pill purchases/uses show as transactions?
3. Any timestamp in the `dates` block of the user object that tracks pill use

Probe with a real userId. Determine: what field/endpoint tells us (a) whether a pill is active, and (b) when it was taken. If undetectable via API, record that finding so the UI can mark it as "unknown."

## Answer

Pill status is **not reliably detectable** via the public API.

- `inventory.fetchCurrentEquipment` — equipment slots only (weapon/helmet/chest/boots/gloves/pants); no consumable slot
- `transaction.getPaginatedTransactions` — requires auth (401); not usable
- `dates` block — 15 timestamp fields; no pill/boost/consumable key among them
- `skills.attack.buffsPercent` — the only indirect signal: non-zero value means some buff is active right now, but does not identify which buff or when it was taken

**UI decision**: mark pill status as "unknown" with an asterisk noting the API limitation. Optionally surface `attack.buffsPercent` as "buff active: yes/no" without claiming it's specifically a pill.
