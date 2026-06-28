# Claude Code Skills — Public Library

A collection of 60 Claude Code skills covering content creation, automation, web development, CRM, productivity, and AI system building. These are the skills I use daily to run my AI automation agency. Use them as-is or as a starting point for your own.

---

## What are skills?

Skills are instruction sets for Claude Code that get invoked with a slash command (e.g. `/morning`, `/carousel-generator`). Install them by placing the skill folder in `~/.claude/skills/`. Claude Code automatically discovers and loads them.

---

## Quick Install

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/claude-code-skills ~/.claude/skills-public

# Copy the skills you want into your skills directory
cp -r ~/.claude/skills-public/skills/morning ~/.claude/skills/
cp -r ~/.claude/skills-public/skills/wrap-up ~/.claude/skills/

# Or copy all of them at once
cp -r ~/.claude/skills-public/skills/. ~/.claude/skills/
```

After copying, restart Claude Code or start a new conversation — skills are loaded automatically.

---

## Setup & Placeholders

Several skills reference IDs and URLs that are specific to your accounts. Search each SKILL.md for these placeholders and replace with your values before use:

| Placeholder | What to put there |
|---|---|
| `YOUR_GHL_LOCATION_ID` | GoHighLevel sub-account Location ID (Settings → Business Info) |
| `YOUR_MAIN_PIPELINE_ID` | GHL Pipeline ID (from Opportunities → Pipelines API) |
| `YOUR_PRIMARY_CALENDAR_ID` | GHL Calendar ID |
| `YOUR_NOTION_QUARTERLY_GOALS_DB_ID` | Notion Database ID for your quarterly goals |
| `YOUR_NOTION_TASKS_DATA_SOURCE_ID` | Notion Data Source ID for your tasks database |
| `YOUR_NOTION_CONTENT_DB_ID` | Notion Database ID for your content schedule |
| `YOUR_NOTION_CONTENT_DS_ID` | Notion Data Source ID for your content database |
| `YOUR_GDRIVE_PARENT_FOLDER_ID` | Google Drive folder ID for content uploads |
| `YOUR_SERVER_IP` | Your Hetzner (or other) VPS IP address |
| `yourdomain.com` | Your domain |
| `@yourhandle` | Your Instagram/social handle |
| `https://your-n8n-domain.com` | Your n8n instance URL |
| `YOUR_GHL_DEMO_GATE_WEBHOOK_URL` | GHL webhook URL for demo gate form submissions |

### Environment Variables

Most API-connected skills read credentials from environment variables. Add these to `~/.zshrc` or a `~/.claude/secrets.env` file:

```bash
# GHL / LeadConnector
export GHL_ACCESS_TOKEN="pit-xxxxxxxxxxxx"

# Notion
export NOTION_API_TOKEN="secret_xxxxxxxxxxxx"

# Google (OAuth)
export GOOGLE_CLIENT_ID="xxxx.apps.googleusercontent.com"
export GOOGLE_CLIENT_SECRET="GOCSPX-xxxx"
export GOOGLE_REFRESH_TOKEN="1//xxxx"

# Todoist
export TODOIST_API_TOKEN="xxxxxxxxxxxx"

# n8n
export N8N_API_KEY="your-n8n-api-key"

# Supabase (if using WHOOP/health data integration)
export NEXT_PUBLIC_SUPABASE_URL="https://xxxx.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xxxx"
```

---

## Skills Directory

### Daily Operating System

| Skill | Trigger | What it does |
|---|---|---|
| **morning** | `/morning` or "good morning" | Daily briefing: pulls live pipeline (GHL), today's calendar, Todoist tasks, quarterly goals, and WHOOP health data. Delivers a structured brief with the single highest-leverage move for the day. Requires GHL, Google Calendar, Todoist, and Notion env vars. |
| **wrap-up** | `/wrap-up` or "end of day" | End-of-day review: marks tasks done, logs habits/sales/content metrics, reviews tomorrow's calendar and Todoist, proposes tomorrow's plan, and writes everything to a Notion daily scoreboard. Full CRUD on Todoist. Requires same env vars as morning. |
| **strategize** | `/strategize` | Quarterly and weekly goal planning session. Pulls active goals from Notion, runs a structured review, and updates the plan. |
| **frequency** | `/frequency` or "get me back on track" | Identity-level motivation reset. Reads your personal vision file (`~/path/to/your/second-brain/Vision/YourHighestSelf.md`) and channels your highest self back at you. Fully personal — customize the file path and vision doc. |

### Content Creation

| Skill | Trigger | What it does | Dependencies |
|---|---|---|---|
| **carousel-generator** | `/carousel-generator` | Static Instagram carousels (1080×1350 PNG) via HTML + Playwright. Topic prompt, video transcript, or reference screenshot → 5–7 branded slides. | Playwright (`pip install playwright && playwright install chromium`) |
| **motion-carousel** | `/motion-carousel` | Animated Instagram carousels — per-slide MP4s + PNG fallbacks via Remotion. Three showpiece archetypes: live-typing terminal demos, kinetic typography, data-flow diagrams. | Node.js, Remotion (`npm install` in `motion-carousel/remotion/`) |
| **motion-reel-carousel** | `/motion-reel-carousel` | Same as motion-carousel but renders as a single 1080×1920 Reel MP4 — carousel as a swipe-animated video. Best for algorithmic reach. | Same as motion-carousel |
| **yt-carousel** | `/yt-carousel <url>` | YouTube URL → on-brand carousel. Fetches transcript, extracts key insights, builds slides. Supports multiple URLs in parallel. | Playwright, YouTube transcript scripts |
| **shortform-content** | `/shortform-content` | Short-form video scripting — hooks, body, CTA, structured for vertical video. | None |
| **longform-content** | `/longform-content` | Long-form content scripting and structuring. | None |
| **schedule-content** | `/schedule-content` | Schedules finished content to a Notion content calendar. Uploads videos to Google Drive, creates Notion rows, and optionally fires n8n webhook for immediate posting. Replaces `YOUR_N8N_WEBHOOK_URL` and Notion IDs before use. | Google Drive, Notion, n8n (optional) |
| **fathom-content-ideas** | `/fathom-content-ideas` | Generates content ideas from Fathom call recordings and meeting notes. | None |
| **linkedin** | `/linkedin` | LinkedIn post writing and optimization. | None |
| **meta-ads** | `/meta-ads` | Meta (Facebook/Instagram) ad copy and creative strategy. | None |

### Strategy & Coaching

| Skill | Trigger | What it does |
|---|---|---|
| **advisor** | `/advisor` | Strategic business advisor persona. Revenue, offers, prioritization, pipeline decisions. |
| **business-strategy-advisor** | `/business-strategy-advisor` | Deeper strategy sessions — market positioning, offer design, competitive analysis. |
| **coach** | `/coach` | Performance coaching persona. Goal accountability, mindset, execution. |
| **health-habits-coach** | `/health-habits-coach` | Health, habits, training, sleep, and recovery coaching. Pairs well with WHOOP data in `/morning`. |
| **growth** | `/growth` | Growth strategy — acquisition channels, conversion, retention. |
| **content-marketing-growth** | `/content-marketing-growth` | Content-led growth strategy and planning. |
| **ghl-awakening-growth** | `/ghl-awakening-growth` | GHL-specific growth playbooks for outreach and CRM-driven sales. |

### CRM — GoHighLevel (GHL)

> **Prerequisites:** `$GHL_ACCESS_TOKEN` env var set. Replace `YOUR_GHL_LOCATION_ID`, `YOUR_MAIN_PIPELINE_ID`, `YOUR_PRIMARY_CALENDAR_ID` in `ghl-mcp/SKILL.md`.

| Skill | Trigger | What it does |
|---|---|---|
| **ghl-mcp** | `/ghl-mcp` | Full read/write access to your GHL sub-account via LeadConnector REST API. Contacts, pipelines, opportunities, tags, custom fields, calendars. All via `curl` (Cloudflare blocks Python). Previews destructive ops before executing. |
| **ghl-survey-form-builder** | `/ghl-survey-form-builder` | Build GHL survey and form structures programmatically. |

### Automation — n8n & Make.com

> **Prerequisites:** `$N8N_API_KEY` env var, `N8N_BASE_URL` set in skill to your n8n instance URL.

| Skill | Trigger | What it does |
|---|---|---|
| **n8n-dev** | `/n8n` | Build, debug, and manage n8n workflows. Create/update workflows via API, inspect executions, debug errors. Full node library reference included. |
| **make-to-n8n-dev** | `/make-to-n8n-dev` | Bulk-migrate Make.com scenarios to n8n. Pulls blueprints via Make API, converts them, uploads to n8n, flags unmapped modules. |
| **make.com** | `/make.com` | Make.com scenario building and debugging. |
| **routines** | `/routines` | Create and manage Claude Code cloud routines — scheduled/webhook-triggered remote agents. |

### Web Development

| Skill | Trigger | What it does | Dependencies |
|---|---|---|---|
| **web-app-starter-dev** | `/web-app-starter` | Scaffolds production-ready web apps. Config-driven, design-token-based, multi-tenant-ready. Next.js + Supabase by default. Folder structure, UI primitives, typed config layer. | Node.js, Next.js |
| **frontend-design-dev** | `/frontend-design` | Build high-quality frontend interfaces and components. Avoids generic AI aesthetics. | None |
| **hetzner-dev** | `/hetzner` | Deploy Next.js/Node apps to a Hetzner VPS with pm2 + nginx + certbot. Step-by-step guided or full SSH automation. Replace `YOUR_SERVER_IP` and `yourdomain.com` before use. | SSH access to your VPS |
| **website-cloner-dev** | `/website-cloner` | Clone any live website into a pixel-faithful static site from a URL. Extracts design tokens, DOM, assets, fonts. For demos, sales assets, lead magnets. | Playwright |
| **skyt-demo-builder-dev** | `/skyt-demo-builder` | Builds frontend-only prospect demo apps. No backend — everything mocked. GHL gate form included. Replace `YOUR_GHL_DEMO_GATE_WEBHOOK_URL` in `references/gate.md`. | Node.js, Next.js |
| **skyt-website-style-dev** | `/skyt-website-style` | Applies a specific dark agency visual style (animated gradient, frosted glass, gold accents, Poppins) to any web UI. Customizable — point it at your own codebase. | None |
| **ceo-dashboard-style-dev** | `/ceo-dashboard-style` | Dark modern SaaS style system for dashboards and internal tools. | None |
| **web-design-guidelines-dev** | `/web-design-guidelines` | Reviews UI code against web interface best practices: accessibility, UX patterns, responsiveness. | None |
| **systems-engineering-builder-dev** | `/systems-engineering-builder` | Architecture and systems engineering guidance for complex builds. | None |
| **12factor-dev** | `/12factor` | Audits a codebase against the 12-factor app methodology. Scores each factor, produces an actionable report. Or scaffolds a new 12-factor-compliant project. | None |
| **builder-dev** | `/builder` | General-purpose app builder persona. | None |

### Google Workspace

> **Prerequisites:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` env vars. Run `schedule-content/reauth-drive.sh` to generate a refresh token.

| Skill | Trigger | What it does |
|---|---|---|
| **gmail** | `/gmail` | Read, draft, send, and organize Gmail. |
| **google-calendar** | `/google-calendar` | Read and create Google Calendar events. Create-only (moves/deletes must be done manually). |
| **google-sheets** | `/google-sheets` | Read, write, and fix formulas in Google Sheets. Handles errors (#REF!, #DIV/0!, etc.), builds trackers, P&Ls, dashboards. |

### Notion

> **Prerequisites:** `$NOTION_API_TOKEN` env var. Replace Notion DB/DS IDs in relevant skills.

| Skill | Trigger | What it does |
|---|---|---|
| **notion-api** | `/notion-api` | Full Notion API reference. Read/create/update/delete pages, databases, blocks, comments. |
| **notebook-to-obsidian** | `/notebook-to-obsidian` | Converts Notion exports or notebooks into clean Obsidian-compatible markdown. |

### Obsidian

| Skill | Trigger | What it does |
|---|---|---|
| **obsidian-markdown** | `/obsidian-markdown` | Create/edit Obsidian-flavored markdown: wikilinks, callouts, embeds, frontmatter, properties. |
| **obsidian-cli** | `/obsidian-cli` | Interact with Obsidian vaults via CLI. Read, search, create notes. Supports plugin development and debugging. |
| **obsidian-bases** | `/obsidian-bases` | Create and edit Obsidian Bases (.base files) — database-style views with filters, formulas, summaries. |

### Productivity & Task Management

| Skill | Trigger | What it does | Prerequisites |
|---|---|---|---|
| **todoist** | `/todoist` | Full CRUD on Todoist tasks. Create, update, complete, delete. Priority management. | `$TODOIST_API_TOKEN` |
| **airtable** | `/airtable` | Read/write Airtable bases — records, filters, pagination, create, update, delete. | `$AIRTABLE_PAT` (add to env) |
| **json-canvas** | `/json-canvas` | Create and edit Obsidian Canvas files (.canvas). Nodes, edges, groups, connections. | None |
| **brainstorming** | `/brainstorming` | Structured ideation before implementation. Explores requirements, intent, and design before code. | None |

### Productivity Tools

| Skill | Trigger | What it does |
|---|---|---|
| **ubersicht-wallpaper-dev** | `/ubersicht-wallpaper` | Build and modify Übersicht desktop widgets for macOS — live wallpapers that pull data from files or APIs. Customise the file path in `references/recipes.md`. |
| **find-skills** | `/find-skills` | Helps discover skills for a given task. Searches the registry and suggests what to install. |
| **skill-creator-dev** | `/skill-creator` | Create new skills from scratch, modify existing ones, run evals to benchmark performance. Includes grader agents and variance analysis. |

### Editing & Video

> **Prerequisites:** Editing workflow project set up at `~/path/to/your/projects/editing-workflow`. See that project's README for dependencies (ffmpeg, whisper, Node.js).

| Skill | Trigger | What it does |
|---|---|---|
| **editing** | `/editing` | Full video editing pipeline: transcribe → clip silences → add b-roll → add subtitles → mix music → export. Dispatcher for the editing-workflow scripts. |

---

## Ponytail Skills (Custom App Dev)

A suite of skills for building and maintaining a specific Next.js SaaS app pattern ("Ponytail"). Useful as a reference for structured feature development on a multi-tenant app.

| Skill | Trigger | What it does |
|---|---|---|
| **ponytail-dev** | `/ponytail` | Core dev skill for the Ponytail app pattern. |
| **ponytail-audit-dev** | `/ponytail-audit` | Audit the Ponytail codebase for issues. |
| **ponytail-gain-dev** | `/ponytail-gain` | Feature additions to the Ponytail pattern. |
| **ponytail-debt-dev** | `/ponytail-debt` | Tech debt tracking and cleanup. |
| **ponytail-review-dev** | `/ponytail-review` | Code review for Ponytail. |
| **ponytail-help-dev** | `/ponytail-help` | Developer help and documentation for Ponytail. |

---

## Customizing Brand-Specific Skills

The carousel and motion skills are locked to a specific visual brand (dark green `#303b2f`, gold `#BCAC8B`, Poppins, `@yourhandle`). To use them for your own brand:

1. Edit `carousel-generator/references/brand.md` — update colors, handle, font
2. Edit `motion-carousel/remotion/src/theme.ts` — update color tokens
3. Replace `@yourhandle` with your handle across the skill files:
   ```bash
   grep -rl "@yourhandle" ~/.claude/skills/ | xargs sed -i '' 's|@yourhandle|@youractualhandle|g'
   ```
4. Swap `assets/profile.png` with your own profile photo

---

## Contributing

PRs welcome. If you build a skill that's genuinely reusable (not tied to a specific account or domain), open a PR and I'll review it.

---

## License

MIT — use freely, modify as needed, no attribution required.
