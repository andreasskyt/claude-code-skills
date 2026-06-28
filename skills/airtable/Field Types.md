# Airtable Field Types — Complete Reference

## Writable Field Types

### Text Fields
| Type | API name | Write format |
|---|---|---|
| Single line text | `singleLineText` | `"string"` |
| Long text | `multilineText` | `"string"` |
| Rich text | `richText` | `"string"` (Markdown) |
| Email | `email` | `"user@example.com"` |
| URL | `url` | `"https://..."` |
| Phone number | `phoneNumber` | `"+1-555-0100"` |

### Numeric Fields
| Type | API name | Write format |
|---|---|---|
| Number | `number` | `42` or `3.14` |
| Currency | `currency` | `99.99` (raw number, not string) |
| Percent | `percent` | `0.75` = 75% |
| Rating | `rating` | `3` (integer, 1–max) |
| Duration | `duration` | seconds as number |

### Choice Fields
| Type | API name | Write format |
|---|---|---|
| Single select | `singleSelect` | `"Option Name"` |
| Multiple select | `multipleSelects` | `["Option A", "Option B"]` |

With `typecast: true`, you can write option names that don't exist yet and they'll be created. Without typecast, writing an unknown option name gives a 422 error.

### Date & Time Fields
| Type | API name | Write format |
|---|---|---|
| Date | `date` | `"2024-01-15"` |
| Date and time | `dateTime` | `"2024-01-15T10:30:00.000Z"` |

Always use ISO 8601 format. For dateTime, include timezone offset or use `Z` for UTC.

When reading date fields as strings (with `cellFormat=string`), pass `timeZone` and `userLocale` query params for correct formatting.

### Boolean
| Type | API name | Write format |
|---|---|---|
| Checkbox | `checkbox` | `true` or `false` (omitted = false) |

### Relationship Fields
| Type | API name | Write format |
|---|---|---|
| Linked record (single) | `multipleRecordLinks` | `["recXXXXXXXXXXXXXX"]` |
| Linked record (multiple) | `multipleRecordLinks` | `["recAAAA", "recBBBB"]` |

Always an array of record IDs even for a "single" linked record field. Record IDs start with `rec`.

### Attachment Fields
```json
// Write: array of objects with public URL
[
  {"url": "https://example.com/file.pdf", "filename": "report.pdf"},
  {"url": "https://example.com/photo.jpg"}
]
```
```json
// Read: includes id, size, type, thumbnails, expiring URLs
[
  {
    "id": "attXXXXXXXXXXXXXX",
    "url": "https://...",           // expires 2 hours after fetch
    "filename": "report.pdf",
    "size": 204800,
    "type": "application/pdf",
    "thumbnails": { ... }           // images only
  }
]
```
**Important:** When PATCHing attachments, include all existing attachment IDs you want to keep or they'll be removed. Use PUT to fully replace.

### Collaborator Fields
```json
// Write: by ID or email
{"id": "usrXXXXXXXXXXXXXX"}
// or
{"email": "user@example.com"}

// Read:
{"id": "usrXXXXXXXXXXXXXX", "email": "user@example.com", "name": "Jane Smith"}
```

### Other Writable
| Type | API name | Write format |
|---|---|---|
| Barcode | `barcode` | `{"text": "1234567890"}` |

---

## Read-Only (Computed) Fields

These fields **cannot be written via the API**. Attempting to write them gives a 422 error.

| Type | API name | Notes |
|---|---|---|
| Formula | `formula` | Result type varies: string, number, boolean, or array |
| Rollup | `rollup` | Aggregate from linked records |
| Lookup | `multipleLookupValues` | Array of values from linked table |
| Count | `count` | Count of linked records |
| Auto number | `autoNumber` | Auto-incrementing integer |
| Created time | `createdTime` | ISO timestamp |
| Last modified time | `lastModifiedTime` | ISO timestamp |
| Created by | `createdBy` | User object |
| Last modified by | `lastModifiedBy` | User object |
| Button | `button` | `{"label": "...", "url": "..."}` |
| External sync source | `externalSyncSource` | Read-only |
| AI text | `aiText` | `{"state": "generated", "value": "...", "isStale": false}` |

---

## Getting Field Types from the Schema

```python
resp = requests.get(
    f"https://api.airtable.com/v0/meta/bases/{BASE_ID}/tables",
    headers={"Authorization": f"Bearer {PAT}"}
)
tables = resp.json()["tables"]
for table in tables:
    print(f"\nTable: {table['name']} ({table['id']})")
    for field in table["fields"]:
        print(f"  {field['name']}: {field['type']}")
        if "options" in field:
            # Single/multi select options, number precision, etc.
            print(f"    options: {field['options']}")
```

---

## typecast Behavior

With `"typecast": true` in create/update requests:

| Situation | Without typecast | With typecast |
|---|---|---|
| Write `"5"` to number field | 422 error | Coerced to `5` |
| Write unknown select option | 422 error | Option created |
| Write `"true"` to checkbox | 422 error | Coerced to `true` |

Always use `typecast: true` unless you need strict validation.
