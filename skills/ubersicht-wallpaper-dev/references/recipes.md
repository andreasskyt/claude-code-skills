# Übersicht Wallpaper Recipes

Copy-adaptable snippets for each wallpaper pattern. Every recipe is a complete
`.jsx` widget — adapt the colors/content to the user's request and write it to
`~/Library/Application Support/Übersicht/widgets/`. All of them make a full-screen
container (`width: 100vw; height: 100vh`), which is what turns a widget into a
wallpaper.

## Table of contents
1. Solid color
2. Gradient (static + animated)
3. Text / quotes read from a file
4. Image background (dimmed photo)
5. Animated CSS art (starfield)
6. Live info (clock / date)
7. Multi-element layout (e.g. quote + clock + goals)
8. Gotchas

---

## 1. Solid color

The simplest wallpaper. No `command` needed.

```jsx
export const refreshFrequency = false; // static — never needs to re-run

export const className = `
  top: 0; left: 0;
  width: 100vw; height: 100vh;
  margin: 0; padding: 0;
  background: #000000;
`;

export const render = () => <div />;
```

Swap `#000000` for any color the user names (`#fff`, `navy`, `#0b3d2e` for SKYT
deep green, etc.).

---

## 2. Gradient

Static:

```jsx
export const className = `
  top: 0; left: 0; width: 100vw; height: 100vh; margin: 0;
  background: linear-gradient(160deg, #0b1220 0%, #1e3a5f 60%, #2c5364 100%);
`;
export const render = () => <div />;
```

Slowly animated gradient (pure CSS, cheap — preferred over JS):

```jsx
export const className = `
  top: 0; left: 0; width: 100vw; height: 100vh; margin: 0;
  background: linear-gradient(120deg, #0f2027, #203a43, #2c5364, #203a43, #0f2027);
  background-size: 400% 400%;
  animation: drift 40s ease infinite;
  @keyframes drift {
    0%   { background-position: 0% 50%; }
    50%  { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }
`;
export const render = () => <div />;
```

---

## 3. Text / quotes read from a file

This is the current wallpaper. Reads a markdown file, splits it into blocks
(separated by blank lines), and shows one — rotating on each refresh. A line
starting with `—` is treated as attribution.

```jsx
export const refreshFrequency = 20000; // rotate every 20s

export const command = `cat "~/path/to/your/wallpaper.md"`;

export const className = `
  top: 0; left: 0; width: 100vw; height: 100vh; margin: 0; padding: 0;
  background: #000000;
  display: flex; align-items: center; justify-content: center;
  & .inner { max-width: 60vw; text-align: center; }
  & .quote {
    font-family: Georgia, serif; font-size: 46px; line-height: 1.3;
    font-weight: 600; color: #ffffff;
  }
  & .attr {
    margin-top: 32px; font-family: -apple-system, sans-serif; font-size: 18px;
    letter-spacing: 0.18em; text-transform: uppercase; color: #999999;
  }
`;

export const render = ({ output }) => {
  const blocks = (output || "").split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
  if (!blocks.length) return <div className="inner"><div className="quote">Add quotes to wallpaper.md</div></div>;
  const pick = blocks[Math.floor(Math.random() * blocks.length)];
  const lines = pick.split("\n").map(l => l.trim()).filter(Boolean);
  let attribution = null, body = lines;
  const last = lines[lines.length - 1];
  if (/^[—\-–]/.test(last)) { attribution = last.replace(/^[—\-–]\s*/, ""); body = lines.slice(0, -1); }
  return (
    <div className="inner">
      <div className="quote">{body.join(" ")}</div>
      {attribution && <div className="attr">{attribution}</div>}
    </div>
  );
};
```

To **show ALL lines instead of rotating one** (e.g. a goals list), skip the
random pick and map over `blocks` into a left-aligned column.

To point at a **different source file** (goals, a Todoist export, an Obsidian
note), just change the path in `command`. The file can be anywhere; quote the
path because of spaces/apostrophes.

---

## 4. Image background (dimmed photo)

Keeps the all-workspaces benefit while looking like a photo wallpaper. Dim it so
desktop icons / quote text stay legible.

```jsx
export const className = `
  top: 0; left: 0; width: 100vw; height: 100vh; margin: 0;
  background-image:
    linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.45)),
    url('file://~/Pictures/wallpaper.jpg');
  background-size: cover; background-position: center;
`;
export const render = () => <div />;
```

Use a `file://` URL with an absolute path. Adjust the dark overlay alpha to taste.

---

## 5. Animated CSS art — starfield

A calm moving background. Pure CSS where possible; this one uses a little JS only
to scatter star positions once.

```jsx
export const refreshFrequency = false;

export const className = `
  top: 0; left: 0; width: 100vw; height: 100vh; margin: 0; overflow: hidden;
  background: radial-gradient(ellipse at bottom, #0d1b2a 0%, #000000 100%);
  & .star {
    position: absolute; width: 2px; height: 2px; border-radius: 50%;
    background: #ffffff; opacity: 0.8;
    animation: twinkle 4s ease-in-out infinite;
  }
  @keyframes twinkle { 0%,100% { opacity: 0.2; } 50% { opacity: 0.9; } }
`;

export const render = () => {
  const stars = Array.from({ length: 140 }, (_, i) => {
    const top = (i * 37) % 100;          // deterministic scatter (avoids reshuffle each render)
    const left = (i * 53) % 100;
    const delay = (i % 8) * 0.5;
    return <div key={i} className="star" style={{ top: `${top}vh`, left: `${left}vw`, animationDelay: `${delay}s` }} />;
  });
  return <div>{stars}</div>;
};
```

For drifting motion, add a second `@keyframes` that translates a wrapping layer.
Keep animations slow and GPU-friendly (`opacity`, `transform`) — this runs 24/7.

---

## 6. Live info — clock / date

```jsx
export const refreshFrequency = 1000; // tick every second

export const className = `
  top: 0; left: 0; width: 100vw; height: 100vh; margin: 0;
  background: #000; color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-family: -apple-system, sans-serif;
  & .time { font-size: 120px; font-weight: 200; letter-spacing: 2px; }
`;

export const render = () => {
  const now = new Date();
  const t = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return <div className="time">{t}</div>;
};
```

`new Date()` works inside the widget runtime (this is Übersicht's JS, not a
restricted environment). For a date string use `now.toLocaleDateString(...)`.

---

## 7. Multi-element layout

Combine pieces: e.g. a clock top-right, a rotating quote centered, goals
bottom-left. Position children with absolute coordinates inside the full-screen
container, and bias persistent info toward edges (the center gets covered by app
windows).

```jsx
export const className = `
  top: 0; left: 0; width: 100vw; height: 100vh; margin: 0;
  background: #0b0f14; color: #e8e8e8; font-family: -apple-system, sans-serif;
  & .clock { position: absolute; top: 40px; right: 60px; font-size: 64px; font-weight: 200; }
  & .goals { position: absolute; bottom: 48px; left: 100px; font-size: 22px; line-height: 1.6; opacity: 0.85; }
  & .goals h3 { font-size: 14px; letter-spacing: 0.2em; text-transform: uppercase; color: #6cae8e; }
`;
```

Then render the matching `<div className="clock">` / `<div className="goals">`
children. Read content from files via `command` (you can run multiple things and
parse, or read one combined file).

---

## 8. Gotchas

- **Two full-screen widgets stack.** Übersicht draws all enabled widgets; if two
  cover the screen you'll only see whichever paints last. Keep exactly one
  wallpaper widget — edit it rather than adding a second.
- **The folder name has an umlaut:** `…/Application Support/Übersicht/widgets/`.
  Quote paths in the shell.
- **Emotion nesting:** inside `className`, child selectors must use `&` (e.g.
  `& .quote { … }`). Plain `.quote { … }` at the top level won't scope correctly.
- **Refresh:** saving the file is enough; Übersicht watches the folder. If it
  seems stuck, the menubar icon → "Refresh All Widgets" forces it, or
  `osascript -e 'tell application "Übersicht" to refresh'` (if supported on the
  installed version) — but a save almost always suffices.
- **Don't over-refresh.** A static wallpaper should use `refreshFrequency = false`
  so it isn't needlessly re-running. Only tick fast for clocks.
- **Screenshots:** capturing the desktop layer needs Screen Recording permission
  and often fails from a script — verify changes by asking the user to look.
