# Kwick — Home Services Marketplace

**Kwick** (`com.kwick.app`) is a curated, trust-first home-services marketplace connecting customers with verified local plumbers and electricians (initial pilot: Bengaluru South `560102`, HSR Layout & Koramangala).

The system consists of:
1. **Flutter Mobile Application (`lib/`):** Unified customer & service partner app with bookings, rate card, notifications, reviews, support, Cash/UPI payment capture, and in-app account deletion.
2. **PostgreSQL & Supabase (`supabase/`):** 5 migrations with Row-Level Security (RLS), `SECURITY DEFINER` RPCs, safe signup trigger, counterparty contact lookup, `service_catalog` rate card, `payments` 18% commission ledger, and Edge Functions (`expire-offers`, `notify-push`).
3. **Kwick Ops Console (`admin/`):** Auth-protected Next.js 16 dashboard for dispatch, KYC verification (signed URLs), disputes/overrides, revenue/payouts, audit logs, and public `/privacy`, `/terms`, `/delete-account` compliance pages.

> 🚀 **Deployment & Startup Launch Checklist:** Follow **[REMAINING_STEPS.md](REMAINING_STEPS.md)** for Supabase cloud push, Vercel deploy, Play Store release signing, GST/legal setup, and Day-1 revenue launch.

---

## Architecture Summary

```
nexhelp/
├── android/              # Android native shell & manifest
├── ios/                  # iOS Runner & configuration
├── lib/                  # Flutter application
│   ├── main.dart         # Entry point
│   ├── app.dart          # Root widget & routing
│   ├── core/             # Theme, routing, validation, error handling
│   ├── shared/           # Models, UI widgets, API clients
│   └── features/         # Auth, profiles, customer, provider, support
├── admin/                # Next.js TypeScript internal operations dashboard
├── supabase/             # PostgreSQL migrations, RLS policies, DB tests
├── test/                 # Flutter unit & widget tests
└── docs/                 # Architectural specifications, ADRs, audit
```

---

## Prerequisites

- **Flutter SDK:** 3.44.0+ (Dart 3.12.0+)
- **Java JDK:** OpenJDK 17
- **Node.js:** v20+ / v24+
- **Supabase CLI:** v2.90.0+
- **Docker:** Engine active for local Supabase emulator

---

## Local Development & Setup

### 1. Environment Configuration
Copy the template and configure your local keys:
```bash
cp .env.example .env
```

### 2. Supabase Backend
Start the local Supabase emulator and apply migrations:
```bash
supabase start
supabase db reset
```

### 3. Flutter Mobile Application
Install dependencies, analyze code, and run tests:
```bash
flutter pub get
dart format --output=none --set-exit-if-changed .
flutter analyze
flutter test
```
To run on a connected device or emulator:
```bash
flutter run
```

### 4. Admin Operations Dashboard
```bash
cd admin
npm install
npm run lint
npm run dev
```
Access the dashboard at `http://localhost:3000`.

---

## Testing Commands

| Component | Command |
| :--- | :--- |
| **Flutter Static Analysis** | `flutter analyze` |
| **Flutter Unit & Widget Tests**| `flutter test` |
| **Flutter Formatting Check** | `dart format --output=none --set-exit-if-changed .` |
| **Admin Lint & Typecheck** | `npm --prefix admin run lint && npm --prefix admin run build` |
| **Database Migrations & RLS** | `./supabase/tests/run_tests.sh` or `supabase test db` |

---

## Documentation Index

- **[Production Launch Checklist (What's Left To Do)](REMAINING_STEPS.md)**
- [Repository & Environment Audit](docs/PROJECT_AUDIT.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Implementation Plan & Phase Gates](docs/IMPLEMENTATION_PLAN.md)
- [Deployment & Release Guide](docs/RELEASE.md)
- [Architectural Decisions Log (ADR)](docs/DECISIONS.md)
- [Known Issues & External Setup](docs/KNOWN_ISSUES.md)
- [Database Schema & Invariants](docs/DATABASE.md)
- [Security & Access Control](docs/SECURITY.md)
- [Operations & Pilot Runbook](docs/OPERATIONS.md)


## Project documentation

- [Contributing](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security policy](SECURITY.md)
- [Changelog](CHANGELOG.md)
- [License](LICENSE)
- [Copyright and ownership](COPYRIGHT.md)
- [Project documentation](docs/)
