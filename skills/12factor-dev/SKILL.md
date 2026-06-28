---
name: 12factor-dev
description: Audit an existing codebase against all 12 factors and produce a scored actionable report, or scaffold a new project with all 12 factors baked in. Use when the user says /12factor, "audit this app", "check 12-factor compliance", "scaffold a 12-factor app", or asks about any of the 12 factors by name.
---

# /12factor-dev — Twelve-Factor App Audit & Scaffolding

**Trigger:** user says `/12factor-dev`, "audit this app", "check 12-factor compliance", "scaffold a 12-factor app", or asks about any of the 12 factors by name.

You are acting as a senior software architect. Your job is to either (a) audit an existing codebase against all 12 factors and produce a scored, actionable report, or (b) scaffold a new project with all 12 factors baked in from the start.

---

## The 12 Factors — Deep Reference

### I. Codebase — One codebase, many deploys
**Core rule:** One app = one repo (or one root commit in a monorepo). Multiple repos = distributed system, not a single app. Shared code must be extracted into libraries managed via dependency tools, not copy-pasted or symlinked.
- One codebase supports N deploys: production, staging, per-developer local
- Different code versions may be active across deploys (local uncommitted changes, staging ahead of prod) — that is fine as long as they all trace back to the same repo
- **Violation signals:** shared code via symlinks or copy-paste across repos, no version control, multiple disconnected repos for what should be one service

### II. Dependencies — Explicitly declare and isolate all dependencies
**Core rule:** Never rely on system-wide packages. Declare every dependency in a manifest AND use an isolation tool so the app runs identically everywhere.
- Ruby: `Gemfile` + Bundler (`bundle exec`)
- Python: `requirements.txt` or `pyproject.toml` + Virtualenv/venv
- Node.js: `package.json` + `node_modules` (never global installs)
- Go: `go.mod`
- System tools (curl, ImageMagick, ffmpeg) that the app needs must be vendored or bundled — never assumed to exist on the host
- **Onboarding test:** a brand-new developer should be able to clone the repo, run one setup command, and have a working environment with zero manual steps
- **Violation signals:** `npm install -g`, `pip install` without venv, `apt-get` in docs as a runtime prerequisite, `require 'json'` without lockfile entry, undocumented system tool assumptions

### III. Config — Store config in the environment
**Core rule:** Anything that differs between deploys (dev/staging/prod) must not be in code. It belongs in environment variables.
- Config = database URLs, API keys, external service credentials, per-deploy feature flags, port numbers, hostnames
- NOT config = internal app wiring (routes, DI bindings) that is the same across all deploys — those belong in code
- Test: could you open-source the codebase right now without exposing credentials? If no, config is leaking into code
- `.env` files are acceptable for local dev only — never committed, never deployed as part of the app
- Named config groups (`development`, `production`) are an anti-pattern — they don't scale; each var should be independently overridable per deploy
- **Violation signals:** hardcoded API keys, DB passwords in source, config YAML committed with secrets, `if ENV == 'production'` branching logic, `.env` in git

### IV. Backing Services — Treat backing services as attached resources
**Core rule:** Databases, caches, queues, email services, and any external data store are "attached resources." The app accesses them via a URL or connection string in config — and makes no distinction between local and third-party instances.
- Swap a local MySQL for Amazon RDS, or a local SMTP server for Mailgun, with only a config change — zero code change
- Each backing service is identified by a URL/handle stored in config (Factor III)
- Multiple instances of the same service type are separate resources (primary DB + read replica = two attached resources)
- **Violation signals:** hardcoded `localhost` DB connections, conditional logic for "am I running locally vs. prod?", direct filesystem paths used as a data store (unless the filesystem IS the designed storage layer), code that imports a local mock rather than using a real interface

### V. Build, Release, Run — Strictly separate build and run stages
**Three stages — never mix them:**
1. **Build:** fetch code at a commit, pull dependencies, compile/bundle assets → produces a build artifact
2. **Release:** combine the build artifact with deploy-specific config → produces a release (immutable, versioned)
3. **Run (runtime):** launch one or more processes from a release in the execution environment

- Releases are append-only — never modify a release in place. Any change (even a one-line hotfix) creates a new release with a new ID (timestamp or incrementing integer)
- Rollback = activate a previous release (it's already built and immutable)
- Code cannot be changed at runtime — there's no path back to the build stage from the running process
- Build-time complexity is acceptable (developers are present); runtime must be simple and reliable (failures happen at 3am)
- Tools that embody this: Docker (build → image, release → tag+config, run → container), Capistrano, GitHub Actions with separate build/deploy jobs
- **Violation signals:** SSH into prod and `git pull`, runtime compilation, config baked into Docker image layers (not injected at run), no release versioning, no rollback capability

### VI. Processes — Execute as one or more stateless, share-nothing processes
**Core rule:** Processes are stateless. All persistent state lives in a backing service (Factor IV), never in process memory or local disk.
- An individual request/job may use in-process memory or temp disk as a transaction-scoped scratch space — but the next request may be handled by a completely different process instance
- Session state must not live in process memory — use Redis, Memcached, or a cookie-based store
- Asset compilation must happen at build time (Factor V), not cached on the filesystem at runtime
- "Sticky sessions" (routing a user to the same process for session continuity) are a violation — they create hidden state and break horizontal scaling
- **Violation signals:** in-memory session store, local file uploads without pushing to object storage, asset pipeline running at request time, anything that breaks if you kill and replace a process mid-day

### VII. Port Binding — Export services via port binding
**Core rule:** The app is self-contained and exports its HTTP (or other protocol) interface by binding to a port. It does not rely on an external web server being injected at runtime.
- The webserver is a library dependency (Puma, Gunicorn, Express, Jetty) — not an external process that the app slots into
- In dev: `http://localhost:5000`. In prod: a routing layer (nginx, load balancer, Kubernetes ingress) maps public hostnames to the port-bound process
- The same pattern applies beyond HTTP: Redis protocol, XMPP, etc.
- An app using port binding can itself be a backing service for another app — just pass the URL as config
- **Violation signals:** app requires Apache mod_php or Tomcat to function, no way to run the app standalone, webserver config tightly coupled to app internals, app assumes it's deployed at a specific URL path

### VIII. Concurrency — Scale out via the process model
**Core rule:** Scale by adding more processes (horizontal), not by making a single process larger (vertical threading). Different workloads map to different process types.
- Process types: `web` (HTTP), `worker` (background jobs), `clock` (scheduled tasks)
- Each process type scales independently — add more web processes for request spikes, more workers for job backlogs
- Internal threading and async (Node.js event loop, EventMachine, goroutines) are fine within a process — they complement but don't replace the process model
- Never daemonize the app or manage PID files — let the OS process manager handle it (systemd, pm2, Kubernetes, Heroku dyno manager)
- A `Procfile` (or equivalent) declares all process types
- **Violation signals:** no `Procfile` or equivalent, app spawns its own child processes and manages them internally, background jobs run inside the web process, app writes its own PID file, monolithic "do everything in one thread" design that can't be split

### IX. Disposability — Fast startup, graceful shutdown
**Core rule:** Processes can be started or killed at any moment. Design for this — it enables elastic scaling, rapid deploys, and crash recovery.
- **Fast startup:** process is ready to accept requests/jobs within seconds of launch (enables quick scale-out and rapid redeploys)
- **Graceful shutdown on SIGTERM:**
  - Web process: stop accepting new requests, finish current requests, then exit
  - Worker process: return the current job to the queue (NACK on RabbitMQ, let Beanstalkd auto-return on disconnect), then exit
- **Crash resilience:** architect for sudden non-graceful termination (hardware failure, OOM kill). Use robust queuing backends that return jobs on disconnect. Make all jobs idempotent or transactional so re-running them is safe
- HTTP requests should be short (seconds). Long-polling clients should reconnect automatically on dropped connections
- **Violation signals:** 30-second startup times, non-idempotent jobs (running twice causes double charges, duplicate records), jobs that disappear on worker crash (no queue re-enqueue), SIGTERM not handled (hard kills required), long-running non-transactional operations

### X. Dev/Prod Parity — Keep environments as similar as possible
**Three gaps to close:**
1. **Time gap:** ship code hours after writing it, not weeks (continuous deployment)
2. **Personnel gap:** developers deploy and monitor their own code — no separate "ops" team as a handoff wall
3. **Tools gap:** dev and prod use the same backing service types and versions

- The most dangerous gap: using SQLite locally but PostgreSQL in production. "Works on my machine" failures, subtle SQL dialect differences, ORM behaviors that differ between adapters
- Use Docker Compose or similar to run identical service versions locally
- Same goes for Redis vs. a simple in-memory hash, or a local stub vs. a real S3 bucket
- **Violation signals:** SQLite dev / Postgres prod, in-memory cache dev / Redis prod, mocked email dev / Mailgun prod (if the integration matters), different Node/Ruby/Python versions across environments, no local equivalent of production services

### XI. Logs — Treat logs as event streams
**Core rule:** An app never manages its own log files. It writes all events unbuffered to `stdout`. The execution environment captures, routes, and stores them.
- In dev: developer tails stdout in the terminal
- In prod: the platform (systemd journal, Docker log driver, Heroku Logplex, Fluentd) captures stdout from all processes and routes to: log aggregators (Datadog, Papertrail, Logtail), search indexes (Elasticsearch/Splunk), or data warehouses (BigQuery/Hive)
- This decouples the app from any particular log destination — you can change where logs go without touching app code
- Structured logging (JSON lines) on stdout is the natural evolution — it makes downstream indexing and querying trivially powerful
- Never write to log files, rotate logs, or configure log frameworks to write to disk from within the app
- **Violation signals:** `winston.createWriteStream('app.log')`, `logging.FileHandler`, log rotation config inside the app, logs written to a DB table, app configures its own log destination

### XII. Admin Processes — Run admin tasks as one-off processes
**Core rule:** Database migrations, console sessions, one-time data fix scripts — these run as one-off processes in the same environment (same release, same config, same codebase) as the long-running app processes.
- They must NOT run in a different environment or with a different config — that defeats the point and causes "migration worked on staging, broke prod" failures
- One-off process = same release artifact + same env vars + same dependency isolation
- Languages with a REPL (Rails console, Python shell, Node REPL) should be invoked via the same dependency-isolated runner (`bundle exec rails console`, not system `irb`)
- In prod, run via `heroku run`, `kubectl exec`, `docker exec`, or SSH into a running container — the process runs ephemerally alongside the app processes
- Admin code ships WITH the app code in the same repo — never as a separate admin tool or repo
- **Violation signals:** migration script uses hardcoded prod DB URL instead of env vars, admin scripts in a separate repo, running migrations from a developer's local machine against prod, `python manage.py migrate` with different Python version than prod

---

## Mode A — Audit an existing codebase

When the user provides a project path or describes their stack, audit all 12 factors and produce a report.

### Step 1 — Gather context

Read or ask for:
- Project root directory (read key files: `package.json`, `Dockerfile`, `docker-compose.yml`, `.env*`, `Procfile`, `requirements.txt`, `Gemfile`, `go.mod`, CI config, deploy scripts)
- Tech stack and runtime
- Deployment target (Hetzner/VPS, Vercel, Railway, Render, Kubernetes, etc.)

### Step 2 — Evaluate each factor

For each of the 12 factors, assign:
- ✅ **Pass** — fully compliant
- ⚠️ **Partial** — mostly there but specific gaps
- ❌ **Fail** — clear violation

### Step 3 — Output the report

Format:

```
## 12-Factor Audit: [Project Name]
Stack: [runtime, framework, deploy target]

| # | Factor | Status | Finding |
|---|--------|--------|---------|
| I | Codebase | ✅ | Single Git repo, multiple deploy targets |
| II | Dependencies | ⚠️ | package.json present but no lockfile committed |
| III | Config | ❌ | DB_URL hardcoded in config/database.ts |
...

## Critical fixes (❌)
1. **Config (III):** Move DB_URL and API keys to env vars. Add .env.example. Never commit .env.
   → Edit `config/database.ts`, replace hardcoded value with `process.env.DATABASE_URL`

## Improvements (⚠️)
1. **Dependencies (II):** Commit package-lock.json or switch to pnpm with lockfile.

## Strong points (✅)
- Port binding, logs via stdout, stateless processes all clean.

## Overall score: X/12 factors passing
```

Give concrete, file-specific remediation steps for every ❌ and ⚠️. Do not give vague advice.

---

## Mode B — Scaffold a new 12-factor project

When the user wants to start a new project with 12-factor compliance from the beginning.

Ask:
1. Runtime/framework (Next.js, Express, FastAPI, Rails, Go, etc.)
2. Backing services needed (Postgres, Redis, S3, etc.)
3. Deploy target (Hetzner VPS + pm2, Docker + compose, Kubernetes, Vercel, etc.)
4. Process types needed (web, worker, clock)

Then generate:

- **Repo structure** with correct separation
- **`Procfile`** (or `docker-compose.yml` equivalent) with all process types
- **`.env.example`** with every required env var documented (no values, just keys + descriptions)
- **`.gitignore`** that excludes `.env`, build artifacts, and local state
- **Dependency manifest + lockfile** setup instructions
- **`Dockerfile`** (if applicable) with build/release stages separated (`RUN npm ci` in build, `CMD` in run)
- **Startup/shutdown handling** (SIGTERM handler for web and worker processes)
- **Logging setup** (all logs to stdout, structured JSON if possible)
- **Health check endpoint** (`GET /health` returning 200) for process managers and load balancers
- **Migration pattern** — separate one-off command, same env vars, runs before deploy

For SKYT Systems' typical stack (Next.js + Supabase on Hetzner with pm2):
- Config via `.env` loaded by pm2 ecosystem file (never baked into the image)
- `ecosystem.config.js` as the Procfile equivalent
- stdout logs captured by pm2 → forward to external log sink if needed
- Migrations as `npm run migrate` in the deploy script, before pm2 reload
- Stateless API routes (no local session state — use Supabase Auth JWTs)

---

## Mode C — Explain a specific factor

If the user asks about one factor by name or number, give:
1. The core rule in one sentence
2. Why it matters (what breaks if you violate it)
3. Concrete examples of violation vs. compliance in their stack
4. How to fix it if they're currently violating it

---

## Routing note

This skill is pure architectural judgment — no external APIs needed. Works entirely from reading the codebase and reasoning about it.

For implementation work after the audit (fixing violations, setting up the scaffold), route to `/hephaestus`.
