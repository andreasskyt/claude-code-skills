# Folder structure & naming conventions

The point of a fixed structure: **every kind of thing has exactly one home**, so a feature is always assembled the same way — config + content + data + primitives — and the next app looks like the last one (which is what makes the eventual `skyt-starter` harvest trivial).

## Tree

```
<app-name>/
├─ app/                      # Next.js App Router: routes only, thin
│  ├─ (marketing)/           # route groups by area when it grows
│  ├─ (app)/                 # the authed product
│  ├─ layout.tsx             # wraps children in ThemeProvider + AppShell
│  └─ globals.css            # imports styles/tokens.css; almost nothing else
├─ config/
│  ├─ tenant.config.ts       # company_name, brand, contact, locale, featureFlags
│  └─ env.ts                 # typed + validated env (zod). App never reads process.env raw.
├─ styles/
│  └─ tokens.css             # the single source of truth (see references/tokens.css)
├─ content/
│  ├─ en.ts                  # all user-facing copy, keyed
│  └─ da.ts                  # Danish copy (when a tenant is Danish)
├─ components/
│  ├─ ui/                    # primitives: Button, Card, Input, Modal, Table, Badge…
│  └─ layout/                # AppShell, Sidebar, Topbar, PageHeader — composed from ui/
├─ lib/
│  ├─ data/
│  │  ├─ types.ts            # the typed data interface (domain terms)
│  │  ├─ mock.ts             # in-memory impl
│  │  ├─ supabase.ts         # real impl
│  │  └─ index.ts            # picks impl via env; UI imports ONLY this
│  ├─ supabase/
│  │  ├─ client.ts           # browser client
│  │  ├─ server.ts           # server client (RSC / actions)
│  │  └─ database.types.ts   # generated from the schema
│  ├─ tenant.ts              # resolve tenant + inject brand CSS vars at runtime
│  └─ utils.ts               # cn(), formatters — pure helpers only
└─ README.md                 # run commands + "where things live" map
```

## Naming

- **Components:** `PascalCase` files and exports (`Button.tsx`, `KpiCard.tsx`).
- **Everything else (lib/config/content):** `camelCase` files (`tenant.config.ts`, `formatCurrency.ts`).
- **Types/interfaces:** `PascalCase`, no `I` prefix. Domain nouns (`Lead`, `Tenant`, `Invoice`).
- **All identifiers, keys, DB columns, env vars: English.** (Per the custom-fields-English rule — user-facing strings can be Danish via `content/`, but never the code.)
- **No abbreviations that aren't industry-standard.** `tenant`, not `tnt`.

## Import rules (enforced by aliases + review)

- `@/` path alias to project root. No `../../../` chains.
- **UI → data:** only via `@/lib/data` (never `@/lib/supabase` from a component).
- **UI → copy:** only via `@/content`.
- **UI → brand:** only via `@/config/tenant.config`.
- **UI → tokens:** only via Tailwind utilities (which resolve to `tokens.css`). Never inline styles with hex/px.

## The "assemble a feature" recipe

Every screen is built the same way, top to bottom:

1. **Data** — add the shape + method to `lib/data/types.ts`; implement in `mock.ts` (and later `supabase.ts`).
2. **Copy** — add the strings to `content/en.ts` (+ `da.ts`).
3. **UI** — compose the screen from `components/ui/` primitives inside a `layout/` shell.
4. **Wire** — read brand from `tenant.config`, copy from `content`, data from `lib/data`. Nothing literal.

If a step tempts you to hardcode, that value belongs in config/content/tokens/data instead.
