# Technical Architecture — Kwick / NexHelp

## Current architecture

```mermaid
flowchart TD
  CU[Customer Flutter app] --> SB[Supabase Auth / Postgres / RLS]
  PR[Provider Flutter app] --> SB
  SB --> RPC[Transactional PL/pgSQL RPCs]
  RPC --> DB[(PostgreSQL)]
  SB --> ST[Private Supabase Storage]
  AD[Next.js Admin Console] --> PUB[Supabase anon client]
  PUB --> DB
  AD --> MOCK[In-memory mock fallback]
  MOCK -. can be displayed as operational state .-> AD
```

## Assessment

- Flutter + Supabase is proportionate for a pilot-scale local marketplace. Microservices are not justified.
- SQL RPCs provide a reasonable place for atomic state transitions, assignments and audit event writes.
- RLS is enabled and forced across the key tables. That is positive, but the admin dashboard must have a verified session and role model.
- Admin currently uses a browser-side anon client, demo state fallback, and table/column names that do not match the inspected base schema. The admin UI is therefore not proven to be a working authoritative operations console.
- `bootstrap_admin` uses SECURITY DEFINER. Its first-admin branch lacks an explicit caller-authentication/one-time secret check in the function body; effective EXECUTE ACL must be confirmed and closed before deployment.

## Target design

- Keep Flutter + Supabase with transactional RPC for booking, assignment, provider onboarding, completion, cancellation and dispute state.
- Build admin as authenticated server-side Next.js with Supabase SSR; middleware/server actions verify current user and explicit admin role on every operation. The database remains the enforcement layer.
- Remove success fallbacks: failed server mutation must return an error state and never mutate a demo array in a production build.
- Use one generated schema contract for Flutter/admin/RPC names and status enum values; add contract checks against migrations.
- Use event/outbox pattern for SMS/push notifications after committed state transitions; make retries idempotent.
- Introduce payments only as a separate audited ledger flow after pricing, cancellation/refund and payout rules are settled.
- Keep operational logs and immutable order/admin events separate from client-visible records.