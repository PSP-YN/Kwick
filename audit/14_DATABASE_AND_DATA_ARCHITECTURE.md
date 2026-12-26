# Database and Data Architecture — Kwick / NexHelp

## Schema evidence

Migration 001 defines core entities including `profiles`, `user_roles`, `service_areas`, `service_categories`, `providers`, `provider_services`, `provider_documents`, `service_requests`, `assignments`, `order_events`, `reviews`, `support_tickets`, `notifications`, `device_tokens` and `admin_audit_logs`. Migration 002 enables and FORCEs RLS on the listed core tables. Migration 003 creates transactional security-definer RPCs. Migration 004 seeds a Bengaluru South pilot area/categories and private storage buckets.

## Positive design signals

- Provider and request state transitions are intended to be performed atomically in PL/pgSQL.
- Prices are stored as integer paise/bigint.
- Partial unique assignment constraints are documented to prevent multiple active assignments.
- Order events and admin audit logs capture important transitions.
- Storage buckets for provider documents and service-request photos are private and MIME/size constrained.
- RLS is enabled and forced for the listed tables.

## Critical questions

- `bootstrap_admin` has no explicit authentication or first-run secret check before granting both `admin` and `super_admin` when no super-admin exists. Migration does not explicitly REVOKE function execution. Verify actual ACL; assume it is unsafe until proven otherwise.
- Admin dashboard reads `provider_profiles` and `user_profiles`, whereas base schema creates `providers` and `profiles`. Check for later compatibility views/migrations; no such view was found in the inspected migration list.
- Customer signup writes to `user_roles` from client code; visible RLS does not allow users to insert their own roles. Test signup with confirmed and unconfirmed email configurations.
- Service request photos: RPC accepts a path string; ensure Storage RLS and RPC verify the path is owned by the authenticated customer and matches the new request.
- Check every SECURITY DEFINER function for explicit auth, role, ownership, state-machine checks, locked row handling, fixed search_path and precise EXECUTE grants.
- Verify all tenant/owner constraints on FK relationships and all indexes for dispatcher list/availability queries.

No database was queried or modified in this audit.