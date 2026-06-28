---
name: make-to-n8n-dev
description: Bulk-migrate Make.com scenarios to self-hosted n8n. Pulls all scenario blueprints via Make REST API, runs them through the Kohnnn open-source converter (imported as Python modules, not via UI), uploads the resulting n8n workflows to a self-hosted n8n instance via its REST API, leaves them inactive for QA, and writes a `needs_review.md` flagging modules/expressions that didn't map cleanly. Use this skill whenever Andreas (or a client of his) wants to move automations off Make.com onto n8n, says "migrate from Make", "convert Make scenarios", "move client off Integromat", or similar.
---

# make-to-n8n — Make.com → self-hosted n8n migration

## Tool Selection Framework

**Quadrant:** Needs AI judgment + attended → **Claude Skill** (this skill).
Bulk extract + upload are deterministic Bash. The judgment lives in (a) per-scenario QA after translation and (b) deciding what to do with unmapped Make modules.

## Workflow

Run the four phases in order. Each phase writes to a working directory; nothing is destructive on the client's Make or n8n until phase 3 (upload), and even then workflows stay **inactive**.

### Phase 0 — Setup (once per client)

```bash
./scripts/setup.sh <client_slug>
```

Prompts for and writes to `~/.claude/skills/make-to-n8n/clients/<client_slug>/.env`:

- `MAKE_API_TOKEN` — created in Make → Profile → API tokens. Scopes needed: `scenarios:read`, `blueprints:read`, `teams:read`.
- `MAKE_ZONE` — e.g. `eu1.make.com`, `us1.make.com`, `eu2.make.com`. Ask the client.
- `MAKE_TEAM_ID` — found in URL when viewing their team dashboard.
- `N8N_BASE_URL` — e.g. `https://n8n.client.com`.
- `N8N_API_KEY` — created in n8n → Settings → n8n API.

Also clones the Kohnnn converter into `~/.claude/skills/make-to-n8n/vendor/make-to-n8n-converter/` if not already present and `pip install -r requirements.txt` into a local venv.

### Phase 1 — Extract (Make → JSON files)

```bash
./scripts/extract.sh <client_slug>
```

- Lists all scenarios in the team via `GET /api/v2/scenarios?teamId={id}`.
- For each scenario, fetches the blueprint via `GET /api/v2/scenarios/{id}/blueprint`.
- Writes one file per scenario to `clients/<client_slug>/blueprints/<scenario_id>_<slug>.json`.
- Also writes `manifest.json` mapping scenario_id → name, folder, active/inactive, scheduling type, module count.

**Stop here and review the manifest.** Confirm scenario count matches client's expectation. If it doesn't, the API token probably lacks team access.

### Phase 2 — Translate (Make JSON → n8n JSON)

```bash
./scripts/translate.py <client_slug>
```

For each blueprint:
1. Imports `vendor/make-to-n8n-converter/backend/converter/{parser,mapper,transformer,generator}` directly.
2. Runs blueprint → n8n workflow JSON.
3. Writes to `clients/<client_slug>/n8n_workflows/<scenario_id>_<slug>.json`.
4. Captures any `unmapped_module` or `unsupported_expression` warnings from the converter into a per-workflow `.warnings.json` sidecar.

After all scenarios are translated, the script aggregates warnings into `clients/<client_slug>/needs_review.md` — a sorted list of every unmapped module type and which scenarios use it, so you know what to hand-fix.

**Stop here and review `needs_review.md`.** Decide:
- Which unmapped modules need a custom mapping added to `reference/module_mapping_overrides.json` (then re-run phase 2).
- Which scenarios you'll hand-translate manually because they're too custom.
- Which scenarios to skip entirely (rarely used, deprecated, or client wants to retire).

### Phase 3 — Upload (n8n JSON → self-hosted n8n)

```bash
./scripts/deploy.sh <client_slug>
```

- For each file in `n8n_workflows/`, `POST /api/v1/workflows` to the client's n8n.
- **All workflows uploaded with `active: false`.** Activation is a manual decision per scenario after QA.
- Tags each workflow with `migrated-from-make` and the original Make scenario ID (as a tag or in the workflow description) so you can cross-reference later.
- Writes `clients/<client_slug>/deployment.log` with `n8n_workflow_id ← make_scenario_id` pairs.

### Phase 4 — Verify (manual)

Open each workflow in n8n UI. Spot-check:
- Trigger node is correctly configured (webhooks need URL re-registration in source systems!).
- Credentials are reconnected — Make and n8n use different credential systems, so OAuth/API key fields will be empty.
- Iterators/aggregators (Make's `BasicRouter`, `Iterator`, `Aggregator`) translated to n8n's `Loop Over Items` / `Merge` / `SplitInBatches` correctly.
- Custom IML functions translated to JS expressions.

Only flip `active: true` after a successful test run.

## Known limitations (tell the client up front)

- **Webhooks must be re-registered.** Source systems (Stripe, Typeform, etc.) point to Make's webhook URLs. After migration, the client updates each source to point to the new n8n webhook URL. The skill outputs `webhook_reregistration.md` listing every webhook that needs updating.
- **Credentials don't transfer.** Every connection has to be re-authorized in n8n.
- **Complex Make-only modules (Iterator with custom collection logic, BasicAggregator with grouping, custom IML beyond simple math/string) may need hand-tuning.** Budget 30-60 min QA per complex scenario.
- **Realistic auto-translation rate: 70-85%.** The rest is manual cleanup.

## Pricing rule-of-thumb (for Andreas's reference)

See `reference/pricing_notes.md` for the rate sheet and per-scenario complexity tiers.

## When NOT to use this skill

- Client has <10 scenarios → just rebuild manually, faster than tooling overhead.
- Client is on Make free tier → blueprint export is paid-only; they need to upgrade temporarily or you rebuild from screenshots.
- Client needs to keep Make running in parallel during cutover → that's a different problem (dual-write architecture). This skill assumes hard cutover.
