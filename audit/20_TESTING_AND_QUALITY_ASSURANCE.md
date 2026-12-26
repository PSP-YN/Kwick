# Testing and Quality Assurance — Kwick / NexHelp

## Test assets observed

- 14 paths under Flutter `test/`, including unit tests for currency/date formatting, domain models, order state machine and validators, plus widget tests for input fields, empty/error state and status badges.
- `supabase/tests/database_test.sql` and `supabase/tests/run_tests.sh` for database policies/functions.
- `.github/workflows/ci.yml` defines Flutter lint/analyze/test, admin lint/build and PostgreSQL database tests.

## Project-reported test claims

`docs/IMPLEMENTATION_PLAN.md` reports 40/40 Flutter tests and 10/10 database tests passing. This is a project-authored record. No corresponding current run log was retrieved or reproduced in this audit.

## This audit session

- Tests run: 0.
- Flutter analyze/format/build: not run.
- Admin npm install/lint/build: not run.
- SQL migrations or database runner: not executed.
- Live auth/storage/RPC/SMS/notification acceptance: not run.

## Required test matrix

- Signup with and without email confirmation; role assignment and bootstrap ACL.
- Admin route unauthenticated / non-admin / admin.
- Admin RPC failure: operation must remain failed, not local success.
- Query schema contract for provider/profile names and status enum compatibility.
- Request lifecycle: create, assign, accept/reject, progress, complete, cancel, reassign, dispute.
- Concurrent assignments, duplicate booking, retries/idempotency and timeout races.
- Cross-user RLS and Storage isolation for every table/bucket.
- Photo path injection, oversized/malformed image, private URL expiry.
- OTP throttling, brute-force, account enumeration and SMS retry.
- Offline/poor-network mobile flow, permission denial, location mismatch and app resume.
- Accessibility, supported Android/iOS versions and real-device performance.