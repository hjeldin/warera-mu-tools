Type: research
Status: resolved

## Question

Does `mu.getById` return a full member list? What is the shape of the MU response, specifically: does it include member user IDs directly, or do we need a different approach to enumerate all members of a given MU?

Probe `https://api2.warera.io/trpc/mu.getById` with a real MU ID and inspect the response shape. Also probe `mu.getManyPaginated` with a `memberId` param to understand if that's the roster enumeration path.

If neither returns a member list, determine the correct approach (e.g., search, another endpoint, or a configurable seed list of user IDs).

## Answer

Single call: `POST /trpc/mu.getById` body `{"muId": "<id>"}` → `result.data.members[]` is a complete array of member user IDs (no pagination). MU owner is `result.data.user` (not in `members`). Add owner to roster if full coverage is needed.

Relevant shape:
```json
{
  "_id": "...",
  "name": "...",
  "user": "<ownerId>",
  "members": ["<userId1>", "<userId2>"],
  "roles": { "managers": [...], "commanders": [...] }
}
```

`mu.getManyPaginated` with `memberId` = MUs a user belongs to (as non-owner); with `userId` = MUs a user owns. Both return same shape via `result.data.items[]`.
