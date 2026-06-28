---
name: web-app-starter-dev
description: Scaffold the foundation of a NEW real production web app the scalable way — config-driven, design-token-based, component-first, multi-tenant-ready. Use whenever Andreas starts a fresh web app and wants it built "the right way from line one": "start a new web app", "scaffold a new build", "new project", "set up a new app", "build me the foundation", "the scalable way", "the smart way". This is the GREENFIELD foundation skill — it lays down folder structure, design tokens, reusable UI primitives, a typed tenant/config layer, and a data abstraction (Supabase by default) so nothing is hardcoded and everything is reusable. It is NOT a throwaway sales demo (use skyt-demo-builder), NOT cloning an existing site (use website-cloner), and NOT restyling to a known brand (use the *-style skills). Trigger this even when Andreas just names an app idea and says "let's build it" without saying the word "scaffold".
---

# Web App Starter

This skill **starts a new real web app the way a senior software engineer would** — so that three months in, Andreas is *glad* he built it this way instead of fighting a mess. The whole job is the **foundation**: a clean, config-driven, token-based, component-first scaffold where almost nothing is hardcoded and everything is reusable. Feature work comes after (via `/hephaestus`); this skill makes that feature work fast, uniform, and scalable.

The mantra: **hardcode as little as possible, build reusable components, one source of truth for everything.**

## Where this fits (don't overlap the other skills)

- **`skyt-demo-builder`** — fake, frontend-only, throwaway sales demo. No backend on purpose. → not this.
- **`website-cloner`** — rebuild an existing site from its URL. → not this.
- **`skyt-website-style` / `ceo-dashboard-style`** — restyle an app to a known SKYT brand. → not this (this skill *uses* them as an optional token source).
- **`web-app-starter`** (this) — the real, production, greenfield foundation. The thing that becomes a client app or an internal tool that lives for years.

Per the Tool Selection Framework: this is a **Claude Skill** (attended + judgment) that produces a **Next.js web app** (the Hetzner orthogonal layer). It builds the foundation; `/hetzner` deploys it (ASK FIRST — never auto-deploy).

## The rules (non-negotiable)

1. **Config over hardcode.** Zero tenant-specific values in components — no literal company names, logos, emails, brand colors, or copy in JSX. Everything tenant-specific flows from one typed `config/tenant.config.ts`. If you typed a brand string into a component, you did it wrong.
2. **One design-token source of truth.** All color, spacing, radius, typography, shadow, z-index, and **motion/animation** values live as CSS variables in `styles/tokens.css`, and Tailwind's theme maps to those vars. No raw hex, no raw px, no magic durations in components. Change a token once → the whole app updates uniformly.
3. **Build from reusable primitives.** UI is composed from a small `components/ui/` library (Button, Card, Input, Modal, Table, Badge, …) built on the tokens. Features compose primitives. Nobody hand-styles a one-off div when a primitive exists — if a pattern repeats twice, it becomes a component.
4. **Config-driven always; multi-tenant-ready.** Single-tenant is the default, but the architecture is tenant-ready from day one: brand, copy, and feature flags come from config, and turning on a second tenant (runtime resolver + theming) is an opt-in switch, not a rewrite. See `references/multitenancy.md`.
5. **Data behind an abstraction.** UI never talks to the backend directly. A typed data interface in `lib/data/` has a mock impl and a real (Supabase) impl. UI imports the interface, so you can build UI-first on mocks and swap to Supabase without touching a component — and reuse ~80% of a demo-builder frontend.
6. **Typed, aliased, linted, English identifiers from line one.** TypeScript strict, path aliases (`@/`), ESLint + Prettier configured before the first feature. All code/keys/identifiers in English (per the custom-fields-English rule); user-facing copy goes through the `content/` layer so Danish/English is just a tenant/locale setting.

## Stack (the default — swap only with a stated reason)

- **Next.js** (App Router) + **React** + **TypeScript** (strict).
- **Tailwind CSS**, themed entirely off `tokens.css` CSS variables.
- **shadcn-style primitive layer** in `components/ui/` (own the components; don't depend on a heavy UI kit).
- **Supabase** (Postgres + Auth + Row-Level Security keyed on `tenant_id`) behind the `lib/data/` abstraction. Provision via the Supabase MCP when ready; until then the mock impl backs the UI.
- **lucide-react** icons, **Recharts** for charts (congruent with the rest of SKYT's apps).

Defer to **`/frontend-design`** for taste and the quality floor — don't re-derive its principles here. For SKYT-internal tools, seed the initial brand tokens from `skyt-website-style` or `ceo-dashboard-style`; for client apps, the brand comes from that client's tenant config.

## The foundation it lays down

```
config/
  tenant.config.ts      ← THE placeholder layer: company_name, brand ref, contact, locale, feature flags
  env.ts                ← typed, validated environment variables (never read process.env raw in app code)
styles/
  tokens.css            ← single source of truth: color · space · radius · type · shadow · motion · z
components/
  ui/                   ← reusable primitives (Button, Card, Input, Modal, Table, Badge, …)
  layout/               ← AppShell, Sidebar, Topbar — composed from ui/
content/
  en.ts / da.ts         ← all user-facing copy (i18n-ready, per-tenant/locale)
lib/
  data/
    types.ts            ← the typed data interface (what the UI depends on)
    mock.ts             ← in-memory impl for UI-first development
    supabase.ts         ← real impl (wired when the backend exists)
    index.ts            ← selects impl via env; UI imports ONLY from here
  tenant.ts             ← tenant resolution + runtime CSS-variable theme injection
  supabase/             ← client + server helpers, generated DB types
app/                    ← routes, composed from layout/ + ui/ + content/ + data/
```

Every brand string, color, copy line, and data call has exactly one home. That is the whole point.

## Design tokens (rule #2 in practice)

`styles/tokens.css` is the law. It layers **primitives → semantic → brand**:

- **Brand vars** (`--brand-500`, `--brand-foreground`, …) are the tenant-overridable layer — set at runtime per tenant (see multitenancy).
- **Semantic vars** (`--bg`, `--surface`, `--text`, `--border`, `--positive`, …) map onto brand/neutral primitives.
- **Scale vars** for spacing (8px base), radius, font sizes/weights, shadows, z-index, and **motion** (`--duration-base`, `--ease-standard`).

Tailwind's config consumes these vars so utilities resolve to tokens (`bg-surface`, `text-muted`, `rounded-card`, `duration-base`). Components use the utilities; they never see a hex or a px. Dark mode is a `[data-theme="dark"]` token override, not a parallel set of classes. Start from `references/tokens.css`.

## Component conventions (rule #3 in practice)

- A `components/ui/` primitive owns: its variants (via a `variant`/`size` prop), its token-based styling, its focus/disabled/loading states, and its types. One file, fully self-contained.
- Features import primitives; they don't restyle them. Need a new look? Add a variant to the primitive, don't fork it.
- If you write the same className stack twice, extract a primitive or a layout component.
- Copy comes from `content/`, data comes from `lib/data/`, brand comes from `config/tenant.config.ts`. A component reads from those — it never embeds them.

## Data layer + Supabase (rule #5 in practice)

1. Define `lib/data/types.ts` first — the interface the UI needs, in domain terms (not DB terms).
2. Build `mock.ts` so the whole UI is clickable before any backend exists (reuse a demo-builder mock module if porting one).
3. When the backend is real: provision Supabase via the MCP, generate DB types, implement `supabase.ts` against the same interface, and flip `index.ts` via env. **No component changes.**
4. **RLS from the start** — every tenant-scoped table carries `tenant_id`; policies enforce isolation even while single-tenant, so multi-tenant is a config flip, not a security retrofit.

## Build workflow

1. **Frame it.** Confirm app name, what it does, single- vs multi-tenant intent (default single, tenant-ready), and whether the brand is a SKYT internal look or a client's. Ask only what you can't infer — don't re-ask anything in memory.
2. **Locate it.** Scaffold under `~/Desktop/SKYT SYSTEMS/Code Projects/<app-name>` (per the code-projects-location memory), unless Andreas says otherwise.
3. **Scaffold fresh.** `create-next-app` (TS, App Router, Tailwind, ESLint), then lay down the foundation tree above. Read package names before installing (supply-chain rule).
4. **Tokens first.** Write `styles/tokens.css` (seed brand from the relevant `*-style` skill or the client's brand) and wire `tailwind.config.ts` to it.
5. **Config layer.** Write `config/tenant.config.ts` (company_name placeholder, brand, contact, locale, feature flags) and `config/env.ts` (typed env).
6. **Primitives.** Build the `components/ui/` set the app actually needs, plus `layout/` (AppShell/Sidebar/Topbar) — all token-based.
7. **Content + data.** Stub `content/en.ts` (and `da.ts` if the tenant is Danish) and `lib/data/` (types + mock now, supabase later).
8. **Wire one real screen** end-to-end (config → content → data → primitives) as the template the rest of the app follows.
9. **Verify locally** with the preview tools — server boots, no console errors, responsive, focus rings, reduced-motion. Run the Day-One checklist (`references/checklist.md`).
10. **Leave a README** with run commands and the "where things live" map. Deploy via `/hetzner` only when Andreas says so (ASK FIRST).

## Harvest into a boilerplate (the long game)

We scaffold **fresh** for now, but each build sharpens the recipe. Once the foundation has stabilized across a couple of apps, **freeze it into a `skyt-starter` boilerplate repo** that future builds clone + rename — so every lesson compounds into one template instead of being re-derived. Until then: keep the structure identical across apps so the eventual harvest is a copy-paste, not an archaeology project. When Andreas signals "this pattern is solid," propose cutting the starter repo.

## What NOT to do

- Don't hardcode a company name, color, email, or copy line into a component — it goes in config/tokens/content.
- Don't put raw hex or px in components — only token-backed Tailwind utilities.
- Don't hand-style one-off divs when a primitive exists (or should). Repetition → component.
- Don't let the UI import Supabase (or any backend) directly — always through `lib/data/`.
- Don't bolt multi-tenancy on later as a rewrite — keep it config-driven and tenant-ready from day one (even while single-tenant).
- Don't skip strict types, path aliases, lint, or RLS to "move faster" — that debt is exactly what this skill exists to prevent.
- Don't deploy to Hetzner without asking (production gate).
- Don't reinvent `/frontend-design`'s principles here — defer to it.

See `references/structure.md` (folder + naming conventions), `references/tokens.css` (starter token set + Tailwind mapping), `references/multitenancy.md` (config layer, tenant resolution, runtime theming), and `references/checklist.md` (Day-One Definition of Done).
