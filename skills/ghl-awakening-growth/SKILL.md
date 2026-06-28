---
name: ghl-awakening-growth
description: >
  Read and write to CLIENT Marco's "Awakening Growth" GoHighLevel sub-account via the LeadConnector
  REST API. This is NOT Andreas's own SKYT SYSTEMS CRM (that's /ghl-mcp) — this points at Awakening
  Growth - Client Management (marco@awakeninggrowth.com). Use this skill whenever the user mentions
  Awakening Growth, Marco, Marco's CRM/GHL/HighLevel account, the Awakening Growth contacts/pipeline/
  opportunities/tags/custom fields, or asks to look up a lead/contact in Awakening Growth. Also triggers
  on "ghl-ag", "/ghl-ag", "/ghl-awakening-growth", "check Marco's CRM", "find this contact in Awakening
  Growth", "Awakening Growth pipeline". Despite the name, there is NO MCP server — this calls the REST
  API directly with curl.
---

# GHL — Awakening Growth (Marco) Skill

You have read/write access to **Marco's "Awakening Growth - Client Management"** GoHighLevel sub-account
via the LeadConnector REST API. **This is a client account, not Andreas's own.** Andreas's personal SKYT
SYSTEMS CRM is a different skill (`/ghl-mcp`) with a different token and location — never mix them up.

> **Naming note:** the trigger is `/ghl-ag` (or `/ghl-awakening-growth`) for muscle memory, but **no MCP
> server is installed**. All calls go through direct HTTPS to `services.leadconnectorhq.com`. Don't waste
> a turn searching for `mcp__*ghl*` tools — they don't exist.

> **⚠️ This is a CLIENT's live CRM.** Every PUT/POST/DELETE is visible to Marco and his team. Default to
> READ-ONLY. Never write/update/delete without Andreas explicitly confirming the exact change first.

---

## Method summary (read this first)

- **Use `curl` for every API call.** Cloudflare's WAF in front of GHL **blocks Python's `urllib`**
  (User-Agent `Python-urllib/X.Y`) with **error 1010**. `curl/X.Y.Z` is allowed. (Piping curl output into
  `python3` for JSON parsing is fine — it's the HTTP client that matters, not the parser.)
- **Always set `--max-time 20`** on every curl call to keep failures loud and bounded.
- **Never silently swap clients.** If curl gets blocked or fails, **stop and report** — don't fall back to
  another HTTP tool without asking.
- **Preview before any write.** This is a client account — list exactly what you'll change, get a "go".

---

## Credentials

The Private Integration Token (PIT) lives in the shell environment as `$GHL_AG_ACCESS_TOKEN`, exported
from `~/.zshrc`. **Never read or print the token value.** Reference it as `$GHL_AG_ACCESS_TOKEN`. If unset
in a non-login subshell, source it:

```bash
source ~/.zshrc 2>/dev/null
# or read just that one line:
TOKEN=$(grep -E '^export GHL_AG_ACCESS_TOKEN=' ~/.zshrc | sed -E 's/.*="([^"]+)".*/\1/')
```

Token format is `pit-<uuid>`. PITs are scoped to a **single location**; they **cannot** enumerate other
locations or fetch user identity (`/users/me`, `/oauth/installedLocations` return 401). The location ID is
hardcoded below.

---

## Hardcoded constants

```bash
LOCATION_ID="Y7Zf9tZl6Vd8xrpgvmqc"        # Awakening Growth - Client Management (marco@awakeninggrowth.com)
COMPANY_ID="WjwmRLjOLVDjZWosJmlI"
BASE="https://services.leadconnectorhq.com"
TIMEZONE="America/New_York"
PIPELINE_CLIENT="HZISep8DfnybD4sWaD97"    # "Client Pipeline" (only pipeline as of 2026-06)

# Key custom fields (contact model)
CF_CLIENT_ID="0MlsExxectPUbdMKfSfZ"        # "Client ID"  (key: contact.client_id) — the Monday item ID,
                                           #   written by the "AG - New Client Scenario" in Make, then
                                           #   read back by the "AG - Onboarding Form Completed" scenario.
CF_ONBOARDING_CLIENT_ID="0V1o0O9hFks2MfqrrPp4"  # "Onboarding Client ID" (key: contact.onboarding_client_id)
CF_QA_CLIENT_ID="4K8m67ZoUf6KaI8xiCPl"     # "QA - Client ID"
```

---

## Required headers

```
Authorization: Bearer $GHL_AG_ACCESS_TOKEN
Version: 2021-07-28
Accept: application/json
Content-Type: application/json     # only on POST/PUT
```

The `Version` header is **mandatory** — omit it and you'll get 401s with cryptic messages.

---

## Canonical request pattern

```bash
curl -s --max-time 20 -o /tmp/ghlag_resp -w "%{http_code}" \
  -H "Authorization: Bearer $GHL_AG_ACCESS_TOKEN" \
  -H "Version: 2021-07-28" \
  -H "Accept: application/json" \
  "$BASE/locations/$LOCATION_ID/customFields"
```

Always capture the status code via `-w "%{http_code}"` and the body to a file via `-o`. Treat anything
outside `200/201/204` as a failure and surface the response body. For POST/PUT, write the JSON body to a
file (`/tmp/ghlag_body.json`) and use `--data-binary @/tmp/ghlag_body.json` — avoid inline `-d '{...}'`
(quoting nightmares with `$`, `—`, and non-ASCII chars in labels).

---

## Verified endpoints (PIT-safe)

| Method | Path | Purpose |
|---|---|---|
| GET | `/locations/{loc}` | Sub-account details |
| GET | `/locations/{loc}/customFields` | List all custom fields |
| POST | `/locations/{loc}/customFields` | Create custom field |
| PUT | `/locations/{loc}/customFields/{id}` | Update field |
| DELETE | `/locations/{loc}/customFields/{id}` | Delete field (irreversible) |
| GET | `/locations/{loc}/tags` | List all tags |
| POST | `/locations/{loc}/tags` | Create tag (`{"name":"foo"}`) |
| GET | `/opportunities/pipelines?locationId={loc}` | List pipelines + stages |
| POST | `/opportunities/search?location_id={loc}&pipeline_id={pid}` | Search opportunities (snake_case query params) |
| POST | `/contacts/search` | Search contacts (locationId in **body**, not query) |
| GET | `/contacts/{id}` | Get one contact (incl. customFields array) |
| POST | `/contacts/` | Create contact |
| PUT | `/contacts/{id}` | Update contact |
| DELETE | `/contacts/{id}` | Delete contact |
| GET | `/calendars/?locationId={loc}` | List calendars |

---

## Searching contacts (the common task)

`locationId` goes in the **body**, not the query string:

```bash
cat > /tmp/ghlag_body.json <<'JSON'
{"locationId":"Y7Zf9tZl6Vd8xrpgvmqc","pageLimit":20,
 "filters":[{"field":"email","operator":"contains","value":"acme"}]}
JSON
curl -s --max-time 20 -o /tmp/ghlag_resp -w "%{http_code}\n" \
  -H "Authorization: Bearer $GHL_AG_ACCESS_TOKEN" -H "Version: 2021-07-28" \
  -H "Accept: application/json" -H "Content-Type: application/json" \
  -X POST "$BASE/contacts/search" --data-binary @/tmp/ghlag_body.json
```

A simpler free-text search also works with `{"locationId":"...","query":"Acme Dental","pageLimit":20}`.
Total count is in `meta.total` (or top-level `total` depending on response shape). To inspect a contact's
custom fields (e.g. is `Client ID` populated?), use `GET /contacts/{id}` and read its `customFields[]`
array — each entry is `{"id":"<fieldId>","value":"..."}`. Match `id == $CF_CLIENT_ID`.

---

## Known PIT limitations (do NOT attempt)

Return 401 even with all scopes — gated to OAuth Marketplace apps / plan tier:

- **`PUT /opportunities/pipelines/{id}`** — pipeline/stage/win% editing → do it in the GHL UI.
- **`/forms/*`** — read/write booking forms → edit manually in the form builder.
- **`/users/me`, `/oauth/installedLocations`, `/oauth/userinfo`** — identity / location enumeration.

---

## Critical body-shape gotchas

- **Custom field `options` must be a plain string array** (`["US","Denmark"]`), not objects — objects give
  `400 "v.trim is not a function"`.
- **`dataType` values (case-sensitive):** `TEXT`, `LARGE_TEXT`, `NUMERICAL`, `MONETORY` (GHL's misspelling —
  use as-is), `SINGLE_OPTIONS`, `MULTIPLE_OPTIONS`, `RADIO`, `CHECKBOX`, `DATE`, `FILE_UPLOAD`, `PHONE`.
- **Custom field create requires `"model": "contact"`** for contact fields.
- **Custom field PUT preserves picklist only if you re-send `options`** — fetch first, copy
  `picklistOptions` → `options` in the new body.
- **`/contacts/search` → `locationId` in body**; **`/opportunities/search` → `location_id` (snake_case) in
  query.** GHL is inconsistent on purpose, apparently.

---

## Working pattern: Preview → Confirm → Execute → Verify

1. **Read** current state into `/tmp/ghlag_*.json`.
2. **Preview** to Andreas: every ID + name + change in a table.
3. **Wait for "go"** before any write (this is a client CRM — no autonomous writes).
4. **Loop with status capture** — print `[OK 200]` / `[ERR 4xx]` + body per item.
5. **Re-fetch and verify** the post-state.

Stop after each phase in multi-phase work. Don't loop more than a few writes without pausing.

---

## Transient vs scope failures

| Symptom | Cause | Action |
|---|---|---|
| `401 "not authorized for this scope"` | PIT missing scope OR endpoint not PIT-eligible | Stop, report, ask Andreas to add scope or flag as PIT limit |
| `403 Cloudflare error 1010` | Non-curl user-agent | Use curl (or stop if already on curl) |
| `400 "v.trim is not a function"` | Objects where strings expected (usually `options`) | Resend with strings |
| `422 "X can't be undefined"` | Required field missing (often `locationId`) | Add it |
| `429` | Rate limit | Sleep 1–2s, retry once |
| Network timeout (`--max-time` hit) | GHL slow / regional | Retry once, then stop |

---

## Don't

- Don't print the PIT token value.
- Don't confuse this with `/ghl-mcp` (SKYT SYSTEMS) — different token, different location, different client.
- Don't write to this client CRM without Andreas's explicit per-change confirmation.
- Don't swap `curl` for another HTTP client without asking.
- Don't `--data-binary @-` from a heredoc with literal `$` inside — write the body to a file first.
