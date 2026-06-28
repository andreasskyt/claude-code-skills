# Fallback dark-SaaS style tokens

Use these **only** when neither Andreas's styling skill nor the `ceo-dashboard` project is available. They approximate the ceo-dashboard dark modern SaaS look. When `ceo-dashboard` is available, read it instead — it is the real reference.

## Color (CSS variables)

```css
:root {
  --bg:        #0B0D10;  /* app background, near-black */
  --surface:   #14171C;  /* cards, panels */
  --surface-2: #1B1F26;  /* raised / hover */
  --border:    #262B33;  /* hairline borders */
  --text:      #E7EAEE;  /* primary text */
  --text-dim:  #9AA3AE;  /* secondary text, labels */
  --text-mute: #5B636E;  /* captions, disabled */
  --accent:    #4F8CFF;  /* single restrained accent (blue) */
  --accent-2:  #3B6FD4;  /* accent hover/active */
  --pos:       #3FB984;  /* positive / up */
  --neg:       #E5604D;  /* negative / down */
  --warn:      #E0A93B;  /* warning / churn-risk */
}
```

Spend boldness in one place (per frontend-design). Accent is used sparingly — primary actions, active nav, key data points. Everything else is grayscale on near-black.

## Typography

- **Body/UI:** Inter (or system UI stack fallback). Sizes: 13px labels, 14px body, 15–16px emphasis.
- **Data/numbers:** a tabular-figure treatment (Inter with `font-variant-numeric: tabular-nums`, or a mono like Geist Mono / JetBrains Mono for big KPI figures) so columns align.
- **Display:** sparingly, for page titles only. Don't over-style.
- Sentence case everywhere. Active-voice button labels ("Save changes", not "Submit").

## Layout

- **Shell:** left sidebar nav (collapsible) + top bar (page title, context switcher, account). Content area on `--bg`, cards on `--surface`.
- **Spacing:** generous. 24px section gaps, 16–20px card padding, 8px base unit.
- **Radius:** 8–10px on cards, 6px on controls. Consistent, not pill-everything.
- **Borders:** 1px `--border` hairlines for separation; lean on surface contrast over heavy borders.
- **Density:** real data density without clutter — tables breathe, KPIs have room.

## Components (structure cues; match ceo-dashboard for exact look)

- **KPI card:** small dimmed label, large tabular number, small delta chip (▲/▼ with --pos/--neg), optional sparkline.
- **Charts (Recharts):** thin lines/bars, muted gridlines (`--border` at low opacity), accent for the primary series, tooltip on `--surface-2`. No 3D, no heavy fills (light gradient-to-transparent area fills are fine).
- **Tables:** sticky header in `--text-dim`, row hover to `--surface-2`, status pills using semantic colors, right-aligned tabular numbers.
- **Status pills:** small, low-saturation backgrounds of the semantic color at ~15% opacity with full-color text.

## Quality floor

Responsive to mobile, visible keyboard focus rings (accent), `prefers-reduced-motion` respected, empty/loading/error states written in-voice.
