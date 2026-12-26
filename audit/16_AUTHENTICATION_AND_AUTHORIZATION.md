# Authentication and Authorization — Kwick / NexHelp

## Authentication evidence

Flutter uses Supabase Auth for email/password and phone-based session flows. `SupabaseService.signUp` calls `auth.signUp`, then attempts client-side upserts into `profiles` and `user_roles`. A Riverpod service provider reads `Supabase.instance.client` directly.

## Role model

The database schema defines roles including customer, provider, admin and super_admin. RLS on `user_roles` permits users to read their own role but allows role mutation only when `public.is_admin()` is true.

## Findings

- **NEX-AUTH-01 (High): client-side signup role insert conflicts with RLS.** The Flutter signup method upserts `user_roles`; migration 002's only mutation policy is admin-only. A new customer cannot rely on this direct client write. No authenticated-user signup trigger was found in the inspected initial schema. Verify against a disposable Supabase instance.
- **NEX-AUTH-02 (Critical, release gate): first-admin bootstrap function.** `bootstrap_admin(p_target_user_id)` has no explicit `auth.uid() IS NOT NULL` guard or one-time secret. It allows role assignment when no super_admin row exists; only after the first super-admin exists does it check caller role. Migration 002 grants functions to authenticated but migration 003 does not show an explicit REVOKE for this function. Effective PUBLIC/anon execution rights are not known without live ACL inspection. Explicitly revoke execute from PUBLIC/anon, restrict to the intended bootstrap role and implement a one-time, logged bootstrap token.
- **NEX-AUTH-03 (High): admin portal has no observed login/session/role gate.** Inspected `admin/src/app/page.tsx` is a client-rendered operations console and the admin Supabase client contains no auth session helper. Require verified admin identity server-side.
- **NEX-AUTH-04 (High): initial application fallback.** `main.dart` catches Supabase init failure but continues starting the application; the service provider then directly accesses `Supabase.instance.client`. No real offline mode was established.

## Required verification

1. Signup with email confirmation both enabled and disabled; verify profile and only the intended customer role are created.
2. Confirm unverified accounts cannot access customer/provider operations.
3. Inspect effective ACLs for every SECURITY DEFINER function using `has_function_privilege` as anon/authenticated.
4. Verify the first-admin bootstrap has a one-time secret/controlled operator path, then disable it.
5. Run negative role tests across all tables/RPCs and the admin UI.
6. Test session expiry, refresh, signout, account deletion and revoked provider/admin access.