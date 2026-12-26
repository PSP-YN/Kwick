# Final Audit Verdict — Kwick / NexHelp

## Verdict

**NOT PRODUCTION READY — CRITICAL AUTHORIZATION AND ADMIN DATA-INTEGRITY GATES.** This is a targeted remote audit, not a full penetration test.

## What the repository is

A proposed Bengaluru local-services marketplace for plumbing/electrical work with a Flutter customer/provider app, Supabase backend, transactional workflows and Next.js operations console.

## What exists in source

- Flutter application architecture and Supabase service layer.
- Database migrations with RLS/forced RLS, service request schema and SECURITY DEFINER RPCs.
- Booking/cancellation/assignment/provider verification/status override RPC definitions.
- Private Storage bucket configuration.
- Admin Next.js screens for dispatch, verification and disputes.
- Unit/widget tests and SQL test runner definitions.
- CI workflow definition.

## High-confidence blockers from source review

1. **First admin bootstrap:** `bootstrap_admin` grants admin and super_admin when there is no super_admin, but the function body has no explicit caller-authentication or one-time bootstrap condition. The actual function ACL needs live verification; default PUBLIC execution must not be assumed safe.
2. **Admin mutation truthfulness:** admin mutation wrappers catch RPC errors, mutate local in-memory state and return success. This can falsely report dispatch/verification/status changes as committed.
3. **Admin authentication:** no login/session/admin-role gate was found in the inspected page/service implementation.
4. **Schema drift:** admin provider/profile queries refer to `provider_profiles` and `user_profiles`, whereas base schema defines `providers` and `profiles`.
5. **Signup/RLS conflict:** signup code attempts client-side role upsert while user-role write policy is admin-only.
6. **Demo fallbacks:** hardcoded mock records are returned when queries fail or return no rows.

## Company potential

**Promising but requires validation.** It has an identifiable local transaction and two-sided marketplace, but customer/provider density, service quality, support and per-job margins are harder than the code. No revenue/customer evidence was verified.

## Release gates

- Resolve all critical authorization/admin behavior findings.
- Test signup and all role/RLS/Storage paths on disposable Supabase.
- Reconcile admin data contracts and remove mock fallback in production.
- Run Flutter tests/analyze/build, admin lint/build and database test runner in isolated CI only when authorized.
- Configure SMS/OTP, app signing, privacy/terms and incident/consumer support.
- Manually serve one micro-zone and prove contribution margin and repeat bookings.

## Audit limitations

No tests or builds were run, no live Supabase ACLs or RLS were queried, no SMS/notifications/storage were exercised, no deployments or app store builds were performed, no customer interviews or paid pilot were verified, and local dirty/unpushed changes were not visible through GitHub remote APIs.

**The Kwick repository audit remains PARTIAL / NOT COMPLETE.**