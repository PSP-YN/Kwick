# Cybersecurity Audit — Kwick / NexHelp

**Assessment:** targeted migration/source review. Not a penetration test or certification.

## Positive controls observed

- RLS is enabled and FORCEd on 15 listed public tables.
- Role changes are guarded by an admin-only policy on `user_roles`.
- Booking/cancel/assignment/progress workflows use transactional SECURITY DEFINER RPCs with fixed `search_path = public, pg_temp`.
- Booking RPC uses `auth.uid()` and validates active category/area plus basic description/address length.
- Cancellation RPC locks the request row, checks customer ownership or admin status, checks permitted states and writes an order event.
- Private Storage buckets are configured for provider documents and service-request photos; exact deployed ACLs were not tested.

## Findings

| ID | Severity | Finding | Required response |
|---|---|---|---|
| NEX-SEC-01 | Critical pending ACL verification | `bootstrap_admin` can grant admin and super_admin to a target user while no super_admin exists; no caller-authentication/one-time-token condition appears in function body. | Verify effective function ACL; revoke PUBLIC/anon execute; use one-time restricted bootstrap path; add regression tests. |
| NEX-SEC-02 | High | Admin dashboard lacks observed auth/role gate. | Move privileged operations behind authenticated server-side admin actions; RLS remains final control. |
| NEX-SEC-03 | High | RPC failures can be converted to local success responses. | Fail closed; distinguish demo mode in UI; no fake persisted status. |
| NEX-SEC-04 | High | Mock data fallback in admin can look like live jobs/providers/tickets. | Remove mock fallbacks from production build; show explicit empty/error state. |
| NEX-SEC-05 | High | Admin table/view names do not match base migration (`provider_profiles`/`user_profiles` vs `providers`/`profiles`). | Generate typed schema; add migration-contract tests; remove fallback that conceals errors. |
| NEX-SEC-06 | High | Signup client writes role table under admin-only RLS policy. | Use a narrow server-side signup trigger/RPC that assigns customer only; never accept client role. |
| NEX-SEC-07 | Medium | Booking RPC accepts arbitrary photo storage path parameter; ownership/path binding needs explicit validation. | Validate path owner, bucket and request ID; test cross-user path injection. |
| NEX-SEC-08 | Medium | Public anon dashboard key has localhost/dummy fallbacks; production config validation/error state is required. | Fail build/start for missing production env; no demo fallback on production host. |
| NEX-SEC-09 | Medium | SMS OTP/vendor setup, rate limits and abuse protection are not operationally accepted. | Configure DLT-compliant vendor, rate limits, attempt caps and monitoring. |
| NEX-SEC-10 | Medium | Customer address, telephone, identity documents and provider verification data require retention, consent and incident controls. | Minimise collection, protect access, retention/deletion and grievance workflow. |

## Threat model

Assets: customer names/contact/address/geolocation, service request descriptions/photos, provider identity documents, role grants, dispatch state, payments/refunds if later added, admin credentials and device tokens. Threats: unauthenticated attacker, malicious customer/provider, compromised account, rogue insider, abusive provider, malicious upload and marketplace fraud. Entry points: sign-up/login, public catalogue, booking RPC, provider app, Storage, admin console, bootstrap function, SMS and push tokens.

## Required security testing

- Effective ACL/privilege tests for every public SQL function.
- First-install and already-bootstrapped admin security tests.
- Cross-user/cross-role RLS and Storage tests.
- Unauthenticated admin dashboard and RPC attempts.
- Booking path injection, pincode/area mismatch, rate abuse and replay.
- Admin failure simulation and assurance no success is displayed.
- Dependency, secrets and mobile signing-key review.
- Independent penetration test before real customer/provider documents are uploaded.

No confirmed exploit was executed in this review; the critical authorization code path is a release blocker until ACL and test evidence prove it safe.