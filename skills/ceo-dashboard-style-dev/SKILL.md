---
name: ceo-dashboard-style-dev
description: >
  Apply the CEO Dashboard's exact visual UI style to whatever web app, dashboard, admin panel, internal tool, or
  data-view is being built — its dark emerald glassmorphic theme, Inter + Poppins type, glass KPI cards, sparklines,
  collapsible sidebar app-shell, 12-column grid, ambient glow background, framer-motion modals, and shadcn-style
  tokens. Use this whenever Andreas wants something to look like the CEO Dashboard, "my dashboard", "the CEO dashboard",
  "my internal dashboard", or "the dark glass dashboard look". Trigger on /ceo-dashboard-style, "make it look like my
  dashboard", "style this like the CEO dashboard", "same look as my dashboard", "build a dashboard like mine", or any
  time he's building an internal tool / analytics view / admin UI and wants that dark emerald glass aesthetic. Do NOT
  use this for the marketing-website look — that has its own skill (skyt-website-style).
---

# CEO Dashboard — Visual Style

This skill makes anything you build look like Andreas's CEO Dashboard: a dark, emerald, glassmorphic analytics app.
It carries the full design system inline (so you can apply it even with no codebase access) **and** points at the live
source so you can confirm nothing has drifted.

## The source of truth

The live dashboard lives at:

```
~/path/to/your/projects/ceo-dashboard
```

The live app is in `src/` (Next.js 16 App Router, Tailwind v4). Ignore `new-ui/` — that's a separate Vite redesign,
not the production look. Before applying the style on anything substantial, glance at these to confirm the tokens
below are current — the codebase always wins over this doc:

- `src/app/globals.css` — the entire design system: `@theme` token map, HSL CSS vars, `.glass-card`, `.kpi-value/.kpi-label/.section-title`, `.dashboard-*` layout, `.live-dot`, scrollbars
- `src/lib/utils.ts` — `cn()` (clsx + tailwind-merge), `formatNumber/formatCurrency/formatPercentage`, `getTrendColor`
- `src/components/cards/KPICard.tsx` — the signature glass KPI card with sparkline + framer-motion drill-down modal
- `src/components/layout/Sidebar.tsx` + `LayoutShell.tsx` — collapsible sidebar app-shell + page padding
- `src/components/SectionHeader.tsx` — section titles in the grid

If you find a meaningful mismatch between the live code and this doc, trust the code and mention it.

## The feel (read this first)

Dark, precise, high-tech command center. Near-black emerald-tinted canvas with soft ambient emerald glows bleeding in
from the corners. Content lives in **glass cards** — subtle translucent surfaces with emerald-tinted borders that lift
and glow emerald on hover. Numbers are the hero: big, bold, **tabular** (so digits line up), with tiny uppercase
labels above them and a colored trend arrow below. Body type is **Inter** with tabular figures; headings are
**Poppins**. Emerald (`hsl(160 84% 39%)`) is the single accent — used for active state, sparklines, trends-up, and
glows. Layout is an app shell: a collapsible icon sidebar on the left, a 12-column grid of cards on the right. Motion
is crisp and physical — cards lift, modals scale in via framer-motion, a live dot pulses.

This is a *tool*, not a landing page: dense, data-first, calm, no marketing flourish.

## Design tokens (HSL — Tailwind v4 `@theme`)

The dashboard uses HSL CSS variables wired into Tailwind v4 via `@theme inline`. Core palette:

```css
:root {
  --background: 160 10% 3.5%;     /* near-black, faint green tint */
  --foreground: 0 10% 80%;        /* soft off-white body text */

  --card: 160 5% 6%;              /* glass surface */
  --card-foreground: 0 50% 95%;
  --card-border: 160 50% 15%;     /* emerald-tinted hairline border */
  --card-hover: 160 70% 2%;       /* darkens on hover */

  --primary: 159 100% 45%;        /* bright emerald — the accent */
  --primary-foreground: 0 0% 2%;  /* near-black text on emerald */
  --accent: 160 84% 39%;          /* emerald — sparklines, rings, glows */
  --muted: 160 4% 14%;
  --muted-foreground: 160 0% 50%; /* labels, secondary text */
  --destructive: 0 62% 50%;
  --border: 100 4% 16%;
  --ring: 160 84% 39%;
  --radius: 0.6rem;

  /* sidebar */
  --sidebar-background: 160 10% 4%;
  --sidebar-foreground: 160 1% 60%;
  --sidebar-primary: 160 84% 39%;
  --sidebar-accent: 160 5% 10%;       /* active/hover row */
  --sidebar-border: 160 10% 20%;
}
```

Usage rules:
- **Dark only.** No light mode. Background is the near-black emerald; surfaces are `--card`.
- **Emerald is the only accent.** Use `text-primary` / the accent emerald for active nav, sparklines, positive trends, glows, the logo. Don't introduce a second brand hue.
- **Text hierarchy:** `text-foreground` for values/headings, `text-muted-foreground` for labels and secondary lines. Subtle dividers use `border-white/5` or `border-white/[0.04]`.
- **Trend / status colors:** up = `text-primary` (or `text-emerald-400`); down = `text-red-400` / `text-rose-400`; neutral = `text-muted-foreground`. Status badge pills: green `bg-emerald-500/10 text-emerald-400`, red `bg-rose-500/10 text-rose-400`, amber `bg-amber-500/10 text-amber-400`, neutral `bg-white/5 text-muted-foreground`.

## Typography

- **Inter** for everything by default, loaded with weights 300–800, with `font-feature-settings: 'tnum' on, 'lnum' on` so numbers are tabular and line up in columns — this is important for a data dashboard.
- **Poppins** (500–700) for all headings (`h1–h6`) and `.section-title`, via `--font-display`.
- KPI value: `.kpi-value` = 2.5rem / 700 / tight tracking / tabular. KPI label: `.kpi-label` = 0.6875rem / uppercase / wide tracking / muted. Section title: `.section-title` = 1.125rem / 600 / Poppins.

## Setup — drop-in foundation

For any new app, lay the foundation first so everything inherits the theme:

1. Copy the **entire `globals.css`** from `references/design-system.md` (the `@theme` map, the token `:root`, the ambient-glow `body`, the `.glass-card` / `.kpi-*` / `.section-title` / `.dashboard-*` / `.live-dot` / scrollbar rules). It's a near-complete design system in one file.
2. Add `cn()` and the formatters to `lib/utils.ts` (copy from the reference). Install `clsx` + `tailwind-merge`.
3. Load Inter + Poppins (the Google Fonts `@import` is at the top of `globals.css`).
4. Stack uses Tailwind **v4**, `lucide-react` for icons, `framer-motion` for modals/transitions, `recharts` only if you need full charts (sparklines are hand-rolled SVG — see reference).

Read `references/design-system.md` whenever you're actually building — it has the full `globals.css`, the glass-card and KPI recipes, the sidebar app-shell, the sparkline SVG, the framer-motion drill-down modal, and badges. Don't reconstruct these from memory; use the recipes.

## Signature components (quick reference)

**Glass card** — every surface:
```jsx
<div className="glass-card p-4 flex flex-col justify-between span-3">…</div>
```
`.glass-card` = `--card` bg, 1px `--card-border`, `var(--radius)`, backdrop-blur; on hover it lifts `translateY(-10px)` and casts an emerald glow `0 10px 30px -5px hsl(--primary / 0.5)`.

**KPI card** — the hero pattern: tiny uppercase label, big tabular value, trend arrow (lucide `TrendingUp/Down/Minus`), optional emerald sparkline; click to open a framer-motion modal with an expanded sparkline + drill-down rows. Full component in the reference.

**Section header** — `<h2 className="section-title">` in a `span-12` row, optional muted subtitle.

**Sidebar app-shell** — collapsible (`w-[220px]` ↔ `w-[60px]`) `bg-sidebar` aside with grouped nav, tiny uppercase section labels, lucide icons, active row `bg-sidebar-accent text-primary`, a `Zap` logo. Page wrapped by `LayoutShell` with a sidebar grid + `.dashboard-outer`/`.dashboard-inner` padding.

**Live dot** — `.live-dot` pulsing emerald ring for "live"/real-time indicators.

## Layout conventions

- **App shell:** CSS grid `grid-cols-[220px_1fr]` (collapsed `grid-cols-[60px_1fr]`), sidebar sticky full-height, main column scrolls.
- **Page padding:** `.dashboard-outer` (responsive horizontal padding 1.5rem→7rem) wrapping `.dashboard-inner` (`max-width: 1440px`, centered).
- **Grid:** `.dashboard-grid` is 12 columns, `gap-4`. Place cards with `span-3` (quarter), `span-4` (third), `span-6` (half), `span-12` (full). They collapse responsively (3/4→6 at ≤1024px, everything→12 at ≤640px).
- Dense by default — small paddings (`p-4`), tight gaps, lots of cards per row.

## Motion vocabulary

- **Card hover:** lift `translateY(-10px)` + emerald glow (in `.glass-card`).
- **Modals:** framer-motion — backdrop `bg-black/60 backdrop-blur-sm` fades in; card scales from `0.96`/`y:12` to rest, `ease-out`. Use `AnimatePresence` for exit.
- **Live indicators:** `.live-dot` pulsing emerald ring (1s loop).
- **Transitions:** sidebar collapse + nav hovers are quick `transition-colors`/`transition-all duration-150–300`.

Keep motion crisp and short (150–300ms) — this is a responsive tool, not a drifting marketing page.

## How to apply it

1. If it's a fresh project, lay the foundation (copy `globals.css`, `cn()` + formatters, Inter/Poppins, Tailwind v4) from the reference first.
2. Build the app shell: collapsible sidebar + `LayoutShell` padding + 12-column grid.
3. Put every metric in a glass KPI card — tabular value, uppercase label, trend arrow, sparkline; make rich ones expandable into a framer-motion drill-down modal.
4. Keep it dark, dense, and emerald-accented; numbers tabular; one accent hue only.
5. When unsure of an exact value or a component you haven't seen, open the matching file in `ceo-dashboard/src` and match it.
