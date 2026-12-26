# API and Integration Audit — Kwick / NexHelp

## Integrations observed

- Supabase Auth and client-side Supabase SDK in Flutter.
- PostgreSQL RPC functions for customer request creation/cancellation, provider assignment/respond/progress, provider verification and admin override.
- Supabase Storage private buckets for provider documents and service request photos.
- Device token and notification schema; delivery provider setup is not proven.
- SMS OTP is an external manual setup step (Twilio/MSG91/Exotel and Indian DLT templates).
- Next.js admin dashboard uses Supabase JS directly from the browser.

## RPC contract sample

| Function | Intended actor | Evidence | Remaining checks |
|---|---|---|---|
| `create_service_request` | Authenticated customer | Checks `auth.uid()`, active category/area, description/address; inserts request and order event. | Ensure photo path ownership, pincode/area match, future schedule rules, rate limit and valid transition. |
| `cancel_service_request` | Request owner or admin | Locks row, checks owner/admin and allowed states, withdraws offered assignment and logs event. | Test concurrent cancel/assign, reason validation, replay and actor audit. |
| `assign_provider_to_request` | Admin dispatcher | Transactional RPC in SQL. | Verify explicit admin check, provider approval/availability/category/area, race locking and unique active assignment. |
| `admin_verify_provider` | Admin | RPC invoked from dashboard. | Test role check and audit write; admin client currently treats errors as simulated success. |
| `admin_override_request_status` | Admin | Requires admin and reason length; writes audit and order event. | Validate allowed target states, no illegal lifecycle skip and UI fail-closed behavior. |

## API risks

- `admin/src/lib/supabase.ts` uses browser-side `NEXT_PUBLIC_` credentials and no auth/session layer was found in inspected admin page/service code.
- `fetchProviders` queries table/view names absent from the base migration schema (`provider_profiles`, `user_profiles` instead of `providers`, `profiles`), causing error fallback unless compatibility views exist elsewhere.
- Data fetch and mutation methods fall back to in-memory mock arrays. Mutation helpers return success after failures.
- No live RPC invocation, auth test, SMS or storage request was executed.