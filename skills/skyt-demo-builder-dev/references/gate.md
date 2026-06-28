# Reference gate implementation

A frontend-only, blocking GHL signup gate. No redirect, no backend. Reveals the app on successful submit. Adapt tokens/fields per demo; keep the GHL endpoint in `demo.config.ts`.

## Principle

The whole app renders, but a full-screen blurred overlay with the form sits on top until the prospect submits. The gate is **state**, not a route — there is no unguarded URL to deep-link to. (Honest caveat: dev-tools can bypass any frontend gate. Acceptable for a lead magnet; do not add backend auth to "fix" it.)

## demo.config.ts

```ts
export const demoConfig = {
  name: "Lead Command Center",
  subdomain: "YOUR_DEMO_SUBDOMAIN.yourdomain.com",
  // SHARED across every demo — same workflow "Demo Gate — All Demos":
  ghlEndpoint: "YOUR_GHL_DEMO_GATE_WEBHOOK_URL",
  // CHANGES per demo — becomes the tag demo-<source> in GHL:
  demoSource: "lead-scoring",
  gateFields: [
    { name: "name",  label: "Your name",   type: "text",  required: true },
    { name: "email", label: "Work email",  type: "email", required: true },
    { name: "focus", label: "What does your agency focus on?", type: "text", required: false },
  ],
} as const;
```

GHL side (already configured, single workflow): `name`→First Name, `email`→Email, `focus`→`contact.demo_focus` custom field, `demo_source`→tag `demo-{{demo_source}}`.

## Gate component (sketch)

```tsx
"use client";
import { useState } from "react";
import { demoConfig } from "@/demo.config";

export function DemoGate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(form: Record<string, string>) {
    setSubmitting(true);
    setError(null);
    try {
      // GHL upserts on email, so repeat submits just update the contact.
      // demo_source is always appended so the one workflow can tag by demo.
      await fetch(demoConfig.ghlEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, demo_source: demoConfig.demoSource }),
      });
      // Reveal regardless of GHL's response shape; the lead signal is what matters.
      setUnlocked(true);
    } catch {
      // Don't trap the prospect on a network hiccup — let them in.
      setUnlocked(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {children}
      {!unlocked && (
        <div className="fixed inset-0 z-50 flex items-center justify-center
                        bg-[var(--bg)]/80 backdrop-blur-md">
          <GateForm
            fields={demoConfig.gateFields}
            submitting={submitting}
            error={error}
            onSubmit={handleSubmit}
          />
        </div>
      )}
    </>
  );
}
```

Wrap the app root (`app/layout.tsx` body or a client boundary) in `<DemoGate>`.

## Form notes

- Center card on `--surface`, hairline border, ~400px wide. Headline that frames value ("See the system live — 30 seconds"), subline, fields, one primary accent button ("Open the demo").
- Validate required fields client-side before posting.
- Keep it to 2–3 fields. The optional qualifier doubles as lead context in GHL.
- Button label stays consistent through the flow; on submit show a brief spinner state ("Opening…").
- Respect reduced-motion (no heavy entrance animation if the user opts out).

## Endpoint is live

The shared `ghlEndpoint` above is the real production webhook for "Demo Gate — All Demos" and is already mapped in GHL. New demos reuse it unchanged — only `demoSource` changes. If you ever rotate the webhook in GHL (regenerating it creates a new URL), update `ghlEndpoint` in each demo's config.
