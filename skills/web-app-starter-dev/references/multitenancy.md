# Multi-tenancy: config-driven always, multi-tenant when needed

**Default posture:** every app is **config-driven and tenant-ready** from day one, but ships **single-tenant**. Turning on real multi-tenancy (multiple brands served by one deployment at runtime) is an **opt-in switch**, never a rewrite. The trick is to build the seams now so the switch is cheap later.

## The config layer (always present)

One typed object is the placeholder layer for everything tenant-specific. Components read from it; they never embed its values.

```ts
// config/tenant.config.ts
export type FeatureFlag = "invoicing" | "timeTracking" | "reports" | "clientPortal";

export type Tenant = {
  id: string;                 // stable slug, e.g. "beckmann"
  companyName: string;        // ← the canonical placeholder. NEVER hardcode this in JSX.
  legalName: string;
  locale: "en" | "da";
  contact: { email: string; phone?: string };
  brand: {
    // overrides the --brand-* tokens at runtime (see "Runtime theming" below)
    brand500: string;
    brand600: string;
    brandForeground: string;
    logoUrl: string;
  };
  features: Record<FeatureFlag, boolean>;
};

// SINGLE-TENANT DEFAULT: one tenant, sourced here (or from env for white-label builds).
export const tenant: Tenant = {
  id: "skyt",
  companyName: "{{COMPANY_NAME}}",      // fill per build; treat as a placeholder, not a constant
  legalName: "{{LEGAL_NAME}}",
  locale: "da",
  contact: { email: "hello@example.com" },
  brand: {
    brand500: "#4f8cff", brand600: "#3b6fd4",
    brandForeground: "#ffffff", logoUrl: "/logo.svg",
  },
  features: { invoicing: true, timeTracking: true, reports: false, clientPortal: false },
};
```

Usage everywhere: `tenant.companyName`, `tenant.features.invoicing && <…>`, `tenant.brand.logoUrl`. No literal brand strings in components — ever.

## Feature flags

Per-tenant `features` turn modules on/off without forking the codebase. Gate at the route and component level:

```tsx
if (!tenant.features.reports) notFound();           // route guard
{tenant.features.clientPortal && <PortalLink />}    // component guard
```

One codebase, different surface area per client. This is what lets the same app serve a 3-feature client and an 8-feature client.

## Runtime theming (the white-label unlock)

Brand colors are **tenant data**, injected onto the root as CSS variables, so the same build renders any brand. The `tokens.css` `--brand-*` vars are the override surface.

```tsx
// lib/tenant.ts — inject brand vars from the resolved tenant
export function brandStyle(t: Tenant): React.CSSProperties {
  return {
    ["--brand-500" as string]: t.brand.brand500,
    ["--brand-600" as string]: t.brand.brand600,
    ["--brand-foreground" as string]: t.brand.brandForeground,
  };
}

// app/layout.tsx
<body style={brandStyle(tenant)}>{children}</body>
```

Because every primitive styles off `--brand-*` (via Tailwind's `brand` color), swapping a tenant reskins the entire app with zero component changes.

## Flipping to true multi-tenant (the opt-in switch)

When a second tenant is real, you add a **resolver** — you do not restructure the app.

1. **Resolve the tenant per request** (pick one):
   - **Subdomain:** `client.app.yourdomain.com` → look up `beckmann`. (Cleanest for white-label; matches the Hetzner/nginx setup.)
   - **Path prefix:** `/t/beckmann/...`.
   - **Auth claim:** the logged-in user's `tenant_id`.
   Implement in `lib/tenant.ts` (`resolveTenant(req)`), reading from a `tenants` table instead of the single constant.
2. **Scope every query by `tenant_id`** — already the case if you followed the data rules.
3. **RLS does the enforcing** (below). The resolver picks the tenant; RLS guarantees isolation.

Because the config shape, theming, and data seams already exist, this is additive.

## Data isolation with Supabase RLS (build it in from day one)

Even while single-tenant, every tenant-scoped table carries `tenant_id` and has RLS on — so multi-tenant is a config flip, not a security retrofit.

```sql
alter table public.invoices enable row level security;

create policy "tenant_isolation_select" on public.invoices
  for select using ( tenant_id = (auth.jwt() ->> 'tenant_id') );

create policy "tenant_isolation_write" on public.invoices
  for all using ( tenant_id = (auth.jwt() ->> 'tenant_id') )
       with check ( tenant_id = (auth.jwt() ->> 'tenant_id') );
```

Set `tenant_id` as a JWT claim on sign-in (Supabase auth hook / custom claim). Never rely on the client to send `tenant_id` — RLS is the boundary.

## Rules of thumb

- **`companyName` is the canary.** If you ever typed a real company name into a component, the config layer was bypassed — fix it.
- **Single-tenant ≠ hardcoded.** Default to one tenant, but always *through* the config object.
- **Brand = data, not CSS.** Colors come from the tenant, injected as vars. The stylesheet only defines the defaults.
- **`tenant_id` everywhere, RLS always.** The cheapest time to add isolation is before there's data to migrate.
