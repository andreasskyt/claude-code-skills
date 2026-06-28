# CEO Dashboard — Design System Reference

Copy-paste foundation and component recipes extracted verbatim from the live dashboard at
`~/path/to/your/projects/ceo-dashboard/src`. When a value here disagrees with the codebase,
the codebase wins. Stack: Next.js 16 App Router, React 19, **Tailwind v4**, shadcn-style (`cn` = clsx + tailwind-merge),
`lucide-react`, `framer-motion`, `recharts`.

## Contents
1. globals.css — the entire design system (token map + tokens + body glow + utilities)
2. lib/utils.ts — `cn()` and formatters
3. Glass card + KPI card (with sparkline + framer-motion drill-down modal)
4. Sidebar app-shell + LayoutShell
5. SectionHeader
6. Badges, trend colors, live dot

---

## 1. globals.css (full)

Tailwind v4 maps utility class names → HSL CSS vars through `@theme inline`. Copy this whole file as your global
stylesheet; it is a near-complete design system.

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Poppins:wght@500;600;700&display=swap');
@import "tailwindcss";

/* ─── Tailwind v4 Theme — maps utility class names to HSL CSS vars ──── */
@theme inline {
  --font-sans: "Inter", system-ui, sans-serif;
  --font-display: "Poppins", "Inter", sans-serif;

  --color-border: hsl(var(--border));
  --color-input: hsl(var(--input));
  --color-ring: hsl(var(--ring));
  --color-background: hsl(var(--background));
  --color-foreground: hsl(var(--foreground));

  --color-primary: hsl(var(--primary));
  --color-primary-foreground: hsl(var(--primary-foreground));
  --color-secondary: hsl(var(--secondary));
  --color-secondary-foreground: hsl(var(--secondary-foreground));
  --color-destructive: hsl(var(--destructive));
  --color-destructive-foreground: hsl(var(--destructive-foreground));
  --color-muted: hsl(var(--muted));
  --color-muted-foreground: hsl(var(--muted-foreground));
  --color-accent: hsl(var(--accent));
  --color-accent-foreground: hsl(var(--accent-foreground));
  --color-popover: hsl(var(--popover));
  --color-popover-foreground: hsl(var(--popover-foreground));
  --color-card: hsl(var(--card));
  --color-card-foreground: hsl(var(--card-foreground));

  --color-sidebar: hsl(var(--sidebar-background));
  --color-sidebar-foreground: hsl(var(--sidebar-foreground));
  --color-sidebar-primary: hsl(var(--sidebar-primary));
  --color-sidebar-primary-foreground: hsl(var(--sidebar-primary-foreground));
  --color-sidebar-accent: hsl(var(--sidebar-accent));
  --color-sidebar-accent-foreground: hsl(var(--sidebar-accent-foreground));
  --color-sidebar-border: hsl(var(--sidebar-border));
  --color-sidebar-ring: hsl(var(--sidebar-ring));

  --radius-lg: var(--radius);
  --radius-md: calc(var(--radius) - 2px);
  --radius-sm: calc(var(--radius) - 4px);
}

/* ─── Design Tokens ──────────────────────────────────────────────────── */
@layer base {
  :root {
    --background: 160 10% 3.5%;
    --foreground: 0 10% 80%;

    --card: 160 5% 6%;
    --card-foreground: 0 50% 95%;
    --card-border: 160 50% 15%;
    --card-hover: 160 70% 2%;

    --popover: 160 80% 7%;
    --popover-foreground: 0 0% 95%;

    --primary: 159 100% 45%;
    --primary-foreground: 0 0% 2%;

    --secondary: 160 10% 100%;
    --secondary-foreground: 0 100% 70%;

    --muted: 160 4% 14%;
    --muted-foreground: 160 0% 50%;

    --accent: 160 84% 39%;
    --accent-foreground: 0 0% 2%;

    --destructive: 0 62% 50%;
    --destructive-foreground: 0 0% 98%;

    --border: 100 4% 16%;
    --input: 160 4% 16%;
    --ring: 160 84% 39%;

    --radius: 0.6rem;

    --sidebar-background: 160 10% 4%;
    --sidebar-foreground: 160 1% 60%;
    --sidebar-primary: 160 84% 39%;
    --sidebar-primary-foreground: 160 1% 2%;
    --sidebar-accent: 160 5% 10%;
    --sidebar-accent-foreground: 0 100% 95%;
    --sidebar-border: 160 10% 20%;
    --sidebar-ring: 160 84% 39%;

    font-family: 'Inter', system-ui, sans-serif;
    font-feature-settings: 'tnum' on, 'lnum' on;
  }

  *, *::before, *::after {
    box-sizing: border-box;
    border-color: hsl(var(--border));
  }

  body {
    background-color: hsl(var(--background));
    color: hsl(var(--foreground));
    -webkit-font-smoothing: antialiased;
    /* Ambient glow — gives glassmorphism something to blur */
    background-image:
      radial-gradient(ellipse 10% 50% at 5% 0%, hsl(160, 84%, 39%) 0%, transparent 100%),
      radial-gradient(ellipse 100% 90% at 95% 100%, hsla(153, 70%, 45%, 0.543) 0%, transparent 100%);
    background-attachment: fixed;
    min-height: 100vh;
  }

  h1, h2, h3, h4, h5, h6 { font-family: 'Poppins', 'Inter', sans-serif; }
}

/* ─── Component Utility Classes ──────────────────────────────────────── */
@layer components {
  .kpi-value {
    font-size: 2.5rem; font-weight: 700; letter-spacing: -0.025em; line-height: 1;
    font-feature-settings: 'tnum' on, 'lnum' on; color: hsl(var(--foreground));
  }
  .kpi-label {
    font-size: 0.6875rem; font-weight: 400; text-transform: uppercase;
    letter-spacing: 0.09em; color: hsl(var(--muted-foreground));
  }
  .section-title {
    font-size: 1.125rem; font-weight: 600; font-family: 'Poppins', sans-serif;
    color: hsl(var(--foreground));
  }

  /* Glass card surface */
  .glass-card {
    background: hsl(var(--card));
    border: 1px solid hsl(var(--card-border));
    border-radius: var(--radius);
    backdrop-filter: blur(500px);
    transition: transform 300ms ease-out, box-shadow 200ms ease-out, background 200ms ease-out;
  }
  .glass-card:hover {
    transform: translateY(-10px);
    background: hsl(var(--card-hover));
    box-shadow: 0 10px 30px -5px hsl(var(--primary) / 0.5);
  }

  /* Page layout containers */
  .dashboard-outer { padding: 2rem 1.5rem; }
  @media (min-width: 768px)  { .dashboard-outer { padding: 2rem 3rem; } }
  @media (min-width: 1024px) { .dashboard-outer { padding: 2rem 5rem; } }
  @media (min-width: 1280px) { .dashboard-outer { padding: 2rem 6rem; } }
  @media (min-width: 1536px) { .dashboard-outer { padding: 2rem 7rem; } }

  .dashboard-inner { margin-left: auto; margin-right: auto; width: 100%; max-width: 1440px; }

  /* 12-column responsive grid */
  .dashboard-grid { display: grid; gap: 1rem; grid-template-columns: repeat(12, 1fr); }
  .span-3  { grid-column: span 3; }
  .span-4  { grid-column: span 4; }
  .span-6  { grid-column: span 6; }
  .span-12 { grid-column: span 12; }
}

@media (max-width: 1024px) { .span-3, .span-4 { grid-column: span 6; } .span-6 { grid-column: span 12; } }
@media (max-width: 640px)  { .span-3, .span-4, .span-6 { grid-column: span 12; } }

/* ─── Live dot pulse ─────────────────────────────────────────────────── */
@keyframes live-glow {
  0%, 100% { box-shadow: 0 0 0 0 hsl(160 84% 39% / 0.6), 0 0 5px 3px hsl(160 84% 39% / 0.1); }
  100%     { box-shadow: 0 0 0 4px hsl(160 84% 39% / 0), 0 0 8px 2px hsl(160 84% 39% / 0.50); }
}
.live-dot { animation: live-glow 1s ease-in-out infinite; }

/* ─── Scrollbar ──────────────────────────────────────────────────────── */
::-webkit-scrollbar { width: 4px; height: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: hsl(var(--border)); border-radius: 9999px; }
::-webkit-scrollbar-thumb:hover { background: hsl(var(--card-border)); }
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
```

---

## 2. lib/utils.ts

```ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toLocaleString();
}

export function formatCurrency(amount: number, currency = "DKK"): string {
  return new Intl.NumberFormat("da-DK", {
    style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPercentage(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export function getTrendColor(value: number): string {
  if (value > 0) return "text-emerald-400";
  if (value < 0) return "text-red-400";
  return "text-zinc-500";
}
```

---

## 3. Glass card + KPI card

### Minimal glass KPI card
```jsx
import { TrendingUp, TrendingDown, Minus, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";

<div className={cn("glass-card p-4 flex flex-col justify-between", "span-3", expandable && "cursor-pointer group")}>
  <div>
    <div className="flex items-start justify-between">
      <p className="kpi-label mb-3">{label}</p>
      {expandable && <Maximize2 className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-60 transition-opacity flex-shrink-0 mt-0.5" />}
    </div>
    <p className="kpi-value">{value}</p>
    {change && (
      <div className="flex items-center gap-1.5 mt-2">
        <TrendIcon className={cn("h-3.5 w-3.5", changeColor)} />
        <span className={cn("text-xs font-medium", changeColor)}>{change}</span>
      </div>
    )}
  </div>
  {/* optional <Sparkline data={...} /> at the bottom */}
</div>
```
Where `changeType` → `changeColor`: positive `text-primary`, negative `text-red-400`, neutral `text-muted-foreground`;
and `TrendIcon` = `TrendingUp / TrendingDown / Minus`. `span` prop maps to `span-3 | span-4 | span-6 | span-12`.

### Sparkline (hand-rolled SVG, emerald gradient fill)
```jsx
function Sparkline({ data, label, height = 48, className = "w-full h-12 mt-3" }) {
  const W = 400, H = height;
  const min = Math.min(...data), max = Math.max(...data), range = max - min || 1;
  const gradId = `sg-${label.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`;
  const pts = data.map((v, i) => ({ x: (i / (data.length - 1)) * W, y: H - ((v - min) / range) * (H * 0.85) }));
  const polyPts = pts.map((p) => `${p.x},${p.y}`).join(" ");
  const area = `0,${H} ${polyPts} ${W},${H}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="hsl(160 84% 39%)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="hsl(160 84% 39%)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gradId})`} />
      <polyline points={polyPts} fill="none" stroke="hsl(160 84% 39%)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
```
The live version adds an interactive hover crosshair + tooltip and a larger version inside the modal — see
`src/components/cards/KPICard.tsx` if you need that.

### Framer-motion drill-down modal
```jsx
import { motion, AnimatePresence } from "framer-motion";

<AnimatePresence>
  <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-6"
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
    <motion.div className={cn("relative z-10 w-full glass-card p-8", hasDrill ? "max-w-2xl" : "max-w-lg")}
      initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 12 }} transition={{ duration: 0.2, ease: "easeOut" }}>
      <p className="kpi-label mb-4">{label}</p>
      <p className="font-display text-5xl font-bold tracking-tight leading-none">{value}</p>
      {/* expanded interactive sparkline, detail lines (border-t border-white/5 pt-5), drill rows */}
    </motion.div>
  </motion.div>
</AnimatePresence>
```
Drill row: `flex items-start justify-between gap-4 py-2.5 border-b border-white/[0.04] last:border-0`, with a `w-24`
muted date, a truncating primary/secondary block, then a status badge + `tabular-nums` amount.

---

## 4. Sidebar app-shell + LayoutShell

### LayoutShell (sidebar grid + page padding)
```jsx
<div className={`grid min-h-screen bg-background transition-all duration-300 ${
  collapsed ? "grid-cols-[60px_1fr]" : "grid-cols-[220px_1fr]"}`}>
  <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
  <main className="min-w-0 overflow-x-hidden">
    <div className="dashboard-outer pt-6"><div className="dashboard-inner">{children}</div></div>
  </main>
</div>
```

### Sidebar (collapsible, grouped nav)
```jsx
import { Zap, LayoutDashboard /* …lucide icons… */ } from "lucide-react";

<aside className={cn(
  "shrink-0 sticky top-0 h-screen flex flex-col overflow-hidden",
  "bg-sidebar border-r border-sidebar-border transition-all duration-300",
  collapsed ? "w-[60px]" : "w-[220px]")}>

  {/* Logo */}
  <div className="flex items-center h-16 px-4 border-b border-sidebar-border">
    <Zap className="h-5 w-5 text-primary shrink-0" />
    {!collapsed && <span className="ml-3 font-display font-semibold text-foreground text-sm tracking-wide">CEO DASHBOARD</span>}
  </div>

  {/* Nav — grouped sections */}
  <nav className="flex-1 py-4 px-2 overflow-y-auto">
    {/* per section: tiny uppercase label */}
    <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50 select-none">Sales</p>
    {/* per item: */}
    <Link href={path} className={cn(
      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-150",
      active ? "bg-sidebar-accent text-primary font-medium"
             : "text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent")}>
      <Icon className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "")} />
      {!collapsed && <span>{title}</span>}
    </Link>
  </nav>

  {/* Footer: logout + collapse toggle (ChevronLeft/Right) */}
</aside>
```
When collapsed, section labels become a centered `h-px w-6 bg-white/10` divider, and items show icon-only with a
`title` tooltip.

---

## 5. SectionHeader
```jsx
export function SectionHeader({ title, subtitle }) {
  return (
    <div className="span-12 mb-2">
      <h2 className="section-title">{title}</h2>
      {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
    </div>
  );
}
```
Drop it as the first child of a `.dashboard-grid` to title a row of cards.

---

## 6. Badges, trend colors, live dot

**Status badge pill:**
```jsx
<span className={cn("text-xs px-1.5 py-0.5 rounded font-medium",
  type === "green"  && "bg-emerald-500/10 text-emerald-400",
  type === "red"    && "bg-rose-500/10 text-rose-400",
  type === "yellow" && "bg-amber-500/10 text-amber-400",
  (!type || type === "neutral") && "bg-white/5 text-muted-foreground")}>
  {label}
</span>
```

**Trend colors:** up `text-primary` / `text-emerald-400`, down `text-red-400` / `text-rose-400`, neutral `text-muted-foreground` / `text-zinc-500`.

**Live dot:** `<span className="live-dot inline-block h-2 w-2 rounded-full bg-primary" />` — pulsing emerald ring for real-time indicators.

---

## Quick application checklist
- [ ] `globals.css` copied (token map, tokens, ambient-glow body, `.glass-card`, `.kpi-*`, `.section-title`, `.dashboard-*`, `.live-dot`, scrollbars)
- [ ] `cn()` + formatters in `lib/utils.ts`; `clsx` + `tailwind-merge` installed
- [ ] Inter (tabular nums) body + Poppins headings loaded
- [ ] App shell: collapsible `bg-sidebar` + `LayoutShell` padding + 12-col `.dashboard-grid`
- [ ] Metrics in glass KPI cards — uppercase label, big tabular value, trend arrow, emerald sparkline, expandable modal
- [ ] Dark only, emerald as the single accent, numbers tabular
- [ ] Crisp motion: hover lift, framer-motion modals, live dot
