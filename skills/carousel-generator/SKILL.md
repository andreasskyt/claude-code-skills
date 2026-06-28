---
name: carousel-generator
description: Generate on-brand Instagram carousels for SKYT Systems (Andreas's AI automation agency). Produces 1080x1350 PNG slides via HTML + Playwright with SKYT's locked brand — deep green #303b2f primary, gold #BCAC8B as secondary accent, warm off-white and near-black backgrounds, Poppins typography, @yourhandle handle. Use this skill whenever Andreas asks to make a carousel, IG post, swipeable post, Instagram slides, or wants to turn a video transcript, topic, article, or reference screenshot into a carousel. Also trigger on "make me a carousel", "IG carousel", "turn this transcript into a carousel", "SKYT post", "carousel post about X". Writes Hormozi-style punchy copy — bold claims, short sentences, specific numbers, one clear CTA. If the output is an Instagram carousel, this is the skill to use.
---

# Carousel Generator (SKYT brand)

Generate on-brand Instagram carousels for SKYT Systems. Output is 5-7 coded HTML slides at 420×525 design width, exported as 1080×1350 PNGs via Playwright. No image generation — real fonts, pixel-perfect spacing, consistent SKYT brand every time.

The brand is locked. Do not ask what colors or fonts to use. Read `references/brand.md` for the exact tokens.

---

## Output location (non-negotiable)

ALL carousels go here — never on Desktop or scratch folders:

```
~/path/to/your/content/Carousels/{slug}/
├── carousel.html
├── profile.png        ← copied from the skill's assets; used in the lockup
├── slide_1.png
├── slide_2.png
└── ...
```

Where `{slug}` is a short kebab-case name derived from the hook or topic (e.g. `automated-pipeline`, `stop-hiring-editors`).

**Folder setup — always, first thing, before writing HTML:**

```bash
SLUG="your-slug-here"
CAROUSEL_DIR="~/path/to/your/content/Carousels/$SLUG"
mkdir -p "$CAROUSEL_DIR"
cp "~/.claude/skills/carousel-generator/assets/profile.png" "$CAROUSEL_DIR/profile.png"
```

The `cp` step is non-negotiable — the lockup and the IG preview-header both reference `src="profile.png"` as a relative path. Without the file in the carousel folder, the image is broken in the preview **and** in the exported PNGs (the export script loads the HTML via `file://` so relative URLs resolve against the carousel folder).

Then write `carousel.html` and export `slide_*.png` files **in the same folder**. Do NOT nest PNGs in a `/slides` subfolder — flat layout only. When calling the exporter, `--out` is the carousel folder itself:

```bash
python3 scripts/export_carousel.py \
  --html "$CAROUSEL_DIR/carousel.html" \
  --out  "$CAROUSEL_DIR" \
  --slides N
```

---

## Preview requirement (every carousel)

The preview HTML MUST be click/keyboard/touch navigable. Static HTML with no navigation breaks Andreas's review flow. Every carousel includes the navigation script below at the bottom of the file (before `</body>`):

```html
<script>
(function() {
  const track = document.querySelector('.carousel-track');
  const viewport = document.querySelector('.carousel-viewport');
  const slides = document.querySelectorAll('.carousel-track .slide');
  const dots = document.querySelectorAll('.ig-dots span');
  const TOTAL = slides.length;
  const SLIDE_W = 420;
  let idx = 0;
  function go(n) {
    idx = Math.max(0, Math.min(TOTAL - 1, n));
    track.style.transform = 'translateX(' + (-idx * SLIDE_W) + 'px)';
    dots.forEach((d, i) => d.style.background = i === idx ? '#303b2f' : '#ccc');
  }
  viewport.addEventListener('click', (e) => {
    const rect = viewport.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width * 0.3) go(idx - 1); else go(idx + 1);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(idx + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
  });
  dots.forEach((d, i) => {
    d.style.cursor = 'pointer';
    d.addEventListener('click', (e) => { e.stopPropagation(); go(i); });
  });
  let touchStartX = 0;
  viewport.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; });
  viewport.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
  });
})();
</script>
```

This is already baked into `assets/template.html`. Do not skip it — Andreas can't review a static carousel.

The export script (`scripts/export_carousel.py`) ignores this JS because it translates the track via page.evaluate() directly, so the script has zero impact on PNG output.

---

## Workflow

### Phase 1: Classify the input

Look at what Andreas provided and route accordingly. Do NOT ask about brand — it's fixed.

| Input type | What to do |
|---|---|
| Video transcript (`final_transcript.json`, `transcript.json`, or raw transcript text) | Extract the 5-10 strongest insights, quotes, or stats from the transcript. Map them to the carousel arc. |
| Topic prompt ("make a carousel about X") | Write the content yourself using SKYT's voice. See `references/copy-patterns.md`. |
| Reference Instagram screenshot(s) + topic | Read the screenshots, extract content AND structural patterns (hero style, layout moves, slide count rhythm). Rebuild the same structure with SKYT brand. See `references/layout-variations.md`. |
| Article, newsletter, blog post | Condense to the 5-7 strongest beats, map to the arc. |
| Raw notes | Structure them into a coherent arc first, then write the carousel. |
| **YouTube URL present** (alongside transcript, topic, or standalone) | (a) **If no transcript/topic was also provided**, auto-fetch the transcript first: `python3 scripts/fetch_youtube_transcript.py "<url>"` — pulls YouTube's existing captions via `youtube-transcript-api` (install: `pip3 install --user youtube-transcript-api`). Zero AI on our side, near-instant on second run (local cache). Use the returned text as the transcript source. (b) Build the carousel normally, **swap the last slide for the YouTube thumbnail CTA** — see Phase 3 arc table + `references/components.md` § YouTube thumbnail CTA slide. (c) Ask Andreas for the ManyChat keyword (WATCH, VIDEO, LINK, etc.) during the copy phase. If the fetch errors with "no captions available", re-run with `--whisper` (slow, local-only, opt-in — requires `yt-dlp` and `openai-whisper` installed) or ask Andreas for a manual transcript. |

Ask the user only to clarify the topic or angle if it's genuinely ambiguous. Never ask about brand.

### Phase 2: Write the copy first

Before touching HTML, draft every slide's copy in plain text and show it to Andreas for approval. This is the 20% that determines 80% of the outcome — getting copy right before visual work saves huge iteration cost.

Follow `references/copy-patterns.md` strictly:
- Hooks: bold claim, contrarian take, or pattern interrupt. Never descriptive.
- Short sentences. Fragments are fine.
- Specific numbers over abstractions ("saved 11 hours" not "saved time")
- One clear CTA — no "link in bio for more" vague fluff

### Phase 3: Map to slide architecture

**Surfaces: beige, white, brand gradient. No black, ever.** Andreas explicitly killed the dark (near-black) slide surface — it doesn't sit with the brand anymore. The three slide classes are `.light` (beige #F5F1EA), `.white` (#FFFFFF), and `.gradient` (the deep-green gradient). Alternate them for visual rhythm; never two beige or two white in a row.

**No category tags.** The small uppercase `THE PROBLEM` / `THE REFRAME` / `BUILD YOURS` labels above headlines are removed from the brand. Every slide goes straight from lockup (when present) to headline. If you ever feel tempted to add one, don't.

Default SKYT arc (5-7 slides, flex based on content):

| # | Type | Surface | Purpose |
|---|------|---------|---------|
| 1 | Hero | beige (`.light`) | Hook — bold claim, logo lockup |
| 2 | Problem | white | What's broken/painful — center-aligned so text lands near the eye-line |
| 3 | Shift | gradient | The reframe or solution |
| 4 | Proof/Features | beige (`.light`) | What delivers the shift |
| 5 | Details/How | white | Specifics or numbered steps |
| 6 | (Optional) Depth | beige (`.light`) | Extra layer if content warrants |
| 7 | CTA | gradient | One clear action + @yourhandle. **YouTube variant:** thumbnail card + ManyChat comment-keyword CTA — see `references/components.md` § YouTube thumbnail CTA slide. |

Skip or merge slides if the content doesn't need them. A pure how-to might be: Hook → Steps → CTA. A pattern-interrupt piece might be Hook → Reframe → Proof → CTA. Match slides to what the content actually says.

**Emphasis color per surface:** green (`--skyt-primary`) on beige/white, gold (`--skyt-accent-gold`) only on the gradient. Don't use gold on light surfaces — it disappears.

**Vertical alignment:** for text-heavy slides like the problem slide, use `.slide.white.center` so content sits around the optical center rather than `.end` (flex-end), which pushes it to the bottom and leaves dead space above the reader's eye-line.

### Phase 4: Generate the HTML

Use `assets/template.html` as the starting scaffold. It includes:
- Poppins Google Fonts link
- SKYT brand CSS variables
- Instagram preview frame wrapper (header, dots, actions, caption)
- Carousel viewport at 420×525

Read `references/components.md` for the reusable HTML bits (tag pills, feature lists, numbered steps, CTA button, progress bar, swipe arrow).

Rules that apply to every carousel:
- Aspect ratio: 4:5 at 420×525 design width
- Every slide gets a progress bar at bottom showing position (`(index+1)/total * 100%` fill)
- Every slide except the last gets a swipe arrow on the right edge
- Alternate surfaces for rhythm: beige ↔ white ↔ gradient. Never two beige or two white in a row.
- No category tags above headlines — go straight to the hook.
- Last slide: brand gradient, NO arrow, progress bar at 100%, @yourhandle handle visible
- Content padding: `0 36px` standard, `0 36px 52px` to clear the progress bar
- **Never change the 420px frame width** — all typography and spacing is designed for it

**YouTube carousels — extra step for the last slide:**

Before writing the HTML, run the thumbnail fetcher and capture its output:

```bash
THUMB=$(python3 ~/.claude/skills/carousel-generator/scripts/fetch_youtube_thumbnail.py "<youtube-url>")
```

Then embed `$THUMB` as the `src` of the thumbnail `<img>` on the CTA slide (see `references/components.md` § YouTube thumbnail CTA slide). It's a base64 data URI — required so the thumbnail survives the Playwright export (per `references/export-guide.md`). Never use a raw `https://img.youtube.com/...` URL on the slide — it'll render in the browser preview but disappear in the exported PNG.

The fetcher tries `maxresdefault → sddefault → hqdefault` and skips YouTube's gray-placeholder response. No YouTube API key needed.

### Phase 5: Preview → iterate → export

Write the HTML file, then open it so Andreas can swipe through the IG-framed preview. Ask him to flag issues per slide. Fix individual slides rather than rebuilding the whole carousel.

Once approved, export via `scripts/export_carousel.py`. Read `references/export-guide.md` for the full explanation. Short version:
- Keep HTML layout at 420px width
- Playwright uses `device_scale_factor=2.5714` to scale to 1080×1350 output
- Base64-encode any embedded images
- `wait_for_timeout(3000)` lets Google Fonts load before screenshotting

Output lands in `{output_dir}/slide_1.png` ... `slide_N.png`, ready for direct Instagram upload.

---

## Reference files

Read these as you need them. Don't load all at once.

- `references/brand.md` — Locked SKYT palette, fonts, handle, logo lockup. Read first.
- `references/copy-patterns.md` — Hormozi-style hook formulas, punchy copy rules, CTA patterns.
- `references/components.md` — Reusable HTML components (pills, feature rows, numbered steps, CTA button, IG frame).
- `references/layout-variations.md` — Common Instagram carousel layout patterns, for matching when a reference screenshot is provided.
- `references/export-guide.md` — How the Playwright export works, rules, mistakes to avoid.

## Scripts

- `scripts/export_carousel.py` — Ready-to-run. Takes the carousel HTML and output directory, produces 1080×1350 PNGs. Update `TOTAL_SLIDES` before running.

## Assets

- `assets/template.html` — Base HTML scaffold with Poppins + SKYT brand CSS variables + IG preview frame. Copy it, fill in the slides, and save to the working directory.
