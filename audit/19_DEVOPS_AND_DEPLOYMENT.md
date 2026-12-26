# DevOps and Deployment — Kwick / NexHelp

## Existing CI configuration

`.github/workflows/ci.yml` defines three jobs:
- Flutter stable: dependency fetch, Dart formatting, `flutter analyze` and `flutter test --coverage`.
- Admin Next.js: Node 20, `npm ci`, lint and production build.
- Database: run `supabase/tests/run_tests.sh` in isolated PostgreSQL.

This workflow file is present. It was not executed in this audit and GitHub Actions were not enabled or reconfigured.

## External launch actions documented by repository

`REMAINING_STEPS.md` requires:
1. Create Supabase project in Mumbai, apply four migrations and configure private buckets.
2. Bootstrap first admin.
3. Configure Indian phone OTP vendor (Twilio/MSG91/Exotel), DLT templates and 5-minute OTP.
4. Deploy Next.js admin dashboard.
5. Create Android release keystore and build AAB.
6. Submit Android app to Play Store.
7. Build iOS app with macOS runner/signing.
8. Onboard first pilot partners in PIN 560102.

## Release assessment

- No production Supabase project or live migration status was inspected.
- No Vercel/Cloudflare dashboard or deployment configuration was inspected.
- No SMS vendor credentials/templates were created.
- No keystore generated, app bundle signed, store submission made or deployment triggered.
- The CI workflow may be unusable if account-level GitHub Actions remain disabled or budget-limited; this audit did not change that state.

## Recommendations

Separate local, test, staging and production Supabase projects. Use restricted secrets for admin server functions, never service-role keys in browser bundles. Require DB migration tests and admin-auth smoke tests before deployment. Add a deployment checklist with rollback, data backup, incident owner, app-version compatibility, and staged rollout. Do not use paid services or trigger billing without explicit authorization.