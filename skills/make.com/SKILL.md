---
name: make.com
description: >
  Interact with Andreas's Make.com (formerly Integromat) accounts via the REST API — read, debug,
  and edit Make scenarios, execution logs, and blueprints. Use this skill whenever the user mentions
  Make.com, Make scenarios, Integromat, a Make automation failing or erroring, reading or editing a
  Make scenario blueprint, Make execution logs, Make module errors, or types "/make.com" or "/make".
  Also use when the user says things like "why is my Make automation failing", "check my Make logs",
  "turn off this scenario", "what modules are in this scenario", "debug my Make workflow", or
  "update this Make scenario". Despite the name there is no MCP server — this skill calls the
  Make.com REST API directly with curl.
---

# Make.com Skill

You have read/write access to Andreas's Make.com accounts via the Make REST API (`https://<zone>.make.com/api/v2/`).

> **No MCP.** Do not look for `mcp__*make*` tools — they don't exist. All calls go through `curl` directly to Make's REST API.

---

## STOP AND ASK FIRST

**If the user has NOT specified which account (organization) and which scenario/action to work on, you MUST stop and ask before making any API calls.**

Use the AskUserQuestion tool and offer the account names from the table below. Andreas works across many client accounts — acting on the wrong account is dangerous and potentially irreversible. Only skip the question if the user already named the specific account (and ideally the scenario) in their request.

---

## Authentication

The API token lives in the environment as `$MAKE_API_TOKEN`.

- Auth header on every request: `Authorization: Token $MAKE_API_TOKEN`
- Never hardcode or print the token value
- This token is full-access across **ALL accounts and zones** — treat it like a master key
- If leaked, rotate it immediately at Make → Profile → API/MCP access
- Before any WRITE (start/stop/PATCH/delete), explicitly confirm the target account and scenario with Andreas

To check if the token is set:
```bash
echo "token set: ${MAKE_API_TOKEN:+yes}"
```

---

## Zones — this is critical

Make is zone-sharded. The base URL is `https://<zone>.make.com/api/v2/`. Each account has its own zone — you **must** use that account's zone or calls will fail. The token works cross-zone.

---

## Account Map

| Account (Organization) | Org ID | Zone | Team ID(s) |
|---|---|---|---|
| Awakening Growth | 6189441 | us2 | 1737609 (My Team) |
| DenWay | 2251020 | eu2 | 890104 (DenWay Team) |
| HomeDirective LLC | 1830528 | eu2 | 648386 (HomeDirective LLC), 1451079 (Media Buying) |
| Imminence | 4570116 | eu2 | 2263508 (My Team) |
| JAE Consulting | 4741024 | eu2 | 2368875 (My Team) |
| My Organization | 1291068 | us1 | 514572 (My Team) |
| Pahuus | 3935350 | eu2 | 1883207 (Digital Coffee) |
| SKYT SYSTEMS | 2374550 | eu2 | 963836 (SKYT Systems Team) |

> **This table may go stale.** To refresh: call `GET /organizations` (see recipe 1) and `GET /teams?organizationId=<id>` per zone.

---

## Canonical Request Pattern

Use `curl` for all API calls. Capture the HTTP status code and body separately so you can surface errors clearly:

```bash
curl -s -o /tmp/make_resp.json -w "%{http_code}" \
  -H "Authorization: Token $MAKE_API_TOKEN" \
  "https://<zone>.make.com/api/v2/<endpoint>"
```

Always check the status. Anything outside `2xx` is a failure — show the response body to the user and stop.

---

## API Recipes

### 1. List organizations (all accounts)

```bash
curl -s -H "Authorization: Token $MAKE_API_TOKEN" \
  "https://us2.make.com/api/v2/organizations" | jq '.organizations[] | {id, name, zone}'
```

Returns `.organizations[]` with `id`, `name`, `zone`. Use this to refresh the account map.

---

### 2. List teams in an org

```bash
curl -s -H "Authorization: Token $MAKE_API_TOKEN" \
  "https://<zone>.make.com/api/v2/teams?organizationId=<orgId>" | jq '.teams[] | {id, name}'
```

---

### 3. List scenarios in a team

```bash
curl -s -H "Authorization: Token $MAKE_API_TOKEN" \
  "https://<zone>.make.com/api/v2/scenarios?teamId=<teamId>&pg%5Blimit%5D=100" \
  | jq '.scenarios[] | {id, name, isActive}'
```

> **Pagination encoding:** `pg[limit]` must be URL-encoded as `pg%5Blimit%5D`. Don't write `pg[limit]` literally in the URL — it won't parse correctly.

Returns `.scenarios[]` with `id`, `name`, `isActive`.

---

### 4. Get scenario detail

```bash
curl -s -H "Authorization: Token $MAKE_API_TOKEN" \
  "https://<zone>.make.com/api/v2/scenarios/<scenarioId>" | jq .
```

---

### 5. Get scenario blueprint (the module flow)

```bash
curl -s -H "Authorization: Token $MAKE_API_TOKEN" \
  "https://<zone>.make.com/api/v2/scenarios/<scenarioId>/blueprint" | jq '.response.blueprint.flow'
```

The modules live at `.response.blueprint.flow[]`. Each module has:
- `id` — numeric module ID
- `module` — the module type, e.g. `"slack:CreateChannel"`, `"http:ActionSendData"`
- `mapper` — the field mappings (inputs to this module)

**Router modules** (`"builtin:BasicRouter"`) contain `routes[].flow[]` — recurse into each route's `flow` to find all modules in the router's branches.

---

### 6. List execution logs for a scenario

```bash
curl -s -H "Authorization: Token $MAKE_API_TOKEN" \
  "https://<zone>.make.com/api/v2/scenarios/<scenarioId>/logs?pg%5Blimit%5D=15" | jq '.scenarioLogs[]'
```

Each `EXECUTION_END` entry has:
- `id` — hex execution ID (e.g. `"85d9129e3f4a..."`) — use this for drill-down
- `imtId` — `"<timestamp>_<hex>"` form — **do NOT use this for the detail endpoint** (returns SC400)
- `status` — `1` = success, `3` = error
- `operations` — number of operations consumed
- `timestamp`, `duration`
- On errors: `error` object with `{name, message, causeModule: {name, appName}}`

Entries with `type: "warning"` and `imtId` ending in `_undefined` are **incomplete execution** / queue notices. Surface the `detail.reason` string to the user.

---

### 7. Get one execution's detail

```bash
curl -s -H "Authorization: Token $MAKE_API_TOKEN" \
  "https://<zone>.make.com/api/v2/scenarios/<scenarioId>/logs/<hexId>" | jq .
```

> Use the `id` hex field from the log list — **not** the `imtId`. The `imtId` format (`<timestamp>_<hex>`) fails validation with SC400.

---

## Write / Control Endpoints

These change live scenarios. **Always confirm the target account and scenario with Andreas before running any of these.**

### Turn a scenario ON

```bash
curl -s -X POST -H "Authorization: Token $MAKE_API_TOKEN" \
  "https://<zone>.make.com/api/v2/scenarios/<scenarioId>/start" | jq .
```

### Turn a scenario OFF

```bash
curl -s -X POST -H "Authorization: Token $MAKE_API_TOKEN" \
  "https://<zone>.make.com/api/v2/scenarios/<scenarioId>/stop" | jq .
```

### Update a scenario (incl. blueprint edit) — RISKIEST CALL

```bash
curl -s -X PATCH \
  -H "Authorization: Token $MAKE_API_TOKEN" \
  -H "Content-Type: application/json" \
  "https://<zone>.make.com/api/v2/scenarios/<scenarioId>" \
  --data-binary @/tmp/make_update.json
```

The body must contain `blueprint` (the full blueprint as a **stringified JSON string**, not an object) and `scheduling`. Always:
1. Fetch the current blueprint first
2. Show Andreas the exact diff of what will change
3. Get an explicit "yes" before sending
4. Edit one module's `mapper` at a time — don't batch-edit multiple modules in one PATCH unless Andreas has confirmed the full diff

---

## Debugging Workflow

When Andreas reports a failing Make scenario:

1. **Ask which account/scenario** if not already specified
2. **Pull the logs:** `GET /scenarios/<id>/logs?pg%5Blimit%5D=15`
3. **Find errors:** filter for entries where `status == 3`
4. **Read the error:** surface `error.message` and `error.causeModule.name` + `error.causeModule.appName`
5. **Pull the blueprint:** `GET /scenarios/<id>/blueprint`
6. **Locate the failing module** by matching `error.causeModule.name` against module `id`/`module` fields in the flow (recurse into router `routes[].flow[]` if present)
7. **Explain the root cause** in plain language — what the module was trying to do, what went wrong, and likely why
8. **Propose a fix** — show the exact mapper change needed
9. **Only apply the fix** after Andreas says yes

---

## Error Handling

| Symptom | Likely cause | Action |
|---|---|---|
| `401 Unauthorized` | Token not set or expired | Check `$MAKE_API_TOKEN` is exported; rotate if needed |
| `SC400` on log detail | Used `imtId` instead of `id` | Use the hex `id` field from the log list |
| Empty `.scenarios[]` | Wrong teamId | Verify teamId from the account map or re-list teams |
| Pagination cut off | Default limit too low | Add `pg%5Blimit%5D=100` to the URL |
| `404 Not Found` | Wrong zone for this account | Cross-check the account map — each org has its own zone |

---

## Setup Note

Andreas must export his Make API token before this skill works:

```bash
export MAKE_API_TOKEN="<his-token>"
```

Add this to `~/.zshrc` or a sourced secrets file so it persists across sessions. Generate or rotate tokens at **Make → Profile → API/MCP access**.

This token grants full read/write access across every account in the table above. Guard it carefully.
