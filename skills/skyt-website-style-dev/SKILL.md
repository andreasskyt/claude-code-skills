---
name: skyt-website-style-dev
description: >
  Apply the SKYT Systems Website's exact visual UI style to whatever web app, page, dashboard, landing page, or
  component is being built — its colors, fonts, animated gradient background, frosted-glass cards, beige/gold buttons,
  glows, shadows, scroll animations, and layout. Use this whenever Andreas wants something to look like the SKYT
  Systems website (yourdomain.com), "my website", "the agency site", "the main site", or "the SKYT brand". Trigger on
  /skyt-website-style, "make it look like my website", "style this like SKYT", "match my main site", "use my brand",
  "same look as my brand", or any time the user is starting/styling a new frontend and wants this aesthetic. Do NOT
  use this for the ceo-dashboard look — that has its own skill (ceo-dashboard-style).
---

# SKYT Systems Website — Visual Style

This skill makes anything you build look like the SKYT Systems marketing website. It carries the full design system
inline (so you can apply it even with no codebase access) **and** points at the live source so you can confirm
nothing has drifted.

## The source of truth

The live website lives at:

```
/path/to/your/project
```

Before applying the style on anything substantial, glance at these files to confirm the tokens below are still
current — the design occasionally evolves and the codebase always wins over this doc:

- `app/globals.css` — CSS variables, `.button-*` classes, all keyframes/animations, `.min-glow`, `.glow-overlay`
- `app/layout.tsx` — the fixed multi-layer animated gradient background + Poppins font setup
- `tailwind.config.ts` / `tailwind.config.js` — color tokens, font family, container, marquee animation
- `app/components/Process.tsx`, `TopTestimonials.tsx`, `CaseStudies.tsx`, `FAQ.tsx` — real card / hover / scroll-reveal patterns
- `app/components/Hero.tsx`, `CTABlock.tsx`, `Header.tsx` — hero type, buttons, sticky header

If you find a meaningful mismatch between the live code and this doc, trust the code and mention it.

## The feel (read this first)

Dark, premium, calm-but-alive agency aesthetic. A deep forest-green canvas with warm beige/gold and sand accents.
Frosted-glass cards float above a slowly drifting multi-layer green gradient. Type is **Poppins** — clean and bold.
Motion is subtle and continuous: text glows softly pulse, the background gradient drifts for tens of seconds, cards
lift and glow on hover, content fades up as it scrolls into view. Nothing is flat, nothing is harsh, nothing is loud.

Lean dark. White or near-white headings, muted gray body text, beige reserved for CTAs and emphasis numbers.

## Color tokens

Define these as CSS variables (this is exactly what the site uses):

```css
:root {
  --background: #2b3327;       /* deep green-gray — the dominant canvas */
  --foreground: #ffffff;       /* primary text */
  --green-primary: #2f3a2c;    /* deep green — secondary surfaces */
  --green-secondary: #475d43;  /* rich green — gradients, hovers */
  --accent-beige: #bbac8b;     /* beige/gold — primary CTAs, emphasis numbers */
  --neutral-sand: #cbc4b8;     /* light sand — card glow color, soft accents */
}
```

Usage rules:
- **Page background:** `#2b3327`. Always set `<body>` to this even behind the animated gradient.
- **Body text:** white headings; `text-gray-300` for paragraphs; `text-gray-400` for muted/footer/labels; `text-white/70` for subtle captions.
- **Beige `#bbac8b`** is the hero accent: primary buttons, big stat numbers (`text-[#bbac8b]`), small reassurance lines (`text-[#bbac8b]/70`).
- **Sand `#cbc4b8`** is the *glow* color — used at low opacity for card hover shadows (`shadow-[#cbc4b8]/20`) and number-badge backgrounds (`bg-[#cbc4b8]/10`).
- Tailwind aliases the legacy name `accent-blue` to the green — don't introduce real blue.

## Typography

- Font: **Poppins** (Google Fonts), weights `400, 500, 600, 700`, loaded via `next/font` as `--font-poppins`.
- The site applies it through a legacy class named `font-inter` (it maps to Poppins — the name is historical, don't "fix" it; match it so the codebase stays consistent). In brand-new projects you may just set Poppins as the default body font.
- Headings: bold, tight, responsive. Hero scales hard: `text-3xl md:text-4xl lg:text-5xl xl:text-7xl 2xl:text-8xl font-bold`. Section headings: `text-4xl font-bold`.
- Reusable heading/paragraph classes from the site (`.heading-1/2/3`, `.paragraph`) are in `references/design-system.md`.

## Setup — drop-in foundation

For any new app, start by copying the foundation so everything inherits the brand:

1. Add the color CSS variables (above) to your global stylesheet.
2. Copy the **Tailwind config extension**, the **`globals.css` component layer** (`.button-primary`, `.button-secondary`, `.heading-*`, `.paragraph`), all **keyframes/animations**, and the **animated gradient background** markup from `references/design-system.md`. That file has them as copy-paste blocks.
3. Load Poppins and set it as the body font.
4. Wrap page content in `container mx-auto px-4` and give sections `py-20`.

Read `references/design-system.md` now whenever you're actually building — it contains the full Tailwind config, the complete `globals.css`, the gradient background component, and ready-to-paste recipes for cards, buttons, badges, the sticky header, FAQ accordions, and scroll-reveal. Don't reconstruct these from memory; use the recipes.

## Signature components (quick reference)

**Frosted card** — the workhorse surface:
```jsx
<div className="bg-[#2B3327] backdrop-blur-sm rounded-xl p-8 shadow-lg
                transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl hover:shadow-[#cbc4b8]/20">
```
(A lighter variant uses `bg-gray-800/50`.) Cards are always `rounded-xl`, padded `p-8`, `shadow-lg` at rest, and lift + glow sand on hover.

**Primary button** — beige pill:
```jsx
<a className="button-primary px-6 py-4 rounded-full text-base transition-all duration-300 font-inter">
```
**Secondary button** — green pill with beige text: `className="button-secondary px-6 py-4 rounded-full ..."`. Buttons are pill-shaped (`rounded-full`); add `button-glow` for a pulsing CTA.

**Section heading** — `text-4xl font-bold text-center mb-16 text-white font-inter`.

**Number badge** (process steps): `w-16 h-16 bg-[#cbc4b8]/10 rounded-full` with `text-3xl font-bold text-[#cbc4b8]` inside.

**Stat block**: big value `text-2xl font-bold text-[#bbac8b]` over a tiny `text-sm text-gray-400` label.

## Motion vocabulary

- **Background:** a fixed, full-screen stack of 5 overlapping green gradients each running a different `animate-gradient-*` keyframe (28–50s, `ease-in-out infinite`) with `mix-blend-screen` on some layers. This is the signature — every page sits on it. Full markup in the reference.
- **Hero headings:** `min-glow` — a soft white text-shadow that breathes (3s loop).
- **Cards:** lift `translateY(-5px)` + sand glow on hover.
- **Scroll-reveal:** content fades up (`opacity` + `translateY(20px)` → 0). The site uses an `IntersectionObserver` that scales opacity by intersection ratio for a smooth fade — pattern in the reference.
- **Header:** transparent at top, gains `backdrop-blur-md shadow-md` once scrolled.
- **Logos / strips:** horizontal `marquee` (20s linear infinite).

Keep motion gentle and continuous. Durations are long; easing is soft. Avoid snappy/bouncy.

## Layout conventions

- Centered container: `container mx-auto px-4` (Tailwind container is centered with responsive padding; `3xl` breakpoint at 1800px).
- Section rhythm: `py-20` for major sections, `py-8`/`py-16` for tighter ones; large vertical gaps between items (`space-y-16`, `space-y-24`).
- Content widths: hero `max-w-4xl/5xl/6xl`, prose/steps `max-w-3xl`, card grids `max-w-7xl`.
- Section title centered with generous bottom margin (`mb-16`), then the content block below.

## How to apply it

1. If it's a fresh project, lay the foundation (tokens, Tailwind extension, globals layer, Poppins, animated background) from the reference first.
2. Build with the signature components — frosted `rounded-xl` cards, beige pill buttons, centered `text-4xl` section headings — rather than inventing new surface styles.
3. Default everything to the dark green canvas; reserve beige for action and emphasis, sand for glow.
4. Add the gentle motion last: background gradient, hover lifts, scroll-reveal, soft glows.
5. When in doubt about an exact value or a component you haven't seen, open the corresponding file in the website codebase and match it.
