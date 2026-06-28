# Day-One Definition of Done

Run this before declaring the foundation ready. It's the gate that keeps "the scalable way" from quietly eroding on day two. Every item is pass/fail — no "mostly."

## No-hardcode audit (the whole reason this skill exists)

- [ ] Grep the components for the company name, any real email, and any hex color. **Zero hits** outside `config/`, `content/`, and `styles/tokens.css`.
- [ ] No raw `px` or `#hex` in component className/style — only token-backed Tailwind utilities (`bg-surface`, `rounded-lg`, `duration-base`).
- [ ] No user-facing string literal in JSX — all copy comes from `content/`.
- [ ] No `process.env.X` read in app code — only via typed `config/env.ts`.
- [ ] No component imports `@/lib/supabase` directly — data only via `@/lib/data`.

## Tokens & theming

- [ ] `styles/tokens.css` defines color, spacing, radius, type, shadow, motion, z-index.
- [ ] `tailwind.config.ts` maps utilities to those vars (no values duplicated in the config).
- [ ] Changing one `--brand-500` reskins the whole app (spot-check 2–3 screens).
- [ ] Dark mode works via `[data-theme="dark"]` token override (if in scope).

## Components

- [ ] A `components/ui/` primitive set exists; screens are composed from it, not from one-off divs.
- [ ] Each primitive owns its variants, focus, disabled, and loading states.
- [ ] No className stack is duplicated across two+ files (extract a primitive/layout instead).

## Config & multi-tenancy seams

- [ ] `config/tenant.config.ts` holds company_name, brand, contact, locale, feature flags — and is the only source of those.
- [ ] At least one feature is actually gated by `tenant.features.*`.
- [ ] Brand colors inject as CSS vars at the root (runtime theming proven, even single-tenant).
- [ ] Tenant-scoped tables carry `tenant_id` with RLS enabled (even while single-tenant).

## Quality floor (defer to /frontend-design)

- [ ] Responsive to mobile — no horizontal scroll, no broken layout at 375px.
- [ ] Visible keyboard focus rings on all interactive elements.
- [ ] `prefers-reduced-motion` respected (tokens zero out durations).
- [ ] Empty / loading / error states written in-voice, not blank.
- [ ] Sentence case, active-voice button labels.

## Engineering hygiene

- [ ] TypeScript strict on; `npm run build` (or `tsc --noEmit`) passes with no errors.
- [ ] ESLint + Prettier configured and clean.
- [ ] `@/` path alias works; no `../../../` imports.
- [ ] Dev server boots clean — no console errors/warnings (verify with the preview tools).
- [ ] README documents run commands and the "where things live" map.

## Before you stop

- [ ] One screen is wired end-to-end (config → content → data → primitives) as the template the rest follows.
- [ ] Nothing is deployed to Hetzner without Andreas saying yes (production gate).
