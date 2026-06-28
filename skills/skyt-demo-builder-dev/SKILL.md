---
name: skyt-demo-builder-dev
description: Build a frontend-only, fully-clickable DEMO app for SKYT Systems whose sole purpose is to show prospects the value of a system Andreas builds and the services he provides — a sales/lead-magnet asset, never a real product. Use whenever Andreas asks to "build a demo", "make a demo site", "spin up a demo", scaffold something for a sales call or lead magnet, or build a SKYT demo subdomain (e.g. YOUR_DEMO_SUBDOMAIN.yourdomain.com). These demos have NO backend — everything is mocked in the frontend so prospects can click around and feel the product. Andreas decides which demo to build and describes the scope; the skill reads the live "Menucard" database in Notion for context, and writes build + backend documentation BACK into Notion as the demo is built. Trigger this even when the request just names a system and a subdomain without saying the word "demo".
---

# SKYT Demo Builder

This skill builds **prospect-facing demo apps** for SKYT Systems. A demo exists for one reason: to **show the value** of a system Andreas builds and the services he provides. On a sales call (or as a lead magnet) a prospect clicks around a polished, realistic version of the system and feels what it would be like to own it — then hands over their contact info to get it built.

**These are demos for demo purposes only.** They are not real products and never become one by accident. The real client build is a separate, later effort (though ~80% of a demo's frontend is a useful starting point for it).

## Andreas drives; Notion is the source of truth

- **Andreas decides which demo to build and describes the scope.** Do not pick demos from a hardcoded list — there isn't one here on purpose.
- **The "Menucard" database in Notion is the live source of truth** for what each system is. When Andreas names a demo, find the matching entry in that database and read its page (one-liner, "How it works", "What you get", add-ons/modules) for context so the demo reflects how the system is actually packaged. The database lives under the DELIVERY page; search Notion for "Menucard" if the location has moved. Do NOT rely on any system descriptions memorized in this skill — read the current Notion entry every time, because Andreas edits it.
- **Write documentation BACK into Notion as you build.** As the demo takes shape, update that system's Menucard entry — append build documentation to the page body (what the demo covers, screens built, the subdomain) and, crucially, document **how the real backend would work in practice** (data sources, sync logic, integrations, what runs on a schedule) as prose — without building any of it. This turns each demo into living documentation of the real system. Use the "Build Documentation" URL property for a link if relevant, and page text blocks for the written detail.

## The five rules (non-negotiable)

1. **No backend. Ever.** Everything is mocked in the frontend. No database, no API, no auth server. Prospects must be able to open the URL and use the whole thing. (How the real backend *would* work gets **documented in Notion**, not built — see the build workflow.)
2. **It must feel alive.** Interactions are fully reactive against in-memory state: rate a lead and the average updates, log a close and revenue ticks up, charts redraw. State lives in React state/context and **resets on refresh** — do not use localStorage to persist demo data (a clean slate every visit is intended).
3. **Premium, 110% build.** This is the best version of the system SKYT can make — every scope filled in, nothing left "TODO". The prospect should think "I want exactly this." Polish is the point.
4. **Hard gate, frictionless.** A blocking signup gate (GHL) stands in front of the app. See "The GHL gate" below.
5. **One Next.js app per demo, one subdomain.** Self-contained repo, deployed to its own subdomain on Hetzner (e.g. `YOUR_DEMO_SUBDOMAIN.yourdomain.com`). Keep demos separate — do not build a monorepo or shared-route system.

## Stack

- **Next.js** (App Router) + **React** + **TypeScript**
- **Tailwind CSS** for styling
- **Recharts** for charts (matches the ceo-dashboard reference; swap only with reason)
- **lucide-react** for icons
- No data layer, no server actions, no auth library. Mock modules only.

## Visual style

**Default:** dark, clean, modern SaaS — the `ceo-dashboard` look. Deep near-black/charcoal surfaces, subtle elevation, restrained accent, generous spacing, crisp typography, real data density without clutter.

**Order of precedence for style decisions:**
1. **If Andreas's dedicated styling skill is present and triggers, defer to it** for tokens (color, type, spacing, radius). It is the source of truth.
2. **Otherwise, read the `ceo-dashboard` project** for the real reference — palette, KPI card structure, chart styling, table treatment, sidebar/topbar layout. Match it. Look here for concrete examples of charts, KPI cards, and data tables rather than inventing new patterns, so every demo stays congruent.
3. **Otherwise**, fall back to the dark-SaaS token set in `references/style.md`.

Always honor the house `frontend-design` skill's principles (deliberate type, restraint, quality floor: responsive, keyboard focus, reduced-motion). Don't duplicate its guidance — follow it.

Not every demo is a dashboard. Pick the layout the system actually calls for (portal, form-driven tool, feed, kanban, etc.). The *style* stays congruent across demos even when the *layout* differs.

## The GHL gate

Every demo is hard-gated: the prospect must submit the signup form before using the app. Implementation that balances "hard gate" with "frictionless":

- **In-app blocking modal**, not a redirect. On first load the app renders behind a full-screen overlay (blurred/dimmed) with the signup form centered. No route to skip it — the overlay is a state gate, not a separate page, so there's no "page 2" URL to deep-link past.
- **One shared GHL webhook for ALL demos.** A single inbound-webhook workflow in GHL ("Demo Gate — All Demos") serves every demo. Every demo posts to the same `ghlEndpoint`. Do NOT set up a new workflow per demo.
- **Per-demo attribution via `demo_source`.** Each demo carries its own `demoSource` string (e.g. `"lead-scoring"`, `"b2b-dashboard"`, `"community-os"`). The gate ALWAYS includes `demo_source: demoConfig.demoSource` in the POST body. The one GHL workflow adds a tag `demo-{{demo_source}}` (the `demo-` prefix is intentional — groups them and enables "tag starts with demo-" smart lists), so every lead is attributed to its demo while setup stays single-workflow.
- **Post directly to the webhook** via `fetch`. On success — OR on network error (never trap the prospect) — lift the overlay and reveal the app. No redirect off-site, no round trip.
- **Payload shape** must be exactly `{ name, email, focus, demo_source }` to match the GHL mapping. `email` is mandatory (GHL find-or-creates the contact on it). `name` maps to First Name; `focus` maps to the `contact.demo_focus` custom field; `demo_source` becomes a tag.
- **Fields shown:** keep minimal — name, email, and the `focus` qualifier ("What does your agency focus on?"). `demo_source` is sent automatically, never shown to the user.
- **Re-submission is fine.** GHL upserts on email, so repeat visitors update — no duplicate. Always show the gate; don't "remember" visitors.
- **If JSON doesn't register in GHL,** switch the `fetch` body to `application/x-www-form-urlencoded` — some GHL setups prefer form-encoded. Most common wiring hiccup.
- **Honesty about limits:** a frontend-only gate is not airtight — a determined visitor can bypass it via dev tools. Acceptable trade for a lead-magnet demo; state it, don't hide it. Do not add backend auth to "fix" this; it breaks rule #1.
- **Config per demo:** the shared `ghlEndpoint`, the per-demo `demoSource`, and form fields live in one `demo.config.ts`. Wiring a new demo = paste the same endpoint + set a new `demoSource`. No GHL changes needed from demo #2 onward.
- **Lead handling in GHL (settled):** the workflow creates/updates the contact and adds the `demo-<source>` tag. It does NOT create an opportunity (avoids duplicate opps and stage regression when a contact revisits demos). Demo leads are surfaced via a smart list filtered on "tag starts with `demo-`". Revisit the opportunity step only once demo volume justifies it. Verified end-to-end on the lead-scoring demo: contact, Demo Focus custom field, and resolved tag all land correctly.

## Mock data conventions

The seeded world is a **generic agency, agency-owner POV**, using the dental-lead-gen model (the universally-understood example): an agency running Meta ads for dental clinics, booking dental consultations.

- **Agency name:** `NorthPeak Agency` (or similar believable fake). **Clients:** fake dental clinics (e.g. "Bright Smile Dental", "Lakeside Orthodontics", "Copenhagen Dental Care").
- Numbers must be **realistic, not round**: show rates ~55–70%, close rates ~20–35%, cost-per-lead in a believable range, lead volumes that make sense for a clinic. Avoid suspiciously clean figures.
- Names, dates, statuses should look real and varied. Stagger dates across recent weeks. Mix lead statuses, ratings, sources.
- Keep all seed data in a single `mock/` module so it's easy to read, tweak, and reuse when porting to a real client build.
- Make interactions mutate this in-memory state so the UI is genuinely reactive (see rule #2).

## Build workflow

1. **Read the Menucard entry in Notion** for the system Andreas named — its one-liner, "How it works", "What you get", and any modules/add-ons. This is the live spec; the demo should make its promises visibly true. Combine it with whatever scope Andreas describes in the conversation (he drives; Notion gives context).
2. **Resolve style:** check for Andreas's styling skill → else read `ceo-dashboard` → else `references/style.md`.
3. **Scaffold** a fresh Next.js + TS + Tailwind app named for the subdomain (e.g. `leadscoring`).
4. **Build `demo.config.ts`** (demo name, subdomain, shared GHL endpoint, `demoSource`, gate fields).
5. **Build the gate** (blocking modal → GHL post with `demo_source` → reveal).
6. **Build `mock/`** seed data (NorthPeak Agency, dental clinics, realistic numbers).
7. **Build the app** to full scope — every screen and interaction the system promises, reactive against mock state. No placeholders, no "coming soon".
8. **Polish pass:** responsive to mobile, keyboard focus, reduced-motion, empty/loading states written in-voice, congruent with the style reference. Self-critique against the ceo-dashboard look.
9. **Document the real backend in Notion (prose, do not build it).** On the system's Menucard page, write how the real version would work in practice: what data sources feed it, what syncs where, which integrations are involved, what runs on a schedule, how data flows from capture to display. Keep it at the surface/architecture level (consistent with the menucard's no-software-names register unless Andreas wants specifics). The demo fakes this; the documentation captures the truth of it.
10. **Update the Menucard entry as you build.** Append build documentation to the page (screens built, what the demo covers, the subdomain), set the Demo URL property, and keep the entry current as the demo grows over multiple sessions. Each demo should leave its Notion entry richer than it found it.
11. **Deploy notes:** leave a short `README` with the subdomain and build/run commands. Andreas handles Hetzner deploy.

Steps 1, 9 and 10 are the Notion integration: read context in, write documentation back. Do them via the Notion tools/connector. Build documentation accrues over time — a demo isn't one-and-done, so on later sessions read what's already documented before adding more.

## Figuring out demo scope

There is deliberately **no hardcoded scope list** in this skill. To scope a demo:

1. Start from the **Notion Menucard entry** (read it fresh — Andreas edits these).
2. Layer on **what Andreas describes** in the conversation; his direction wins over the entry.
3. If a needed detail isn't in either, **ask Andreas one targeted question** rather than guessing.

The demo should make the system's "How it works" and "What you get" visibly, clickably true — and feel like the premium 110% version of it.

## What NOT to do

- Don't add a real backend, database, or auth — even if it would be "more impressive". Document how it *would* work in Notion instead.
- Don't persist demo data across refresh.
- Don't pad with round/fake-looking numbers or "TODO" screens.
- Don't build a monorepo or share routes across demos.
- Don't redirect off-site for the gate.
- Don't reinvent the visual style each time — converge on the reference.
- Don't rely on system descriptions baked into this skill — there aren't any; read the live Notion Menucard entry every time.
- Don't treat a demo as one-and-done — its Notion documentation accrues across sessions.

See `references/style.md` for the fallback dark-SaaS token set and `references/gate.md` for a reference gate implementation.
