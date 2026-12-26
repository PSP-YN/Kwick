# Repository Profile — Kwick / NexHelp

**Repository:** `PSP-YN/Kwick`  
**Snapshot:** 26 December 2026 (Asia/Kolkata)  
**Default branch:** `main`  
**Pre-audit source baseline:** `f2e52ffa20d9` (10 November 2026).  
**Recursive tree:** 275 entries, not truncated.  
**Assessment:** targeted remote source review; not a complete audit.

## Product identity

NexHelp is a proposed verified local home-services marketplace, initially plumbing and electrical repairs in Bengaluru South (HSR Layout/Koramangala, PIN 560102). The product needs to coordinate customers, providers and an operations team around booking, verification, dispatch, job status, payments/pricing, disputes and trust.

## Technology

- Mobile: Flutter, Riverpod, GoRouter and Supabase Flutter.
- Backend/data: Supabase Auth, PostgreSQL, Row Level Security and transactional PL/pgSQL RPCs.
- Operations dashboard: separate Next.js 16 / React 19 / TypeScript admin application under `admin/`.
- Android app and iOS project scaffolding; release guide describes Android as primary and iOS builds via macOS CI.

## Repository structure observed

- `lib/`: Flutter app, auth/customer/provider features, shared models/services and UI.
- `supabase/migrations/`: initial schema, RLS policies, transactional RPCs and pilot seed/storage configuration.
- `supabase/tests/`: isolated PostgreSQL test script and runner.
- `admin/`: Next.js operations dashboard, dispatch, provider verification and disputes.
- `test/unit/`, `test/widget/`: Flutter tests.
- `.github/workflows/ci.yml`: Flutter, admin and database validation jobs (workflow exists; account-level Actions are not enabled by this audit).
- `docs/`, `REMAINING_STEPS.md`: implementation, deployment, release and operational checklists.

## Important boundary

The presence of app screens, SQL functions and CI configuration does not establish a deployed working marketplace. No mobile build, database migration, admin build, test, SMS, dispatch, live payment or provider onboarding was executed in this audit.