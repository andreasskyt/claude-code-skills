---
name: todoist
description: >
  Read and write to Andreas's Todoist via the REST API. Use this skill whenever the user mentions
  Todoist, his to-do list, tasks, projects, labels, filters, MITs, or asks to add/check/complete/edit
  a task — including phrases like "add this to Todoist", "what's on my list today", "mark X done",
  "create a task for tomorrow", "show me my deep-work block", "what am I waiting on", "remind me to...".
  Also covers daily/weekly review queries that need to inspect tasks. Despite Todoist also being
  reachable via MCP, this skill calls the REST API directly with curl — there is no MCP server.

  Trigger this for ANY task-management intent that's not obviously already in another system
  (Notion editorial pipeline, Google Calendar events, Obsidian notes). Don't undertrigger:
  "log this", "I need to remember to X", "add to my list" should all route here.
---

# Todoist Skill

Read/write Andreas's Todoist via the v1 REST API + Sync API. Token in `$TODOIST_API_TOKEN` (exported from `~/.zshrc`).

> **Naming note:** v2 endpoints are deprecated. Always use `/api/v1/` prefix. Old docs/blog posts will reference v2 — ignore.

---

## Method summary (read first)

- **Use `curl` for every call.** No Python http clients, no MCP. `--max-time 20` on every call.
- **REST API for tasks/projects/labels/comments.** Base: `https://api.todoist.com/api/v1`
- **Sync API for filters, bulk operations, and anything not REST-exposed.** Base: same, endpoint `/sync`.
- **Never print the token.** Reference it as `$TODOIST_API_TOKEN`. If unset, `source ~/.zshrc`.
- **Preview before destructive ops.** List task IDs/names before delete or bulk close.
- **Body via file for complex JSON.** Use `--data-binary @/tmp/td_body.json` to avoid quoting issues with Danish characters and emoji in task content.

---

## Credentials

```bash
# If $TODOIST_API_TOKEN is unset:
source ~/.zshrc 2>/dev/null
# Or read just that line:
TOKEN=$(grep -E '^export TODOIST_API_TOKEN=' ~/.zshrc | sed -E 's/.*="([^"]+)".*/\1/')
```

Token format: 40-char hex string. Personal API token, scoped to Andreas's account.

---

## Constants

```bash
BASE="https://api.todoist.com/api/v1"
AUTH="Authorization: Bearer $TODOIST_API_TOKEN"
```

---

## Canonical request pattern

```bash
# READ
curl -s --max-time 20 -o /tmp/td_resp -w "%{http_code}" \
  -H "$AUTH" \
  "$BASE/tasks?filter=today"

# WRITE (POST/PUT) — body in file
cat > /tmp/td_body.json <<'EOF'
{"content":"Call Mads about contract","priority":4,"due_string":"tomorrow","labels":["call"]}
EOF
curl -s --max-time 20 -o /tmp/td_resp -w "%{http_code}" \
  -X POST -H "$AUTH" -H "Content-Type: application/json" \
  --data-binary @/tmp/td_body.json \
  "$BASE/tasks"
```

Treat anything outside 200/204 as failure. Surface the response body.

---

## Tasks (REST)

| Method | Path | Purpose |
|---|---|---|
| GET | `/tasks` | List active tasks. Query params: `project_id`, `label`, `filter`, `lang`, `ids` |
| GET | `/tasks/{id}` | Get one task |
| POST | `/tasks` | Create task |
| POST | `/tasks/{id}` | Update task (yes, POST not PUT) |
| POST | `/tasks/{id}/close` | Mark complete |
| POST | `/tasks/{id}/reopen` | Uncomplete |
| DELETE | `/tasks/{id}` | Delete |

**Filter param** uses Todoist filter query language (same as the app):
- `today`, `tomorrow`, `overdue`
- `today & p1`, `7 days & !@waiting`
- `@deep`, `#Clients`, `assigned to: me`
- See `references/filter-query.md` for full grammar (read on demand).

**Create body fields** (only `content` required):
```jsonc
{
  "content": "Task title",            // markdown supported
  "description": "longer notes",
  "project_id": "6cqC9X8W7Qh47q33",
  "section_id": "...",
  "parent_id": "...",                  // for sub-tasks
  "labels": ["deep", "5min"],          // strings, no @ prefix
  "priority": 4,                       // 1=p4(none), 2=p3, 3=p2, 4=p1 — INVERTED from UI
  "due_string": "every monday at 9am", // natural language, preferred
  "due_date": "2026-05-10",            // alternative
  "due_datetime": "2026-05-10T09:00:00",
  "duration": 30,
  "duration_unit": "minute"
}
```

**Priority gotcha:** API priority is inverted from the UI.
- UI P1 (red, urgent) = API priority `4`
- UI P2 (orange) = API priority `3`
- UI P3 (blue) = API priority `2`
- UI P4 (none) = API priority `1`

---

## Projects (REST)

| Method | Path | Purpose |
|---|---|---|
| GET | `/projects` | List all |
| GET | `/projects/{id}` | One project |
| POST | `/projects` | Create — body: `{"name":"Clients","color":"berry_red","is_favorite":true}` |
| POST | `/projects/{id}` | Update |
| DELETE | `/projects/{id}` | Delete |

Project response is paginated: `{"results":[...], "next_cursor":null}`. When listing, expect this shape — drill into `.results`.

---

## Labels (REST)

| Method | Path | Purpose |
|---|---|---|
| GET | `/labels` | List personal labels |
| POST | `/labels` | Create — body: `{"name":"deep","color":"blue","is_favorite":true}` |
| POST | `/labels/{id}` | Update |
| DELETE | `/labels/{id}` | Delete |

Same paginated shape as projects.

---

## Filters (Sync API only)

Filters are NOT exposed in REST. Use Sync API commands:

```bash
# READ filters
curl -s --max-time 20 -X POST "$BASE/sync" \
  -H "$AUTH" \
  -d "sync_token=*" \
  -d 'resource_types=["filters"]'
# → {"filters":[{"id":"...","name":"...","query":"...",...}], ...}

# CREATE filter
UUID=$(uuidgen)
TEMP=$(uuidgen)
cat > /tmp/td_filter.json <<EOF
{"commands":[{
  "type":"filter_add",
  "uuid":"$UUID",
  "temp_id":"$TEMP",
  "args":{"name":"MITs Today","query":"today & p1","color":"red","is_favorite":true,"item_order":1}
}]}
EOF
curl -s --max-time 20 -X POST "$BASE/sync" \
  -H "$AUTH" -H "Content-Type: application/json" \
  --data-binary @/tmp/td_filter.json
# → {"sync_status":{"<uuid>":"ok"}, "temp_id_mapping":{...}, ...}
```

**Filter command types:** `filter_add`, `filter_update`, `filter_delete`, `filter_update_orders`.
**Always check `sync_status`** — `"ok"` means success, otherwise it's an error object.

---

## Comments (REST)

| Method | Path | Purpose |
|---|---|---|
| GET | `/comments?task_id={id}` | List comments on a task |
| POST | `/comments` | Add — body: `{"task_id":"...","content":"..."}` |

---

## Andreas's structure (current)

Memorize this layout — when adding tasks, route them to the right project:

**Projects:**
- `📥 Inbox` — default capture, processed daily
- `👥 Clients` — client work; sub-sections per active client
- `🚀 Business` — growth, ops, content tasks (NOT the Notion content pipeline itself)
- `🧠 Personal` — health, errands, life admin
- `🔄 Routines` — recurring rituals (daily/weekly/monthly)

**Labels (contexts, no @ in API):**
- `deep` — needs 90+ min focused block
- `shallow` — admin, between meetings
- `call` — phone or video required
- `errand` — out of house
- `waiting` — waiting on someone else (follow-up list)
- `5min` — quick wins to batch

**Priority mapping (API ↔ UI):**
- UI P1 = API 4 (must today, max 3)
- UI P2 = API 3 (this week)
- UI P3 = API 2 (this month)
- UI P4 = API 1 (someday)

**Filters:**
- MITs Today — `today & p1`
- Deep block — `today & @deep`
- Shallow batch — `today & @shallow`
- Waiting on — `@waiting`
- This week — `7 days & !@waiting`

When Andreas says "add X to my list" without specifying, default to Inbox unless context makes a project obvious (e.g. "remind me to call Mads about the contract" → `Clients`, label `call`, p3 if no urgency stated).

---

## Working patterns

### Capture (most common)

When adding a task, infer:
1. Project from context (default Inbox)
2. Label from context (`call`, `errand`, `deep`, etc.)
3. Priority from urgency words ("urgent"/"today" → p4, "this week" → p3, default p2 = UI P3)
4. Due date from any time mention (`due_string` is best — accepts "tomorrow", "next monday", "every friday")

Don't ask Andreas to specify each field — make a reasonable call and tell him what you set.

### Daily review

Pull `today & p1` first (MITs), then `today & @deep`, then `today & @shallow`. Surface count, then list compactly.

### Bulk operations

For batch close/move/relabel, **preview first** with the list of tasks you'll touch, then wait for "go". Use Sync API `item_close` / `item_update` / `item_move` commands in a single batch — much faster than per-task REST calls.

### Recurring tasks

Use `due_string` with natural language: `"every monday at 9am"`, `"every weekday"`, `"every 2 weeks starting Monday"`. Don't try to compute next occurrences yourself — let Todoist handle it.

---

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| `404 NOT_FOUND` on `/filters` | Filters aren't REST | Use Sync API |
| `400` on task create | Usually `priority` out of 1–4, or unknown `project_id` | Verify project exists, check priority value |
| `403` | Wrong/expired token | Tell Andreas to regenerate at Settings → Integrations → Developer |
| `429` | Rate limit (450 req/15min) | Sleep 2s, retry once |
| Sync command returns error in `sync_status` | Body shape wrong | Read the error message, fix the `args` |
| Empty `results` array | Either truly empty OR pagination cursor needed | Check `next_cursor` |

---

## Don't

- Don't print or log the token value.
- Don't use Python `urllib`/`requests` — stick with curl.
- Don't try v2 endpoints (deprecated).
- Don't write tasks directly into "Mit arbejde" — that's the legacy default project. Route to one of the 5 above.
- Don't auto-complete tasks Andreas didn't explicitly mark done. Closing a task is a real state change.
- Don't try to manage filters via REST — they only live in Sync API.
