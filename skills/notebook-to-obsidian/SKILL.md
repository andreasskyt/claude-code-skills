---
name: notebook-to-obsidian
description: Transcribe handwritten notebook photos into Obsidian notes grouped by date. Use this whenever the user wants to process images from the configured notebook folder, merge pages into one note per date, move successful files to processed, and route low-confidence pages to needs_review.
---

# Notebook to Obsidian

Convert notebook page photos into clean Obsidian markdown with strict anti-gibberish safeguards.

## Fixed paths

- Notebook root: `/Users/andy/Desktop/SKYT SYSTEMS/Andreas' Second Brian/1. Personal/Notebook`
- Incoming images: `/Users/andy/Desktop/SKYT SYSTEMS/Andreas' Second Brian/1. Personal/Notebook/pictures of notebook`
- Success folder: `/Users/andy/Desktop/SKYT SYSTEMS/Andreas' Second Brian/1. Personal/Notebook/pictures of notebook/processed`
- Review folder: `/Users/andy/Desktop/SKYT SYSTEMS/Andreas' Second Brian/1. Personal/Notebook/pictures of notebook/needs_review`

Create `needs_review/` if missing.

## Non-negotiable outcomes

1. **Default: one file per image/page** in notebook root.
2. **Exception:** if pages have a detected date, merge all pages with that same date into one file for that date.
3. Always rename processed image files so filename starts with the exact Obsidian note title.
4. Only high-confidence transcriptions are written.
5. Low-confidence pages are not written; move them to `needs_review/`.
6. Successfully written pages move to `processed/`.

## File naming and titles

- Dated notes (merged by date): `<DD. MMMM YYYY> - <1-5 word summary>.md`
  - Example: `27. April 2026 - Ideas After Reading.md`
- Undated notes (one file per page): `<1-5 word summary>.md`
  - Example: `Momentum Reset.md`
  - If filename already exists, add numeric suffix: `Momentum Reset (2).md`

Processed image naming (required):
- Rename each image before moving to `processed/`:
  - `<Obsidian Note Title>__<original-image-filename>.<ext>`
- Example:
  - `27. April 2026 - Ideas After Reading__IMG_5732.JPG`
- If filename collision occurs, append numeric suffix.

## Markdown format

```md
# <DD. MMMM YYYY - 1-5 word summary>

<clean transcription text>
```

or (undated):

```md
# <1-5 word summary>

<clean transcription text>
```

Rules:
- Never include `Page:`, `Source:`, image filenames, or OCR metadata in the note.
- Preserve original meaning and wording (no rewriting), but clean formatting for readability.
- Remove unnecessary line breaks; write normal flowing paragraphs.
- Keep bullets/lists when clearly intended by the original note.
- Mark uncertain fragments as `[unclear]` or `[unclear: guess]`.
- Avoid duplicates by checking whether near-identical text already exists in the target note before appending.

## Date detection (strict order)

1. Date visible in handwritten page text.
2. Date in filename.
3. Otherwise undated.

Do **not** use current date or file modified date.

Normalize to display format: `DD. MMMM YYYY` (example: `27. April 2026`).
## Handwriting quality protocol

Use a handwriting-capable vision/OCR pass and enforce a quality gate.

### Quality gate: reject if any of these are true

- Large portions are character soup / nonsensical words.
- Frequent symbol noise not present in notebook (`|`, random punctuation chains, broken fragments).
- You cannot confidently recover the sentence-level meaning.

If rejected:
- Do not write to markdown.
- Move image to `needs_review/`.
- Add reason in summary.

## Continuation detection (soft rule)

Use this only after date rule is applied.

- Hard rule: if dates differ, never merge.
- Hard rule: if same detected date, pages are merge-eligible.

For merge-eligible pages, compute a continuation score (0.0-1.0):

- +0.30 image sequence is consecutive (e.g., IMG_5741 -> IMG_5742)
- +0.25 text starts/ends mid-thought (sentence continuation cues)
- +0.20 strong topic overlap (same entities/keywords)
- +0.15 matching structure (same list/outline pattern)
- +0.10 close capture time

Decision:
- >= 0.75: auto-append to same note
- 0.45-0.74: create new note, and report "possible continuation" in summary
- < 0.45: create new note

## Processing workflow

1. Ensure `processed/` and `needs_review/` exist.
2. List incoming image files in supported formats (`.png`, `.jpg`, `.jpeg`, `.webp`, `.heic`, case-insensitive).
3. Process in filename order.
4. For each image:
   - Read image.
   - Transcribe.
   - Detect date.
   - Generate a concise 1-5 word summary title from page content.
   - Run quality gate.
   - If pass:
     - If dated: use continuation score to decide append vs new note.
     - If undated: default to standalone note; only append if continuation score >= 0.75.
     - Rename image to include exact Obsidian note title.
     - Move renamed image to `processed/`.
   - If fail: move image to `needs_review/` (keep original filename unless user requests rename).
5. Return concise summary with:
   - processed count
   - moved to processed
   - moved to needs_review
   - notes created/updated
   - possible continuations flagged
   - skipped duplicates/errors

## Communication style

Keep output short:
- One-line status
- 4-6 bullets max
- Only expand when asked
