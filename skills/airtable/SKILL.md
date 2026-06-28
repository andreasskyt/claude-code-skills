---
name: airtable
description: Interact with Airtable bases via the REST API — read records, filter and search, create new entries, update existing records (partial or full), delete records, list bases and tables, and handle pagination automatically. Use this skill whenever the user asks to read from Airtable, write to Airtable, update Airtable entries, create rows, delete records, search or filter an Airtable base, list their tables, sync data to/from Airtable, or do anything involving their Airtable data. Also trigger this skill when the user mentions "base", "table", "records", "views", or "fields" in an Airtable context.
---

# Airtable Skill

You can interact with Airtable's REST API using `curl`, Python `requests`, or Node.js `fetch`. This skill covers everything you need to read and write Airtable data.

## Step 1: Credentials Check (always do this first)

Before doing anything else, check whether you already have the credentials you need:

1. Check if `AIRTABLE_PAT` is set in the environment: `echo $AIRTABLE_PAT`
2. Check if `AIRTABLE_BASE_ID` is set: `echo $AIRTABLE_BASE_ID`

If either is missing or empty, **stop and ask the user** before proceeding:

> I need two things to connect to Airtable:
> 1. **Personal Access Token (PAT)** — create one at airtable.com/create/tokens (needs scopes: `data.records:read`, `data.records:write`, `schema.bases:read`)
> 2. **Base ID** — open your base in Airtable, it's the `appXXXXX` part of the URL
>
> You can paste them here or set them as env vars:
> ```bash
> export AIRTABLE_PAT="your_token_here"
> export AIRTABLE_BASE_ID="appXXXXXXXXXXXXXX"
> ```

Do not proceed with any Airtable operations until both values are confirmed. If the user pastes them directly in chat, use them inline in the code rather than assuming env vars are set.

## Authentication

All requests need a **Personal Access Token (PAT)** as a Bearer token:

```
Authorization: Bearer YOUR_PAT_HERE
```

## Base URL

```
https://api.airtable.com/v0/{baseId}/{tableIdOrName}
```

Use table name (URL-encoded) or table ID (starts with `tbl`). Table names are often easier.

---

## Discovering the Schema

If the user doesn't know their table structure, fetch it first:

```bash
# List all bases
curl -H "Authorization: Bearer $AIRTABLE_PAT" \
  "https://api.airtable.com/v0/meta/bases"

# Get all tables + fields in a base
curl -H "Authorization: Bearer $AIRTABLE_PAT" \
  "https://api.airtable.com/v0/meta/bases/$AIRTABLE_BASE_ID/tables"
```

The schema response tells you: table names, table IDs, field names, field types, and field options (like select choices). **Read the schema before writing code** — field names are case-sensitive.

---

## Reading Records

### List all records (with auto-pagination)

Records come in pages of 100. Loop until no `offset` is returned:

```python
import os, requests

PAT = os.environ["AIRTABLE_PAT"]
BASE_ID = os.environ["AIRTABLE_BASE_ID"]
TABLE = "My Table"  # or table ID

headers = {"Authorization": f"Bearer {PAT}"}
url = f"https://api.airtable.com/v0/{BASE_ID}/{TABLE}"

all_records = []
params = {}

while True:
    resp = requests.get(url, headers=headers, params=params)
    resp.raise_for_status()
    data = resp.json()
    all_records.extend(data["records"])
    if "offset" not in data:
        break
    params["offset"] = data["offset"]

print(f"Fetched {len(all_records)} records")
for r in all_records:
    print(r["id"], r["fields"])
```

### Filter records

Use `filterByFormula` with Airtable formula syntax:

```python
import urllib.parse

# Find active records where count > 5
formula = 'AND({Status}="Active", {Count}>5)'
params = {"filterByFormula": formula}

resp = requests.get(url, headers=headers, params=params)
```

Common filter patterns:
```
{FieldName}="value"              # exact match
FIND("search", {Field}) > 0     # contains
NOT({Field})                     # field is empty/false
{Date} >= TODAY()                # date comparison
OR({Status}="A", {Status}="B")  # multiple conditions
```

### Sort records

```python
params = {
    "sort[0][field]": "Name",
    "sort[0][direction]": "asc",
    "sort[1][field]": "CreatedTime",
    "sort[1][direction]": "desc"
}
```

### Get a specific record

```python
record_id = "recXXXXXXXXXXXXXX"
resp = requests.get(f"{url}/{record_id}", headers=headers)
record = resp.json()
print(record["fields"])
```

### Use a saved view

```python
params = {"view": "My View Name"}  # applies view's filter + sort
```

---

## Writing Records

### Create records (up to 10 at a time)

```python
records_to_create = [
    {"fields": {"Name": "Alice", "Status": "Active", "Score": 42}},
    {"fields": {"Name": "Bob", "Status": "Pending", "Score": 17}},
]

resp = requests.post(
    url,
    headers={**headers, "Content-Type": "application/json"},
    json={"records": records_to_create, "typecast": True}
)
resp.raise_for_status()
created = resp.json()["records"]
print("Created IDs:", [r["id"] for r in created])
```

**`typecast: True`** — lets Airtable coerce types automatically (e.g., string "5" → number, creating new select options). Recommended unless you need strict validation.

### Create many records (batch helper)

```python
def create_records_batch(url, headers, records, batch_size=10):
    """Create records in batches of 10 (API limit)."""
    created = []
    for i in range(0, len(records), batch_size):
        batch = records[i:i+batch_size]
        resp = requests.post(
            url,
            headers={**headers, "Content-Type": "application/json"},
            json={"records": batch, "typecast": True}
        )
        resp.raise_for_status()
        created.extend(resp.json()["records"])
    return created
```

### Update records — PATCH (partial, recommended)

Only the fields you provide are changed. Unmentioned fields stay as-is.

```python
# Single record
record_id = "recXXXXXXXXXXXXXX"
resp = requests.patch(
    f"{url}/{record_id}",
    headers={**headers, "Content-Type": "application/json"},
    json={"fields": {"Status": "Inactive"}}
)

# Bulk update (up to 10)
resp = requests.patch(
    url,
    headers={**headers, "Content-Type": "application/json"},
    json={
        "records": [
            {"id": "recXXXXXXXXXXXXXX", "fields": {"Status": "Done"}},
            {"id": "recYYYYYYYYYYYYYY", "fields": {"Status": "Done"}},
        ],
        "typecast": True
    }
)
```

### Update records — PUT (full replace, destructive)

Replaces the entire record. Fields not in the body are **cleared**. Use PATCH unless you explicitly want to wipe fields.

### Upsert (create or update based on a match field)

```python
resp = requests.patch(
    url,
    headers={**headers, "Content-Type": "application/json"},
    json={
        "records": [
            {"fields": {"Email": "alice@example.com", "Status": "Active"}},
        ],
        "fieldsToMergeOn": ["Email"],  # match on this field
        "typecast": True
    }
)
# If a record with that Email exists → update it
# If not → create a new one
```

### Delete records (up to 10 at a time)

```python
# Single
resp = requests.delete(f"{url}/{record_id}", headers=headers)

# Bulk (pass as query params)
import urllib.parse
ids = ["recAAAA", "recBBBB", "recCCCC"]
query = "&".join(f"records[]={id}" for id in ids)
resp = requests.delete(f"{url}?{query}", headers=headers)
```

---

## Rate Limits & Error Handling

**Limits:** 5 requests/second per base. On limit hit, Airtable returns `429`.

Always include retry logic:

```python
import time

def airtable_request(method, url, headers, **kwargs):
    """Make an Airtable API request with automatic rate limit retry."""
    for attempt in range(3):
        resp = requests.request(method, url, headers=headers, **kwargs)
        if resp.status_code == 429:
            print(f"Rate limited, waiting 30 seconds...")
            time.sleep(30)
            continue
        resp.raise_for_status()
        return resp
    raise Exception("Failed after 3 attempts due to rate limiting")
```

**Common errors:**
- `401` — bad/missing token, or token lacks required scope
- `403` — token doesn't have access to this base
- `404` — base ID or table name is wrong (check spelling, case)
- `422` — invalid field value or formula syntax error
- `429` — rate limited, wait 30 seconds

---

## Field Types — Quick Reference

See `references/field-types.md` for the complete field type guide. Key points:

| Field type | Write value as |
|---|---|
| Text, email, URL, phone | `"string"` |
| Number, currency, rating | `42` (number) |
| Checkbox | `true` or `false` |
| Date | `"2024-01-15"` (ISO 8601) |
| Date+time | `"2024-01-15T10:30:00.000Z"` |
| Single select | `"Option Name"` |
| Multi-select | `["Option A", "Option B"]` |
| Linked records | `["recXXXX", "recYYYY"]` (record IDs) |
| Attachments | `[{"url": "https://..."}]` (public URL) |
| Formula, rollup, lookup | **Read-only** — cannot write |

**With `typecast: True`**, you can write select option names that don't exist yet and they'll be created automatically. Very useful.

---

## Node.js / fetch alternative

```javascript
const PAT = process.env.AIRTABLE_PAT;
const BASE_ID = process.env.AIRTABLE_BASE_ID;
const TABLE = encodeURIComponent("My Table");

const headers = {
  "Authorization": `Bearer ${PAT}`,
  "Content-Type": "application/json"
};

// Read records
const resp = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${TABLE}`, { headers });
const { records, offset } = await resp.json();

// Create a record
await fetch(`https://api.airtable.com/v0/${BASE_ID}/${TABLE}`, {
  method: "POST",
  headers,
  body: JSON.stringify({
    records: [{ fields: { Name: "Test", Status: "Active" } }],
    typecast: true
  })
});
```

---

## Workflow Tips

1. **Always fetch the schema first** if the user doesn't know the field names — field names are case-sensitive and a typo gives a silent 422.
2. **Use `typecast: True`** when writing — saves headaches with type coercion and lets you create new select options on the fly.
3. **PATCH over PUT** — almost always what you want for updates; PUT can wipe data accidentally.
4. **Upsert pattern** is great for syncing external data into Airtable without creating duplicates.
5. **URL-encode table names** with spaces — Python `requests` does this automatically; `curl` users should quote or encode manually.
6. **Attachment URLs** from reads expire after 2 hours — don't store them; re-fetch when needed.
