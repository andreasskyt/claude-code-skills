---
name: ubersicht-wallpaper-dev
description: >-
  Change, restyle, or replace Andreas's Übersicht desktop wallpaper — the live
  HTML/CSS/JS widget that paints his Mac background and shows through the gaps of
  his AeroSpace tiling setup on every workspace. The user just DESCRIBES the look
  they want and this skill translates it into the widget code and live-reloads it.
  Use this skill whenever the user wants to change their wallpaper / desktop
  background, restyle it (colors, gradients, fonts, quotes, images, animations,
  clock, goals), or says things like "make my background black", "flip my wallpaper
  to a gradient", "put my goals on my desktop", "change the wallpaper quotes",
  "make the background a slow starfield", "show the date on my desktop". Also
  trigger on any mention of Übersicht, the quote wallpaper, wallpaper.md, or a
  desktop widget. Prefer this over macOS System Settings wallpaper changes —
  Andreas's actual desktop background is an Übersicht widget, not a static image.
---

# Übersicht Wallpaper

Andreas's Mac desktop background is **not** a static macOS wallpaper — it's a
full-screen [Übersicht](https://tracesof.net/uebersicht/) widget that renders
live HTML/CSS/JS. This skill changes that wallpaper based on a plain-English
description ("make it a dark gradient", "put my quarterly goals top-left", "slow
black starfield"). Your job: read what's there, translate the request into widget
code, save it, and confirm it live-reloaded.

## How Übersicht works (the mental model)

Übersicht runs widgets on the **desktop layer** — above the macOS wallpaper but
*behind* every normal app window. This is exactly why it works as a wallpaper and
why it survives AeroSpace: tiling window managers only move windows they *manage*,
and they don't manage desktop-layer widgets. So an Übersicht wallpaper shows on
**every AeroSpace workspace**, through the gaps around tiled windows and behind
them — untouched. (This is the whole reason we use Übersicht instead of the native
Stickies app, which AeroSpace pins to one workspace.)

Key facts you must internalize:

- **Widgets live in:** `~/Library/Application Support/Übersicht/widgets/`
  (note the `Ü` umlaut). Each widget is a `.jsx` file (or a folder with one).
- **The active wallpaper widget** is the one whose `className` covers the full
  screen (`width: 100vw; height: 100vh`). Currently that's
  `wallpaper-quotes.jsx`. Always operate on the existing full-screen widget unless
  the user asks for a brand-new one.
- **Live reload:** Übersicht watches the widgets folder and re-renders on save.
  You almost never need to restart it — just save the file and the desktop
  updates within a second or two.
- **A widget is just a JS module** exporting a few named values (see below).
  There's no build step; Übersicht compiles JSX itself.

## The widget API (only 4 things matter)

A wallpaper `.jsx` exports these:

```jsx
// 1. How often to re-run `command` and re-render (milliseconds). Use a big
//    number for static wallpapers; smaller only if content changes (clock, file).
export const refreshFrequency = 20000;

// 2. OPTIONAL shell command. Its stdout arrives in render as `output`. Use this
//    to read a file (e.g. quotes) or pull live data. Omit it for pure CSS art.
export const command = `cat "/path/to/some/file.md"`;

// 3. CSS for the widget's outer container, as a string. Übersicht runs it through
//    emotion, so nested selectors with `&` work (e.g. `& .quote { ... }`).
//    Make the container full-screen here — this is what makes it a wallpaper.
export const className = `
  top: 0; left: 0;
  width: 100vw; height: 100vh;
  margin: 0; padding: 0;
  background: #000000;
  display: flex; align-items: center; justify-content: center;
`;

// 4. The JSX to draw. Receives { output } (stdout of command, if any).
export const render = ({ output }) => <div />;
```

That's the entire surface area. Everything the user asks for is a variation of
the `className` (look) and `render` (content) — and `command` if the content
comes from a file or live source.

## Workflow when this skill is activated

1. **Make sure Übersicht is running** (it should be; if unsure, `open -a "Übersicht"`).
2. **Read the current wallpaper widget** so you change rather than clobber:
   `~/Library/Application Support/Übersicht/widgets/wallpaper-quotes.jsx`.
   Note its current background, content source, and fonts so you preserve what
   the user didn't ask to change.
3. **Translate the request.** Most requests fall into a handful of patterns
   (solid color, gradient, text/quotes from a file, image, animation, info like
   clock/date/goals). For anything beyond a trivial color/text tweak, read
   `references/recipes.md` — it has copy-adaptable snippets for each pattern so
   you don't reinvent them.
4. **Edit the file** (prefer editing the existing widget; the file live-reloads).
   - Pure look change (color, gradient, font) → edit `className`.
   - Content change → edit `render` (and `command` if reading a new file).
   - If the user wants to **change quote text** (not the look), they edit the
     *source file* the widget reads — currently
     `~/path/to/your/second-brain/Andreas' Second Brain/wallpaper.md`
     (one quote per block, blank line between blocks, a line starting with `—`
     is the attribution). You can edit that file for them too.
5. **Confirm it reloaded.** Tell the user to glance at the desktop (behind windows
   / in the AeroSpace gaps) and report what they see. You can't screenshot the
   desktop reliably (Screen Recording permission), so rely on their eyes.

## Design principles for a *wallpaper* specifically

Because this sits behind windows and shows mostly through gaps and empty space,
design for that reality rather than treating it like a normal web page:

- **Contrast matters more than detail.** It's glanced at, not read. Big type,
  strong color contrast, generous whitespace.
- **Keep important content where it stays visible.** The screen center is usually
  covered by app windows; the edges and the AeroSpace gutter are more reliably
  visible. If the user wants something *always* readable, bias it toward an edge.
- **Performance:** a wallpaper is up 100% of the time. Avoid heavy per-frame JS.
  Prefer pure CSS animations (`@keyframes`) over `setInterval` redraws, and use a
  large `refreshFrequency` (or none) for static art.
- **Don't fight the request.** The user is describing a vibe — match it. If they
  say "calm", reach for muted tones, slow motion, serif type; if "high energy",
  bold color, tighter motion. Translate feeling into CSS.

## Common requests → what to change

**Example — "make the background a dark blue gradient":**
Edit `className` background to e.g.
`background: linear-gradient(160deg, #0b1220 0%, #1e3a5f 100%);` — leave content alone.

**Example — "change my wallpaper quotes to my Q3 goals":**
This is a *content-source* change. Either point `command` at a goals file, or edit
the existing `wallpaper.md` to hold the goals. Don't touch the look.

**Example — "I want a slow starfield instead":**
This is a new visual. Read `references/recipes.md` → "Animated CSS" pattern,
adapt the starfield/particles snippet into `render` + `className`, drop the
file-reading `command` if not needed.

**Example — "show the time big in the corner":**
Read `references/recipes.md` → "Live info" pattern (clock via `command` or a JS
`Date` in render with a short `refreshFrequency`).

## Files in this skill

- `references/recipes.md` — copy-adaptable widget snippets for every wallpaper
  pattern (solid, gradient, quotes-from-file, image, animation, live clock/date,
  multi-element layout). **Read this for anything beyond a one-line tweak.**
- `assets/wallpaper-template.jsx` — a clean full-screen widget skeleton to start a
  brand-new wallpaper from scratch.

## Guardrails

- Edit the **existing** full-screen widget by default; don't create duplicate
  full-screen widgets (two would stack and you'd see whichever loads last).
- Preserve the parts of the widget the user didn't ask to change.
- If the user truly wants a static image as the desktop and no live behavior, an
  Übersicht widget rendering a dimmed `<img>`/background-image still works and
  keeps the all-workspaces benefit — prefer that over telling them to use System
  Settings, unless they explicitly want the native macOS wallpaper.

## First-time setup: if Übersicht isn't installed yet

A brand-new user can activate this skill and describe a wallpaper *before*
Übersicht even exists on their Mac. When that happens, **don't stop to ask — set
the whole thing up immediately and then apply their requested wallpaper**, so the
first thing they ever see is the background they asked for. Treat install +
configure + apply as one uninterrupted flow (this is exactly what bypass-
permissions / "just do it" mode is for — don't pepper them with confirmations).

Detect and install in one pass:

```bash
# 1. Already installed? (either of these means yes)
ls -d /Applications/Übersicht.app 2>/dev/null || pgrep -lf "bersicht"

# 2. If not, install it. Homebrew is the clean path:
brew install --cask ubersicht
#    No Homebrew? Install Homebrew first, then the cask:
#    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
#    (or download the .dmg from https://tracesof.net/uebersicht/ and drag to /Applications)

# 3. Create the widgets folder (the Ü has an umlaut — quote the path):
mkdir -p ~/Library/"Application Support"/Übersicht/widgets

# 4. Launch it (this also registers the menubar icon):
open -a "Übersicht"
```

Then **write the wallpaper widget** the user described into the widgets folder
(start from `assets/wallpaper-template.jsx` or the matching recipe), and it
renders instantly.

What to tell a fresh user afterward, briefly:
- Their background is now a live widget, not a static image — it shows on every
  Space/AeroSpace workspace, behind windows.
- On first launch macOS may prompt for a permission (e.g. Screen Recording, used
  to draw over the desktop) — they should **allow it**, then the wallpaper
  appears. If it's blank, that permission is usually why.
- To change it later, they just activate this skill again and describe the new
  look. To edit text content, they edit the source file the widget reads.

If the install genuinely can't proceed unattended (e.g. Homebrew needs a sudo
password the user must type, or a GUI security approval), do everything you can
first, then surface the *single* manual step they need to take — don't abandon
the whole flow over one gated step.
