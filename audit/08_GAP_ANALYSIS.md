# Gap Analysis — Kwick / NexHelp

## P0 — Security and operational integrity

- **NEX-P0-01 — Bootstrap privilege escalation risk.** `bootstrap_admin(p_target_user_id)` only rejects non-super-admins after at least one super-admin exists. On an empty installation, the function has no explicit `auth.uid() IS NOT NULL` or one-time bootstrap-token check. Migration 002 grants function execution to authenticated users, and migration 003 has no explicit REVOKE for this function. Effective PUBLIC/anon EXECUTE ACL has not been inspected on a live DB. Treat as a critical release blocker until execution grants are explicitly restricted and a one-time, authenticated bootstrap process is proven.
- **NEX-P0-02 — Admin operations are not fail-closed.** `assignProviderRpc`, `verifyProviderRpc` and `overrideRequestStatusRpc` catch RPC errors, mutate in-memory mock arrays and return `success: true`. A failed DB operation can be presented as a successful dispatch, verification or emergency override.
- **NEX-P0-03 — Admin portal lacks observed authentication/authorization.** `admin/src/app/page.tsx` loads metrics/requests/providers/tickets in a client page; `admin/src/lib/supabase.ts` instantiates a public anon client and no login/session/role guard was found in the inspected files. RLS must remain the ultimate boundary, but an operational console must fail closed and require server-verified admin authorization.
- **NEX-P0-04 — Demo data fallback can masquerade as operational state.** The dashboard falls back to hardcoded mock requests/providers/tickets when DB queries fail or return empty data. The UI can show fictitious dispatch/verification state in a production-looking console.
- **NEX-P0-05 — Schema/query drift in admin.** App schema defines `providers` and `profiles`; admin query uses `provider_profiles` and `user_profiles`. That query will fail if no compatibility views exist. The create/assignment status vocabulary and admin query fields also need contract checks.

## P1 — Functional correctness

- **NEX-P1-01 — Signup role assignment conflicts with RLS.** Flutter `signUp` inserts the profile then upserts `user_roles`; visible RLS permits role modification only through admin. No self-signup role bootstrap trigger was found in inspected initial schema. Confirm with a disposable project and replace with a narrowly scoped server-side customer-role trigger/RPC.
- **NEX-P1-02 — Startup fallback is misleading.** `main.dart` catches Supabase initialization failure and still starts the app. Supabase service provider then directly reads `Supabase.instance.client`; no offline data provider/fallback backend is established.
- **NEX-P1-03 — Admin mock service methods may report successful operations without durable writes.** Remove demo state from production build or make demo mode explicit and non-interactive.
- **NEX-P1-04 — Provider trust workflow.** Verify document ownership, expiry, private storage, reviewer notes, dual control, and rejection/appeal paths.
- **NEX-P1-05 — Payment/refund/payout and pricing.** No complete payment lifecycle was verified; do not onboard paid jobs until payment, refunds, disputes and accounting are defined.
- **NEX-P1-06 — Booking/service lifecycle.** Verify request state transitions, assignment concurrency, timeout/cancel/reassign and audit event sequence.

## P2 — Launch and scale

- Indian SMS provider, DLT template, OTP throttles and fraud controls.
- App signing, Play Store policy review, iOS signing and support process.
- On-call dispatch, provider quality, refunds and incident response.
- Geospatial search, availability, capacity, route/ETA and repeat bookings only after one micro-zone pilot demonstrates density.
- Data retention, account deletion, export and breach response.