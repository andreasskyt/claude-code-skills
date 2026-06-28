# Pricing — Make.com → n8n Migration

Internal reference. Not shown to clients.

## Per-scenario complexity tiers

| Tier | Looks like | Auto-translate rate | QA time | Price |
|---|---|---|---|---|
| **Simple** | Single trigger → 2–5 modules, no branching, standard apps (Gmail, Sheets, Slack) | ~90% | 15–30 min | €150–250 |
| **Medium** | 5–15 modules, routers/filters, one or two iterators, mainstream apps | ~75% | 60–90 min | €350–550 |
| **Complex** | Iterators + aggregators with custom grouping, nested routers, custom IML, webhooks chained into multi-app flows, error handlers, data store usage | ~50–60% | 2–4 hrs | €700–1200 |

## Sizing assumptions for ~100 scenarios

Typical mix in a mature Make account:
- 50% simple → 50 scenarios × €200 = €10,000
- 35% medium → 35 scenarios × €450 = €15,750
- 15% complex → 15 scenarios × €900 = €13,500

Plus fixed-cost line items:
- Discovery, audit, mapping table customization, tooling setup: **€2,500–4,000**
- Webhook re-registration coordination (each source system points at Make → must point at n8n): **€1,500–3,000**
- Final acceptance testing + 2-week post-cutover support: **€2,000–3,500**

**Total range: €45k–50k all-in for ~100 scenarios.**

## Recommended pricing strategies (pick one)

### A. Two-phase (LOWEST RISK for SKYT)
- **Phase 1 — Discovery + 10-scenario pilot:** €4,000–6,000 flat. Confirms tooling works, exposes complexity distribution, builds trust.
- **Phase 2 — Full migration:** Quote after pilot with real data. Likely €35–45k for remaining 90.

This protects you from underestimating. Most migrations look simple until you hit the third weird Make pattern.

### B. Tiered project price
- **€25,000** — bronze: tooling-only, client does their own QA. Risky positioning.
- **€38,000** — silver: full migration + QA, no post-cutover support.
- **€55,000** — gold: migration + QA + 30 days post-cutover support + on-call.

### C. Per-scenario menu
Charge client per actual scenario after audit:
- Simple €250 / Medium €450 / Complex €900
- Plus €5,000 setup + €3,000 cutover support
- Lets client see exactly what they're paying for, gives them an off-ramp on rarely-used scenarios.

## Floor pricing (never go below)

For a 100-scenario job: **€25,000.** Below that, your hourly rate drops below €100 and you eat the unknowns. Walk away rather than discount below €25k.

## Sweet spot anchor

**€38,000–45,000** with phased delivery (10-scenario pilot at €5k, balance after). This is the position to anchor in proposals.

## Value framing for the client

A client running 100 Make scenarios is on the Pro or Teams plan:
- Make Teams: $29/mo per team + ops fees, easily $300–800/mo for that scale
- Annual Make spend: €4,000–10,000/yr
- Self-hosted n8n on Hetzner: €15–30/mo

**Annual savings: €3,500–9,500.** Migration pays back in 3–5 years on tooling alone — but the real value is **data sovereignty, no per-operation pricing, unlimited scale.** Frame the pitch on sovereignty + scalability, not pure cost.

## Red flags that push pricing higher

- Heavy use of Make's Data Stores (no direct n8n equivalent — needs Postgres/Redis substitute)
- Custom Make apps the client built themselves
- Mission-critical workflows with no downtime tolerance (needs parallel-run cutover)
- Scenarios that consume >1000 ops/day (n8n must be sized accordingly — Hetzner CX22 won't cut it)
- Client wants the migration done in <4 weeks (rush premium: +25%)

## Red flags that lower the job's value (don't take it)

- Client refuses to give API access — you'll be screenshot-translating
- Client expects 1:1 visual parity in n8n (n8n's UI is different; manage expectations)
- Many scenarios use legacy Make modules deprecated in newer versions (translation table won't cover them)
