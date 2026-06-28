// ── Übersicht full-screen wallpaper template ────────────────────────────────
// Drop this in ~/Library/Application Support/Übersicht/widgets/ and edit.
// The full-screen className is what turns a widget into a desktop wallpaper.
// Übersicht live-reloads on save — no restart needed.

// How often to re-run `command` and re-render (ms). Use `false` for static art.
export const refreshFrequency = false;

// OPTIONAL: shell command whose stdout arrives in render() as `output`.
// Use it to read a file or pull live data. Delete it for pure CSS wallpapers.
// export const command = `cat "/absolute/path/to/source.md"`;

// CSS for the outer container (emotion — nest children with `&`).
export const className = `
  top: 0; left: 0;
  width: 100vw; height: 100vh;
  margin: 0; padding: 0;
  background: #000000;
  display: flex; align-items: center; justify-content: center;
  font-family: -apple-system, BlinkMacSystemFont, sans-serif;
  color: #ffffff;

  & .content {
    text-align: center;
    max-width: 60vw;
  }
`;

// What to draw. `output` is the stdout of `command` (empty string if no command).
export const render = ({ output }) => {
  return (
    <div className="content">
      {/* replace with the wallpaper content */}
    </div>
  );
};
