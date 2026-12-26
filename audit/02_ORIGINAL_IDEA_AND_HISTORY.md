# Original Idea and History — Kwick / NexHelp

## Reconstructed product intent

Provide a trusted, local alternative to informal home-repair discovery by verifying service providers and coordinating customer requests, assignments, job progress and dispute/support workflows. The initial scope is intentionally narrow: plumbing and electrical work in a single Bengaluru South micro-market.

This is reconstructed from README and product documents; no verbatim founder brief or customer interview notes were inspected.

## Evolution evidence

The repository's docs describe a phased implementation from Flutter scaffolding to Supabase schema/RLS, customer booking, provider workflows, admin operations, notifications and Android/iOS release preparation. `REMAINING_STEPS.md` still lists manual launch work: Supabase project and migration deployment, first-admin bootstrap, Indian SMS OTP provider, admin deployment, signing keystore, Android App Bundle, Play Store submission, iOS build and onboarding initial partners.

## Historical facts vs claims

- `docs/IMPLEMENTATION_PLAN.md` says 4 migrations were applied, 40/40 Flutter tests and 10/10 database tests passed, and app/admin phases completed. Those are project-authored claims and were not independently rerun here.
- `REMAINING_STEPS.md` says product code is fully built/tested, but its own list requires production database setup, SMS, admin dashboard deployment, release signing, app store release and pilot onboarding.
- Repository docs refer to a database/operations model that does not fully match all current admin TypeScript queries.

## Unknowns

No verified service providers, paid customers, conversion, repeat bookings, cost per completed job, take rate, cancellations, refund rate or unit economics were found in inspected repository evidence.