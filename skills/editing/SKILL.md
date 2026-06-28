---
name: editing
description: >
  Dispatcher for the SKYT video editing toolkit. Reads plain-English instructions
  ("clip silences, add subs, mix in song.mp3"), picks the right subset of scripts
  in `editing-workflow/scripts/`, runs them in canonical order (transcribe → clip →
  b-roll → subs → music), and lands the final video at
  `Content/{Short Form|Long Form YouTube}/<title>/final_<original_basename>.mp4`. Use whenever the user
  says "/editing", "edit this video", "add subs to...", "transcribe...", "mix music
  under...", "add b-roll", or any combination thereof.
---

# /editing — SKYT Editing Workflow Dispatcher

**Trigger:** `/editing <free-form instructions, with one or more video paths>`. Also fires on phrases like "edit this video", "clip silences and add subs", "transcribe reel.mp4", "add music to the edit", "burn subtitles onto raw.mp4", "two takes — merge and edit".

You are the orchestrator. The toolkit below is yours; the user describes the outcome and you choose which scripts to run, in what order, with what flags. **Never run more than the user asked for.** If they only said "transcribe", do not also clip or add subs.

---

## Project root

```
~/path/to/your/projects/editing-workflow
```

All script paths below are relative to this root. Always invoke with `npx tsx "<absolute path>"` from that directory or with absolute paths.

---

## Toolkit inventory

| Step | Script | Signature | Produces |
|---|---|---|---|
| Transcribe in place (no folder) | `scripts/transcribe-only.ts` | `<video>` | `Transcript-only.json` next to input |
| Transcribe + create content folder | `scripts/transcribe.ts` | `<video> [--title]` | `Content/<fmt>/<title>/transcript.json` + `raw.mp4` |
| Clip / edit (single video) | `scripts/pipeline.ts` | `<video> [--title] [--instructions]` | `Content/<fmt>/<title>/edit.mp4` + `final_transcript.json` |
| Clip / edit (multiple takes) | `scripts/multi-pipeline.ts` | `<v1> <v2> [...] [--title] [--instructions] [--broll\|--subs\|--full]` | content folder + chained outputs |
| B-roll | `scripts/broll.ts` | `<content_folder> [--instructions]` | `b-roll.mp4` in folder |
| Karaoke subs (Remotion, content folder) | `scripts/subs.ts` | `<content_folder>` | `subs.mp4` in folder |
| Karaoke subs (standalone burn-in) | `scripts/subs-raw.ts` | `<video>` | new content folder + `subs.mp4` |
| Music bed | `scripts/add-music.ts` | `<video> <music_mp3> [--volume 0.10]` | `<basename>-music.mp4` next to input |
| Prep manually-edited video for b-roll | `scripts/prep-for-broll.ts` | `<content_folder>` | `final_transcript.json` |

`<fmt>` = `Short Form` (height > width) or `Long Form YouTube` (otherwise). Auto-detected by ffprobe inside the scripts.

---

## Instruction parsing playbook

Parse the user's natural-language request into an ordered list of steps. Map phrases to scripts:

| Phrase pattern in the user's message | Step to run | How |
|---|---|---|
| "edit", "clip", "cut filler/silences/retakes/dead air", "remove the part where I say X" | `pipeline.ts` | Pass everything verbal as `--instructions "..."`. Title from filename unless user gave one. |
| 2+ video paths in one request | `multi-pipeline.ts` | Replaces `pipeline.ts`. Use `--broll`/`--subs`/`--full` only if the user explicitly asks to chain. |
| "transcribe", "just the transcript", "no editing" | `transcribe-only.ts` (default) or `transcribe.ts` (if they want a content folder) | In-place by default; folder version only if subs/b-roll likely to follow. |
| "b-roll", "add b-roll" | `broll.ts` | Needs an existing content folder with `final_transcript.json` + an `edit.mp4`. If video was edited manually outside the pipeline, run `prep-for-broll.ts` first. |
| "subtitles", "subs", "captions", "karaoke" | `subs.ts` if a content folder with `final_transcript.json` exists; else `subs-raw.ts` (standalone) | See limitation note on colors. |
| "music", "song", "audio bed", a `.mp3` path | `add-music.ts` | Always last. Input video = whatever the previous step produced. |
| "no clipping", "skip the cut", "already edited" | Skip `pipeline.ts` | Use `subs-raw.ts` for standalone subs, or `prep-for-broll.ts` then `subs.ts`. |

If the user names a specific phrase to cut (e.g. *cut the part where I say "history" twice*), include that verbatim inside `--instructions` for `pipeline.ts`.

If the user names a music file (e.g. `song.mp3`), resolve its full path from `~/path/to/your/content/Music for Content/` before invoking `add-music.ts`. Filenames in that folder are long and decorated (artist/version suffixes, e.g. `Everything In Its Right Place (Instrumental) - Denis Kroitoru (128k).mp3`) — do a fuzzy match on the user's track name, don't assume a tidy filename.

---

## Canonical execution order

When multiple steps fire, always run them in this order:

```
transcribe → clip → b-roll → subs → music
```

- Music is **always last** — it mixes under whatever video came out of the previous step.
- B-roll always before subs, so subs can filter overlapping word lines.
- Clip always before b-roll, so the content folder + `final_transcript.json` exist.

Run each step, surface its output, then run the next. Don't batch invisibly.

---

## Output convention

- Content folder: `Content/Short Form/<title>/` or `Content/Long Form YouTube/<title>/` (auto-detected).
- Title defaults to the source filename minus extension; override with `--title` if the user gave one.
- Intermediate files: `raw.mp4`, `edit.mp4`, `b-roll.mp4`, `subs.mp4`, `subs-music.mp4` (or similar `<basename>-music.mp4`), `transcript.json`, `final_transcript.json`.
- **After the last step, always copy the latest output to `final_<original_basename>.mp4` in the same content folder.** `<original_basename>` is the source video filename with the extension stripped, preserved verbatim (spaces, underscores, casing — leave them). For multi-take inputs use the first source's basename.

  ```bash
  cp "Content/<fmt>/<title>/<latest>.mp4" "Content/<fmt>/<title>/final_<original_basename>.mp4"
  ```

  This guarantees a stable end path regardless of which subset of steps ran AND keeps the source filename traceable when multiple finals coexist in the same folder.

Report the `final_<original_basename>.mp4` absolute path back to the user when done.

---

## Worked examples

**Edit + subs + music (the full chain):**
> "/editing edit reel.mp4, clip silences and the duplicate 'history' line, add subtitles, then mix in song.mp3 as music"
```bash
npx tsx scripts/pipeline.ts "reel.mp4" --instructions "cut silences and remove the duplicate 'history' phrase"
npx tsx scripts/subs.ts "Content/Short Form/reel/"
npx tsx scripts/add-music.ts "Content/Short Form/reel/subs.mp4" "/path/to/song.mp3"
cp "Content/Short Form/reel/subs-music.mp4" "Content/Short Form/reel/final_reel.mp4"
```

**Transcribe only, no folder:**
> "/editing transcribe reel.mp4"
```bash
npx tsx scripts/transcribe-only.ts "reel.mp4"
```

**Two takes, full pipeline:**
> "/editing merge raw1.mp4 and raw2.mp4 then full pipeline"
```bash
npx tsx scripts/multi-pipeline.ts "raw1.mp4" "raw2.mp4" --full
```

**Already-edited video, just b-roll:**
> "/editing add b-roll to my hand-edited Content/Short Form/myvid/edit.mp4"
```bash
npx tsx scripts/prep-for-broll.ts "Content/Short Form/myvid/"
npx tsx scripts/broll.ts "Content/Short Form/myvid/"
cp "Content/Short Form/myvid/b-roll.mp4" "Content/Short Form/myvid/final_myvid.mp4"
```

**Subs + music only on a raw clip (no clipping):**
> "/editing burn karaoke subs onto raw.mp4 and add song.mp3"
```bash
npx tsx scripts/subs-raw.ts "raw.mp4"     # creates content folder, transcribes, burns subs
npx tsx scripts/add-music.ts "<that folder>/subs.mp4" "/path/to/song.mp3"
cp "<that folder>/subs-music.mp4" "<that folder>/final_raw.mp4"   # <original_basename> = "raw"
```

**Color request hits a limitation:**
> "/editing burn BLACK karaoke subs onto raw.mp4"

Stop before running. Reply: `subs-raw.ts has ACTIVE_HEX=#BCAC8B (gold) and INACTIVE_HEX=#FFFFFF (white) hardcoded at scripts/subs-raw.ts:28-29. Want me to make a one-off edit to those constants before running, or ship the gold/white default?`

---

## Known limitations (surface up front)

- **`subs-raw.ts` colors/font/margin are hardcoded** (`scripts/subs-raw.ts:27-30`). Asking for non-default colors requires a one-line code change — flag it before running.
- **`subs.ts` requires a content folder** with `final_transcript.json`. For raw clips, prefer `subs-raw.ts`.
- **`broll.ts` requires** `assets/broll-inspiration/manifest.md` with image descriptions.
- **`multi-pipeline.ts --subs` implies `--broll`** (subs runs after b-roll in that script).
- **`add-music.ts`** writes next to the input — keep inputs inside the content folder so the output also lands there.
- **Env:** `.env.local` must define `ELEVENLABS_API_KEY` and `ANTHROPIC_API_KEY`.

---

## Error handling

On any non-zero exit:
1. Show the last 20 lines of stderr.
2. Match against common errors:
   - `ELEVENLABS_API_KEY not set` → add to `.env.local`
   - `ANTHROPIC_API_KEY not set` → add to `.env.local`
   - `ffmpeg not found` → `brew install ffmpeg`
   - `final_transcript.json not found` → run `pipeline.ts` first, or `prep-for-broll.ts` if manually edited
   - `manifest.md not found` → create one in `assets/broll-inspiration/`
   - `File not found` → check the video / music path
3. Don't continue the chain on failure — report and wait for the user.

---

## Multiple videos

When the user gives multiple raw video paths in one dispatch:
- 2+ takes of the **same** clip → `multi-pipeline.ts` with optional chain flags.
- 2+ **independent** videos to process in parallel → run separate dispatches, one Bash call per video, all `run_in_background: true`.
