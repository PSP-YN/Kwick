# Test Evidence — Kwick / NexHelp

## Files present

- Fourteen paths under Flutter `test/`, including six unit-test files and widget-level tests.
- SQL database test script and shell runner under `supabase/tests/`.
- CI workflow defines Flutter formatting/analyze/test, admin lint/build and isolated PostgreSQL tests.

## Project-authored claims

`docs/IMPLEMENTATION_PLAN.md` reports 40/40 Flutter tests and 10/10 SQL database tests passing. This was not independently reproduced.

## This audit session

- Flutter tests: NOT RUN.
- Dart formatting/analyze/build: NOT RUN.
- Admin npm install/lint/build: NOT RUN.
- SQL test runner or migrations: NOT RUN.
- Live Supabase Auth/RLS/RPC/Storage: NOT RUN.
- SMS, push notifications, dispatch and app release: NOT RUN.

## Additional acceptance coverage

Test first-admin ACL with zero and one super-admin; customer signup with email verification; all role-specific RLS; request photo path ownership; concurrent assignment; admin mutation failure; admin empty/error state; status vocabulary/schema mismatch; OTP abuse; mobile offline/resume and support flow.